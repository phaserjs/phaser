/**
 * @author       Benjamin D. Richards <benjamindrichards@gmail.com>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var Earcut = require('../../../geom/polygon/Earcut');
var Class = require('../../../utils/Class');
var RenderNode = require('./RenderNode');

/**
 * @classdesc
 * A RenderNode which fills a closed path with solid color.
 *
 * It works by taking the array of path data and passing it through
 * Earcut, which triangulates the polygon into a list of triangles.
 * Each triangle is then submitted to the batch for rendering.
 * The first and last points in the path are always preserved; interior
 * points may be skipped based on the `detail` threshold.
 *
 * Earcut is the slow part of this. If `run` is given an object to keep the
 * triangles in, Earcut only runs again when the points of the path change,
 * or when the path is drawn at more than twice the size it was cut up for.
 *
 * @class FillPath
 * @memberof Phaser.Renderer.WebGL.RenderNodes
 * @constructor
 * @since 4.0.0
 * @extends Phaser.Renderer.WebGL.RenderNodes.RenderNode
 * @param {Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager} manager - The manager that owns this RenderNode.
 */
//  Blends the tints of four corners, for a point between them.
//  `u` runs from 0 at the left to 1 at the right, and `v` from 0 at the top
//  to 1 at the bottom. A tint is four bytes, and each is blended on its own.
var BlendTints = function (tintTL, tintTR, tintBL, tintBR, u, v)
{
    var result = 0;

    for (var shift = 0; shift < 32; shift += 8)
    {
        var top = ((tintTL >>> shift) & 0xff) * (1 - u) + ((tintTR >>> shift) & 0xff) * u;
        var bottom = ((tintBL >>> shift) & 0xff) * (1 - u) + ((tintBR >>> shift) & 0xff) * u;

        result |= (Math.round(top + (bottom - top) * v) & 0xff) << shift;
    }

    return result >>> 0;
};

var FillPath = new Class({
    Extends: RenderNode,

    initialize: function FillPath (manager)
    {
        RenderNode.call(this, 'FillPath', manager);

        /**
         * The points of the path being filled, after they have been
         * transformed. This is used again for every path which has a
         * cache, so it is as long as the longest of them, and may hold
         * values from another path after the end of this one.
         * The triangles never refer to those.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.FillPath#_vertices
         * @type {number[]}
         * @private
         * @since 4.3.0
         */
        this._vertices = [];

        /**
         * The color of each point of the path being filled, when they are
         * all the same. It is used again for every path, as `_vertices` is.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.FillPath#_colors
         * @type {number[]}
         * @private
         * @since 4.3.0
         */
        this._colors = [];

        /**
         * Where each point of the path being filled is in the gradient it
         * is filled with. It is used again for every path, as `_vertices` is.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.FillPath#_coords
         * @type {number[]}
         * @private
         * @since 4.3.0
         */
        this._coords = [];
    },

    /**
     * Render the path using Earcut.
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.FillPath#run
     * @since 4.0.0
     * @param {Phaser.Renderer.WebGL.DrawingContext} drawingContext - The context currently in use.
     * @param {Phaser.GameObjects.Components.TransformMatrix} currentMatrix - The current transform matrix.
     * @param {Phaser.Renderer.WebGL.RenderNodes.BatchHandlerTriFlat} submitterNode - The Submitter node to use.
     * @param {Phaser.Types.GameObjects.Graphics.WidePoint[]} path - The points that define the line segments.
     * @param {number} tintTL - The top-left tint color.
     * @param {number} tintTR - The top-right tint color.
     * @param {number} tintBL - The bottom-left tint color.
     * @param {number} detail - The level of detail to use when filling the path, in pixels. Any interior point whose x and y distances from the previous accepted point are both within this threshold is skipped. The first and last points are always kept. A value of 0 disables simplification and keeps all points.
     * @param {boolean} lighting - Whether to apply lighting effects to the path.
     * @param {number} [tintBR] - The bottom-right tint color. When this is given, the four tints are those of the corners of the bounds of the path, and blend smoothly across the whole of it. When it is left out, the first three tints are given to the corners of each triangle in turn.
     * @param {object} [cache] - An object to keep the triangles of this path in, so they can be used again the next time it is filled. Give the same object every time the same path is filled, and a different one for every other path. It can start out empty. This node checks every point of the path against the ones the triangles were made from, so nothing needs to be done to the object when the path changes. When this is left out, the triangles are worked out every time. See `runCached` for how the `detail` threshold is applied when this is given. Added in 4.3.0.
     * @param {number[]} [gradient] - A gradient to fill the path with, in place of the tints, as the eight values which `BatchHandlerShape.batchShape` takes. The Submitter must have a `batchGradient` method, as `BatchHandlerShape` does. The gradient is multiplied by `tintTL`, which should be white with the alpha of the Game Object. Added in 4.3.0.
     */
    run: function (drawingContext, currentMatrix, submitterNode, path, tintTL, tintTR, tintBL, detail, lighting, tintBR, cache, gradient)
    {
        this.onRunBegin(drawingContext);

        if (detail === undefined) { detail = 0; }

        if (cache || gradient)
        {
            this.runCached(drawingContext, currentMatrix, submitterNode, path, tintTL, tintTR, tintBL, detail, lighting, tintBR, cache || {}, gradient);

            this.onRunEnd(drawingContext);

            return;
        }

        var length = path.length;
        var index, pathIndex, point, polygonIndexArray, x, y;

        var polygonCacheIndex = 0;
        var indexedTrianglesIndex = 0;

        var polygonCache = [];
        var colors = [];
        var colorsIndex = 0;

        var flat = (tintTL === tintTR && tintTL === tintBL && (tintBR === undefined || tintTL === tintBR));

        // A gradient across the bounds of the path needs to know
        // where the bounds are, and where each point is within them.
        var bounded = (!flat && tintBR !== undefined);
        var locals = (bounded) ? [] : null;
        var minX = Infinity;
        var minY = Infinity;
        var maxX = -Infinity;
        var maxY = -Infinity;

        for (pathIndex = 0; pathIndex < length; pathIndex++)
        {
            point = path[pathIndex];

            if (bounded)
            {
                if (point.x < minX) { minX = point.x; }
                if (point.x > maxX) { maxX = point.x; }
                if (point.y < minY) { minY = point.y; }
                if (point.y > maxY) { maxY = point.y; }
            }

            // Transform the point.
            x = currentMatrix.getX(point.x, point.y);
            y = currentMatrix.getY(point.x, point.y);

            if (
                pathIndex > 0 &&
                pathIndex < length - 1 &&
                Math.abs(x - polygonCache[polygonCacheIndex - 2]) <= detail &&
                Math.abs(y - polygonCache[polygonCacheIndex - 1]) <= detail
            )
            {
                // Skip this point if it's too close to the previous point
                // and is not the first or last point in the path.
                continue;
            }

            if (bounded)
            {
                locals[polygonCacheIndex] = point.x;
                locals[polygonCacheIndex + 1] = point.y;
            }

            polygonCache[polygonCacheIndex++] = x;
            polygonCache[polygonCacheIndex++] = y;
        }

        polygonIndexArray = Earcut(polygonCache);

        if (bounded)
        {
            // Each point takes the color of where it is in the bounds,
            // so the triangles can share them.

            var boundsWidth = maxX - minX;
            var boundsHeight = maxY - minY;

            for (index = 0; index < polygonCache.length; index += 2)
            {
                colors[colorsIndex++] = BlendTints(
                    tintTL, tintTR, tintBL, tintBR,
                    (boundsWidth > 0) ? (locals[index] - minX) / boundsWidth : 0,
                    (boundsHeight > 0) ? (locals[index + 1] - minY) / boundsHeight : 0
                );
            }

            submitterNode.batch(drawingContext, polygonIndexArray, polygonCache, colors, lighting);
        }
        else if (flat)
        {
            // If the tint colors are all the same,
            // then we can share vertices between the triangles.

            var polygonCacheLength = polygonCache.length;

            for (index = 0; index < polygonCacheLength; index += 2)
            {
                colors[colorsIndex++] = tintTL;
            }

            submitterNode.batch(drawingContext, polygonIndexArray, polygonCache, colors, lighting);
        }
        else
        {
            // If the tint colors are different,
            // then we need to create a new vertex for each triangle.

            var indexLength = polygonIndexArray.length;

            var indexedTriangles = Array(indexLength);
            var vertices = Array(indexLength * 2);
            var verticesIndex = 0;

            for (index = 0; index < indexLength; index += 3)
            {
                // Vertex A
                var p = polygonIndexArray[index] * 2;
                x = polygonCache[p + 0];
                y = polygonCache[p + 1];

                vertices[verticesIndex++] = x;
                vertices[verticesIndex++] = y;

                // Vertex B
                p = polygonIndexArray[index + 1] * 2;
                x = polygonCache[p + 0];
                y = polygonCache[p + 1];

                vertices[verticesIndex++] = x;
                vertices[verticesIndex++] = y;

                // Vertex C
                p = polygonIndexArray[index + 2] * 2;
                x = polygonCache[p + 0];
                y = polygonCache[p + 1];

                vertices[verticesIndex++] = x;
                vertices[verticesIndex++] = y;

                colors[colorsIndex++] = tintTL;
                colors[colorsIndex++] = tintTR;
                colors[colorsIndex++] = tintBL;

                // Add new indices for the triangle.
                indexedTriangles[indexedTrianglesIndex++] = index + 0;
                indexedTriangles[indexedTrianglesIndex++] = index + 1;
                indexedTriangles[indexedTrianglesIndex++] = index + 2;
            }

            submitterNode.batch(drawingContext, indexedTriangles, vertices, colors, lighting);
        }

        this.onRunEnd(drawingContext);
    },

    /**
     * Fills a path, and keeps its triangles in the cache it is given.
     * `run` calls this when it is given a cache. The path is drawn the same
     * as it is without one, apart from which points the `detail` threshold
     * skips.
     *
     * The triangles are made from the points of the path as they are given,
     * before they are transformed, so they stay the same while the path is
     * moved, turned or scaled. They are made again when any point of the
     * path is different, when there are more or fewer of them, or when the
     * `detail` threshold changes.
     *
     * Without a cache, the `detail` threshold skips the points which are
     * close together on screen, so it skips different ones as a path turns
     * or grows. Here, the points are chosen once, at the size the path is
     * when its triangles are made. A point is skipped if it is within the
     * threshold of the last one which was kept, at that size. The same
     * points are used for as long as the path is that size or smaller,
     * whichever way it is turned.
     *
     * When the path is drawn larger than that, the points are chosen again
     * with room to grow: for twice the size it is now, so they are the ones
     * which are more than half the threshold apart. Those are used until it
     * is larger still. So a path which doesn't change is cut up once more
     * each time it doubles in size, and never loses more detail than it
     * does without a cache.
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.FillPath#runCached
     * @since 4.3.0
     * @param {Phaser.Renderer.WebGL.DrawingContext} drawingContext - The context currently in use.
     * @param {Phaser.GameObjects.Components.TransformMatrix} currentMatrix - The current transform matrix.
     * @param {Phaser.Renderer.WebGL.RenderNodes.BatchHandlerTriFlat} submitterNode - The Submitter node to use.
     * @param {Phaser.Types.GameObjects.Graphics.WidePoint[]} path - The points that define the line segments.
     * @param {number} tintTL - The top-left tint color.
     * @param {number} tintTR - The top-right tint color.
     * @param {number} tintBL - The bottom-left tint color.
     * @param {number} detail - The level of detail to use when filling the path, in pixels. A value of 0 keeps all points.
     * @param {boolean} lighting - Whether to apply lighting effects to the path.
     * @param {number} tintBR - The bottom-right tint color, or `undefined`. See `run`.
     * @param {object} cache - The object to keep the triangles of this path in. See `run`.
     * @param {number[]} [gradient] - A gradient to fill the path with, in place of the tints. See `run`.
     */
    runCached: function (drawingContext, currentMatrix, submitterNode, path, tintTL, tintTR, tintBL, detail, lighting, tintBR, cache, gradient)
    {
        var length = path.length;
        var index, point, x, y;

        // How much larger the transform makes the path.
        var originX = currentMatrix.getX(0, 0);
        var originY = currentMatrix.getY(0, 0);
        var acrossX = currentMatrix.getX(1, 0) - originX;
        var acrossY = currentMatrix.getY(1, 0) - originY;
        var downX = currentMatrix.getX(0, 1) - originX;
        var downY = currentMatrix.getY(0, 1) - originY;
        var scale = Math.sqrt(Math.max(acrossX * acrossX + acrossY * acrossY, downX * downX + downY * downY));

        // Every point the path was given, and the ones which were kept.
        var source = cache.source;
        var points = cache.points;

        if (!source)
        {
            source = [];
            points = [];

            cache.source = source;
            cache.points = points;
            cache.indexes = null;
            cache.colors = null;
            cache.tints = [ 0, 0, 0, 0 ];
        }

        var same = (
            cache.indexes !== null &&
            cache.detail === detail &&
            source.length === length * 2
        );

        for (index = 0; same && index < length; index++)
        {
            point = path[index];

            same = (source[index * 2] === point.x && source[index * 2 + 1] === point.y);
        }

        var count = 0;

        // The points which were kept are good for any size up to the one
        // they were chosen for. The hundredth is so that a path which is
        // only turning isn't seen to grow, when the sums don't come out even.
        if (!same || (detail > 0 && scale > cache.scale * 1.01))
        {
            // A path which is the same as it was, but larger, is growing,
            // so its points are chosen for twice the size it is now.
            var chosenScale = (same) ? scale * 2 : scale;

            // A point is skipped if it is this close to the last one kept.
            // This is in the units of the path, not in pixels.
            var limit = 0;

            if (detail > 0)
            {
                limit = (chosenScale > 0) ? detail / chosenScale : Infinity;
            }

            var minX = Infinity;
            var minY = Infinity;
            var maxX = -Infinity;
            var maxY = -Infinity;

            source.length = length * 2;

            for (index = 0; index < length; index++)
            {
                point = path[index];

                x = point.x;
                y = point.y;

                source[index * 2] = x;
                source[index * 2 + 1] = y;

                if (x < minX) { minX = x; }
                if (x > maxX) { maxX = x; }
                if (y < minY) { minY = y; }
                if (y > maxY) { maxY = y; }

                if (
                    index > 0 &&
                    index < length - 1 &&
                    Math.abs(x - points[count - 2]) <= limit &&
                    Math.abs(y - points[count - 1]) <= limit
                )
                {
                    continue;
                }

                points[count++] = x;
                points[count++] = y;
            }

            points.length = count;

            cache.indexes = Earcut(points);
            cache.colors = null;
            cache.detail = detail;
            cache.scale = chosenScale;
            cache.minX = minX;
            cache.minY = minY;
            cache.width = maxX - minX;
            cache.height = maxY - minY;
        }

        var indexes = cache.indexes;
        var vertices = this._vertices;

        count = points.length;

        for (index = 0; index < count; index += 2)
        {
            x = points[index];
            y = points[index + 1];

            vertices[index] = currentMatrix.getX(x, y);
            vertices[index + 1] = currentMatrix.getY(x, y);
        }

        if (gradient)
        {
            // Each point is given where it is in the gradient, which is
            // worked out from where it is in the path, not on screen.
            var coords = this._coords;

            for (index = 0; index < count; index += 2)
            {
                x = points[index];
                y = points[index + 1];

                coords[index] = gradient[0] * x + gradient[2] * y + gradient[4];
                coords[index + 1] = gradient[1] * x + gradient[3] * y + gradient[5];
            }

            submitterNode.batchGradient(drawingContext, indexes, vertices, coords, gradient[6], gradient[7], tintTL, lighting);

            return;
        }

        var colors;
        var colorsIndex = 0;

        if (tintTL === tintTR && tintTL === tintBL && (tintBR === undefined || tintTL === tintBR))
        {
            // The tint colors are all the same.
            colors = this._colors;

            for (index = 0; index < count; index += 2)
            {
                colors[colorsIndex++] = tintTL;
            }
        }
        else if (tintBR !== undefined)
        {
            // Each point takes the color of where it is in the bounds.
            // The colors are kept for as long as the tints stay the same.
            var tints = cache.tints;

            colors = cache.colors;

            if (!colors || tints[0] !== tintTL || tints[1] !== tintTR || tints[2] !== tintBL || tints[3] !== tintBR)
            {
                var boundsX = cache.minX;
                var boundsY = cache.minY;
                var boundsWidth = cache.width;
                var boundsHeight = cache.height;

                colors = colors || [];

                colors.length = count / 2;

                for (index = 0; index < count; index += 2)
                {
                    colors[colorsIndex++] = BlendTints(
                        tintTL, tintTR, tintBL, tintBR,
                        (boundsWidth > 0) ? (points[index] - boundsX) / boundsWidth : 0,
                        (boundsHeight > 0) ? (points[index + 1] - boundsY) / boundsHeight : 0
                    );
                }

                tints[0] = tintTL;
                tints[1] = tintTR;
                tints[2] = tintBL;
                tints[3] = tintBR;

                cache.colors = colors;
            }
        }
        else
        {
            // The three tints are given to the corners of each triangle
            // in turn, so each triangle needs vertices of its own.
            var indexLength = indexes.length;
            var triangles = Array(indexLength);
            var triangleVertices = Array(indexLength * 2);

            colors = Array(indexLength);

            for (index = 0; index < indexLength; index++)
            {
                var p = indexes[index] * 2;

                triangleVertices[index * 2] = vertices[p];
                triangleVertices[index * 2 + 1] = vertices[p + 1];

                triangles[index] = index;
            }

            for (index = 0; index < indexLength; index += 3)
            {
                colors[index] = tintTL;
                colors[index + 1] = tintTR;
                colors[index + 2] = tintBL;
            }

            indexes = triangles;
            vertices = triangleVertices;
        }

        submitterNode.batch(drawingContext, indexes, vertices, colors, lighting);
    }
});

module.exports = FillPath;

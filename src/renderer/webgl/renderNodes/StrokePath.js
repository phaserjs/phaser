/**
 * @author       Benjamin D. Richards <benjamindrichards@gmail.com>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var Class = require('../../../utils/Class');
var RenderNode = require('./RenderNode');

/**
 * @classdesc
 * A RenderNode which renders a stroke path as a series of connected line
 * segments, optionally closing the path by connecting the last segment back
 * to the first. It is used by the WebGL renderer to draw stroked shapes, such
 * as those created by the Graphics Game Object.
 *
 * When the Submitter node is a `BatchHandlerShape`, which it is unless the
 * `render.sdfShapes` game config setting is off, each segment is a quad, and
 * the fragment shader draws the line and the joins at its ends. The joins
 * come to a point, as they do in the Canvas Renderer, unless the point would
 * be longer than the miter limit allows. No pixel is drawn by two
 * segments, so a path which you can see through doesn't overlap itself where
 * its segments join.
 *
 * Otherwise, and for a path whose points have different widths, each segment
 * is rendered as a quad (two triangles), and adjacent segments are joined
 * with an additional connecting quad when the stroke width exceeds two pixels.
 *
 * A level-of-detail mechanism allows intermediate points that are too close
 * together in screen space to be skipped, reducing overdraw on dense paths.
 *
 * @class StrokePath
 * @memberof Phaser.Renderer.WebGL.RenderNodes
 * @constructor
 * @since 4.0.0
 * @extends Phaser.Renderer.WebGL.RenderNodes.RenderNode
 * @param {Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager} manager - The manager that owns this RenderNode.
 */
var StrokePath = new Class({
    Extends: RenderNode,

    initialize: function StrokePath (manager)
    {
        RenderNode.call(this, 'StrokePath', manager);

        /**
         * The RenderNode that generates a line segment.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.StrokePath#drawLineNode
         * @type {Phaser.Renderer.WebGL.RenderNodes.DrawLine}
         * @since 4.0.0
         */
        this.drawLineNode = this.manager.getNode('DrawLine');

        /**
         * The vertices of the path being drawn.
         * This is used again for every path, so it is only as long as
         * the longest path drawn so far, and may hold values from another path
         * after the end of this one. The indices never refer to those.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.StrokePath#_vertices
         * @type {number[]}
         * @private
         * @since 4.3.0
         */
        this._vertices = [];

        /**
         * The colors of the vertices of the path being drawn.
         * This is used again for every path, in the same way as `_vertices`.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.StrokePath#_colors
         * @type {number[]}
         * @private
         * @since 4.3.0
         */
        this._colors = [];

        /**
         * The lists of indices which have been created for paths so far.
         * The indices of a path depend only on how many line segments it has,
         * and how they are connected, so paths of the same length share a list.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.StrokePath#_indices
         * @type {Array.<number[]>}
         * @private
         * @since 4.3.0
         */
        this._indices = [];

        /**
         * The longest path, in line segments, whose indices are kept in `_indices`.
         * The indices of a longer path are created each time it is drawn.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.StrokePath#_maxSharedSegments
         * @type {number}
         * @private
         * @since 4.3.0
         * @default 128
         */
        this._maxSharedSegments = 128;

        /**
         * How long the point of a join may be, before it is cut off, when
         * the `run` method isn't given a miter limit.
         *
         * Graphics and Shape Game Objects always give `run` their own. To
         * change their joins, set the `defaultMiterLimit` property of a
         * Graphics object, or the `miterLimit` property of a Shape.
         *
         * Where two segments meet, their outside edges carry on until they
         * meet too, which makes a point. The sharper the turn, the longer the
         * point. When it would reach further from the join than this many
         * times half the width of the line, the join is cut off instead,
         * straight across from one edge to the other.
         *
         * The default of 10 is what the Canvas Renderer uses, and cuts off
         * a join which turns back on itself at less than about 11 degrees.
         * A value of 1 cuts off every join. A value of 0 makes every join
         * round.
         *
         * This is only used when the Submitter node is a `BatchHandlerShape`.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.StrokePath#miterLimit
         * @type {number}
         * @since 4.3.0
         * @default 10
         */
        this.miterLimit = 10;

        /**
         * The points of the path being drawn, as pairs of x and y values,
         * once those which are too close together have been left out.
         * This is used again for every path, in the same way as `_vertices`.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.StrokePath#_points
         * @type {number[]}
         * @private
         * @since 4.3.0
         */
        this._points = [];

        /**
         * Where each vertex of the path being drawn is in the gradient it
         * is drawn with, as two values for each vertex. This is used again
         * for every path, in the same way as `_vertices`.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.StrokePath#_coords
         * @type {number[]}
         * @private
         * @since 4.3.0
         */
        this._coords = [];
    },

    /**
     * Draws the path with the `batchStroke` method of a `BatchHandlerShape`,
     * if it can be. Every point must have the same width, and a path which
     * is closed must end where it started.
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.StrokePath#runShape
     * @private
     * @since 4.3.0
     * @param {Phaser.Renderer.WebGL.DrawingContext} drawingContext - The context currently in use.
     * @param {Phaser.Renderer.WebGL.RenderNodes.BatchHandlerShape} submitterNode - The Submitter node to use.
     * @param {Phaser.Types.GameObjects.Graphics.WidePoint[]} path - The points that define the line segments.
     * @param {boolean} open - Is the path open?
     * @param {Phaser.GameObjects.Components.TransformMatrix} currentMatrix - The current transform matrix.
     * @param {number} tintTL - The top-left tint color.
     * @param {number} tintTR - The top-right tint color.
     * @param {number} tintBL - The bottom-left tint color.
     * @param {number} tintBR - The bottom-right tint color.
     * @param {number} detail - The minimum distance, in screen-space pixels, between consecutive path points.
     * @param {boolean} lighting - Whether to apply lighting effects to the stroke.
     * @param {boolean} hardEdges - Give the stroke a hard edge?
     * @param {number} miterLimit - How long the point of a join may be, before it is cut off.
     * @param {number[]} [gradient] - A gradient to draw the path with, in place of the tints.
     * @return {boolean} `true` if the path was drawn, or `false` if it must be drawn with triangles.
     */
    runShape: function (drawingContext, submitterNode, path, open, currentMatrix, tintTL, tintTR, tintBL, tintBR, detail, lighting, hardEdges, miterLimit, gradient)
    {
        var length = path.length;

        if (length < 2)
        {
            return true;
        }

        var width = path[0].width;
        var i;

        for (i = 1; i < length; i++)
        {
            if (path[i].width !== width)
            {
                return false;
            }
        }

        if (!open && (path[0].x !== path[length - 1].x || path[0].y !== path[length - 1].y))
        {
            return false;
        }

        var points = this._points;
        var count = 0;
        var detailSquared = detail * detail;
        var tooShort = width * width * 0.000001;
        var x = 0;
        var y = 0;
        var dx, dy;

        for (i = 0; i < length; i++)
        {
            var point = path[i];

            if (count > 0)
            {
                dx = point.x - x;
                dy = point.y - y;

                if (dx * dx + dy * dy <= tooShort)
                {
                    // A line with no length has no direction, and one which
                    // is a tiny part of its own width can't be seen, but
                    // would still turn the joins at its ends. Shapes have
                    // these where two points should be in the same place,
                    // and the sums which made them didn't quite agree.
                    continue;
                }

                if (detailSquared && i < length - 1)
                {
                    var tdx = currentMatrix.getX(dx, dy) - currentMatrix.tx;
                    var tdy = currentMatrix.getY(dx, dy) - currentMatrix.ty;

                    if (tdx * tdx + tdy * tdy <= detailSquared)
                    {
                        // Skip this point if it's too close to the last one
                        // drawn, and is not the last point in the path.
                        continue;
                    }
                }
            }

            x = point.x;
            y = point.y;

            points[count * 2] = x;
            points[count * 2 + 1] = y;

            count++;
        }

        if (!open)
        {
            // The path ends where it started, and the line which
            // closes it is drawn back to the first point.
            while (count > 1)
            {
                dx = points[count * 2 - 2] - points[0];
                dy = points[count * 2 - 1] - points[1];

                if (dx * dx + dy * dy > tooShort)
                {
                    break;
                }

                count--;
            }
        }

        submitterNode.batchStroke(
            drawingContext,
            currentMatrix,
            points,
            count,
            !open,
            width / 2,
            miterLimit,
            tintTL, tintTR, tintBL, tintBR,
            lighting,
            hardEdges,
            gradient
        );

        return true;
    },

    /**
     * Returns the indices of the triangles of a path with the given number of
     * line segments. Each segment is a quad, made of two triangles. If the
     * segments are connected, another quad joins each segment to the one before it.
     *
     * The list is kept and returned again for paths of up to 128 segments,
     * so it must not be modified.
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.StrokePath#getIndices
     * @private
     * @since 4.3.0
     * @param {number} segments - The number of line segments in the path.
     * @param {boolean} connect - Whether each segment is joined to the previous one by a quad.
     * @param {boolean} connectLoop - Whether the last segment is also joined to the first. Only used if `connect` is `true`.
     * @return {number[]} The indices of the triangles.
     */
    getIndices: function (segments, connect, connectLoop)
    {
        connectLoop = connect && connectLoop;

        var shared = (segments <= this._maxSharedSegments);
        var key = segments * 4 + (connect ? 1 : 0) + (connectLoop ? 2 : 0);
        var indices;

        if (shared)
        {
            indices = this._indices[key];

            if (indices)
            {
                return indices;
            }
        }

        indices = [];

        var indexOffset = 0;

        for (var i = 0; i < segments; i++)
        {
            // Each segment has 4 vertices.
            var vertexCount = (i + 1) * 4;

            // Draw two triangles.
            // The vertices are in the order: TL, BL, BR, TR
            indices[indexOffset++] = vertexCount - 4;
            indices[indexOffset++] = vertexCount - 3;
            indices[indexOffset++] = vertexCount - 2;
            indices[indexOffset++] = vertexCount - 2;
            indices[indexOffset++] = vertexCount - 1;
            indices[indexOffset++] = vertexCount - 4;

            if (connect && i > 0)
            {
                // Draw a quad connecting to the previous line segment.
                // The vertices are in the order:
                // - TL
                // - BL
                // - Previous BR
                // - Previous TR
                indices[indexOffset++] = vertexCount - 4;
                indices[indexOffset++] = vertexCount - 3;
                indices[indexOffset++] = vertexCount - 6;
                indices[indexOffset++] = vertexCount - 6;
                indices[indexOffset++] = vertexCount - 5;
                indices[indexOffset++] = vertexCount - 4;

                if (connectLoop && i === segments - 1)
                {
                    // Connect the last line segment to the first.
                    // The vertices are in the order:
                    // - BR
                    // - TR
                    // - First TL
                    // - First BL
                    indices[indexOffset++] = vertexCount - 2;
                    indices[indexOffset++] = vertexCount - 1;
                    indices[indexOffset++] = 0;
                    indices[indexOffset++] = 0;
                    indices[indexOffset++] = 1;
                    indices[indexOffset++] = vertexCount - 2;
                }
            }
        }

        if (shared)
        {
            this._indices[key] = indices;
        }

        return indices;
    },

    /**
     * Render a stroke path consisting of several line segments.
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.StrokePath#run
     * @since 4.0.0
     * @param {Phaser.Renderer.WebGL.DrawingContext} drawingContext - The context currently in use.
     * @param {Phaser.Renderer.WebGL.RenderNodes.BatchHandlerTriFlat} submitterNode - The Submitter node to use.
     * @param {Phaser.Types.GameObjects.Graphics.WidePoint[]} path - The points that define the line segments.
     * @param {number} lineWidth - The width of the stroke.
     * @param {boolean} open - If `true`, the path is open and the last segment will not be connected back to the first. If `false`, the path is closed and a connecting quad is drawn between the last and first segments.
     * @param {Phaser.GameObjects.Components.TransformMatrix} currentMatrix - The current transform matrix.
     * @param {number} tintTL - The top-left tint color. When the Submitter node is a `BatchHandlerShape`, the four tints are those of the corners of the bounds of the path, and blend smoothly across the whole of it. Otherwise they are those of the corners of each segment.
     * @param {number} tintTR - The top-right tint color.
     * @param {number} tintBL - The bottom-left tint color.
     * @param {number} tintBR - The bottom-right tint color.
     * @param {number} detail - The minimum distance, in screen-space pixels, between consecutive path points. Any intermediate point closer than this distance to the current point is skipped, reducing overdraw on dense paths. The final point of each segment is always preserved. Set to `0` to disable LOD and render every point.
     * @param {boolean} lighting - Whether to apply lighting effects to the stroke.
     * @param {boolean} [hardEdges=false] - Give the stroke a hard edge, rather than smoothing it across one pixel? Only used when the Submitter node is a `BatchHandlerShape`.
     * @param {number} [miterLimit] - How long the point of a join may be, before it is cut off. 10 gives joins a point, 1 cuts every join off, and 0 makes every join round. The default is the `miterLimit` property of this node. Only used when the Submitter node is a `BatchHandlerShape`.
     * @param {number[]} [gradient] - A gradient to draw the path with, in place of the tints, as the eight values which `BatchHandlerShape.batchShape` takes. Its row must have come from the `getGradientRow` method of the Submitter node, if it has one, or of the `BatchHandlerShape` node if not, because that is the node which draws it. The gradient is multiplied by `tintTL`, which should be white with the alpha of the Game Object. Added in 4.3.0.
     */
    run: function (drawingContext, submitterNode, path, lineWidth, open, currentMatrix, tintTL, tintTR, tintBL, tintBR, detail, lighting, hardEdges, miterLimit, gradient)
    {
        this.onRunBegin(drawingContext);

        if (miterLimit === undefined) { miterLimit = this.miterLimit; }

        if (submitterNode.sdf && this.runShape(drawingContext, submitterNode, path, open, currentMatrix, tintTL, tintTR, tintBL, tintBR, detail, lighting, hardEdges, miterLimit, gradient))
        {
            this.onRunEnd(drawingContext);

            return;
        }

        var drawLineNode = this.drawLineNode;

        var pathLength = path.length - 1;

        var point, nextPoint;

        // Determine connectivity of index array.
        var connect = false;
        var connectLoop = false;

        if (lineWidth > 2 && pathLength > 1)
        {
            // Lines will be connected by a secondary quad.
            connect = true;
            if (!open)
            {
                // The last line will be connected to the first line.
                connectLoop = true;
            }
        }

        // The vertices and colors are written to lists which are used
        // again for every path, so that they don't become garbage.
        var vertices = this._vertices;
        var vertexOffset = 0;

        var colors = this._colors;
        var colorOffset = 0;

        var segments = 0;

        var dx, dy, tdx, tdy;
        var detailSquared = detail * detail;

        var last, iterate;

        for (var i = 0; i < pathLength; i += iterate)
        {
            last = i === pathLength - 1;
            iterate = 1;

            point = path[i];
            nextPoint = path[i + iterate];

            if (detailSquared && !last)
            {
                dx = nextPoint.x - point.x;
                dy = nextPoint.y - point.y;
                tdx = currentMatrix.getX(dx, dy) - currentMatrix.tx;
                tdy = currentMatrix.getY(dx, dy) - currentMatrix.ty;
                while (
                    i + iterate < pathLength - 1 &&
                    tdx * tdx + tdy * tdy <= detailSquared
                )
                {
                    // Skip the next point if it's too close to the current point.
                    iterate++;
                    nextPoint = path[i + iterate];
                    dx = nextPoint.x - point.x;
                    dy = nextPoint.y - point.y;
                    tdx = currentMatrix.getX(dx, dy) - currentMatrix.tx;
                    tdy = currentMatrix.getY(dx, dy) - currentMatrix.ty;
                }
            }

            // Compute and add the vertices for the line segment.
            // A gradient needs to know where they are before the matrix,
            // so they are left there for now.
            drawLineNode.run(
                drawingContext,
                (gradient) ? null : currentMatrix,
                point.x,
                point.y,
                nextPoint.x,
                nextPoint.y,
                point.width / 2,
                nextPoint.width / 2,
                vertices,
                vertexOffset
            );

            // The previous operation added 4 vertices.
            vertexOffset += 8;

            colors[colorOffset++] = tintTL;
            colors[colorOffset++] = tintBL;
            colors[colorOffset++] = tintBR;
            colors[colorOffset++] = tintTR;

            segments++;
        }

        // The last segment drawn always ends at the last point of the path,
        // so the indices depend only on the number of segments.
        var indices = this.getIndices(segments, connect, connectLoop);

        if (gradient)
        {
            // Each vertex is given where it is in the gradient,
            // and is then taken to the screen.
            var coords = this._coords;

            for (i = 0; i < vertexOffset; i += 2)
            {
                var x = vertices[i];
                var y = vertices[i + 1];

                coords[i] = gradient[0] * x + gradient[2] * y + gradient[4];
                coords[i + 1] = gradient[1] * x + gradient[3] * y + gradient[5];
                vertices[i] = currentMatrix.getX(x, y);
                vertices[i + 1] = currentMatrix.getY(x, y);
            }

            // The Submitter draws the gradient if it can. If not,
            // it is drawn by the node which draws shapes.
            var gradientNode = (submitterNode.batchGradient) ? submitterNode : this.manager.getNode('BatchHandlerShape');

            gradientNode.batchGradient(drawingContext, indices, vertices, coords, gradient[6], gradient[7], tintTL, lighting);
        }
        else
        {
            submitterNode.batch(drawingContext, indices, vertices, colors, lighting);
        }

        this.onRunEnd(drawingContext);
    }
});

module.exports = StrokePath;

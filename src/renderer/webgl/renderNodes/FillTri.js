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
 * A RenderNode which renders a single filled triangle with per-vertex tint colors.
 * It is used internally by Phaser to draw flat-colored triangles, such as those
 * produced by the Graphics Game Object when filling shapes. Each of the three
 * vertices can carry an independent packed ARGB tint color, allowing smooth color
 * gradients across the triangle face. An optional transform matrix can be supplied
 * to position the triangle within the world before it is submitted to the GPU batch.
 *
 * @class FillTri
 * @memberof Phaser.Renderer.WebGL.RenderNodes
 * @constructor
 * @since 4.0.0
 * @extends Phaser.Renderer.WebGL.RenderNodes.RenderNode
 * @param {Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager} manager - The manager that owns this RenderNode.
 */
var FillTri = new Class({
    Extends: RenderNode,

    initialize: function FillTri (manager)
    {
        RenderNode.call(this, 'FillTri', manager);

        /**
         * Vertex indices for the triangle.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.FillTri#_indexedTriangles
         * @type {number[]}
         * @private
         * @since 4.0.0
         * @default [0, 1, 2]
         * @readonly
         */
        this._indexedTriangles = [
            0, 1, 2
        ];

        /**
         * The vertices of the triangle being drawn.
         * This is used again for every triangle.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.FillTri#_vertices
         * @type {number[]}
         * @private
         * @since 4.3.0
         */
        this._vertices = [ 0, 0, 0, 0, 0, 0 ];

        /**
         * The tint colors of the triangle being drawn.
         * This is used again for every triangle.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.FillTri#_colors
         * @type {number[]}
         * @private
         * @since 4.3.0
         */
        this._colors = [ 0, 0, 0 ];
    },

    /**
     * Batches a filled triangle for rendering in the current drawing context.
     * The three vertices are optionally transformed by `currentMatrix` before
     * being passed to `submitterNode`, which writes them into the GPU vertex
     * batch. Per-vertex tint colors allow the triangle to display a smooth color
     * gradient across its surface.
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.FillTri#run
     * @since 4.0.0
     * @param {Phaser.Renderer.WebGL.DrawingContext} drawingContext - The context currently in use.
     * @param {?Phaser.GameObjects.Components.TransformMatrix} currentMatrix - A transform matrix to apply to the vertices. If not defined, the vertices are not transformed.
     * @param {Phaser.Renderer.WebGL.RenderNodes.BatchHandlerTriFlat} submitterNode - The Submitter node to use.
     * @param {number} xA - The x-coordinate of the first vertex.
     * @param {number} yA - The y-coordinate of the first vertex.
     * @param {number} xB - The x-coordinate of the second vertex.
     * @param {number} yB - The y-coordinate of the second vertex.
     * @param {number} xC - The x-coordinate of the third vertex.
     * @param {number} yC - The y-coordinate of the third vertex.
     * @param {number} tintA - The tint color of the first vertex, as a packed ARGB integer.
     * @param {number} tintB - The tint color of the second vertex, as a packed ARGB integer.
     * @param {number} tintC - The tint color of the third vertex, as a packed ARGB integer.
     * @param {boolean} lighting - Whether to apply lighting effects to the triangle.
     */
    run: function (drawingContext, currentMatrix, submitterNode, xA, yA, xB, yB, xC, yC, tintA, tintB, tintC, lighting)
    {
        this.onRunBegin(drawingContext);

        var vertices = this._vertices;
        var colors = this._colors;

        if (currentMatrix)
        {
            vertices[0] = currentMatrix.getX(xA, yA);
            vertices[1] = currentMatrix.getY(xA, yA);
            vertices[2] = currentMatrix.getX(xB, yB);
            vertices[3] = currentMatrix.getY(xB, yB);
            vertices[4] = currentMatrix.getX(xC, yC);
            vertices[5] = currentMatrix.getY(xC, yC);
        }
        else
        {
            vertices[0] = xA;
            vertices[1] = yA;
            vertices[2] = xB;
            vertices[3] = yB;
            vertices[4] = xC;
            vertices[5] = yC;
        }

        colors[0] = tintA;
        colors[1] = tintB;
        colors[2] = tintC;

        submitterNode.batch(
            drawingContext,
            this._indexedTriangles,
            vertices,
            colors,
            lighting
        );

        this.onRunEnd(drawingContext);
    }
});

module.exports = FillTri;

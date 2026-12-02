/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 */

var Class = require('../../../utils/Class');
var MakeApplyAlphaDiscard = require('../shaders/additionMakers/MakeApplyAlphaDiscard');
var MakeApplyLighting = require('../shaders/additionMakers/MakeApplyLighting');
var MakeDefineLights = require('../shaders/additionMakers/MakeDefineLights');
var MakeFlatNormal = require('../shaders/additionMakers/MakeFlatNormal');
var ShaderSourceFS = require('../shaders/Shape-frag');
var ShaderSourceVS = require('../shaders/Shape-vert');
var BatchHandlerTriFlat = require('./BatchHandlerTriFlat');

/**
 * @classdesc
 * A render node that draws flat-shaded shapes in batches, using the
 * WebGL renderer. It is used to render untextured geometry such as
 * Graphics objects and Shapes.
 *
 * It draws two sorts of thing in the same batch. The first is shapes,
 * submitted via the `batchShape` method. A shape is a rectangle, a rectangle
 * with rounded corners, a circle, an ellipse, a straight line, an arc,
 * a slice of a circle or a circle cut off by a straight line. It is drawn
 * as a single quad, and the fragment shader works out which pixels of the
 * quad are inside the shape, using a signed distance field. So a circle is
 * two triangles whatever its size, its edge is always perfectly round, and
 * it is smoothed, no matter how far the camera zooms in.
 *
 * A shape can be filled or stroked. When it is stroked, the whole stroke is
 * drawn by one quad, so it never overlaps itself.
 *
 * The second is triangles, submitted via the `batch` method, in exactly the
 * same way as `BatchHandlerTriFlat`. A vertex of a shape is five times the
 * size of a vertex of a plain triangle, so triangles only go into this batch
 * if it already has shapes waiting in it, which saves drawing the shapes
 * early. Otherwise they are passed on to `BatchHandlerTriFlat`. So a
 * Graphics object which draws nothing but paths costs what it always has,
 * and one which mixes paths with circles is still drawn in one go.
 *
 * Optionally supports dynamic lighting, in the same way as
 * `BatchHandlerTriFlat`.
 *
 * @class BatchHandlerShape
 * @extends Phaser.Renderer.WebGL.RenderNodes.BatchHandlerTriFlat
 * @memberof Phaser.Renderer.WebGL.RenderNodes
 * @constructor
 * @since 4.3.0
 * @param {Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager} manager - The manager that owns this RenderNode.
 * @param {Phaser.Types.Renderer.WebGL.RenderNodes.BatchHandlerConfig} [config] - The configuration object for this handler.
 */
var BatchHandlerShape = new Class({
    Extends: BatchHandlerTriFlat,

    initialize: function BatchHandlerShape (manager, config)
    {
        BatchHandlerTriFlat.call(this, manager, config);

        var gl = manager.renderer.gl;
        var precision = (gl.getShaderPrecisionFormat) ? gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT) : null;

        /**
         * Can this node draw shapes with `batchShape`?
         *
         * The distance to the edge of a shape is worked out in the
         * fragment shader, and that needs high precision floats there.
         * A few old mobile GPUs don't have them. When this is `false`,
         * the Game Objects which use this node draw their shapes
         * as triangles instead.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.BatchHandlerShape#sdf
         * @type {boolean}
         * @since 4.3.0
         */
        this.sdf = !!(precision && precision.precision > 0);

        /**
         * The node which draws triangles when this node has no shapes waiting.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.BatchHandlerShape#triangleNode
         * @type {Phaser.Renderer.WebGL.RenderNodes.BatchHandlerTriFlat}
         * @since 4.3.0
         */
        this.triangleNode = manager.getNode('BatchHandlerTriFlat');
    },

    defaultConfig: {
        name: 'BatchHandlerShape',
        verticesPerInstance: 3,
        indicesPerInstance: 3,
        topology: 0x0004, // gl.TRIANGLES
        shaderName: 'SHAPE',
        vertexSource: ShaderSourceVS,
        fragmentSource: ShaderSourceFS,
        shaderAdditions: [
            MakeDefineLights(true),
            MakeFlatNormal(true),
            MakeApplyLighting(true),
            MakeApplyAlphaDiscard(true)
        ],
        indexBufferDynamic: true,
        vertexBufferLayout: {
            usage: 'DYNAMIC_DRAW',
            layout: [
                {
                    name: 'inPosition',
                    size: 2
                },
                {
                    name: 'inLocal',
                    size: 4
                },
                {
                    name: 'inShape',
                    size: 4
                },
                {
                    name: 'inRadii',
                    size: 4
                },
                {
                    name: 'inTint',
                    size: 4,
                    type: 'UNSIGNED_BYTE',
                    normalized: true
                }
            ]
        }
    },

    /**
     * Update the uniforms for the current shader program.
     *
     * This method is called automatically when the batch is run.
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.BatchHandlerShape#setupUniforms
     * @since 4.3.0
     * @param {Phaser.Renderer.WebGL.DrawingContext} drawingContext - The current drawing context.
     */
    setupUniforms: function (drawingContext)
    {
        BatchHandlerTriFlat.prototype.setupUniforms.call(this, drawingContext);

        // The edge of a shape is smoothed across one pixel.
        // When the game asked for a canvas which isn't antialiased, which is
        // how triangles get their smooth edges, it is as good as hard.
        // It is also hard when the shape is being written to the stencil
        // buffer, or pixels are being kept or thrown away by their alpha,
        // as both are in a Stencil. A pixel is either in or out there,
        // so the edge is a clean cut, not a line of noise.
        var stencil = drawingContext.state.stencil;
        var keep = 0x1E00; // gl.KEEP
        var writesStencil = !!stencil && stencil.enabled && stencil.writeMask !== 0 &&
            (stencil.op.zpass !== keep || stencil.op.fail !== keep || stencil.op.zfail !== keep);
        var smooth = drawingContext.renderer.config.contextCreation.antialias &&
            drawingContext.alphaStrategy === 'keep' &&
            !writesStencil;

        this.programManager.setUniform('uEdgeSoftness', smooth ? 1 : 0.001);
    },

    /**
     * Add triangles to the batch, if it has shapes waiting in it.
     * Otherwise, they are passed on to `BatchHandlerTriFlat`.
     *
     * The data is composed of vertices and indexed triangles.
     * Each triangle is defined by three indices into the vertices array.
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.BatchHandlerShape#batch
     * @since 4.3.0
     * @param {Phaser.Renderer.WebGL.DrawingContext} currentContext - The current drawing context.
     * @param {number[]} indexes - The index data. Each triangle is defined by three indices into the vertices array, so the length of this should be a multiple of 3.
     * @param {number[]} vertices - The vertices data. Each vertex is defined by an x-coordinate and a y-coordinate.
     * @param {number[]} colors - The color data. Each vertex has a color as a Uint32 value.
     * @param {object|false} lighting - The lighting configuration for the next draw call, or `false` if lighting is disabled.
     */
    batch: function (currentContext, indexes, vertices, colors, lighting)
    {
        if (this.instanceCount === 0)
        {
            // There are no shapes waiting here, so there is nothing to gain
            // from giving these triangles the larger vertex.
            this.triangleNode.batch(currentContext, indexes, vertices, colors, lighting);

            return;
        }

        // Check render options and run the batch if they differ.
        this.updateRenderOptions(lighting, currentContext.alphaStrategy);
        if (this._renderOptionsChanged)
        {
            this.run(currentContext);
            this.updateShaderConfig();
        }

        var instanceCompletion = 0;
        var instancesPerBatch = this.instancesPerBatch;

        // Buffer data
        var stride = this.vertexBufferLayout.layout.stride;
        var verticesPerInstance = this.verticesPerInstance;

        var indexBuffer = this.indexBuffer;
        var indexView16 = indexBuffer.viewU16;
        var indexLength = indexView16.length;
        var indexOffset16 = this.instanceCount * this.indicesPerInstance;

        var vertexBuffer = this.vertexBufferLayout.buffer;
        var vertexViewF32 = vertexBuffer.viewF32;
        var vertexViewU32 = vertexBuffer.viewU32;
        var floatsPerVertex = stride / vertexViewF32.BYTES_PER_ELEMENT;
        var vertexOffset32 = this.vertexCount * floatsPerVertex;

        // Track vertex usage.
        // A vertex is written to the vertex buffer the first time an index
        // refers to it. After that, the triangles share it.
        var passes = this._vertexPasses;
        var slots = this._vertexSlots;
        var passID = ++this._passID;
        var vertexCount = this.vertexCount;
        var instanceCount = this.instanceCount;
        var length = indexes.length;

        for (var i = 0; i < length; i++)
        {
            var index = indexes[i];

            if (passes[index] !== passID)
            {
                var vertexIndex = index * 2;

                // Update the vertex buffer.
                // A triangle is kind 0, which the shader fills all the way
                // across without reading the rest of the vertex,
                // so the rest of it is left as it was.
                vertexViewF32[vertexOffset32] = vertices[vertexIndex];
                vertexViewF32[vertexOffset32 + 1] = vertices[vertexIndex + 1];
                vertexViewF32[vertexOffset32 + 9] = 0;
                vertexViewU32[vertexOffset32 + 14] = colors[index];

                vertexOffset32 += floatsPerVertex;

                // Assign the vertex to the current pass,
                // and record where it was stored.
                passes[index] = passID;
                slots[index] = vertexCount;

                vertexCount++;
            }

            // Update the index buffer.
            // There is always at least one index per vertex,
            // so we can assume that the vertex buffer is large enough.
            indexView16[indexOffset16++] = slots[index];

            // Check whether the instance is complete.
            instanceCompletion++;
            if (instanceCompletion === verticesPerInstance)
            {
                instanceCount++;
                instanceCompletion = 0;

                // Check whether the batch should be rendered immediately.
                // This guarantees that none of the arrays are full above.
                if (
                    // The instance count has been reached.
                    instanceCount === instancesPerBatch ||

                    // Another triangle would exceed the index buffer size.
                    indexOffset16 + verticesPerInstance >= indexLength
                )
                {
                    this.vertexCount = vertexCount;
                    this.instanceCount = instanceCount;

                    this.run(currentContext);

                    // Now the batch is empty.
                    // Vertices written before now can't be shared any more.
                    passID = ++this._passID;
                    vertexCount = 0;
                    instanceCount = 0;
                    indexOffset16 = 0;
                    vertexOffset32 = 0;
                }
            }
        }

        this.vertexCount = vertexCount;
        this.instanceCount = instanceCount;
    },

    /**
     * Add a shape to the batch.
     *
     * The shape is a box, an ellipse or a part of a circle. It is given by
     * its center and half its size, in the space of the `matrix`. A box can
     * have a radius on each corner, so it is also how a circle is drawn
     * (a square, with radii of half its size) and how a straight line is
     * drawn (a long thin box, turned by `axisX` and `axisY` to lie along
     * the line).
     *
     * A part of a circle is given by the circle, and by the arc which is the
     * part of its edge to keep. Kind 3 is the circle inside the wedge which
     * the arc makes with the center: a slice of pie when it is filled, and
     * the arc alone, with square ends, when it is stroked. Kind 4 is the
     * circle on the arc's side of a straight line between the two ends of
     * the arc, and can only be filled. For both, `halfWidth` and `halfHeight`
     * are the radius of the circle. The four radius parameters aren't radii.
     * `radiusTL` and `radiusTR` are the x and y of the direction from the
     * center to the middle of the arc, which must have a length of 1.
     * `radiusBR` and `radiusBL` are the cosine and the sine of half the
     * angle of the arc.
     *
     * The shape is filled if `halfStroke` is zero. Otherwise, a line of
     * twice that width is drawn around its edge, half of it inside the edge
     * and half of it outside.
     *
     * The four tints are those of the corners of the bounds of the shape,
     * so a gradient runs smoothly across the whole of it.
     *
     * The shape is drawn as one quad, a pixel bigger on every side than the
     * shape as it appears on screen, to leave room to smooth its edge.
     *
     * The edge is smoothed across one pixel, unless `hardEdges` is set.
     * Then every pixel is either inside the shape or outside it,
     * which is what a mask with a sharp edge needs.
     *
     * Only call this if the `sdf` property of this node is `true`.
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.BatchHandlerShape#batchShape
     * @since 4.3.0
     * @param {Phaser.Renderer.WebGL.DrawingContext} currentContext - The current drawing context.
     * @param {Phaser.GameObjects.Components.TransformMatrix} matrix - The matrix which takes the shape to the screen.
     * @param {number} kind - The kind of shape. 1 is a box, 2 is an ellipse, 3 is a slice of a circle or an arc, 4 is a circle cut off by a straight line.
     * @param {number} x - The horizontal center of the shape.
     * @param {number} y - The vertical center of the shape.
     * @param {number} halfWidth - Half the width of the shape.
     * @param {number} halfHeight - Half the height of the shape.
     * @param {number} halfStroke - Half the width of the line to stroke the shape with, or 0 to fill it.
     * @param {number} radiusTL - The radius of the top-left corner of a box. An ellipse doesn't use the radii. For a part of a circle, the x of the direction to the middle of its arc.
     * @param {number} radiusTR - The radius of the top-right corner of a box. For a part of a circle, the y of the direction to the middle of its arc.
     * @param {number} radiusBR - The radius of the bottom-right corner of a box. For a part of a circle, the cosine of half the angle of its arc.
     * @param {number} radiusBL - The radius of the bottom-left corner of a box. For a part of a circle, the sine of half the angle of its arc.
     * @param {number} tintTL - The tint of the top-left corner, as a Uint32 value.
     * @param {number} tintTR - The tint of the top-right corner, as a Uint32 value.
     * @param {number} tintBL - The tint of the bottom-left corner, as a Uint32 value.
     * @param {number} tintBR - The tint of the bottom-right corner, as a Uint32 value.
     * @param {object|false} lighting - The lighting configuration for the next draw call, or `false` if lighting is disabled.
     * @param {number} [axisX=1] - The horizontal part of the direction the width of the shape lies along. The direction must have a length of 1.
     * @param {number} [axisY=0] - The vertical part of the direction the width of the shape lies along.
     * @param {boolean} [hardEdges=false] - Give the shape a hard edge, rather than smoothing it across one pixel?
     */
    batchShape: function (currentContext, matrix, kind, x, y, halfWidth, halfHeight, halfStroke, radiusTL, radiusTR, radiusBR, radiusBL, tintTL, tintTR, tintBL, tintBR, lighting, axisX, axisY, hardEdges)
    {
        if (axisX === undefined)
        {
            axisX = 1;
            axisY = 0;
        }

        var m = matrix.matrix;
        var a = m[0];
        var b = m[1];
        var c = m[2];
        var d = m[3];

        // The two axes of the shape, as they lie on the screen.
        var xAxisX = a * axisX + c * axisY;
        var xAxisY = b * axisX + d * axisY;
        var yAxisX = c * axisX - a * axisY;
        var yAxisY = d * axisX - b * axisY;

        // How far one pixel reaches across the shape, measured square on to
        // the edges which face along each axis.
        var area = Math.abs(xAxisX * yAxisY - xAxisY * yAxisX);
        var pixelX = Math.sqrt(yAxisX * yAxisX + yAxisY * yAxisY) / area;
        var pixelY = Math.sqrt(xAxisX * xAxisX + xAxisY * xAxisY) / area;

        // A shape which has been scaled to nothing can't be seen.
        // This also stops a matrix with a bad value in it.
        if (!(area > 0 && pixelX < Infinity && pixelY < Infinity))
        {
            return;
        }

        if (this.instanceCount === 0)
        {
            this.manager.setCurrentBatchNode(this, currentContext);
        }

        // Check render options and run the batch if they differ.
        this.updateRenderOptions(lighting, currentContext.alphaStrategy);
        if (this._renderOptionsChanged)
        {
            this.run(currentContext);
            this.updateShaderConfig();
        }

        // The quad is two triangles, so there must be room for both.
        var instanceCount = this.instanceCount;
        if (
            instanceCount + 2 > this.instancesPerBatch ||
            (instanceCount + 2) * this.indicesPerInstance >= this.indexBuffer.viewU16.length
        )
        {
            this.run(currentContext);
            instanceCount = 0;
        }

        if (kind < 3)
        {
            // A radius can't be longer than half the shorter side.
            var maxRadius = Math.min(halfWidth, halfHeight);
            if (radiusTL > maxRadius) { radiusTL = maxRadius; }
            if (radiusTR > maxRadius) { radiusTR = maxRadius; }
            if (radiusBR > maxRadius) { radiusBR = maxRadius; }
            if (radiusBL > maxRadius) { radiusBL = maxRadius; }
        }

        var centerX = a * x + c * y + m[4];
        var centerY = b * x + d * y + m[5];

        // The quad reaches a pixel past the outside of the shape.
        var extentX = halfWidth + halfStroke + pixelX;
        var extentY = halfHeight + halfStroke + pixelY;

        // The shader smooths the edge across the size of a pixel it is given.
        // Tell it a pixel is a thousandth of the size, and the edge is hard.
        if (hardEdges)
        {
            pixelX *= 0.001;
            pixelY *= 0.001;
        }

        var vertexBuffer = this.vertexBufferLayout.buffer;
        var vertexViewF32 = vertexBuffer.viewF32;
        var vertexViewU32 = vertexBuffer.viewU32;
        var vertexCount = this.vertexCount;
        var offset = vertexCount * 15;

        // The corners go top-left, bottom-left, bottom-right, top-right.
        for (var i = 0; i < 4; i++)
        {
            var localX = (i < 2) ? -extentX : extentX;
            var localY = (i === 0 || i === 3) ? -extentY : extentY;

            vertexViewF32[offset] = centerX + xAxisX * localX + yAxisX * localY;
            vertexViewF32[offset + 1] = centerY + xAxisY * localX + yAxisY * localY;
            vertexViewF32[offset + 2] = localX;
            vertexViewF32[offset + 3] = localY;
            vertexViewF32[offset + 4] = pixelX;
            vertexViewF32[offset + 5] = pixelY;
            vertexViewF32[offset + 6] = halfWidth;
            vertexViewF32[offset + 7] = halfHeight;
            vertexViewF32[offset + 8] = halfStroke;
            vertexViewF32[offset + 9] = kind;
            vertexViewF32[offset + 10] = radiusTL;
            vertexViewF32[offset + 11] = radiusTR;
            vertexViewF32[offset + 12] = radiusBR;
            vertexViewF32[offset + 13] = radiusBL;
            vertexViewU32[offset + 14] = (i === 0) ? tintTL : ((i === 1) ? tintBL : ((i === 2) ? tintBR : tintTR));

            offset += 15;
        }

        var indexView16 = this.indexBuffer.viewU16;
        var indexOffset16 = instanceCount * this.indicesPerInstance;

        indexView16[indexOffset16] = vertexCount;
        indexView16[indexOffset16 + 1] = vertexCount + 1;
        indexView16[indexOffset16 + 2] = vertexCount + 2;
        indexView16[indexOffset16 + 3] = vertexCount + 2;
        indexView16[indexOffset16 + 4] = vertexCount + 3;
        indexView16[indexOffset16 + 5] = vertexCount;

        this.vertexCount = vertexCount + 4;
        this.instanceCount = instanceCount + 2;

        // Draw the batch now if there is no room for another triangle,
        // which is what `batch` relies on.
        if (
            this.instanceCount >= this.instancesPerBatch ||
            indexOffset16 + 6 + this.verticesPerInstance >= indexView16.length
        )
        {
            this.run(currentContext);
        }
    }
});

module.exports = BatchHandlerShape;

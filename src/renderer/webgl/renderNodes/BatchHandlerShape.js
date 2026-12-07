/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var Class = require('../../../utils/Class');
var MakeApplyAlphaDiscard = require('../shaders/additionMakers/MakeApplyAlphaDiscard');
var MakeApplyLighting = require('../shaders/additionMakers/MakeApplyLighting');
var MakeDefineLights = require('../shaders/additionMakers/MakeDefineLights');
var MakeFlatNormal = require('../shaders/additionMakers/MakeFlatNormal');
var MakeShapeGradient = require('../shaders/additionMakers/MakeShapeGradient');
var ShaderSourceFS = require('../shaders/Shape-frag');
var ShaderSourceVS = require('../shaders/Shape-vert');
var BatchHandlerTriFlat = require('./BatchHandlerTriFlat');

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

//  The number of floats in a vertex.
var VERTEX_SIZE = 29;

//  The colors of each gradient are a row of this many pixels in a texture.
//  The shader has the same number in it.
var RAMP_WIDTH = 256;

//  The texture starts with this many rows, and doubles when it is full,
//  until it has as many as the second number.
var RAMP_ROWS = 16;
var RAMP_ROWS_MAX = 256;

//  Writes the colors of a gradient into a row of the texture.
//  The first pixel is the start of the gradient, and the last is its end.
//  The colors are not premultiplied by their alpha, so that the color of a
//  stop which can't be seen still blends into the one beside it.
var WriteRamp = function (data, row, offsets, colors, alphas)
{
    var count = offsets.length;
    var last = count - 1;
    var stop = 0;
    var index = row * RAMP_WIDTH * 4;

    for (var i = 0; i < RAMP_WIDTH; i++)
    {
        var position = i / (RAMP_WIDTH - 1);

        // Find the last stop which is at or before this position. Where two
        // stops are in the same place, that is the second of them, which
        // gives a hard edge.
        while (stop < last && offsets[stop + 1] <= position)
        {
            stop++;
        }

        var colorA = colors[stop];
        var alphaA = alphas[stop];
        var colorB = colorA;
        var alphaB = alphaA;
        var mix = 0;

        if (stop < last && position >= offsets[stop])
        {
            colorB = colors[stop + 1];
            alphaB = alphas[stop + 1];
            mix = (position - offsets[stop]) / (offsets[stop + 1] - offsets[stop]);
        }

        var redA = (colorA >> 16) & 0xff;
        var greenA = (colorA >> 8) & 0xff;
        var blueA = colorA & 0xff;

        data[index++] = Math.round(redA + (((colorB >> 16) & 0xff) - redA) * mix);
        data[index++] = Math.round(greenA + (((colorB >> 8) & 0xff) - greenA) * mix);
        data[index++] = Math.round(blueA + ((colorB & 0xff) - blueA) * mix);
        data[index++] = Math.round((alphaA + (alphaB - alphaA) * mix) * 255);
    }
};

/**
 * @classdesc
 * A render node that draws flat-shaded shapes in batches, using the
 * WebGL renderer. It is used to render untextured geometry such as
 * Graphics objects and Shapes.
 *
 * It draws three sorts of thing in the same batch. The first is shapes,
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
 * The second is stroked paths, submitted via the `batchStroke` method.
 * Each line of a path is a single quad. The fragment shader works out the
 * join at each end of it, and which of the two lines at a join each pixel
 * belongs to. So the lines never overlap each other, and a path which you
 * can see through is the same all the way along.
 *
 * The third is triangles, submitted via the `batch` method, in exactly the
 * same way as `BatchHandlerTriFlat`. A vertex of a shape is many times the
 * size of a vertex of a plain triangle, so triangles only go into this batch
 * if it already has shapes waiting in it, which saves drawing the shapes
 * early. Otherwise they are passed on to `BatchHandlerTriFlat`. So a
 * Graphics object which draws nothing but paths costs what it always has,
 * and one which mixes paths with circles is still drawn in one go.
 *
 * Shapes, stroked paths and triangles can be drawn with a gradient, which
 * has any number of colors along it. A linear gradient runs along a straight
 * line, and a radial one runs outwards from a circle to a larger one around
 * it. A shape or a stroked path is given a gradient as the last parameter of
 * `batchShape` or `batchStroke`, and triangles are given one with
 * `batchGradient`. The colors of each gradient are written to a row of one
 * small texture, which the fragment shader reads, so things with different
 * gradients are still drawn in one batch, along with everything else.
 * The shader only has the code to read it once this node has been given
 * a gradient to draw.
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

        /**
         * What `batchStroke` has worked out about each point of the path it
         * is drawing. This is used again for every path, so that it doesn't
         * become garbage.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.BatchHandlerShape#_strokeData
         * @type {number[]}
         * @private
         * @since 4.3.0
         */
        this._strokeData = [];

        /**
         * The values of the `uFragToContext` uniform, which takes the
         * position of a pixel in the framebuffer to its position in the
         * drawing context.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.BatchHandlerShape#_fragToContext
         * @type {number[]}
         * @private
         * @since 4.3.0
         */
        this._fragToContext = [ 1, 1, 0, 0 ];

        /**
         * The texture which holds the colors of the gradients this node
         * draws. Each gradient is one row of it. It is created the first
         * time a gradient is drawn.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.BatchHandlerShape#rampTexture
         * @type {?Phaser.Renderer.WebGL.Wrappers.WebGLTextureWrapper}
         * @since 4.3.0
         */
        this.rampTexture = null;

        /**
         * The pixels of `rampTexture`.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.BatchHandlerShape#_rampData
         * @type {?Uint8Array}
         * @private
         * @since 4.3.0
         */
        this._rampData = null;

        /**
         * The number of rows in `rampTexture`.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.BatchHandlerShape#_rampHeight
         * @type {number}
         * @private
         * @since 4.3.0
         */
        this._rampHeight = 0;

        /**
         * The row of `rampTexture` each gradient is in, by the `key` of the gradient.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.BatchHandlerShape#_rampRows
         * @type {Object.<string, number>}
         * @private
         * @since 4.3.0
         */
        this._rampRows = {};

        /**
         * The `key` of the gradient in each row of `rampTexture`.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.BatchHandlerShape#_rampKeys
         * @type {string[]}
         * @private
         * @since 4.3.0
         */
        this._rampKeys = [];

        /**
         * When each row of `rampTexture` was last asked for, as a count
         * of the times any row has been. When the texture is full, a new
         * gradient takes the row which has waited the longest.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.BatchHandlerShape#_rampUsed
         * @type {number[]}
         * @private
         * @since 4.3.0
         */
        this._rampUsed = [];

        /**
         * The number of times a row of `rampTexture` has been asked for.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.BatchHandlerShape#_rampTick
         * @type {number}
         * @private
         * @since 4.3.0
         */
        this._rampTick = 0;

        /**
         * Has `_rampData` changed since it was last sent to `rampTexture`?
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.BatchHandlerShape#_rampDirty
         * @type {boolean}
         * @private
         * @since 4.3.0
         */
        this._rampDirty = false;

        this.renderOptions.gradient = false;
        this.nextRenderOptions.gradient = false;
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
            MakeApplyAlphaDiscard(true),
            MakeShapeGradient(true)
        ],
        indexBufferDynamic: true,
        vertexBufferLayout: {
            usage: 'DYNAMIC_DRAW',
            layout: [
                {
                    name: 'inPosition',
                    size: 4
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
                },
                {
                    name: 'inLineA',
                    size: 4
                },
                {
                    name: 'inLineB',
                    size: 4
                },
                {
                    name: 'inMetric',
                    size: 4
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

        // The lines of a stroked path work out which of them a pixel belongs
        // to from where the pixel is, which the shader is told as a position
        // in the framebuffer. This takes it back to the drawing context.
        var projection = drawingContext.renderer.projectionMatrix.val;
        var fragToContext = this._fragToContext;

        fragToContext[0] = 2 / (drawingContext.width * projection[0]);
        fragToContext[1] = 2 / (drawingContext.height * projection[5]);
        fragToContext[2] = (-1 - projection[12]) / projection[0];
        fragToContext[3] = (-1 - projection[13]) / projection[5];

        this.programManager.setUniform('uFragToContext', fragToContext);

        if (this.renderOptions.gradient)
        {
            this.programManager.setUniform('uRampSampler', 0);
            this.programManager.setUniform('uRampRows', this._rampHeight);
        }
    },

    /**
     * Compare the incoming render options against those of the current
     * batch, and record whether they have changed. See `BatchHandlerTriFlat`.
     *
     * A gradient needs a shader which can read the texture its colors are
     * in. That shader draws everything else as well, so once this node has
     * been given a gradient, it uses that shader from then on, rather than
     * drawing the batch and changing shader every time a gradient comes
     * and goes.
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.BatchHandlerShape#updateRenderOptions
     * @since 4.3.0
     * @param {object|false} lighting - The lighting configuration for the next draw call, or `false` if lighting is disabled.
     * @param {string} alphaStrategy - The alpha strategy for the next draw call.
     * @param {boolean} [gradient=false] - Is the next thing to be drawn with a gradient?
     */
    updateRenderOptions: function (lighting, alphaStrategy, gradient)
    {
        BatchHandlerTriFlat.prototype.updateRenderOptions.call(this, lighting, alphaStrategy);

        if (gradient && !this.renderOptions.gradient)
        {
            this.nextRenderOptions.gradient = true;
            this._renderOptionsChanged = true;
        }
    },

    /**
     * Apply any pending render option changes to the shader program.
     * See `BatchHandlerTriFlat`.
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.BatchHandlerShape#updateShaderConfig
     * @since 4.3.0
     */
    updateShaderConfig: function ()
    {
        BatchHandlerTriFlat.prototype.updateShaderConfig.call(this);

        if (this.nextRenderOptions.gradient && !this.renderOptions.gradient)
        {
            this.renderOptions.gradient = true;

            var addition = this.programManager.getAddition('ShapeGradient');

            if (addition)
            {
                addition.disable = false;
            }
        }
    },

    /**
     * Draw the batch. See `BatchHandlerTriFlat`.
     *
     * The colors of any gradients which are new since the last batch
     * are sent to the texture first.
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.BatchHandlerShape#run
     * @since 4.3.0
     * @param {Phaser.Renderer.WebGL.DrawingContext} drawingContext - The current drawing context.
     */
    run: function (drawingContext)
    {
        if (this._rampDirty && this.instanceCount > 0)
        {
            var texture = this.rampTexture;

            texture.update(this._rampData, RAMP_WIDTH, this._rampHeight, false, texture.wrapS, texture.wrapT, texture.minFilter, texture.magFilter, texture.format);

            this._rampDirty = false;
        }

        BatchHandlerTriFlat.prototype.run.call(this, drawingContext);
    },

    /**
     * Returns the row of `rampTexture` which holds the colors of a gradient.
     * The first row is 0. This is the last of the values which `batchShape`,
     * `batchStroke` and `batchGradient` are given to describe a gradient.
     *
     * A gradient which hasn't been seen before is written to the next row
     * which is free. Two gradients with the same `key` share a row.
     * The texture has 16 rows to begin with. When they are all taken it
     * doubles in size, up to 256 rows. After that, a new gradient takes
     * the row of the one which was drawn longest ago.
     *
     * Ask for the row again every time the gradient is drawn, or at least
     * every frame, because the row can be taken once the texture is full.
     * The batch is drawn before that happens, so a row which has been asked
     * for stays good until the next time this is called with a gradient
     * which hasn't been seen before.
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.BatchHandlerShape#getGradientRow
     * @since 4.3.0
     * @param {Phaser.Renderer.WebGL.DrawingContext} currentContext - The current drawing context.
     * @param {Phaser.Types.GameObjects.Graphics.GradientStops} stops - The colors of the gradient.
     * @return {number} The row the colors of the gradient are in.
     */
    getGradientRow: function (currentContext, stops)
    {
        var rows = this._rampRows;
        var keys = this._rampKeys;
        var used = this._rampUsed;
        var key = stops.key;
        var row = rows[key];

        if (row === undefined)
        {
            row = keys.length;

            if (!this.rampTexture)
            {
                // The first gradient this node has been given.
                var renderer = this.manager.renderer;
                var gl = renderer.gl;

                this._rampHeight = RAMP_ROWS;
                this._rampData = new Uint8Array(RAMP_WIDTH * RAMP_ROWS * 4);

                this.rampTexture = renderer.createTexture2D(0, gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE, gl.CLAMP_TO_EDGE, gl.RGBA, this._rampData, RAMP_WIDTH, RAMP_ROWS, false, false, false);

                this.textures = [ this.rampTexture ];
            }
            else if (row === this._rampHeight)
            {
                // Every row is taken. What is waiting in the batch has
                // rows it was told about, so it has to be drawn first.
                this.run(currentContext);

                if (row < RAMP_ROWS_MAX)
                {
                    var data = new Uint8Array(RAMP_WIDTH * row * 2 * 4);

                    data.set(this._rampData);

                    this._rampData = data;
                    this._rampHeight = row * 2;
                }
                else
                {
                    // Take the row which was asked for longest ago.
                    row = 0;

                    for (var i = 1; i < used.length; i++)
                    {
                        if (used[i] < used[row])
                        {
                            row = i;
                        }
                    }

                    delete rows[keys[row]];
                }
            }

            WriteRamp(this._rampData, row, stops.offsets, stops.colors, stops.alphas);

            rows[key] = row;
            keys[row] = key;

            this._rampDirty = true;
        }

        used[row] = ++this._rampTick;

        return row;
    },

    /**
     * Add triangles which are drawn with a gradient to the batch.
     *
     * The data is composed of vertices and indexed triangles, as it is
     * for `batch`. The triangles always go into this batch, and are never
     * passed on to `BatchHandlerTriFlat`, which can't draw a gradient.
     *
     * Each vertex is given where it is in the gradient, as two values.
     * For a linear gradient, the first value is how far along the gradient
     * the vertex is, which is 0 at its start and 1 at its end, and can be
     * outside those. The second isn't used. For a radial gradient, the two
     * values are the way from the center of the gradient to the vertex, in
     * units in which the inner and outer circles are 1 apart.
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.BatchHandlerShape#batchGradient
     * @since 4.3.0
     * @param {Phaser.Renderer.WebGL.DrawingContext} currentContext - The current drawing context.
     * @param {number[]} indexes - The index data. Each triangle is defined by three indices into the vertices array, so the length of this should be a multiple of 3.
     * @param {number[]} vertices - The vertices data. Each vertex is defined by an x-coordinate and a y-coordinate.
     * @param {number[]} coords - Where each vertex is in the gradient, as two values for each vertex.
     * @param {number} inner - The radius of the inner circle of a radial gradient, in the units of `coords`. A negative value for a linear gradient.
     * @param {number} row - The row the colors of the gradient are in, from `getGradientRow`.
     * @param {number} tint - The tint to multiply the gradient by, as a Uint32 value. This is white, with the alpha of the Game Object.
     * @param {object|false} lighting - The lighting configuration for the next draw call, or `false` if lighting is disabled.
     */
    batchGradient: function (currentContext, indexes, vertices, coords, inner, row, tint, lighting)
    {
        if (this.instanceCount === 0)
        {
            this.manager.setCurrentBatchNode(this, currentContext);
        }

        // Check render options and run the batch if they differ.
        this.updateRenderOptions(lighting, currentContext.alphaStrategy, true);
        if (this._renderOptionsChanged)
        {
            this.run(currentContext);
            this.updateShaderConfig();
        }

        var instanceCompletion = 0;
        var instancesPerBatch = this.instancesPerBatch;
        var verticesPerInstance = this.verticesPerInstance;

        var indexView16 = this.indexBuffer.viewU16;
        var indexLength = indexView16.length;
        var indexOffset16 = this.instanceCount * this.indicesPerInstance;

        var vertexBuffer = this.vertexBufferLayout.buffer;
        var vertexViewF32 = vertexBuffer.viewF32;
        var vertexViewU32 = vertexBuffer.viewU32;
        var vertexOffset32 = this.vertexCount * VERTEX_SIZE;

        // A vertex is written to the vertex buffer the first time an index
        // refers to it. After that, the triangles share it.
        var passes = this._vertexPasses;
        var slots = this._vertexSlots;
        var passID = ++this._passID;
        var vertexCount = this.vertexCount;
        var instanceCount = this.instanceCount;
        var length = indexes.length;
        var gradientKind = 8 + row * 16;

        for (var i = 0; i < length; i++)
        {
            var index = indexes[i];

            if (passes[index] !== passID)
            {
                var vertexIndex = index * 2;

                // A triangle is kind 0. The 8 says it has a gradient, and
                // the row of the gradient is kept with it, 16 times over.
                // The shader doesn't read the rest of the vertex.
                vertexViewF32[vertexOffset32] = vertices[vertexIndex];
                vertexViewF32[vertexOffset32 + 1] = vertices[vertexIndex + 1];
                vertexViewF32[vertexOffset32 + 2] = coords[vertexIndex];
                vertexViewF32[vertexOffset32 + 3] = coords[vertexIndex + 1];
                vertexViewF32[vertexOffset32 + 11] = gradientKind;
                vertexViewU32[vertexOffset32 + 16] = tint;
                vertexViewF32[vertexOffset32 + 28] = inner;

                vertexOffset32 += VERTEX_SIZE;

                passes[index] = passID;
                slots[index] = vertexCount;

                vertexCount++;
            }

            indexView16[indexOffset16++] = slots[index];

            instanceCompletion++;
            if (instanceCompletion === verticesPerInstance)
            {
                instanceCount++;
                instanceCompletion = 0;

                // Check whether the batch should be rendered immediately.
                // This guarantees that none of the arrays are full above.
                if (
                    instanceCount === instancesPerBatch ||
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
                vertexViewF32[vertexOffset32 + 11] = 0;
                vertexViewU32[vertexOffset32 + 16] = colors[index];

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
     * @param {number[]} [gradient] - A gradient to fill or stroke the shape with, in place of the tints, as eight values. The first six take a position in the space of the `matrix` to where it is in the gradient, as the values `a`, `b`, `c`, `d`, `e` and `f` of a transform matrix. The seventh and eighth are the `inner` and `row` values which `batchGradient` takes, and that method says what a position in a gradient is. The gradient is multiplied by `tintTL`, which should be white with the alpha of the Game Object.
     */
    batchShape: function (currentContext, matrix, kind, x, y, halfWidth, halfHeight, halfStroke, radiusTL, radiusTR, radiusBR, radiusBL, tintTL, tintTR, tintBL, tintBR, lighting, axisX, axisY, hardEdges, gradient)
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
        this.updateRenderOptions(lighting, currentContext.alphaStrategy, !!gradient);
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
        var offset = vertexCount * VERTEX_SIZE;

        // The corners go top-left, bottom-left, bottom-right, top-right.
        for (var i = 0; i < 4; i++)
        {
            var localX = (i < 2) ? -extentX : extentX;
            var localY = (i === 0 || i === 3) ? -extentY : extentY;

            vertexViewF32[offset] = centerX + xAxisX * localX + yAxisX * localY;
            vertexViewF32[offset + 1] = centerY + xAxisY * localX + yAxisY * localY;
            vertexViewF32[offset + 4] = localX;
            vertexViewF32[offset + 5] = localY;
            vertexViewF32[offset + 6] = pixelX;
            vertexViewF32[offset + 7] = pixelY;
            vertexViewF32[offset + 8] = halfWidth;
            vertexViewF32[offset + 9] = halfHeight;
            vertexViewF32[offset + 10] = halfStroke;
            vertexViewF32[offset + 12] = radiusTL;
            vertexViewF32[offset + 13] = radiusTR;
            vertexViewF32[offset + 14] = radiusBR;
            vertexViewF32[offset + 15] = radiusBL;

            if (gradient)
            {
                // Where this corner is, before the matrix, and so where it
                // is in the gradient. The shader knows a shape which has
                // a gradient by the 8 which is added to its kind, and the
                // row of the gradient is kept with it, 16 times over.
                var cornerX = x + axisX * localX - axisY * localY;
                var cornerY = y + axisY * localX + axisX * localY;

                vertexViewF32[offset + 2] = gradient[0] * cornerX + gradient[2] * cornerY + gradient[4];
                vertexViewF32[offset + 3] = gradient[1] * cornerX + gradient[3] * cornerY + gradient[5];
                vertexViewF32[offset + 11] = kind + 8 + gradient[7] * 16;
                vertexViewU32[offset + 16] = tintTL;
                vertexViewF32[offset + 28] = gradient[6];
            }
            else
            {
                vertexViewF32[offset + 11] = kind;
                vertexViewU32[offset + 16] = (i === 0) ? tintTL : ((i === 1) ? tintBL : ((i === 2) ? tintBR : tintTR));
            }

            offset += VERTEX_SIZE;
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
    },

    /**
     * Add a stroked path to the batch. Each line of the path is one quad,
     * and the fragment shader draws the line and the joins at its ends.
     *
     * Where two lines meet, their outside edges carry on until they meet too,
     * which makes a point. This is a miter join, and it is what the Canvas
     * Renderer draws. The sharper the turn, the longer the point is, so when
     * it would be longer than `miterLimit` times half the width of the line,
     * it is cut off, straight across from one edge to the other. This is a
     * bevel join. With a `miterLimit` of 0, every join is round: it is a
     * circle as wide as the line, around the point where the two lines
     * meet. A path which isn't closed is cut off square at both ends.
     *
     * A pixel is drawn by the line it is nearest to, and never by two, so
     * the path doesn't overlap itself where its lines join. It does overlap
     * where it crosses itself, or where it turns back on itself within the
     * width of the line.
     *
     * The tints are those of the corners of the bounds of the path, and
     * blend smoothly across the whole of it. A path which is given a
     * gradient is drawn with that in place of them.
     *
     * Only call this if the `sdf` property of this node is `true`.
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.BatchHandlerShape#batchStroke
     * @since 4.3.0
     * @param {Phaser.Renderer.WebGL.DrawingContext} currentContext - The current drawing context.
     * @param {Phaser.GameObjects.Components.TransformMatrix} matrix - The matrix which takes the path to the screen.
     * @param {number[]} points - The points of the path, as pairs of x and y values. No point may be in the same place as the one after it.
     * @param {number} count - The number of points in the path.
     * @param {boolean} closed - Is the last point joined to the first by a line? The first point must not be given again at the end.
     * @param {number} halfWidth - Half the width of the line.
     * @param {number} miterLimit - A join comes to a point if the point is no further from the join than this many times `halfWidth`. Otherwise it is cut off. 10 is the limit the Canvas Renderer uses. 1 cuts off every join. 0 makes every join round.
     * @param {number} tintTL - The tint of the top-left corner of the bounds of the path, as a Uint32 value.
     * @param {number} tintTR - The tint of the top-right corner, as a Uint32 value.
     * @param {number} tintBL - The tint of the bottom-left corner, as a Uint32 value.
     * @param {number} tintBR - The tint of the bottom-right corner, as a Uint32 value.
     * @param {object|false} lighting - The lighting configuration for the next draw call, or `false` if lighting is disabled.
     * @param {boolean} [hardEdges=false] - Give the path a hard edge, rather than smoothing it across one pixel?
     * @param {number[]} [gradient] - A gradient to draw the path with, in place of the tints, as the eight values which `batchShape` takes. The gradient is multiplied by `tintTL`, which should be white with the alpha of the Game Object.
     */
    batchStroke: function (currentContext, matrix, points, count, closed, halfWidth, miterLimit, tintTL, tintTR, tintBL, tintBR, lighting, hardEdges, gradient)
    {
        if (closed && count < 3)
        {
            // Two points make one line, there and back.
            closed = false;
        }

        if (count < 2 || !(halfWidth > 0))
        {
            return;
        }

        var m = matrix.matrix;
        var a = m[0];
        var b = m[1];
        var c = m[2];
        var d = m[3];
        var e = m[4];
        var f = m[5];

        var determinant = a * d - b * c;
        var area = Math.abs(determinant);

        // A path which has been scaled to nothing can't be seen.
        // This also stops a matrix with a bad value in it.
        if (!(area > 0 && area < Infinity))
        {
            return;
        }

        // The lines at a join decide which of them is nearer to a pixel.
        // They measure that on the screen, but it has to be the distance
        // along the path, or a path which has been stretched would be
        // shared out differently from the way it is drawn.
        // This turns the one into the other.
        var area2 = area * area;
        var metricX = (d * d + b * b) / area2;
        var metricY = -(c * d + a * b) / area2;
        var metricZ = (c * c + a * a) / area2;

        var segments = (closed) ? count : count - 1;
        var flat = (!!gradient || (tintTL === tintTR && tintTL === tintBL && tintTL === tintBR));

        // Each point has nine values: where it is on the screen, the
        // direction and the length of the line which starts at it, the cosine
        // and sine of half the angle the path turns through at it, the kind
        // of join there, and its tint.
        var data = this._strokeData;
        var i, offset, other, x, y, dx, dy, length;
        var minX = Infinity;
        var minY = Infinity;
        var maxX = -Infinity;
        var maxY = -Infinity;

        for (i = 0; i < count; i++)
        {
            offset = i * 9;
            x = points[i * 2];
            y = points[i * 2 + 1];

            data[offset] = a * x + c * y + e;
            data[offset + 1] = b * x + d * y + f;

            if (i < segments)
            {
                other = ((i + 1) % count) * 2;
                dx = points[other] - x;
                dy = points[other + 1] - y;
                length = Math.sqrt(dx * dx + dy * dy);

                data[offset + 2] = dx / length;
                data[offset + 3] = dy / length;
                data[offset + 4] = length;
            }

            if (!flat)
            {
                if (x < minX) { minX = x; }
                if (x > maxX) { maxX = x; }
                if (y < minY) { minY = y; }
                if (y > maxY) { maxY = y; }
            }
        }

        var boundsWidth = maxX - minX;
        var boundsHeight = maxY - minY;

        for (i = 0; i < count; i++)
        {
            offset = i * 9;

            if (!flat)
            {
                data[offset + 8] = BlendTints(
                    tintTL, tintTR, tintBL, tintBR,
                    (boundsWidth > 0) ? (points[i * 2] - minX) / boundsWidth : 0,
                    (boundsHeight > 0) ? (points[i * 2 + 1] - minY) / boundsHeight : 0
                );
            }

            if (!closed && (i === 0 || i === count - 1))
            {
                // The path ends here.
                data[offset + 5] = 1;
                data[offset + 6] = 0;
                data[offset + 7] = 0;

                continue;
            }

            // The line which ends at this point.
            other = ((i === 0) ? count - 1 : i - 1) * 9;

            var cosTurn = data[other + 2] * data[offset + 2] + data[other + 3] * data[offset + 3];
            var sinTurn = data[other + 2] * data[offset + 3] - data[other + 3] * data[offset + 2];
            var cosHalf = Math.sqrt(Math.max(0, (1 + cosTurn) / 2));
            var sinHalf = Math.sqrt(Math.max(0, (1 - cosTurn) / 2));

            data[offset + 5] = cosHalf;
            data[offset + 6] = (sinTurn < 0) ? -sinHalf : sinHalf;

            // A limit of zero is a round join. Otherwise, the point of a join
            // is 1 / cosHalf times the half width from it, and is cut off
            // if that is past the limit.
            data[offset + 7] = (miterLimit <= 0) ? 3 : ((cosHalf * miterLimit >= 1) ? 1 : 2);
        }

        if (this.instanceCount === 0)
        {
            this.manager.setCurrentBatchNode(this, currentContext);
        }

        // Check render options and run the batch if they differ.
        this.updateRenderOptions(lighting, currentContext.alphaStrategy, !!gradient);
        if (this._renderOptionsChanged)
        {
            this.run(currentContext);
            this.updateShaderConfig();
        }

        // Kind 5 is a line of a stroked path. One which has a gradient has
        // 8 added to its kind, and 16 times the row the gradient is in.
        var strokeKind = (gradient) ? 13 + gradient[7] * 16 : 5;

        var instancesPerBatch = this.instancesPerBatch;
        var indicesPerInstance = this.indicesPerInstance;
        var verticesPerInstance = this.verticesPerInstance;
        var indexView16 = this.indexBuffer.viewU16;
        var indexLength = indexView16.length;
        var vertexBuffer = this.vertexBufferLayout.buffer;
        var vertexViewF32 = vertexBuffer.viewF32;
        var vertexViewU32 = vertexBuffer.viewU32;
        var softness = (hardEdges) ? 0.001 : 1;

        for (i = 0; i < segments; i++)
        {
            var start = i * 9;
            var end = ((i + 1) % count) * 9;
            var before = ((i === 0) ? count - 1 : i - 1) * 9;
            var after = ((i + 2) % count) * 9;

            var directionX = data[start + 2];
            var directionY = data[start + 3];
            var halfLength = data[start + 4] / 2;

            // The line, and the direction across it, as they lie on the screen.
            var xAxisX = a * directionX + c * directionY;
            var xAxisY = b * directionX + d * directionY;
            var yAxisX = c * directionX - a * directionY;
            var yAxisY = d * directionX - b * directionY;

            // How far one pixel reaches along the line, and across it.
            var pixelX = Math.sqrt(yAxisX * yAxisX + yAxisY * yAxisY) / area;
            var pixelY = Math.sqrt(xAxisX * xAxisX + xAxisY * xAxisY) / area;

            // How far the join at each end reaches past the end of the line.
            var startJoin = data[start + 7];
            var endJoin = data[end + 7];
            var startReach = 0;
            var endReach = 0;

            if (startJoin === 1)
            {
                startReach = halfWidth * Math.abs(data[start + 6]) / data[start + 5];
            }
            else if (startJoin === 2)
            {
                startReach = halfWidth * 2 * Math.abs(data[start + 6]) * data[start + 5];
            }
            else if (startJoin === 3)
            {
                startReach = halfWidth * Math.abs(data[start + 6]);
            }

            if (endJoin === 1)
            {
                endReach = halfWidth * Math.abs(data[end + 6]) / data[end + 5];
            }
            else if (endJoin === 2)
            {
                endReach = halfWidth * 2 * Math.abs(data[end + 6]) * data[end + 5];
            }
            else if (endJoin === 3)
            {
                endReach = halfWidth * Math.abs(data[end + 6]);
            }

            // The quad reaches a pixel past the outside of the line and its joins.
            var left = -(halfLength + startReach + pixelX);
            var right = halfLength + endReach + pixelX;
            var extentY = halfWidth + pixelY;

            var centerX = (data[start] + data[end]) / 2;
            var centerY = (data[start + 1] + data[end + 1]) / 2;

            if (gradient)
            {
                // The middle of the line, before the matrix.
                other = ((i + 1) % count) * 2;

                var middleX = (points[i * 2] + points[other]) / 2;
                var middleY = (points[i * 2 + 1] + points[other + 1]) / 2;
            }

            // The quad is two triangles, so there must be room for both.
            if (
                this.instanceCount + 2 > instancesPerBatch ||
                (this.instanceCount + 2) * indicesPerInstance >= indexLength
            )
            {
                this.run(currentContext);
            }

            var vertexCount = this.vertexCount;
            var instanceCount = this.instanceCount;

            offset = vertexCount * VERTEX_SIZE;

            // The corners go top-left, bottom-left, bottom-right, top-right.
            for (var corner = 0; corner < 4; corner++)
            {
                var localX = (corner < 2) ? left : right;
                var localY = (corner === 0 || corner === 3) ? -extentY : extentY;

                vertexViewF32[offset] = centerX + xAxisX * localX + yAxisX * localY;
                vertexViewF32[offset + 1] = centerY + xAxisY * localX + yAxisY * localY;
                vertexViewF32[offset + 4] = localX;
                vertexViewF32[offset + 5] = localY;
                vertexViewF32[offset + 6] = pixelX * softness;
                vertexViewF32[offset + 7] = pixelY * softness;
                vertexViewF32[offset + 8] = halfLength;
                vertexViewF32[offset + 9] = halfWidth;
                vertexViewF32[offset + 10] = startJoin + endJoin * 4;
                vertexViewF32[offset + 11] = strokeKind;
                vertexViewF32[offset + 12] = data[start + 5];
                vertexViewF32[offset + 13] = data[start + 6];
                vertexViewF32[offset + 14] = data[end + 5];
                vertexViewF32[offset + 15] = data[end + 6];
                vertexViewU32[offset + 16] = (flat) ? tintTL : ((corner < 2) ? data[start + 8] : data[end + 8]);

                // The two lines at a join must be given exactly the same
                // points, so these are copied, and never worked out again.
                vertexViewF32[offset + 17] = data[before];
                vertexViewF32[offset + 18] = data[before + 1];
                vertexViewF32[offset + 19] = data[start];
                vertexViewF32[offset + 20] = data[start + 1];
                vertexViewF32[offset + 21] = data[end];
                vertexViewF32[offset + 22] = data[end + 1];
                vertexViewF32[offset + 23] = data[after];
                vertexViewF32[offset + 24] = data[after + 1];
                vertexViewF32[offset + 25] = metricX;
                vertexViewF32[offset + 26] = metricY;
                vertexViewF32[offset + 27] = metricZ;

                if (gradient)
                {
                    // Where this corner is, before the matrix, and so
                    // where it is in the gradient.
                    var cornerX = middleX + directionX * localX - directionY * localY;
                    var cornerY = middleY + directionY * localX + directionX * localY;

                    vertexViewF32[offset + 2] = gradient[0] * cornerX + gradient[2] * cornerY + gradient[4];
                    vertexViewF32[offset + 3] = gradient[1] * cornerX + gradient[3] * cornerY + gradient[5];
                    vertexViewF32[offset + 28] = gradient[6];
                }

                offset += VERTEX_SIZE;
            }

            var indexOffset16 = instanceCount * indicesPerInstance;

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
                this.instanceCount >= instancesPerBatch ||
                indexOffset16 + 6 + verticesPerInstance >= indexLength
            )
            {
                this.run(currentContext);
            }
        }
    }
});

module.exports = BatchHandlerShape;

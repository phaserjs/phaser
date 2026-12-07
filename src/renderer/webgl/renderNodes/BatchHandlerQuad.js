/**
 * @author       Benjamin D. Richards <benjamindrichards@gmail.com>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var Vector2 = require('../../../math/Vector2');
var Class = require('../../../utils/Class');
var DeepCopy = require('../../../utils/object/DeepCopy');
var Utils = require('../Utils');
var ShaderSourceFS = require('../shaders/Multi-frag');
var ShaderSourceVS = require('../shaders/Multi-vert');
var MakeApplyAlphaDiscard = require('../shaders/additionMakers/MakeApplyAlphaDiscard');
var MakeApplyLighting = require('../shaders/additionMakers/MakeApplyLighting');
var MakeApplyTint = require('../shaders/additionMakers/MakeApplyTint');
var MakeDefineLights = require('../shaders/additionMakers/MakeDefineLights');
var MakeDefineTexCount = require('../shaders/additionMakers/MakeDefineTexCount');
var MakeGetNormalFromMap = require('../shaders/additionMakers/MakeGetNormalFromMap');
var MakeGetTexCoordOut = require('../shaders/additionMakers/MakeGetTexCoordOut');
var MakeGetTexRes = require('../shaders/additionMakers/MakeGetTexRes');
var MakeGetTexture = require('../shaders/additionMakers/MakeGetTexture');
var MakeOutInverseRotation = require('../shaders/additionMakers/MakeOutInverseRotation');
var MakeRotationDatum = require('../shaders/additionMakers/MakeRotationDatum');
var MakeSmoothPixelArt = require('../shaders/additionMakers/MakeSmoothPixelArt');
var BatchHandler = require('./BatchHandler');

var getTint = Utils.getTintAppendFloatAlpha;

/**
 * @classdesc
 * The primary batch rendering node in Phaser's WebGL pipeline. It draws
 * textured quads (used by Image, Sprite, BitmapText, TileSprite, and other
 * Game Objects) in large batches for performance. Supports multi-texturing,
 * normal-map-based lighting, and smooth pixel art rendering. Game Objects are
 * accumulated into a vertex buffer and flushed to the GPU in a single draw
 * call whenever possible.
 *
 * @class BatchHandlerQuad
 * @extends Phaser.Renderer.WebGL.RenderNodes.BatchHandler
 * @memberof Phaser.Renderer.WebGL.RenderNodes
 * @constructor
 * @since 4.0.0
 * @param {Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager} manager - The manager that owns this RenderNode.
 * @param {Phaser.Types.Renderer.WebGL.RenderNodes.BatchHandlerConfig} [config] - The configuration object for this handler.
 */
var BatchHandlerQuad = new Class({
    Extends: BatchHandler,

    initialize: function BatchHandlerQuad (manager, config)
    {
        // Placed before super call because the constructor needs it.
        /**
         * The current render options to which the batch is built.
         * These help define the shader.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.BatchHandlerQuad#renderOptions
         * @type {Phaser.Types.Renderer.WebGL.RenderNodes.BatchHandlerQuadRenderOptions}
         * @since 4.0.0
         */
        this.renderOptions = {
            alphaStrategy: 'keep',
            multiTexturing: false,
            texRes: false,
            lighting: false,
            selfShadow: false,
            selfShadowPenumbra: 0,
            selfShadowThreshold: 0,
            smoothPixelArt: false
        };

        BatchHandler.call(this, manager, this.defaultConfig, config);

        // Main sampler will never change after initialization,
        // because it addresses texture units, not textures.
        this.programManager.setUniform(
            'uMainSampler[0]',
            this.manager.renderer.textureUnitIndices
        );

        /**
         * The render options currently being built.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.BatchHandlerQuad#nextRenderOptions
         * @type {Phaser.Types.Renderer.WebGL.RenderNodes.BatchHandlerQuadRenderOptions}
         * @since 4.0.0
         */
        this.nextRenderOptions = DeepCopy(this.renderOptions);

        /**
         * Whether the render options have changed.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.BatchHandlerQuad#_renderOptionsChanged
         * @type {boolean}
         * @private
         * @since 4.0.0
         */
        this._renderOptionsChanged = false;

        /**
         * A persistent calculation vector used when processing the lights.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.BatchHandlerQuad#_lightVector
         * @type {Phaser.Math.Vector2}
         * @private
         * @since 4.0.0
         */
        this._lightVector = new Vector2();

        /**
         * A persistent array holding the resolution of the drawing context,
         * so that a new array isn't created every time the batch runs.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.BatchHandlerQuad#_resolution
         * @type {number[]}
         * @private
         * @since 4.3.0
         */
        this._resolution = [ 0, 0 ];

        /**
         * A persistent array holding the dimensions of the textures in the
         * current batch entry, so that a new array isn't created for every entry.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.BatchHandlerQuad#_textureResolutions
         * @type {number[]}
         * @private
         * @since 4.3.0
         */
        this._textureResolutions = [];

        /**
         * The shader additions for each texture count, indexed by the count.
         * Each element is an array of the `TEXTURE` addition and the `TexCount`
         * addition. They are created the first time a count is used,
         * so that they aren't created again for every batch entry.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.BatchHandlerQuad#_textureCountAdditions
         * @type {Array.<Phaser.Types.Renderer.WebGL.ShaderAdditionConfig[]>}
         * @private
         * @since 4.3.0
         */
        this._textureCountAdditions = [];

        /**
         * A pool of batch entry objects which have been drawn,
         * and are waiting to be used again.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.BatchHandlerQuad#_batchEntryPool
         * @type {Phaser.Types.Renderer.WebGL.WebGLTextureBatchEntry[]}
         * @private
         * @since 4.3.0
         */
        this._batchEntryPool = [];
    },

    /**
     * The default configuration object for this handler.
     * This is merged with the `config` object passed in the constructor.
     *
     * @name Phaser.Renderer.WebGL.RenderNodes.BatchHandlerQuad#defaultConfig
     * @type {Phaser.Types.Renderer.WebGL.RenderNodes.BatchHandlerConfig}
     * @since 4.0.0
     */
    defaultConfig: {
        name: 'BatchHandlerQuad',
        verticesPerInstance: 4,
        indicesPerInstance: 6,
        shaderName: 'STANDARD',
        vertexSource: ShaderSourceVS,
        fragmentSource: ShaderSourceFS,
        shaderAdditions: [
            MakeGetTexCoordOut(),
            MakeGetTexRes(true),
            MakeSmoothPixelArt(true),
            MakeDefineTexCount(1),
            MakeGetTexture(),
            MakeApplyTint(),
            MakeDefineLights(true),
            MakeRotationDatum(true),
            MakeOutInverseRotation(true),
            MakeGetNormalFromMap(true),
            MakeApplyLighting(true),
            MakeApplyAlphaDiscard(true)
        ],
        vertexBufferLayout: {
            usage: 'DYNAMIC_DRAW',
            layout: [
                {
                    name: 'inPosition',
                    size: 2
                },
                {
                    name: 'inTexCoord',
                    size: 2
                },
                {
                    name: 'inTexDatum'
                },
                {
                    name: 'inTintEffect',
                    size: 4,
                    type: 'UNSIGNED_BYTE',
                    normalized: true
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
     * Generate element indices for the instance vertices.
     * This is called automatically when the node is initialized.
     *
     * By default, each instance is a quad.
     * Each quad is drawn as two triangles, with the vertices in the order:
     * 0, 0, 1, 2, 3, 3. The quads are drawn as a TRIANGLE_STRIP, so the
     * repeated vertices form degenerate triangles to connect the quads
     * without being drawn.
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.BatchHandlerQuad#_generateElementIndices
     * @since 4.0.0
     * @private
     * @param {number} instances - The number of instances to define.
     * @return {ArrayBuffer} The index buffer data.
     */
    _generateElementIndices: function (instances)
    {
        var buffer = new ArrayBuffer(instances * 6 * 2);
        var indices = new Uint16Array(buffer);
        var offset = 0;
        for (var i = 0; i < instances; i++)
        {
            var index = i * 4;
            indices[offset++] = index;
            indices[offset++] = index;
            indices[offset++] = index + 1;
            indices[offset++] = index + 2;
            indices[offset++] = index + 3;
            indices[offset++] = index + 3;
        }
        return buffer;
    },

    /**
     * Update the maximum number of textures per batch.
     * This rebuilds the shader program with the new texture count.
     * The minimum number of textures is 1, and the maximum is the number of
     * texture units defined in the renderer.
     * Rebuilding the shader may be expensive, so use this sparingly.
     *
     * If this runs during a batch, and the new count is less than the number of
     * textures in the current batch entry, the batch will be flushed before the
     * shader program is rebuilt, so none of the textures are skipped.
     *
     * This is usually called automatically by a listener
     * for the `Phaser.Renderer.Events.SET_PARALLEL_TEXTURE_UNITS` event,
     * triggered by the RenderNodeManager.
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.BatchHandlerQuad#updateTextureCount
     * @since 4.0.0
     * @param {number} [count] - The new maximum number of textures per batch. If undefined, the maximum number of texture units is used.
     */
    updateTextureCount: function (count)
    {
        var renderer = this.manager.renderer;

        if (count === undefined)
        {
            count = renderer.maxTextures;
        }

        var newCount = Math.max(1, Math.min(count, renderer.maxTextures));
        if (newCount === this.maxTexturesPerBatch)
        {
            return;
        }

        if (
            newCount < this.currentBatchEntry.unit &&
            this.manager.currentBatchNode === this
        )
        {
            // The batch is currently running. Flush the current batch entry,
            // before the shader program becomes unable to handle all textures.
            this.manager.finishBatch();
        }

        this.maxTexturesPerBatch = newCount;

        // Update program manager to use the new texture count.
        if (this.renderOptions.multiTexturing)
        {
            var programManager = this.programManager;
            var textureAddition = programManager.getAdditionsByTag('TEXTURE')[0];
            if (textureAddition)
            {
                programManager.replaceAddition(
                    textureAddition.name,
                    MakeGetTexture(this.maxTexturesPerBatch)
                );
            }
        }

        this.resize(renderer.width, renderer.height);
    },

    /**
     * Update the uniforms for the current shader program.
     *
     * This method is called automatically when the batch is run.
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.BatchHandlerQuad#setupUniforms
     * @since 4.0.0
     * @param {Phaser.Renderer.WebGL.DrawingContext} drawingContext - The current drawing context.
     */
    setupUniforms: function (drawingContext)
    {
        var programManager = this.programManager;
        var renderOptions = this.renderOptions;

        // Standard uniforms.
        var resolution = this._resolution;
        resolution[0] = drawingContext.width;
        resolution[1] = drawingContext.height;

        programManager.setUniform(
            'uResolution',
            resolution
        );

        drawingContext.renderer.setProjectionMatrixFromDrawingContext(drawingContext);
        programManager.setUniform(
            'uProjectionMatrix',
            drawingContext.renderer.projectionMatrix.val
        );

        if (this.renderOptions.lighting)
        {
            // Lighting uniforms.
            Utils.updateLightingUniforms(
                renderOptions.lighting,
                drawingContext,
                programManager,
                1,
                this._lightVector,
                renderOptions.selfShadow,
                renderOptions.selfShadowPenumbra,
                renderOptions.selfShadowThreshold
            );
        }
    },

    /**
     * Set the texture resolution uniforms for the current shader program.
     * Specifically, this sets the `uMainResolution` uniform with the pixel
     * dimensions of each bound texture. This information is required by shader
     * features such as smooth pixel art rendering.
     *
     * This method is called automatically when the batch is run and the
     * `texRes` render option is enabled.
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.BatchHandlerQuad#setupTextureUniforms
     * @since 4.0.0
     * @param {Phaser.Renderer.WebGL.Wrappers.WebGLTextureWrapper[]} textures - The textures to render.
     */
    setupTextureUniforms: function (textures)
    {
        var programManager = this.programManager;

        // In the shader, this is an array of vec2s.
        // But we must compose it as a flat array,
        // not an array of arrays.
        var dims = this._textureResolutions;
        var count = this.renderOptions.multiTexturing ? textures.length : 1;

        dims.length = count * 2;

        for (var i = 0; i < count; i++)
        {
            dims[i * 2] = textures[i].width;
            dims[i * 2 + 1] = textures[i].height;
        }

        programManager.setUniform(
            'uMainResolution[0]',
            dims
        );
    },

    /**
     * Finalize the texture count for the current sub-batch.
     * This is called automatically when the render is run.
     * It requests a shader program with the necessary number of textures,
     * if that is less than the maximum allowed.
     * This reduces the number of textures the GPU must handle,
     * which can improve performance.
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.BatchHandlerQuad#finalizeTextureCount
     * @param {number} count - The total number of textures in the batch.
     */
    finalizeTextureCount: function (count)
    {
        if (this.renderOptions.lighting)
        {
            // The normal map is included in the textures array,
            // but it's attached to another texture unit,
            // so we shouldn't count it.
            count = 1;
        }

        // The additions for each count are created once and kept.
        var cache = this._textureCountAdditions;
        var cached = cache[count];

        if (!cached)
        {
            cached = [ MakeGetTexture(count), MakeDefineTexCount(count) ];
            cache[count] = cached;
        }

        var textureAddition = cached[0];
        var texCountAddition = cached[1];

        // Replace the first addition with each tag.
        var additions = this.programManager.currentConfig.additions;
        var foundTexture = false;
        var foundTexCount = false;

        for (var i = 0; i < additions.length; i++)
        {
            var addition = additions[i];

            if (addition === textureAddition)
            {
                foundTexture = true;
            }
            else if (addition === texCountAddition)
            {
                foundTexCount = true;
            }
            else
            {
                var tags = addition.tags;

                if (tags)
                {
                    if (!foundTexture && tags.indexOf('TEXTURE') !== -1)
                    {
                        additions[i] = textureAddition;
                        foundTexture = true;
                    }
                    else if (!foundTexCount && tags.indexOf('TexCount') !== -1)
                    {
                        additions[i] = texCountAddition;
                        foundTexCount = true;
                    }
                }
            }

            if (foundTexture && foundTexCount)
            {
                break;
            }
        }
    },

    /**
     * Compare the incoming render options against the currently active options
     * and stage any differences into `nextRenderOptions`. Sets
     * `_renderOptionsChanged` to `true` if any option has changed, signalling
     * that the current batch should be flushed and the shader rebuilt via
     * `updateShaderConfig` before the next draw.
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.BatchHandlerQuad#updateRenderOptions
     * @since 4.0.0
     * @param {Phaser.Types.Renderer.WebGL.RenderNodes.BatchHandlerQuadRenderOptions} renderOptions - The new render options.
     */
    updateRenderOptions: function (renderOptions)
    {
        var newRenderOptions = this.nextRenderOptions;
        var oldRenderOptions = this.renderOptions;
        var changed = false;

        if (renderOptions.alphaStrategy !== oldRenderOptions.alphaStrategy)
        {
            newRenderOptions.alphaStrategy = renderOptions.alphaStrategy;
            changed = true;
        }

        var multiTexturing = !!renderOptions.multiTexturing && !renderOptions.lighting;
        if (multiTexturing !== oldRenderOptions.multiTexturing)
        {
            newRenderOptions.multiTexturing = multiTexturing;
            changed = true;
        }

        var lighting = !!renderOptions.lighting;
        if (lighting !== oldRenderOptions.lighting)
        {
            newRenderOptions.lighting = lighting;
            changed = true;
        }

        var selfShadow = lighting && renderOptions.lighting.selfShadow && renderOptions.lighting.selfShadow.enabled;
        if (selfShadow !== oldRenderOptions.selfShadow)
        {
            newRenderOptions.selfShadow = selfShadow;
            changed = true;
        }

        var selfShadowPenumbra = selfShadow ? renderOptions.lighting.selfShadow.penumbra : 0;
        if (selfShadowPenumbra !== oldRenderOptions.selfShadowPenumbra)
        {
            newRenderOptions.selfShadowPenumbra = selfShadowPenumbra;
            changed = true;
        }

        var selfShadowThreshold = selfShadow ? renderOptions.lighting.selfShadow.diffuseFlatThreshold : 0;
        if (selfShadowThreshold !== oldRenderOptions.selfShadowThreshold)
        {
            newRenderOptions.selfShadowThreshold = selfShadowThreshold;
            changed = true;
        }

        var smoothPixelArt = !!renderOptions.smoothPixelArt;
        if (smoothPixelArt !== oldRenderOptions.smoothPixelArt)
        {
            newRenderOptions.smoothPixelArt = smoothPixelArt;
            newRenderOptions.texRes = smoothPixelArt;
            changed = true;
        }

        this._renderOptionsChanged = changed;
    },

    /**
     * Update the shader configuration based on render options.
     * This is called automatically when the render options change.
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.BatchHandlerQuad#updateShaderConfig
     * @since 4.0.0
     */
    updateShaderConfig: function ()
    {
        var programManager = this.programManager;
        var oldRenderOptions = this.renderOptions;
        var newRenderOptions = this.nextRenderOptions;
        var i;

        if (oldRenderOptions.alphaStrategy !== newRenderOptions.alphaStrategy)
        {
            var alphaStrategy = newRenderOptions.alphaStrategy;
            oldRenderOptions.alphaStrategy = alphaStrategy;

            var alphaDiscardAddition = programManager.getAdditionsByTag('ALPHA_DISCARD')[0];
            if (alphaDiscardAddition)
            {
                var keep = alphaStrategy === 'keep';
                var dither = alphaStrategy === 'dither';
                var threshold = (typeof alphaStrategy === 'number') ? alphaStrategy : undefined;
                programManager.replaceAddition(
                    alphaDiscardAddition.name,
                    MakeApplyAlphaDiscard(keep, dither, threshold)
                );
            }
        }

        if (oldRenderOptions.multiTexturing !== newRenderOptions.multiTexturing)
        {
            var multiTexturing = newRenderOptions.multiTexturing;
            oldRenderOptions.multiTexturing = multiTexturing;

            var texCountAddition = programManager.getAdditionsByTag('TexCount')[0];
            if (texCountAddition)
            {
                programManager.replaceAddition(
                    texCountAddition.name,
                    MakeDefineTexCount(multiTexturing ? this.maxTexturesPerBatch : 1)
                );
            }

            var textureAddition = programManager.getAdditionsByTag('TEXTURE')[0];
            if (textureAddition)
            {
                programManager.replaceAddition(
                    textureAddition.name,
                    MakeGetTexture(multiTexturing ? this.maxTexturesPerBatch : 1)
                );
            }
        }

        if (oldRenderOptions.lighting !== newRenderOptions.lighting)
        {
            var lighting = newRenderOptions.lighting;
            oldRenderOptions.lighting = lighting;

            var lightingAdditions = programManager.getAdditionsByTag('LIGHTING');
            for (i = 0; i < lightingAdditions.length; i++)
            {
                var lightingAddition = lightingAdditions[i];
                lightingAddition.disable = !lighting;
            }

            if (lighting)
            {
                var defineLightsAddition = programManager.getAddition('DefineLights');
                if (defineLightsAddition)
                {
                    defineLightsAddition.additions.fragmentDefine = '#define LIGHT_COUNT ' + this.manager.renderer.config.maxLights;
                }
            }
        }

        if (oldRenderOptions.selfShadow !== newRenderOptions.selfShadow)
        {
            var selfShadow = newRenderOptions.selfShadow;
            oldRenderOptions.selfShadow = selfShadow;

            if (selfShadow)
            {
                programManager.addFeature('SELFSHADOW');
            }
            else
            {
                programManager.removeFeature('SELFSHADOW');
            }
        }

        oldRenderOptions.selfShadowPenumbra = newRenderOptions.selfShadowPenumbra;
        oldRenderOptions.selfShadowThreshold = newRenderOptions.selfShadowThreshold;

        if (oldRenderOptions.smoothPixelArt !== newRenderOptions.smoothPixelArt)
        {
            var smoothPixelArt = newRenderOptions.smoothPixelArt;
            oldRenderOptions.smoothPixelArt = smoothPixelArt;

            var smoothPixelArtAddition = programManager.getAddition('SmoothPixelArt');
            if (smoothPixelArtAddition)
            {
                smoothPixelArtAddition.disable = !smoothPixelArt;
            }
        }

        if (oldRenderOptions.texRes !== newRenderOptions.texRes)
        {
            var texRes = newRenderOptions.texRes;
            oldRenderOptions.texRes = texRes;

            var texResAddition = programManager.getAddition('GetTexRes');
            if (texResAddition)
            {
                texResAddition.disable = !texRes;
            }
        }
    },

    /**
     * Draw then empty the current batch.
     *
     * This method is called automatically, by either this node or the manager,
     * when the batch is full, or when something else needs to be rendered.
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.BatchHandlerQuad#run
     * @since 4.0.0
     * @param {Phaser.Renderer.WebGL.DrawingContext} drawingContext - The current drawing context.
     */
    run: function (drawingContext)
    {
        if (this.instanceCount === 0) { return; }

        this.onRunBegin(drawingContext);

        // Finalize the current batch entry.
        this.pushCurrentBatchEntry();

        var programManager = this.programManager;

        var bytesPerIndexPerInstance = this.bytesPerIndexPerInstance;
        var indicesPerInstance = this.indicesPerInstance;
        var renderer = this.manager.renderer;
        var vertexBuffer = this.vertexBufferLayout.buffer;
        var batchEntries = this.batchEntries;
        var batchEntryPool = this._batchEntryPool;
        var texRes = this.renderOptions.texRes;

        // Update vertex buffers.
        // Because we frequently aren't filling the entire buffer,
        // we need to update the buffer with the correct size.
        vertexBuffer.update(this.instanceCount * this.bytesPerInstance);

        // These uniforms depend on the drawing context, not on the entry,
        // so they are set once for the whole batch.
        this.setupUniforms(drawingContext);

        var subBatches = batchEntries.length;
        var programSuite = null;
        var lastUnit = -1;
        var lastProgram = null;

        for (var i = 0; i < subBatches; i++)
        {
            var entry = batchEntries[i];

            // Only look for another shader program
            // if the number of textures has changed.
            if (entry.unit !== lastUnit || !programSuite)
            {
                this.finalizeTextureCount(entry.unit);

                programSuite = programManager.getCurrentProgramSuite();

                lastUnit = entry.unit;
            }

            if (programSuite)
            {
                var program = programSuite.program;
                var vao = programSuite.vao;

                if (texRes)
                {
                    this.setupTextureUniforms(entry.texture);
                }

                // The uniforms only need to be applied when the program changes,
                // or when the texture uniforms may have changed.
                if (texRes || program !== lastProgram)
                {
                    programManager.applyUniforms(program);

                    lastProgram = program;
                }

                renderer.drawElements(
                    drawingContext,
                    entry.texture,
                    program,
                    vao,
                    entry.count * indicesPerInstance,
                    entry.start * bytesPerIndexPerInstance,
                    this.topology
                );
            }

            // Recycle the entry.
            entry.texture.length = 0;
            batchEntryPool.push(entry);
        }

        // Reset batch accumulation.
        this.instanceCount = 0;
        this.currentBatchEntry.start = 0;
        batchEntries.length = 0;

        this.onRunEnd(drawingContext);
    },

    /**
     * Add a quad to the batch.
     *
     * For compatibility with TRIANGLE_STRIP rendering,
     * the vertices are written into the buffer in the order:
     *
     * - Bottom-left
     * - Top-left
     * - Bottom-right
     * - Top-right
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.BatchHandlerQuad#batch
     * @since 4.0.0
     * @param {Phaser.Renderer.WebGL.DrawingContext} currentContext - The current drawing context.
     * @param {Phaser.Renderer.WebGL.Wrappers.WebGLTextureWrapper} glTexture - The texture to render.
     * @param {number} x0 - The x coordinate of the top-left corner.
     * @param {number} y0 - The y coordinate of the top-left corner.
     * @param {number} x1 - The x coordinate of the bottom-left corner.
     * @param {number} y1 - The y coordinate of the bottom-left corner.
     * @param {number} x2 - The x coordinate of the top-right corner.
     * @param {number} y2 - The y coordinate of the top-right corner.
     * @param {number} x3 - The x coordinate of the bottom-right corner.
     * @param {number} y3 - The y coordinate of the bottom-right corner.
     * @param {number} texX - The left u coordinate (0-1).
     * @param {number} texY - The top v coordinate (0-1).
     * @param {number} texWidth - The width of the texture (0-1).
     * @param {number} texHeight - The height of the texture (0-1).
     * @param {number} tintMode - The tint mode to use.
     * @param {number} tintTL - The top-left tint color.
     * @param {number} tintBL - The bottom-left tint color.
     * @param {number} tintTR - The top-right tint color.
     * @param {number} tintBR - The bottom-right tint color.
     * @param {Phaser.Types.Renderer.WebGL.RenderNodes.BatchHandlerQuadRenderOptions} renderOptions - Optional render features.
     * @param {number} [tint2TL] - The secondary tint color for the top-left corner.
     * @param {number} [tint2BL] - The secondary tint color for the bottom-left corner.
     * @param {number} [tint2TR] - The secondary tint color for the top-right corner.
     * @param {number} [tint2BR] - The secondary tint color for the bottom-right corner.
     * @param {...*} [args] - Additional arguments for subclasses.
     */
    batch: function (
        currentContext,
        glTexture,
        x0, y0,
        x1, y1,
        x2, y2,
        x3, y3,
        texX, texY,
        texWidth, texHeight,
        tintMode,
        tintTL, tintBL, tintTR, tintBR,
        renderOptions,
        tint2TL, tint2BL, tint2TR, tint2BR
    )
    {
        if (this.instanceCount === 0)
        {
            this.manager.setCurrentBatchNode(this, currentContext);
        }

        // Check render options and run the batch if they differ.
        renderOptions.alphaStrategy = currentContext.alphaStrategy;
        this.updateRenderOptions(renderOptions);
        if (this._renderOptionsChanged)
        {
            this.run(currentContext);
            this.updateShaderConfig();
        }

        // Process textures and get relevant data.
        var textureDatum = this.batchTextures(glTexture, renderOptions);

        // Pack tint mode with secondary tint colors.
        // Assign default secondary tint colors if not provided.
        if (tint2TL === undefined)
        {
            tint2TL = tintMode << 24;
            tint2BL = tint2TL;
            tint2TR = tint2TL;
            tint2BR = tint2TL;
        }
        else
        {
            tint2TL = getTint(tint2TL, tintMode / 255);
            tint2BL = getTint(tint2BL, tintMode / 255);
            tint2TR = getTint(tint2TR, tintMode / 255);
            tint2BR = getTint(tint2BR, tintMode / 255);
        }

        // Update the vertex buffer.
        var vertexOffset32 = this.instanceCount * this.floatsPerInstance;
        var vertexBuffer = this.vertexBufferLayout.buffer;
        var vertexViewF32 = vertexBuffer.viewF32;
        var vertexViewU32 = vertexBuffer.viewU32;

        // Bottom-left
        vertexViewF32[vertexOffset32++] = x1;
        vertexViewF32[vertexOffset32++] = y1;
        vertexViewF32[vertexOffset32++] = texX;
        vertexViewF32[vertexOffset32++] = texY + texHeight;
        vertexViewF32[vertexOffset32++] = textureDatum;
        vertexViewU32[vertexOffset32++] = tint2BL;
        vertexViewU32[vertexOffset32++] = tintBL;

        // Top-left
        vertexViewF32[vertexOffset32++] = x0;
        vertexViewF32[vertexOffset32++] = y0;
        vertexViewF32[vertexOffset32++] = texX;
        vertexViewF32[vertexOffset32++] = texY;
        vertexViewF32[vertexOffset32++] = textureDatum;
        vertexViewU32[vertexOffset32++] = tint2TL;
        vertexViewU32[vertexOffset32++] = tintTL;

        // Bottom-right
        vertexViewF32[vertexOffset32++] = x3;
        vertexViewF32[vertexOffset32++] = y3;
        vertexViewF32[vertexOffset32++] = texX + texWidth;
        vertexViewF32[vertexOffset32++] = texY + texHeight;
        vertexViewF32[vertexOffset32++] = textureDatum;
        vertexViewU32[vertexOffset32++] = tint2BR;
        vertexViewU32[vertexOffset32++] = tintBR;

        // Top-right
        vertexViewF32[vertexOffset32++] = x2;
        vertexViewF32[vertexOffset32++] = y2;
        vertexViewF32[vertexOffset32++] = texX + texWidth;
        vertexViewF32[vertexOffset32++] = texY;
        vertexViewF32[vertexOffset32++] = textureDatum;
        vertexViewU32[vertexOffset32++] = tint2TR;
        vertexViewU32[vertexOffset32++] = tintTR;

        // Increment the instance count.
        this.instanceCount++;
        this.currentBatchEntry.count++;

        // Check whether the batch should be rendered immediately.
        // This guarantees that none of the arrays are full above.
        if (this.instanceCount === this.instancesPerBatch)
        {
            this.run(currentContext);

            // Now the batch is empty.
        }
    },

    /**
     * Add a quad to the batch, taking its vertices, texture coordinates
     * and tint colors from lists and objects, rather than from arguments.
     *
     * This draws exactly what `batch` draws. The difference is in how it is called.
     * `batch` takes 24 arguments, most of which are numbers that JavaScript
     * has to store on the heap to pass to it, so every quad creates garbage.
     * This method reads them from typed arrays and writes them to the batch directly.
     * `SubmitterQuad` uses it for every quad, unless the batch handler has
     * a `batch` method of its own.
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.BatchHandlerQuad#batchQuad
     * @since 4.3.0
     * @param {Phaser.Renderer.WebGL.DrawingContext} currentContext - The current drawing context.
     * @param {Phaser.Renderer.WebGL.Wrappers.WebGLTextureWrapper} glTexture - The texture to render.
     * @param {Float32Array} quad - The x and y coordinates of the corners of the quad, in the order top-left, bottom-left, bottom-right, top-right. This is the order `TransformMatrix.setQuad` uses.
     * @param {object} uvSource - An object with `u0`, `v0`, `u1` and `v1` properties, the texture coordinates of the left, top, right and bottom of the quad (0-1). A Frame is such an object.
     * @param {Uint32Array} tints - Eight colors. The first four are the tint colors, in the order top-left, bottom-left, top-right, bottom-right. The last four are the secondary tint colors, in the same order, with the tint mode in their top 8 bits.
     * @param {Phaser.Types.Renderer.WebGL.RenderNodes.BatchHandlerQuadRenderOptions} renderOptions - Optional render features.
     */
    batchQuad: function (currentContext, glTexture, quad, uvSource, tints, renderOptions)
    {
        if (this.instanceCount === 0)
        {
            this.manager.setCurrentBatchNode(this, currentContext);
        }

        // Check render options and run the batch if they differ.
        renderOptions.alphaStrategy = currentContext.alphaStrategy;
        this.updateRenderOptions(renderOptions);
        if (this._renderOptionsChanged)
        {
            this.run(currentContext);
            this.updateShaderConfig();
        }

        // Process textures and get relevant data.
        var textureDatum = this.batchTextures(glTexture, renderOptions);

        // `batch` is given the position and size of the texture coordinates,
        // and adds them together. Do the same here, so the results are identical.
        var u0 = uvSource.u0;
        var v0 = uvSource.v0;
        var u1 = u0 + (uvSource.u1 - u0);
        var v1 = v0 + (uvSource.v1 - v0);

        // Update the vertex buffer.
        var vertexOffset32 = this.instanceCount * this.floatsPerInstance;
        var vertexBuffer = this.vertexBufferLayout.buffer;
        var vertexViewF32 = vertexBuffer.viewF32;
        var vertexViewU32 = vertexBuffer.viewU32;

        // Bottom-left
        vertexViewF32[vertexOffset32++] = quad[2];
        vertexViewF32[vertexOffset32++] = quad[3];
        vertexViewF32[vertexOffset32++] = u0;
        vertexViewF32[vertexOffset32++] = v1;
        vertexViewF32[vertexOffset32++] = textureDatum;
        vertexViewU32[vertexOffset32++] = tints[5];
        vertexViewU32[vertexOffset32++] = tints[1];

        // Top-left
        vertexViewF32[vertexOffset32++] = quad[0];
        vertexViewF32[vertexOffset32++] = quad[1];
        vertexViewF32[vertexOffset32++] = u0;
        vertexViewF32[vertexOffset32++] = v0;
        vertexViewF32[vertexOffset32++] = textureDatum;
        vertexViewU32[vertexOffset32++] = tints[4];
        vertexViewU32[vertexOffset32++] = tints[0];

        // Bottom-right
        vertexViewF32[vertexOffset32++] = quad[4];
        vertexViewF32[vertexOffset32++] = quad[5];
        vertexViewF32[vertexOffset32++] = u1;
        vertexViewF32[vertexOffset32++] = v1;
        vertexViewF32[vertexOffset32++] = textureDatum;
        vertexViewU32[vertexOffset32++] = tints[7];
        vertexViewU32[vertexOffset32++] = tints[3];

        // Top-right
        vertexViewF32[vertexOffset32++] = quad[6];
        vertexViewF32[vertexOffset32++] = quad[7];
        vertexViewF32[vertexOffset32++] = u1;
        vertexViewF32[vertexOffset32++] = v0;
        vertexViewF32[vertexOffset32++] = textureDatum;
        vertexViewU32[vertexOffset32++] = tints[6];
        vertexViewU32[vertexOffset32++] = tints[2];

        // Increment the instance count.
        this.instanceCount++;
        this.currentBatchEntry.count++;

        // Check whether the batch should be rendered immediately.
        // This guarantees that none of the arrays are full above.
        if (this.instanceCount === this.instancesPerBatch)
        {
            this.run(currentContext);

            // Now the batch is empty.
        }
    },

    /**
     * Add a quad to the batch, using explicit UV coordinates.
     * This is intended for compatibility with mesh rendering.
     *
     * For compatibility with TRIANGLE_STRIP rendering,
     * the vertices are written into the buffer in the order:
     *
     * - Bottom-left
     * - Top-left
     * - Bottom-right
     * - Top-right
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.BatchHandlerQuad#batchWithUV
     * @since 4.2.0
     * @param {Phaser.Renderer.WebGL.DrawingContext} currentContext - The current drawing context.
     * @param {Phaser.Renderer.WebGL.Wrappers.WebGLTextureWrapper} glTexture - The texture to render.
     * @param {number} x0 - The x coordinate of the top-left corner.
     * @param {number} y0 - The y coordinate of the top-left corner.
     * @param {number} x1 - The x coordinate of the bottom-left corner.
     * @param {number} y1 - The y coordinate of the bottom-left corner.
     * @param {number} x2 - The x coordinate of the top-right corner.
     * @param {number} y2 - The y coordinate of the top-right corner.
     * @param {number} x3 - The x coordinate of the bottom-right corner.
     * @param {number} y3 - The y coordinate of the bottom-right corner.
     * @param {number} u0 - The u coordinate of the top-left corner.
     * @param {number} v0 - The v coordinate of the top-left corner.
     * @param {number} u1 - The u coordinate of the bottom-left corner.
     * @param {number} v1 - The v coordinate of the bottom-left corner.
     * @param {number} u2 - The u coordinate of the top-right corner.
     * @param {number} v2 - The v coordinate of the top-right corner.
     * @param {number} u3 - The u coordinate of the bottom-right corner.
     * @param {number} v3 - The v coordinate of the bottom-right corner.
     * @param {number} tintMode - The tint mode to use.
     * @param {number} tintTL - The tint color for the top-left corner.
     * @param {number} tintBL - The tint color for the bottom-left corner.
     * @param {number} tintTR - The tint color for the top-right corner.
     * @param {number} tintBR - The tint color for the bottom-right corner.
     * @param {Phaser.Types.Renderer.WebGL.RenderNodes.BatchHandlerQuadRenderOptions} renderOptions - Optional render features.
     * @param {number} [tint2TL] - The secondary tint color for the top-left corner.
     * @param {number} [tint2BL] - The secondary tint color for the bottom-left corner.
     * @param {number} [tint2TR] - The secondary tint color for the top-right corner.
     * @param {number} [tint2BR] - The secondary tint color for the bottom-right corner.
     * @param {...*} [args] - Additional arguments for subclasses.
     */
    batchWithUV: function (
        currentContext,
        glTexture,
        x0, y0,
        x1, y1,
        x2, y2,
        x3, y3,
        u0, v0,
        u1, v1,
        u2, v2,
        u3, v3,
        tintMode,
        tintTL, tintBL, tintTR, tintBR,
        renderOptions,
        tint2TL, tint2BL, tint2TR, tint2BR
    )
    {
        if (this.instanceCount === 0)
        {
            this.manager.setCurrentBatchNode(this, currentContext);
        }

        // Check render options and run the batch if they differ.
        renderOptions.alphaStrategy = currentContext.alphaStrategy;
        this.updateRenderOptions(renderOptions);
        if (this._renderOptionsChanged)
        {
            this.run(currentContext);
            this.updateShaderConfig();
        }

        // Process textures and get relevant data.
        var textureDatum = this.batchTextures(glTexture, renderOptions);

        // Pack tint mode with secondary tint colors.
        // Assign default secondary tint colors if not provided.
        if (tint2TL === undefined)
        {
            tint2TL = tintMode << 24;
            tint2BL = tint2TL;
            tint2TR = tint2TL;
            tint2BR = tint2TL;
        }
        else
        {
            tint2TL = getTint(tint2TL, tintMode / 255);
            tint2BL = getTint(tint2BL, tintMode / 255);
            tint2TR = getTint(tint2TR, tintMode / 255);
            tint2BR = getTint(tint2BR, tintMode / 255);
        }

        // Update the vertex buffer.
        var vertexOffset32 = this.instanceCount * this.floatsPerInstance;
        var vertexBuffer = this.vertexBufferLayout.buffer;
        var vertexViewF32 = vertexBuffer.viewF32;
        var vertexViewU32 = vertexBuffer.viewU32;

        // Bottom-left
        vertexViewF32[vertexOffset32++] = x1;
        vertexViewF32[vertexOffset32++] = y1;
        vertexViewF32[vertexOffset32++] = u1;
        vertexViewF32[vertexOffset32++] = v1;
        vertexViewF32[vertexOffset32++] = textureDatum;
        vertexViewU32[vertexOffset32++] = tint2BL;
        vertexViewU32[vertexOffset32++] = tintBL;

        // Top-left
        vertexViewF32[vertexOffset32++] = x0;
        vertexViewF32[vertexOffset32++] = y0;
        vertexViewF32[vertexOffset32++] = u0;
        vertexViewF32[vertexOffset32++] = v0;
        vertexViewF32[vertexOffset32++] = textureDatum;
        vertexViewU32[vertexOffset32++] = tint2TL;
        vertexViewU32[vertexOffset32++] = tintTL;

        // Bottom-right
        vertexViewF32[vertexOffset32++] = x3;
        vertexViewF32[vertexOffset32++] = y3;
        vertexViewF32[vertexOffset32++] = u3;
        vertexViewF32[vertexOffset32++] = v3;
        vertexViewF32[vertexOffset32++] = textureDatum;
        vertexViewU32[vertexOffset32++] = tint2BR;
        vertexViewU32[vertexOffset32++] = tintBR;

        // Top-right
        vertexViewF32[vertexOffset32++] = x2;
        vertexViewF32[vertexOffset32++] = y2;
        vertexViewF32[vertexOffset32++] = u2;
        vertexViewF32[vertexOffset32++] = v2;
        vertexViewF32[vertexOffset32++] = textureDatum;
        vertexViewU32[vertexOffset32++] = tint2TR;
        vertexViewU32[vertexOffset32++] = tintTR;

        // Increment the instance count.
        this.instanceCount++;
        this.currentBatchEntry.count++;

        // Check whether the batch should be rendered immediately.
        // This guarantees that none of the arrays are full above.
        if (this.instanceCount === this.instancesPerBatch)
        {
            this.run(currentContext);

            // Now the batch is empty.
        }
    },

    /**
     * Process textures for batching.
     * This method is called automatically by the `batch` method.
     * It returns a piece of data used for various texture tasks,
     * depending on the render options.
     *
     * The texture datum may be used for texture ID or normal map rotation.
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.BatchHandlerQuad#batchTextures
     * @since 4.0.0
     * @param {Phaser.Renderer.WebGL.Wrappers.WebGLTextureWrapper} glTexture - The texture to render.
     * @param {object} renderOptions - The current render options.
     * @return {number} The texture datum.
     */
    batchTextures: function (glTexture, renderOptions)
    {
        var newRenderOptions = this.renderOptions;

        // Texture data, used for either texture ID or normal map rotation.
        var textureDatum = 0;

        var currentBatchEntry = this.currentBatchEntry;
        if (newRenderOptions.multiTexturing)
        {
            // Multi Texture

            // Check if the texture is already in the batch.
            // This could be a very expensive operation if we're not careful.
            // If we just use `batchTextures.indexOf`, a linear search,
            // we can use up to 20% of a frame budget.
            // Instead, we cache the texture unit index on the texture itself,
            // so we can immediately tell whether it's in the batch.
            // We reset this value when we flush the batch.

            textureDatum = glTexture.batchUnit;
            if (textureDatum === -1)
            {
                if (currentBatchEntry.texture.length === this.maxTexturesPerBatch)
                {
                    // Commit the current batch entry and start a new one.
                    this.pushCurrentBatchEntry();
                    currentBatchEntry = this.currentBatchEntry;
                }
                textureDatum = currentBatchEntry.unit;
                glTexture.batchUnit = textureDatum;
                currentBatchEntry.texture[textureDatum] = glTexture;
                currentBatchEntry.unit++;
            }
        }
        else if (newRenderOptions.lighting)
        {
            textureDatum = renderOptions.lighting.normalMapRotation;

            var normalGLTexture = renderOptions.lighting.normalGLTexture;
            if (
                currentBatchEntry.texture[0] !== glTexture ||
                currentBatchEntry.texture[1] !== normalGLTexture
            )
            {
                this.pushCurrentBatchEntry();

                // // Complete the entire batch if the texture changes.
                // this.run(currentContext);

                // Current batch entry has been redefined.
                currentBatchEntry = this.currentBatchEntry;
                glTexture.batchUnit = 0;
                normalGLTexture.batchUnit = 1;
                currentBatchEntry.texture[0] = glTexture;
                currentBatchEntry.texture[1] = normalGLTexture;
                currentBatchEntry.unit = 2;
            }
        }
        else if (currentBatchEntry.texture[0] !== glTexture)
        {
            // Single texture.
            this.pushCurrentBatchEntry();

            // Current batch entry has been redefined.
            currentBatchEntry = this.currentBatchEntry;
            glTexture.batchUnit = 0;
            currentBatchEntry.texture[0] = glTexture;
            currentBatchEntry.unit = 1;
        }

        return textureDatum;
    },

    /**
     * Push the current batch entry to the batch entry list,
     * and create a new batch entry for future use.
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.BatchHandlerQuad#pushCurrentBatchEntry
     * @since 4.0.0
     */
    pushCurrentBatchEntry: function ()
    {
        if (this.currentBatchEntry.count < 1)
        {
            return;
        }

        this.batchEntries.push(this.currentBatchEntry);

        // Clear unit assignment on textures.
        var texture = this.currentBatchEntry.texture;
        for (var i = 0; i < texture.length; i++)
        {
            texture[i].batchUnit = -1;
        }

        // Use an entry which has already been drawn, if there is one.
        var entry = this._batchEntryPool.pop();

        if (entry)
        {
            entry.start = this.instanceCount;
            entry.count = 0;
            entry.unit = 0;
        }
        else
        {
            entry = {
                start: this.instanceCount,
                count: 0,
                unit: 0,
                texture: []
            };
        }

        this.currentBatchEntry = entry;
    }
});

module.exports = BatchHandlerQuad;

/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var Class = require('../../../../utils/Class');
var ProgramManager = require('../../ProgramManager');
var WebGLVertexBufferLayoutWrapper = require('../../wrappers/WebGLVertexBufferLayoutWrapper');
var RenderNode = require('../RenderNode');

var ShaderSourceFS = require('../../shaders/SkyStars-frag');
var ShaderSourceVS = require('../../shaders/SkyStars-vert');

//  How many stars are drawn in one call
var BATCH_SIZE = 2048;

/**
 * @classdesc
 * This RenderNode draws the stars of a Sky Game Object.
 *
 * The stars are instances of a single quad. The only thing stored for each one
 * is its index, which the vertex shader turns into a position, a layer and a
 * color. The same small buffer of indices is shared by every Sky, so stars
 * take no memory of their own, however many there are.
 *
 * It is a Stand-Alone Render Node, meaning that it does not batch with other objects.
 * It draws each set of stars in one call, or one for every 2048 stars.
 *
 * @class SubmitterSkyStars
 * @extends Phaser.Renderer.WebGL.RenderNodes.RenderNode
 * @memberof Phaser.Renderer.WebGL.RenderNodes
 * @constructor
 * @since 4.3.0
 *
 * @param {Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager} manager - The manager that owns this RenderNode.
 */
var SubmitterSkyStars = new Class({

    Extends: RenderNode,

    initialize:

    function SubmitterSkyStars (manager)
    {
        RenderNode.call(this, 'SubmitterSkyStars', manager);

        var renderer = manager.renderer;
        var i;

        /**
         * The vertex buffer layout for this RenderNode.
         * It holds the 4 corners of a star.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.SubmitterSkyStars#vertexBufferLayout
         * @type {Phaser.Renderer.WebGL.Wrappers.WebGLVertexBufferLayoutWrapper}
         * @since 4.3.0
         * @readonly
         */
        this.vertexBufferLayout = new WebGLVertexBufferLayoutWrapper(
            renderer,
            {
                usage: 'STATIC_DRAW',
                count: 4,
                layout: [
                    {
                        name: 'inVertex',
                        size: 1,
                        type: 'FLOAT',
                        normalized: false
                    }
                ]
            },
            null
        );

        /**
         * The instance buffer layout for this RenderNode.
         * It holds the index of each star in a draw call.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.SubmitterSkyStars#instanceBufferLayout
         * @type {Phaser.Renderer.WebGL.Wrappers.WebGLVertexBufferLayoutWrapper}
         * @since 4.3.0
         * @readonly
         */
        this.instanceBufferLayout = new WebGLVertexBufferLayoutWrapper(
            renderer,
            {
                usage: 'STATIC_DRAW',
                instanceDivisor: 1,
                count: BATCH_SIZE,
                layout: [
                    {
                        name: 'inIndex',
                        size: 1,
                        type: 'FLOAT',
                        normalized: false
                    }
                ]
            },
            null
        );

        var vertexBuffer = this.vertexBufferLayout.buffer;

        for (i = 0; i < 4; i++)
        {
            vertexBuffer.viewF32[i] = i;
        }

        vertexBuffer.update();

        var instanceBuffer = this.instanceBufferLayout.buffer;

        for (i = 0; i < BATCH_SIZE; i++)
        {
            instanceBuffer.viewF32[i] = i;
        }

        instanceBuffer.update();

        /**
         * The program manager used to create and manage the shader program.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.SubmitterSkyStars#programManager
         * @type {Phaser.Renderer.WebGL.ProgramManager}
         * @since 4.3.0
         */
        this.programManager = new ProgramManager(
            renderer,
            [ this.vertexBufferLayout, this.instanceBufferLayout ]
        );

        this.programManager.setBaseShader('SkyStars', ShaderSourceVS, ShaderSourceFS);
        this.programManager.setUniform('uMainSampler', 0);

        /**
         * The values of the uniforms, kept so that no arrays are created as the stars are drawn.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.SubmitterSkyStars#_uniforms
         * @type {object}
         * @private
         * @since 4.3.0
         */
        this._uniforms = {
            uOrigin: [ 0, 0 ],
            uAxes: [ 1, 0, 0, 1 ],
            uSize: [ 0, 0, 0, 0 ],
            uScroll: [ 0, 0, 0, 0 ],
            uField: [ 0, 0, 0, 0 ],
            uStar: [ 0, 0, 0, 0 ],
            uColorNear: [ 0, 0, 0, 0 ],
            uColorFar: [ 0, 0, 0, 0 ],
            uFrame: [ 0, 0, 0, 0 ]
        };

        /**
         * The texture of the stars being drawn.
         *
         * @name Phaser.Renderer.WebGL.RenderNodes.SubmitterSkyStars#_textures
         * @type {Phaser.Renderer.WebGL.Wrappers.WebGLTextureWrapper[]}
         * @private
         * @since 4.3.0
         */
        this._textures = [ null ];
    },

    /**
     * Draws all of the stars of a Sky.
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.SubmitterSkyStars#run
     * @since 4.3.0
     *
     * @param {Phaser.Renderer.WebGL.DrawingContext} drawingContext - The current drawing context.
     * @param {Phaser.GameObjects.Sky} sky - The Sky being rendered.
     * @param {Phaser.Cameras.Scene2D.Camera} camera - The Camera the stars scroll with.
     * @param {Float32Array} [quad] - The corners of the Sky in the framebuffer: top-left, bottom-left, bottom-right and top-right. If not given, the Sky is drawn at its own size from the top-left of the framebuffer.
     */
    run: function (drawingContext, sky, camera, quad)
    {
        var programManager = this.programManager;
        var programSuite = programManager.getCurrentProgramSuite();

        if (!programSuite)
        {
            return;
        }

        this.manager.startStandAloneRender();

        this.onRunBegin(drawingContext);

        var renderer = this.manager.renderer;
        var program = programSuite.program;
        var uniforms = this._uniforms;
        var textures = this._textures;
        var width = sky.width;
        var height = sky.height;
        var key;

        var origin = uniforms.uOrigin;
        var axes = uniforms.uAxes;
        var size = uniforms.uSize;
        var scroll = uniforms.uScroll;
        var field = uniforms.uField;
        var star = uniforms.uStar;

        if (quad)
        {
            origin[0] = quad[0];
            origin[1] = quad[1];
            axes[0] = (quad[6] - quad[0]) / width;
            axes[1] = (quad[7] - quad[1]) / width;
            axes[2] = (quad[2] - quad[0]) / height;
            axes[3] = (quad[3] - quad[1]) / height;
        }
        else
        {
            origin[0] = 0;
            origin[1] = 0;
            axes[0] = 1;
            axes[1] = 0;
            axes[2] = 0;
            axes[3] = 1;
        }

        size[0] = width;
        size[1] = height;

        renderer.setProjectionMatrixFromDrawingContext(drawingContext);

        programManager.setUniform('uProjectionMatrix', renderer.projectionMatrix.val);

        for (var i = 0; i < sky.stars.length; i++)
        {
            var stars = sky.stars[i];
            var count = Math.floor(stars.count);
            var frame = stars.frame;

            if (!stars.visible || count < 1)
            {
                continue;
            }

            var x = stars.originX * width;
            var y = stars.originY * height;
            var ratio = frame.cutHeight / frame.cutWidth;

            size[2] = x;
            size[3] = y;

            scroll[0] = stars.scrollX + camera.scrollX * stars.cameraFactorX;
            scroll[1] = stars.scrollY + camera.scrollY * stars.cameraFactorY;
            scroll[2] = stars.scrollZ;

            field[0] = Math.max(1, Math.floor(stars.layers));
            field[1] = (stars.seed * 0.618034) % 1;
            field[2] = stars.farSpeed;
            field[3] = 0;

            if (stars.is3D)
            {
                //  How far the furthest corner of the Sky is from the point the stars come from
                x = Math.max(x, width - x);
                y = Math.max(y, height - y);

                field[3] = Math.sqrt(x * x + y * y);
            }

            star[0] = stars.size;
            star[1] = stars.size * ratio;
            star[2] = stars.farSize;
            star[3] = stars.farSize * ratio;

            this.setColor(uniforms.uColorNear, stars.color, stars.alpha * sky.alpha);
            this.setColor(uniforms.uColorFar, stars.farColor, stars.farAlpha * sky.alpha);

            uniforms.uFrame[0] = frame.u0;
            uniforms.uFrame[1] = frame.v0;
            uniforms.uFrame[2] = frame.u1;
            uniforms.uFrame[3] = frame.v1;

            textures[0] = frame.glTexture;

            for (var first = 0; first < count; first += BATCH_SIZE)
            {
                scroll[3] = first;

                for (key in uniforms)
                {
                    programManager.setUniform(key, uniforms[key]);
                }

                programManager.applyUniforms(program);

                renderer.drawInstancedArrays(
                    drawingContext,
                    textures,
                    program,
                    programSuite.vao,
                    0,
                    4,
                    Math.min(BATCH_SIZE, count - first)
                );
            }
        }

        textures[0] = null;

        this.onRunEnd(drawingContext);
    },

    /**
     * Writes a color and an alpha into a uniform.
     *
     * @method Phaser.Renderer.WebGL.RenderNodes.SubmitterSkyStars#setColor
     * @private
     * @since 4.3.0
     *
     * @param {number[]} out - The uniform to write to.
     * @param {number} color - The color, as 0xRRGGBB.
     * @param {number} alpha - The alpha.
     */
    setColor: function (out, color, alpha)
    {
        out[0] = ((color >> 16) & 0xff) / 255;
        out[1] = ((color >> 8) & 0xff) / 255;
        out[2] = (color & 0xff) / 255;
        out[3] = alpha;
    }

});

module.exports = SubmitterSkyStars;

/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var SubmitterSkyStars = require('../../renderer/webgl/renderNodes/submitter/SubmitterSkyStars');
var SkyFrag = require('../../renderer/webgl/shaders/Sky-frag');
var Class = require('../../utils/Class');
var GetFastValue = require('../../utils/object/GetFastValue');
var UUID = require('../../utils/string/UUID');
var Components = require('../components');
var Shader = require('../shader/Shader');
var BakeSkyRamp = require('./BakeSkyRamp');
var GetSkyStops = require('./GetSkyStops');
var SkyPresets = require('./SkyPresets');
var SkyRender = require('./SkyRender');
var SkyStars = require('./SkyStars');

/**
 * @classdesc
 * A Sky Game Object.
 *
 * A Sky is a rectangle filled with a vertical gradient which is cut into
 * chunky horizontal bands, like the raster skies of 16-bit games. It can also
 * draw fields of stars over itself.
 *
 * You only give it the key colors, as you would the stops of a gradient in
 * an art package, and it blends between them. Each band is `bandHeight`
 * pixels tall, and is a single flat color.
 *
 * ```javascript
 * //  Two colors, from the top of the screen to the bottom
 * this.add.sky([ 0x1e6fd9, 0xd8f1ff ]);
 *
 * //  Colors placed at a percentage of the way down, in bands 32 pixels tall
 * this.add.sky([ [ '#1b1446', 0 ], [ '#d9455f', 60 ], [ '#ffd166', 100 ] ]).setBandHeight(32);
 *
 * //  A preset, with stars
 * this.add.sky('night').addStars();
 * ```
 *
 * By default a Sky fills the game, has its origin at its top-left, and has a
 * scroll factor of 0, so it stays still as the Camera moves. Being a
 * rectangle, you can give it another position and size, and change its
 * scroll factor.
 *
 * Although a Sky doesn't move, its colors can follow the Camera's vertical
 * scroll. Make the colors cover more pixels than the Sky is tall with
 * `setGradientHeight`, and say how much of the Camera's scroll they follow.
 * The Sky then shows a part of the gradient, which changes as the Camera
 * moves up and down, such as a sky which darkens as the player drops into a
 * pit. The Camera's horizontal scroll never changes the colors.
 *
 * The colors can also be scrolled by hand with `scrollY`, or at a constant
 * speed with `scrollSpeed`. Set `repeat` to have them wrap around forever.
 *
 * The colors are held in a texture 256 pixels wide and 1 pixel tall, which
 * is all the texture memory a Sky uses. It is drawn in a single draw call,
 * as is each set of stars. A Sky has no Canvas renderer.
 *
 * Like any Game Object, a Sky can be masked, such as with a Text object
 * to fill the text with its bands, or drawn to a Dynamic Texture.
 *
 * @class Sky
 * @extends Phaser.GameObjects.Shader
 * @memberof Phaser.GameObjects
 * @constructor
 * @webglOnly
 * @since 4.3.0
 *
 * @extends Phaser.GameObjects.Components.AlphaSingle
 *
 * @param {Phaser.Scene} scene - The Scene to which this Game Object belongs.
 * @param {(string|Phaser.Types.GameObjects.Sky.SkyColor[]|Phaser.Types.GameObjects.Sky.SkyConfig)} [config='day'] - The colors of the Sky, from top to bottom: an array of colors, or the name of a preset. Or, a configuration object.
 * @param {number} [x=0] - The horizontal position of this Game Object.
 * @param {number} [y=0] - The vertical position of this Game Object.
 * @param {number} [width] - The width of the Game Object. The default is the width of the game.
 * @param {number} [height] - The height of the Game Object. The default is the height of the game.
 */
var Sky = new Class({

    Extends: Shader,

    Mixins: [
        Components.AlphaSingle,
        SkyRender
    ],

    initialize:

    function Sky (scene, config, x, y, width, height)
    {
        //  Anything but a configuration object is the colors
        if (!config || typeof config !== 'object' || Array.isArray(config))
        {
            config = { colors: config };
        }

        if (width === undefined) { width = scene.sys.scale.width; }
        if (height === undefined) { height = scene.sys.scale.height; }

        Shader.call(this, scene, {
            name: 'Sky',
            fragmentSource: SkyFrag,
            initialUniforms: {
                uRampSampler: 0
            },
            setupUniforms: this._setupUniforms
        }, x, y, width, height);

        this.type = 'Sky';

        /**
         * The colors of the Sky, as the stops they were read into,
         * sorted from the top of the Sky to the bottom.
         *
         * To change the colors, call `setColors`.
         *
         * @name Phaser.GameObjects.Sky#stops
         * @type {Phaser.Types.GameObjects.Sky.SkyStop[]}
         * @readonly
         * @since 4.3.0
         */
        this.stops = [];

        /**
         * The height of each band of color, in pixels.
         *
         * Set this to 0 for a smooth gradient with no bands.
         *
         * @name Phaser.GameObjects.Sky#bandHeight
         * @type {number}
         * @default 16
         * @since 4.3.0
         */
        this.bandHeight = GetFastValue(config, 'bandHeight', 16);

        /**
         * How much each band blends towards the next, from 0 to 1.
         * At 0 each band is one flat color, and at 1 the Sky is a smooth gradient.
         *
         * @name Phaser.GameObjects.Sky#smoothness
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.smoothness = GetFastValue(config, 'smoothness', 0);

        /**
         * How many pixels the colors cover, from the first to the last.
         *
         * At 0, which is the default, they cover the height of the Sky.
         * Set it higher than the Sky is tall and the Sky shows a part of
         * the colors, which `scrollY` and `cameraFactor` then move through.
         *
         * @name Phaser.GameObjects.Sky#gradientHeight
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.gradientHeight = GetFastValue(config, 'gradientHeight', 0);

        /**
         * How far down the colors the top of the Sky is, in pixels.
         * Change this to scroll the colors by hand.
         *
         * @name Phaser.GameObjects.Sky#scrollY
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.scrollY = GetFastValue(config, 'scrollY', 0);

        /**
         * How fast `scrollY` changes by itself, in pixels per second.
         * A positive value moves the colors up the Sky, and a negative value moves them down.
         *
         * @name Phaser.GameObjects.Sky#scrollSpeed
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.scrollSpeed = GetFastValue(config, 'scrollSpeed', 0);

        /**
         * How much of the Camera's vertical scroll is added to `scrollY`.
         *
         * At 0 the Camera doesn't change the colors. At 1 the colors move
         * as fast as the world does, so if `gradientHeight` is the height
         * of your world, each color belongs to a height in it.
         *
         * The Camera's horizontal scroll never changes the colors.
         *
         * @name Phaser.GameObjects.Sky#cameraFactor
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.cameraFactor = GetFastValue(config, 'cameraFactor', 0);

        /**
         * What moves when the colors scroll.
         *
         * If `false`, the bands stay where they are and the colors move through them.
         * If `true`, the bands themselves move, as a tall image of them would.
         *
         * @name Phaser.GameObjects.Sky#scrollBands
         * @type {boolean}
         * @default false
         * @since 4.3.0
         */
        this.scrollBands = GetFastValue(config, 'scrollBands', false);

        /**
         * Do the colors repeat when they are scrolled past their end?
         * If not, the first and last colors carry on forever.
         *
         * For colors which repeat without a seam, make the last color the same as the first.
         *
         * @name Phaser.GameObjects.Sky#repeat
         * @type {boolean}
         * @default false
         * @since 4.3.0
         */
        this.repeat = GetFastValue(config, 'repeat', false);

        /**
         * The fields of stars drawn over this Sky, in the order they are drawn.
         * Add to this with `addStars`.
         *
         * @name Phaser.GameObjects.Sky#stars
         * @type {Phaser.GameObjects.SkyStars[]}
         * @since 4.3.0
         */
        this.stars = [];

        /**
         * The RenderNode which draws the stars. It is shared by every Sky.
         * It is `null` until this Sky is given stars.
         *
         * @name Phaser.GameObjects.Sky#starsNode
         * @type {?Phaser.Renderer.WebGL.RenderNodes.SubmitterSkyStars}
         * @since 4.3.0
         */
        this.starsNode = null;

        /**
         * The Camera which is drawing this Sky.
         * This is not the Camera its filters use, so the Sky can follow the Camera of the Scene.
         *
         * @name Phaser.GameObjects.Sky#_camera
         * @type {?Phaser.Cameras.Scene2D.Camera}
         * @private
         * @since 4.3.0
         */
        this._camera = null;

        /**
         * The pixels of the texture which holds the colors.
         *
         * @name Phaser.GameObjects.Sky#_ramp
         * @type {Uint8Array}
         * @private
         * @since 4.3.0
         */
        this._ramp = new Uint8Array(1024);

        /**
         * The values of the `uSky` uniform.
         *
         * @name Phaser.GameObjects.Sky#_uSky
         * @type {number[]}
         * @private
         * @since 4.3.0
         */
        this._uSky = [ 0, 0, 0, 0 ];

        /**
         * The values of the `uScroll` uniform.
         *
         * @name Phaser.GameObjects.Sky#_uScroll
         * @type {number[]}
         * @private
         * @since 4.3.0
         */
        this._uScroll = [ 0, 0, 0, 0 ];

        this.setOrigin(0, 0);
        this.setScrollFactor(0, 0);
        this.setAlpha(GetFastValue(config, 'alpha', 1));
        this.setColors(config.colors);

        var stars = config.stars;

        if (stars)
        {
            if (!Array.isArray(stars))
            {
                stars = [ stars ];
            }

            for (var i = 0; i < stars.length; i++)
            {
                this.addStars(stars[i]);
            }
        }
    },

    //  Overrides Game Object method
    addedToScene: function ()
    {
        this.scene.sys.updateList.add(this);
    },

    //  Overrides Game Object method
    removedFromScene: function ()
    {
        this.scene.sys.updateList.remove(this);
    },

    /**
     * Sets the colors of the Sky, from its top to its bottom.
     *
     * You only need to give the key colors, and the Sky blends between them.
     * Give it an array, where each entry is one of:
     *
     * - A color, such as `0xff0000` or `'#ff0000'`. These are spaced evenly.
     * - An array of a color and how far down the Sky it is, as a percentage, such as `[ 0xff0000, 25 ]`.
     *   It can have an alpha too, from 0 to 1, as a third entry.
     * - An object with `color`, `percent` and `alpha` properties.
     *
     * Or, give it the name of a preset from `Phaser.GameObjects.Sky.Presets`:
     * `day`, `dawn`, `sunset`, `dusk`, `night` or `rainbow`.
     *
     * Two colors at the same percentage make a hard edge.
     *
     * This updates a small texture, so the colors can be changed as often as you like.
     *
     * @method Phaser.GameObjects.Sky#setColors
     * @since 4.3.0
     *
     * @param {(string|Phaser.Types.GameObjects.Sky.SkyColor|Phaser.Types.GameObjects.Sky.SkyColor[])} [colors='day'] - The colors, or the name of a preset.
     *
     * @return {this} This Sky instance.
     */
    setColors: function (colors)
    {
        this.stops = GetSkyStops(colors);

        var data = BakeSkyRamp(this.stops, this._ramp);
        var width = data.length / 4;
        var texture = this.textures[0];

        if (texture)
        {
            var glTexture = texture.source[0].glTexture;

            glTexture.update(data, width, 1, false, glTexture.wrapS, glTexture.wrapT, glTexture.minFilter, glTexture.magFilter, glTexture.format);
        }
        else
        {
            var renderer = this.scene.sys.renderer;
            var textures = this.scene.sys.textures;
            var gl = renderer.gl;
            var key = UUID();

            while (textures.exists(key))
            {
                key = UUID();
            }

            //  The colors are blended across the pixels, even in a pixel art game
            this.setTextures([
                textures.addGLTexture(key, renderer.createTexture2D(0, gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE, gl.CLAMP_TO_EDGE, gl.RGBA, data, width, 1, false, false, false))
            ]);
        }

        return this;
    },

    /**
     * Sets the alpha of this Sky and its stars.
     *
     * A Shader can't have its alpha set, but a Sky can.
     *
     * @method Phaser.GameObjects.Sky#setAlpha
     * @since 4.3.0
     *
     * @param {number} [value=1] - The alpha, from 0 to 1.
     *
     * @return {this} This Sky instance.
     */
    setAlpha: function (value)
    {
        if (value === undefined) { value = 1; }

        this.alpha = value;

        return this;
    },

    /**
     * Sets the height of each band of color, in pixels.
     *
     * @method Phaser.GameObjects.Sky#setBandHeight
     * @since 4.3.0
     *
     * @param {number} [height=16] - The height of each band. Use 0 for a smooth gradient.
     *
     * @return {this} This Sky instance.
     */
    setBandHeight: function (height)
    {
        if (height === undefined) { height = 16; }

        this.bandHeight = height;

        return this;
    },

    /**
     * Sets how many bands the colors are cut into, from the first color to the last.
     *
     * This sets `bandHeight` from the height the colors cover now. Call it
     * again if you change the height of the Sky, or its `gradientHeight`.
     *
     * @method Phaser.GameObjects.Sky#setBands
     * @since 4.3.0
     *
     * @param {number} count - The number of bands.
     *
     * @return {this} This Sky instance.
     */
    setBands: function (count)
    {
        this.bandHeight = (this.gradientHeight || this.height) / Math.max(count, 1);

        return this;
    },

    /**
     * Sets how many pixels the colors cover, and how much of the Camera's
     * vertical scroll they follow.
     *
     * For example, in a world 2400 pixels tall, `setGradientHeight(2400, 1)`
     * gives each color a height in the world. The Sky shows the colors for
     * the part of the world the Camera is looking at.
     *
     * @method Phaser.GameObjects.Sky#setGradientHeight
     * @since 4.3.0
     *
     * @param {number} [height=0] - The height the colors cover, in pixels. Use 0 for the height of the Sky.
     * @param {number} [cameraFactor] - How much of the Camera's vertical scroll the colors follow. If not given, this doesn't change.
     *
     * @return {this} This Sky instance.
     */
    setGradientHeight: function (height, cameraFactor)
    {
        if (height === undefined) { height = 0; }

        this.gradientHeight = height;

        if (cameraFactor !== undefined)
        {
            this.cameraFactor = cameraFactor;
        }

        return this;
    },

    /**
     * Scrolls the colors of the Sky.
     *
     * @method Phaser.GameObjects.Sky#setScrollY
     * @since 4.3.0
     *
     * @param {number} [y=0] - How far down the colors the top of the Sky is, in pixels.
     * @param {number} [speed] - How fast this then changes by itself, in pixels per second. If not given, this doesn't change.
     *
     * @return {this} This Sky instance.
     */
    setScrollY: function (y, speed)
    {
        if (y === undefined) { y = 0; }

        this.scrollY = y;

        if (speed !== undefined)
        {
            this.scrollSpeed = speed;
        }

        return this;
    },

    /**
     * Adds a field of stars to this Sky. They are drawn over its colors,
     * and over any stars which were added before.
     *
     * With no settings you get 200 white stars, a pixel each, in 3 layers
     * which scroll at half the speed of the Camera, or slower.
     *
     * This returns the stars, not the Sky, so you can change them later.
     *
     * @method Phaser.GameObjects.Sky#addStars
     * @since 4.3.0
     *
     * @param {Phaser.Types.GameObjects.Sky.SkyStarsConfig} [config] - The settings of the stars.
     *
     * @return {Phaser.GameObjects.SkyStars} The stars which were added.
     */
    addStars: function (config)
    {
        if (!this.starsNode)
        {
            var manager = this.scene.sys.renderer.renderNodes;

            if (!manager.hasNode('SubmitterSkyStars'))
            {
                manager.addNodeConstructor('SubmitterSkyStars', SubmitterSkyStars);
            }

            this.starsNode = manager.getNode('SubmitterSkyStars');
        }

        var stars = new SkyStars(this, config);

        this.stars.push(stars);

        return stars;
    },

    /**
     * Removes every field of stars from this Sky.
     * To remove just one, call its `destroy` method.
     *
     * @method Phaser.GameObjects.Sky#removeStars
     * @since 4.3.0
     *
     * @return {this} This Sky instance.
     */
    removeStars: function ()
    {
        var stars = this.stars;

        while (stars.length > 0)
        {
            stars[stars.length - 1].destroy();
        }

        return this;
    },

    /**
     * Scrolls the colors and moves the stars by their speeds.
     * This is called automatically by the Scene.
     *
     * @method Phaser.GameObjects.Sky#preUpdate
     * @protected
     * @since 4.3.0
     *
     * @param {number} time - The current timestamp.
     * @param {number} delta - The delta time, in ms, elapsed since the last frame.
     */
    preUpdate: function (time, delta)
    {
        this.scrollY += this.scrollSpeed * delta / 1000;

        var stars = this.stars;

        for (var i = 0; i < stars.length; i++)
        {
            stars[i].update(delta);
        }
    },

    /**
     * Remembers the Camera which is drawing this Sky, then runs the render step.
     *
     * The first step is run by whatever draws the Sky, so it has that Camera.
     * A later step may have the Camera of the Sky's own filters instead,
     * which doesn't scroll as the Scene's Camera does.
     *
     * @method Phaser.GameObjects.Sky#renderWebGLStep
     * @webglOnly
     * @since 4.3.0
     *
     * @param {Phaser.Renderer.WebGL.WebGLRenderer} renderer - The WebGL Renderer instance to render with.
     * @param {Phaser.GameObjects.GameObject} gameObject - The Game Object being rendered.
     * @param {Phaser.Renderer.WebGL.DrawingContext} drawingContext - The current drawing context.
     * @param {Phaser.GameObjects.Components.TransformMatrix} [parentMatrix] - The parent matrix of the Game Object, if it has one.
     * @param {number} [renderStep=0] - Which step of the rendering process should be run?
     * @param {Phaser.GameObjects.GameObject[]} [displayList] - The display list which is currently being rendered.
     * @param {number} [displayListIndex] - The index of the Game Object within the display list.
     */
    renderWebGLStep: function (renderer, gameObject, drawingContext, parentMatrix, renderStep, displayList, displayListIndex)
    {
        if (!renderStep)
        {
            this._camera = drawingContext.camera;
        }

        Shader.prototype.renderWebGLStep.call(this, renderer, gameObject, drawingContext, parentMatrix, renderStep, displayList, displayListIndex);
    },

    /**
     * The function which sets uniforms for the shader.
     * This is provided to the Shader base class as `setupUniforms`.
     * You should not override `setupUniforms` on a Sky.
     *
     * @method Phaser.GameObjects.Sky#_setupUniforms
     * @private
     * @since 4.3.0
     *
     * @param {function} setUniform - The function which sets uniforms. `(name: string, value: any) => void`.
     * @param {Phaser.Renderer.WebGL.DrawingContext} drawingContext - A reference to the current drawing context.
     */
    _setupUniforms: function (setUniform, drawingContext)
    {
        var camera = this._camera || drawingContext.camera;
        var height = this.height;
        var range = this.gradientHeight || height;
        var band = this.bandHeight;
        var smoothness = this.smoothness;
        var scroll = this.scrollY + camera.scrollY * this.cameraFactor;
        var sky = this._uSky;
        var uScroll = this._uScroll;

        if (band <= 0)
        {
            //  No bands, so the whole Sky is a smooth gradient
            band = 1;
            smoothness = 1;
        }

        sky[0] = height;
        sky[1] = band;
        sky[2] = smoothness;
        sky[3] = this.alpha;

        //  Either the bands scroll, or the colors scroll within them
        uScroll[0] = this.scrollBands ? scroll : 0;
        uScroll[1] = this.scrollBands ? 0 : scroll;

        //  A band takes the color at its top. When the colors don't repeat,
        //  they are stretched by a band, so that the last band is the last color.
        if (this.repeat)
        {
            uScroll[2] = 1 / range;
        }
        else
        {
            uScroll[2] = (range > band) ? 1 / (range - band) : 0;
        }

        uScroll[3] = 1 / range;

        setUniform('uSky', sky);
        setUniform('uScroll', uScroll);
        setUniform('uRepeat', this.repeat ? 1 : 0);
    },

    /**
     * Internal destroy handler, called as part of the destroy process.
     *
     * @method Phaser.GameObjects.Sky#preDestroy
     * @protected
     * @since 4.3.0
     */
    preDestroy: function ()
    {
        this.removeStars();

        this.starsNode = null;
        this._camera = null;

        var texture = this.textures[0];

        if (texture)
        {
            texture.destroy();
        }

        Shader.prototype.preDestroy.call(this);
    }

});

/**
 * The sets of colors a Sky can be given by name, such as `scene.add.sky('sunset')`.
 * Each is a list of colors, from the top of the Sky to the bottom.
 *
 * The colors of `rainbow` end where they start, so they repeat without a seam.
 *
 * You can add your own to this object, and then use its name in the same way.
 *
 * @constant {Object.<string, Phaser.Types.GameObjects.Sky.SkyColor[]>} Presets
 * @memberof Phaser.GameObjects.Sky
 * @since 4.3.0
 */
Sky.Presets = SkyPresets;

module.exports = Sky;

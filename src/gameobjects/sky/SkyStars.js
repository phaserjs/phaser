/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var ValueToColor = require('../../display/color/ValueToColor');
var Class = require('../../utils/Class');
var GetFastValue = require('../../utils/object/GetFastValue');

/**
 * @classdesc
 * A field of stars drawn over a Sky. You don't create this directly: call
 * `Sky.addStars`, which returns one.
 *
 * The stars are placed and moved on the GPU. Nothing is stored for each star,
 * and they cost the same to draw whether they move or not.
 *
 * By default the stars are spread over several layers which scroll at
 * different speeds, the furthest being the slowest and the dimmest. They
 * scroll as the Camera does, by the amount set in `cameraFactorX` and
 * `cameraFactorY`, and at a speed of their own, set in `speedX` and `speedY`.
 *
 * If `is3D` is set they instead fly out from a point on the Sky, as if you
 * were travelling through them, at the speed set in `speedZ`.
 *
 * Each star is a single white pixel, tinted by `color`, unless a texture is given.
 * Stars are always drawn on whole pixels of the Sky, so they stay sharp.
 *
 * @class SkyStars
 * @memberof Phaser.GameObjects
 * @constructor
 * @since 4.3.0
 *
 * @param {Phaser.GameObjects.Sky} sky - The Sky these stars belong to.
 * @param {Phaser.Types.GameObjects.Sky.SkyStarsConfig} [config] - The settings of the stars.
 */
var SkyStars = new Class({

    initialize:

    function SkyStars (sky, config)
    {
        if (config === undefined) { config = {}; }

        var cameraFactor = GetFastValue(config, 'cameraFactor', 0.5);

        /**
         * The Sky these stars belong to.
         *
         * @name Phaser.GameObjects.SkyStars#sky
         * @type {Phaser.GameObjects.Sky}
         * @since 4.3.0
         */
        this.sky = sky;

        /**
         * Are the stars drawn?
         *
         * @name Phaser.GameObjects.SkyStars#visible
         * @type {boolean}
         * @default true
         * @since 4.3.0
         */
        this.visible = GetFastValue(config, 'visible', true);

        /**
         * How many stars there are. You can change this at any time.
         * Stars are added and removed from the end, so the rest stay where they are.
         *
         * @name Phaser.GameObjects.SkyStars#count
         * @type {number}
         * @default 200
         * @since 4.3.0
         */
        this.count = GetFastValue(config, 'count', 200);

        /**
         * How many layers the stars are spread over. The nearest layer scrolls
         * the fastest and the furthest the slowest. This is not used by 3D stars.
         *
         * @name Phaser.GameObjects.SkyStars#layers
         * @type {number}
         * @default 3
         * @since 4.3.0
         */
        this.layers = GetFastValue(config, 'layers', 3);

        /**
         * The seed which places the stars. Stars with the same seed are in the same places.
         * By default each set of stars added to a Sky has a different seed.
         *
         * @name Phaser.GameObjects.SkyStars#seed
         * @type {number}
         * @since 4.3.0
         */
        this.seed = GetFastValue(config, 'seed', sky.stars.length);

        /**
         * The color of the nearest stars.
         *
         * @name Phaser.GameObjects.SkyStars#color
         * @type {number}
         * @default 0xffffff
         * @since 4.3.0
         */
        this.color = 0xffffff;

        /**
         * The color of the furthest stars. Those between blend from one color to the other.
         *
         * @name Phaser.GameObjects.SkyStars#farColor
         * @type {number}
         * @default 0xffffff
         * @since 4.3.0
         */
        this.farColor = 0xffffff;

        /**
         * The alpha of the nearest stars.
         *
         * @name Phaser.GameObjects.SkyStars#alpha
         * @type {number}
         * @default 1
         * @since 4.3.0
         */
        this.alpha = GetFastValue(config, 'alpha', 1);

        /**
         * The alpha of the furthest stars, so they fade as they get further away.
         *
         * @name Phaser.GameObjects.SkyStars#farAlpha
         * @type {number}
         * @default 0.3
         * @since 4.3.0
         */
        this.farAlpha = GetFastValue(config, 'farAlpha', 0.3);

        /**
         * The width of the nearest stars, in pixels. The height keeps the shape of the texture frame.
         *
         * @name Phaser.GameObjects.SkyStars#size
         * @type {number}
         * @since 4.3.0
         */
        this.size = 1;

        /**
         * The width of the furthest stars, in pixels.
         *
         * @name Phaser.GameObjects.SkyStars#farSize
         * @type {number}
         * @since 4.3.0
         */
        this.farSize = 1;

        /**
         * How fast the nearest stars move across the Sky, in pixels per second.
         * A positive value moves them right.
         *
         * @name Phaser.GameObjects.SkyStars#speedX
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.speedX = GetFastValue(config, 'speedX', 0);

        /**
         * How fast the nearest stars move down the Sky, in pixels per second.
         * A negative value moves them up.
         *
         * @name Phaser.GameObjects.SkyStars#speedY
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.speedY = GetFastValue(config, 'speedY', 0);

        /**
         * How fast 3D stars fly towards you. At 1 a star takes a second to pass.
         * A negative value makes them fall away instead. This is only used by 3D stars.
         *
         * @name Phaser.GameObjects.SkyStars#speedZ
         * @type {number}
         * @default 0.25
         * @since 4.3.0
         */
        this.speedZ = GetFastValue(config, 'speedZ', 0.25);

        /**
         * How fast the furthest layer moves, compared to the nearest.
         * The layers between are spread evenly. At 1, every layer moves together.
         *
         * @name Phaser.GameObjects.SkyStars#farSpeed
         * @type {number}
         * @default 0.25
         * @since 4.3.0
         */
        this.farSpeed = GetFastValue(config, 'farSpeed', 0.25);

        /**
         * How far the nearest stars have scrolled horizontally, in pixels.
         * As with a Camera, the stars move left as this goes up.
         * `speedX` changes this for you. Set it yourself to scroll the stars by hand.
         *
         * @name Phaser.GameObjects.SkyStars#scrollX
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.scrollX = GetFastValue(config, 'scrollX', 0);

        /**
         * How far the nearest stars have scrolled vertically, in pixels.
         * As with a Camera, the stars move up as this goes up.
         * `speedY` changes this for you. Set it yourself to scroll the stars by hand.
         *
         * @name Phaser.GameObjects.SkyStars#scrollY
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.scrollY = GetFastValue(config, 'scrollY', 0);

        /**
         * How far 3D stars have travelled, from 0 to 1, where they are back where they started.
         * `speedZ` changes this for you.
         *
         * @name Phaser.GameObjects.SkyStars#scrollZ
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.scrollZ = 0;

        /**
         * How much of the Camera's horizontal scroll moves the nearest stars.
         * At 0 the Camera doesn't move them, and at 1 they move as the world does.
         *
         * @name Phaser.GameObjects.SkyStars#cameraFactorX
         * @type {number}
         * @default 0.5
         * @since 4.3.0
         */
        this.cameraFactorX = GetFastValue(config, 'cameraFactorX', cameraFactor);

        /**
         * How much of the Camera's vertical scroll moves the nearest stars.
         * At 0 the Camera doesn't move them, and at 1 they move as the world does.
         *
         * @name Phaser.GameObjects.SkyStars#cameraFactorY
         * @type {number}
         * @default 0.5
         * @since 4.3.0
         */
        this.cameraFactorY = GetFastValue(config, 'cameraFactorY', cameraFactor);

        /**
         * Do the stars fly out from a point, rather than scroll in layers?
         *
         * @name Phaser.GameObjects.SkyStars#is3D
         * @type {boolean}
         * @default false
         * @since 4.3.0
         */
        this.is3D = GetFastValue(config, 'is3D', false);

        /**
         * The horizontal point 3D stars fly out from, where 0 is the left of the Sky and 1 is the right.
         *
         * @name Phaser.GameObjects.SkyStars#originX
         * @type {number}
         * @default 0.5
         * @since 4.3.0
         */
        this.originX = GetFastValue(config, 'originX', 0.5);

        /**
         * The vertical point 3D stars fly out from, where 0 is the top of the Sky and 1 is the bottom.
         *
         * @name Phaser.GameObjects.SkyStars#originY
         * @type {number}
         * @default 0.5
         * @since 4.3.0
         */
        this.originY = GetFastValue(config, 'originY', 0.5);

        /**
         * The texture frame each star is drawn with.
         *
         * @name Phaser.GameObjects.SkyStars#frame
         * @type {Phaser.Textures.Frame}
         * @since 4.3.0
         */
        this.frame = null;

        this.setTexture(GetFastValue(config, 'key', '__WHITE'), GetFastValue(config, 'frame'));

        var color = GetFastValue(config, 'color', 0xffffff);

        this.setColor(color, GetFastValue(config, 'farColor', color));

        var size = GetFastValue(config, 'size', (config.key) ? this.frame.width : 1);

        this.setSize(size, GetFastValue(config, 'farSize', size));
    },

    /**
     * Sets the color of the stars.
     *
     * @method Phaser.GameObjects.SkyStars#setColor
     * @since 4.3.0
     *
     * @param {(string|number|Phaser.Types.Display.InputColorObject)} color - The color of the nearest stars.
     * @param {(string|number|Phaser.Types.Display.InputColorObject)} [farColor] - The color of the furthest stars. If not given, they are all the same color.
     *
     * @return {this} This SkyStars instance.
     */
    setColor: function (color, farColor)
    {
        if (farColor === undefined) { farColor = color; }

        this.color = ValueToColor(color).color;
        this.farColor = ValueToColor(farColor).color;

        return this;
    },

    /**
     * Sets the size of the stars, in pixels.
     *
     * @method Phaser.GameObjects.SkyStars#setSize
     * @since 4.3.0
     *
     * @param {number} size - The width of the nearest stars.
     * @param {number} [farSize] - The width of the furthest stars. If not given, they are all the same size.
     *
     * @return {this} This SkyStars instance.
     */
    setSize: function (size, farSize)
    {
        if (farSize === undefined) { farSize = size; }

        this.size = size;
        this.farSize = farSize;

        return this;
    },

    /**
     * Sets how fast the stars move, in pixels per second.
     *
     * @method Phaser.GameObjects.SkyStars#setSpeed
     * @since 4.3.0
     *
     * @param {number} [x=0] - How fast the nearest stars move right. A negative value moves them left.
     * @param {number} [y=0] - How fast the nearest stars move down. A negative value moves them up.
     *
     * @return {this} This SkyStars instance.
     */
    setSpeed: function (x, y)
    {
        if (x === undefined) { x = 0; }
        if (y === undefined) { y = 0; }

        this.speedX = x;
        this.speedY = y;

        return this;
    },

    /**
     * Sets the texture each star is drawn with. It is tinted by the color of the stars.
     * Call this with no arguments to go back to a single pixel.
     *
     * This doesn't change the size of the stars. Call `setSize` for that.
     *
     * @method Phaser.GameObjects.SkyStars#setTexture
     * @since 4.3.0
     *
     * @param {string} [key='__WHITE'] - The key of the texture.
     * @param {(string|number)} [frame] - The frame of the texture.
     *
     * @return {this} This SkyStars instance.
     */
    setTexture: function (key, frame)
    {
        if (key === undefined) { key = '__WHITE'; }

        this.frame = this.sky.scene.sys.textures.get(key).get(frame);

        return this;
    },

    /**
     * Moves the stars on by their speed. The Sky calls this every frame.
     *
     * @method Phaser.GameObjects.SkyStars#update
     * @since 4.3.0
     *
     * @param {number} delta - The time since the last frame, in milliseconds.
     */
    update: function (delta)
    {
        var seconds = delta / 1000;

        this.scrollX -= this.speedX * seconds;
        this.scrollY -= this.speedY * seconds;

        if (this.is3D)
        {
            var z = this.scrollZ + this.speedZ * seconds;

            this.scrollZ = z - Math.floor(z);
        }
    },

    /**
     * Removes these stars from their Sky.
     *
     * @method Phaser.GameObjects.SkyStars#destroy
     * @since 4.3.0
     */
    destroy: function ()
    {
        var sky = this.sky;

        if (sky)
        {
            var index = sky.stars.indexOf(this);

            if (index !== -1)
            {
                sky.stars.splice(index, 1);
            }
        }

        this.sky = null;
        this.frame = null;
    }

});

module.exports = SkyStars;

/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 */

var Class = require('../../utils/Class');

/**
 * @classdesc
 * A Light3D is a point light in a World3D. It lights the meshes around it, in
 * every direction, and fades to nothing at its radius.
 *
 * You don't create one directly. Call `World3D.addLight`.
 *
 * A world can hold any number of lights. Each frame, the `maxLights` of them
 * nearest to the camera are drawn.
 *
 * @class Light3D
 * @memberof Phaser.GameObjects
 * @constructor
 * @since 4.3.0
 *
 * @param {number} [x=0] - The x position of this light.
 * @param {number} [y=0] - The y position of this light.
 * @param {number} [z=0] - The z position of this light.
 * @param {number} [radius=10] - How far this light reaches.
 * @param {number} [color=0xffffff] - The color of this light, as a `0xRRGGBB` value.
 * @param {number} [intensity=1] - The brightness of this light.
 */
var Light3D = new Class({

    initialize:

    function Light3D (x, y, z, radius, color, intensity)
    {
        if (x === undefined) { x = 0; }
        if (y === undefined) { y = 0; }
        if (z === undefined) { z = 0; }
        if (radius === undefined) { radius = 10; }
        if (color === undefined) { color = 0xffffff; }
        if (intensity === undefined) { intensity = 1; }

        /**
         * The x position of this light.
         *
         * @name Phaser.GameObjects.Light3D#x
         * @type {number}
         * @since 4.3.0
         */
        this.x = x;

        /**
         * The y position of this light. The y axis points up.
         *
         * @name Phaser.GameObjects.Light3D#y
         * @type {number}
         * @since 4.3.0
         */
        this.y = y;

        /**
         * The z position of this light.
         *
         * @name Phaser.GameObjects.Light3D#z
         * @type {number}
         * @since 4.3.0
         */
        this.z = z;

        /**
         * How far this light reaches. Its light fades to nothing at this distance.
         *
         * @name Phaser.GameObjects.Light3D#radius
         * @type {number}
         * @since 4.3.0
         */
        this.radius = radius;

        /**
         * The color of this light, as a `0xRRGGBB` value.
         *
         * @name Phaser.GameObjects.Light3D#color
         * @type {number}
         * @since 4.3.0
         */
        this.color = color;

        /**
         * The brightness of this light. It multiplies its color, and can be above 1.
         *
         * @name Phaser.GameObjects.Light3D#intensity
         * @type {number}
         * @since 4.3.0
         */
        this.intensity = intensity;

        /**
         * Is this light on?
         *
         * @name Phaser.GameObjects.Light3D#visible
         * @type {boolean}
         * @default true
         * @since 4.3.0
         */
        this.visible = true;

        /**
         * How near this light is to the camera, used to choose the lights to draw.
         *
         * @name Phaser.GameObjects.Light3D#sortDepth
         * @type {number}
         * @private
         * @since 4.3.0
         */
        this.sortDepth = 0;
    },

    /**
     * Sets the position of this light.
     *
     * @method Phaser.GameObjects.Light3D#setPosition
     * @since 4.3.0
     *
     * @param {number} x - The x position.
     * @param {number} y - The y position.
     * @param {number} z - The z position.
     *
     * @return {this} This light.
     */
    setPosition: function (x, y, z)
    {
        this.x = x;
        this.y = y;
        this.z = z;

        return this;
    },

    /**
     * Sets how far this light reaches.
     *
     * @method Phaser.GameObjects.Light3D#setRadius
     * @since 4.3.0
     *
     * @param {number} radius - How far this light reaches.
     *
     * @return {this} This light.
     */
    setRadius: function (radius)
    {
        this.radius = radius;

        return this;
    },

    /**
     * Sets the color of this light.
     *
     * @method Phaser.GameObjects.Light3D#setColor
     * @since 4.3.0
     *
     * @param {number} color - The color, as a `0xRRGGBB` value.
     *
     * @return {this} This light.
     */
    setColor: function (color)
    {
        this.color = color;

        return this;
    },

    /**
     * Sets the brightness of this light.
     *
     * @method Phaser.GameObjects.Light3D#setIntensity
     * @since 4.3.0
     *
     * @param {number} intensity - The brightness.
     *
     * @return {this} This light.
     */
    setIntensity: function (intensity)
    {
        this.intensity = intensity;

        return this;
    },

    /**
     * Sets if this light is on.
     *
     * @method Phaser.GameObjects.Light3D#setVisible
     * @since 4.3.0
     *
     * @param {boolean} value - Is this light on?
     *
     * @return {this} This light.
     */
    setVisible: function (value)
    {
        this.visible = value;

        return this;
    }

});

module.exports = Light3D;

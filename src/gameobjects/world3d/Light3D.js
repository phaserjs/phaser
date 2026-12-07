/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var Class = require('../../utils/Class');
var Vector3 = require('../../math/Vector3');

var TEMP_POINT = new Vector3();

/**
 * @classdesc
 * A Light3D is a point light in a World3D. It lights the meshes around it, in
 * every direction, and fades to nothing at its radius.
 *
 * It can be a spot light too, which lights a cone, as a torch or a headlight
 * does. See `setCone`, `setDirection` and `lookAt`.
 *
 * A light can follow a mesh, such as a rocket, a lantern in a hand, or the
 * headlights of a car. See `startFollow`.
 *
 * You don't create one directly. Call `World3D.addLight` or `World3D.addSpotLight`.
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

        /**
         * Is this a spot light, which lights a cone, and not every direction? Set it with `setCone`.
         *
         * @name Phaser.GameObjects.Light3D#spot
         * @type {boolean}
         * @readonly
         * @default false
         * @since 4.3.0
         */
        this.spot = false;

        /**
         * The angle of the cone of a spot light, from one side of it to the other, in radians.
         *
         * @name Phaser.GameObjects.Light3D#cone
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.cone = 0;

        /**
         * How much of the cone of a spot light fades out towards its edge, from
         * 0, for a hard edge, to 1, for a light which fades all the way from its middle.
         *
         * @name Phaser.GameObjects.Light3D#softness
         * @type {number}
         * @default 0.5
         * @since 4.3.0
         */
        this.softness = 0.5;

        /**
         * The x component of the direction a spot light shines in. See `setDirection`.
         *
         * @name Phaser.GameObjects.Light3D#directionX
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.directionX = 0;

        /**
         * The y component of the direction a spot light shines in. The default is straight down.
         *
         * @name Phaser.GameObjects.Light3D#directionY
         * @type {number}
         * @default -1
         * @since 4.3.0
         */
        this.directionY = -1;

        /**
         * The z component of the direction a spot light shines in.
         *
         * @name Phaser.GameObjects.Light3D#directionZ
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.directionZ = 0;

        /**
         * The mesh this light follows, if any. See `startFollow`.
         *
         * @name Phaser.GameObjects.Light3D#follow
         * @type {?Phaser.GameObjects.Mesh3D}
         * @readonly
         * @default null
         * @since 4.3.0
         */
        this.follow = null;

        /**
         * Where this light is, in the space of the mesh it follows, along the x axis.
         *
         * @name Phaser.GameObjects.Light3D#followX
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.followX = 0;

        /**
         * Where this light is, in the space of the mesh it follows, along the y axis.
         *
         * @name Phaser.GameObjects.Light3D#followY
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.followY = 0;

        /**
         * Where this light is, in the space of the mesh it follows, along the z axis.
         *
         * @name Phaser.GameObjects.Light3D#followZ
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.followZ = 0;

        //  The direction it shines in the world, with a length of 1, which the world draws it with.
        this._directionX = 0;
        this._directionY = -1;
        this._directionZ = 0;

        //  For tiled lights: the tiles of the screen it reaches, across and then down, and
        //  how far it has faded in, where -1 is a light which wasn't in view in the last frame.
        this._tiles = new Int16Array(4);
        this._fade = -1;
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
    },

    /**
     * Makes this a spot light, which lights a cone, or a point light again.
     *
     * A world with a spot light draws its lights with a slightly longer
     * shader. A world with none isn't slowed by them.
     *
     * @method Phaser.GameObjects.Light3D#setCone
     * @since 4.3.0
     *
     * @param {number} [angle=0.8] - The angle of the cone, from one side to the other, in radians. 0 makes this a point light again.
     * @param {number} [softness=0.5] - How much of the cone fades out towards its edge, from 0, for a hard edge, to 1.
     *
     * @return {this} This light.
     */
    setCone: function (angle, softness)
    {
        if (angle === undefined) { angle = 0.8; }
        if (softness === undefined) { softness = 0.5; }

        this.cone = angle;
        this.softness = softness;
        this.spot = (angle > 0);

        return this;
    },

    /**
     * Sets the direction a spot light shines in. It needs no set length.
     *
     * If the light follows a mesh, the direction is in the space of the mesh,
     * and turns with it: 0, 0, -1 is the way the mesh faces.
     *
     * @method Phaser.GameObjects.Light3D#setDirection
     * @since 4.3.0
     *
     * @param {number} x - The x component of the direction.
     * @param {number} y - The y component of the direction.
     * @param {number} z - The z component of the direction.
     *
     * @return {this} This light.
     */
    setDirection: function (x, y, z)
    {
        this.directionX = x;
        this.directionY = y;
        this.directionZ = z;

        return this;
    },

    /**
     * Points a spot light at a position in the world, from where the light is now.
     *
     * @method Phaser.GameObjects.Light3D#lookAt
     * @since 4.3.0
     *
     * @param {number} x - The x position to shine at.
     * @param {number} y - The y position to shine at.
     * @param {number} z - The z position to shine at.
     *
     * @return {this} This light.
     */
    lookAt: function (x, y, z)
    {
        var mesh = this.follow;

        if (mesh && mesh.world)
        {
            //  Its direction is in the space of the mesh it follows.
            var point = mesh.getLocalPoint(x, y, z, TEMP_POINT);

            return this.setDirection(point.x - this.followX, point.y - this.followY, point.z - this.followZ);
        }

        return this.setDirection(x - this.x, y - this.y, z - this.z);
    },

    /**
     * Makes this light follow a mesh: it is moved to the mesh each frame, before the world is drawn.
     *
     * The offset is in the space of the mesh, so it turns and scales with it,
     * as a child of the mesh would: an offset of 0, 0, -2 is 2 units in front of the mesh.
     * A spot light turns with the mesh too. See `setDirection`.
     *
     * The light stops following if the mesh is destroyed.
     *
     * @method Phaser.GameObjects.Light3D#startFollow
     * @since 4.3.0
     *
     * @param {Phaser.GameObjects.Mesh3D} mesh - The mesh to follow.
     * @param {number} [offsetX=0] - Where the light is, in the space of the mesh, along the x axis.
     * @param {number} [offsetY=0] - Where the light is, in the space of the mesh, along the y axis.
     * @param {number} [offsetZ=0] - Where the light is, in the space of the mesh, along the z axis.
     *
     * @return {this} This light.
     */
    startFollow: function (mesh, offsetX, offsetY, offsetZ)
    {
        if (offsetX === undefined) { offsetX = 0; }
        if (offsetY === undefined) { offsetY = 0; }
        if (offsetZ === undefined) { offsetZ = 0; }

        this.follow = mesh;
        this.followX = offsetX;
        this.followY = offsetY;
        this.followZ = offsetZ;

        return this.update();
    },

    /**
     * Stops this light from following a mesh. It stays where it is.
     *
     * @method Phaser.GameObjects.Light3D#stopFollow
     * @since 4.3.0
     *
     * @return {this} This light.
     */
    stopFollow: function ()
    {
        this.follow = null;

        return this;
    },

    /**
     * Moves this light to the mesh it follows, and works out the direction
     * it shines in. The world calls this before it draws.
     *
     * @method Phaser.GameObjects.Light3D#update
     * @private
     * @since 4.3.0
     *
     * @return {this} This light.
     */
    update: function ()
    {
        var mesh = this.follow;

        var x = this.directionX;
        var y = this.directionY;
        var z = this.directionZ;

        if (mesh)
        {
            if (mesh.world)
            {
                var m = mesh.getWorldMatrix();

                var dx = m[0] * x + m[1] * y + m[2] * z;
                var dy = m[4] * x + m[5] * y + m[6] * z;
                var dz = m[8] * x + m[9] * y + m[10] * z;

                x = dx;
                y = dy;
                z = dz;

                var fx = this.followX;
                var fy = this.followY;
                var fz = this.followZ;

                this.x = m[0] * fx + m[1] * fy + m[2] * fz + m[3];
                this.y = m[4] * fx + m[5] * fy + m[6] * fz + m[7];
                this.z = m[8] * fx + m[9] * fy + m[10] * fz + m[11];
            }
            else
            {
                //  The mesh has been destroyed.
                this.follow = null;
            }
        }

        var length = Math.sqrt(x * x + y * y + z * z);

        if (length > 0)
        {
            this._directionX = x / length;
            this._directionY = y / length;
            this._directionZ = z / length;
        }

        return this;
    }

});

module.exports = Light3D;

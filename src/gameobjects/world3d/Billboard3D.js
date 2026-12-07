/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var AnimationState = require('../../animations/AnimationState');
var Class = require('../../utils/Class');
var EventEmitter = require('eventemitter3');
var Mesh3D = require('./Mesh3D');

/**
 * @classdesc
 * A Billboard3D is a flat sprite in a World3D which always turns to face the camera,
 * like the enemies, pickups and trees of the first 3D games.
 *
 * You don't create one directly. Call `World3D.addBillboard`.
 *
 * By default a billboard is upright: it stays vertical, and only turns around
 * the y axis, which suits things standing on the ground. Call `setUpright(false)`
 * and it faces the camera fully, which suits particles, smoke and glows.
 *
 * It is positioned by its origin, which is the middle of its bottom edge by
 * default, so a billboard at a `y` of 0 stands on the ground.
 *
 * A billboard can play the animations of the Animation Manager, as a Sprite
 * does: `billboard.play('walk')`. It emits the same animation events.
 *
 * Billboards which show frames of the same texture are drawn in one draw call.
 * Pixels with an alpha below 0.5 are left out, so they need no sorting. For a
 * texture with soft edges, call `setTransparent`.
 *
 * @class Billboard3D
 * @extends Phaser.GameObjects.Mesh3D
 * @memberof Phaser.GameObjects
 * @constructor
 * @since 4.3.0
 *
 * @param {Phaser.GameObjects.World3D} world - The World3D this billboard belongs to.
 * @param {Phaser.GameObjects.Geometry3D} geometry - The quad geometry of the world.
 * @param {number} [x=0] - The x position of this billboard.
 * @param {number} [y=0] - The y position of this billboard.
 * @param {number} [z=0] - The z position of this billboard.
 */
var Billboard3D = new Class({

    Extends: Mesh3D,

    Mixins: [
        EventEmitter
    ],

    initialize:

    function Billboard3D (world, geometry, x, y, z)
    {
        Mesh3D.call(this, world, geometry, x, y, z);

        EventEmitter.call(this);

        this.type = 'Billboard3D';

        //  A billboard turns with the camera, and so would its shadow, so it casts none unless asked to.
        this.castShadow = false;

        /**
         * The Scene of the World3D this billboard belongs to.
         *
         * @name Phaser.GameObjects.Billboard3D#scene
         * @type {Phaser.Scene}
         * @since 4.3.0
         */
        this.scene = world.scene;

        /**
         * Does this billboard stay vertical, and only turn around the y axis?
         * If not, it faces the camera fully.
         *
         * Set it with `setUpright`.
         *
         * @name Phaser.GameObjects.Billboard3D#upright
         * @type {boolean}
         * @readonly
         * @default true
         * @since 4.3.0
         */
        this.upright = true;

        /**
         * The size of a pixel of the texture, in the units of the world.
         *
         * It sets the size of this billboard from its frame, so the frames of an
         * animation, which may differ in size, stay in proportion. See `setSizeToFrame`.
         *
         * @name Phaser.GameObjects.Billboard3D#unitsPerPixel
         * @type {number}
         * @since 4.3.0
         */
        this.unitsPerPixel = 0;

        /**
         * The Animation State of this billboard. It is created by the first call to `play`.
         *
         * @name Phaser.GameObjects.Billboard3D#anims
         * @type {?Phaser.Animations.AnimationState}
         * @default null
         * @since 4.3.0
         */
        this.anims = null;

        this._rotation = 0;
        this._originX = 0.5;
        this._originY = 1;
        this._flipX = false;
        this._flipY = false;
    },

    /**
     * Sets if this billboard stays vertical, and only turns around the y axis,
     * or faces the camera fully.
     *
     * @method Phaser.GameObjects.Billboard3D#setUpright
     * @since 4.3.0
     *
     * @param {boolean} [value=true] - Does this billboard stay vertical?
     *
     * @return {this} This billboard.
     */
    setUpright: function (value)
    {
        if (value === undefined) { value = true; }

        this.upright = value;

        this.setDirty(true);

        return this;
    },

    /**
     * Sets the origin of this billboard: the point of it which is at its position.
     *
     * @method Phaser.GameObjects.Billboard3D#setOrigin
     * @since 4.3.0
     *
     * @param {number} [x=0.5] - The horizontal origin, from 0, its left edge, to 1, its right edge.
     * @param {number} [y=x] - The vertical origin, from 0, its top edge, to 1, its bottom edge.
     *
     * @return {this} This billboard.
     */
    setOrigin: function (x, y)
    {
        if (x === undefined) { x = 0.5; }
        if (y === undefined) { y = x; }

        this._originX = x;
        this._originY = y;

        this.setDirty();

        return this;
    },

    /**
     * Sets the rotation of this billboard, in radians, as it faces the camera.
     *
     * @method Phaser.GameObjects.Billboard3D#setRotation
     * @since 4.3.0
     *
     * @param {number} [radians=0] - The rotation, in radians.
     *
     * @return {this} This billboard.
     */
    setRotation: function (radians)
    {
        if (radians === undefined) { radians = 0; }

        this._rotation = radians;

        this.setDirty();

        return this;
    },

    /**
     * Sets if this billboard is flipped.
     *
     * @method Phaser.GameObjects.Billboard3D#setFlip
     * @since 4.3.0
     *
     * @param {boolean} x - Is it flipped horizontally?
     * @param {boolean} [y=false] - Is it flipped vertically?
     *
     * @return {this} This billboard.
     */
    setFlip: function (x, y)
    {
        if (y === undefined) { y = false; }

        this._flipX = x;
        this._flipY = y;

        this.setDirty();

        return this;
    },

    /**
     * Sets the size of this billboard, in the units of the world.
     *
     * @method Phaser.GameObjects.Billboard3D#setSize
     * @since 4.3.0
     *
     * @param {number} width - The width.
     * @param {number} [height=width] - The height.
     *
     * @return {this} This billboard.
     */
    setSize: function (width, height)
    {
        if (height === undefined) { height = width; }

        this._width = width;
        this._height = height;

        this.setDirty();

        return this;
    },

    /**
     * Sets the size of this billboard from the size of its frame, in pixels.
     *
     * A new billboard is sized so that its frame is 1 unit high. Each time an
     * animation changes the frame, the billboard is sized again at the same
     * scale, so the frames stay in proportion.
     *
     * @method Phaser.GameObjects.Billboard3D#setSizeToFrame
     * @since 4.3.0
     *
     * @param {number} [unitsPerPixel] - The size of a pixel of the texture, in the units of the world. If not given, the current value is used.
     *
     * @return {this} This billboard.
     */
    setSizeToFrame: function (unitsPerPixel)
    {
        var frame = this.frame;

        if (unitsPerPixel !== undefined)
        {
            this.unitsPerPixel = unitsPerPixel;
        }
        else if (this.unitsPerPixel === 0)
        {
            this.unitsPerPixel = 1 / frame.realHeight;
        }

        //  An animation sets the frame directly, so read it again.
        this.setFrame(frame);

        this._width = frame.realWidth * this.unitsPerPixel;
        this._height = frame.realHeight * this.unitsPerPixel;

        return this;
    },

    /**
     * Plays an animation on this billboard, as `Sprite.play` does.
     *
     * @method Phaser.GameObjects.Billboard3D#play
     * @since 4.3.0
     *
     * @param {(string|Phaser.Animations.Animation|Phaser.Types.Animations.PlayAnimationConfig)} key - The key of the animation, or an animation, or a play configuration.
     * @param {boolean} [ignoreIfPlaying=false] - If this animation is already playing, leave it to play?
     *
     * @return {this} This billboard.
     */
    play: function (key, ignoreIfPlaying)
    {
        if (!this.anims)
        {
            this.anims = new AnimationState(this);

            this.world.animated.push(this);
        }

        this.anims.play(key, ignoreIfPlaying);

        return this;
    },

    /**
     * Stops the animation playing on this billboard.
     *
     * @method Phaser.GameObjects.Billboard3D#stop
     * @since 4.3.0
     *
     * @return {this} This billboard.
     */
    stop: function ()
    {
        if (this.anims)
        {
            this.anims.stop();
        }

        return this;
    },

    /**
     * The kind of batch this billboard is drawn in: 1 if it is upright, or 2 if it faces the camera fully.
     *
     * @method Phaser.GameObjects.Billboard3D#getBatchType
     * @private
     * @since 4.3.0
     *
     * @return {number} The kind of batch.
     */
    getBatchType: function ()
    {
        return (this.upright) ? 1 : 2;
    },

    /**
     * Writes this billboard to the instance buffer of its batch.
     *
     * @method Phaser.GameObjects.Billboard3D#writeInstance
     * @private
     * @since 4.3.0
     *
     * @param {Float32Array} f32 - The instance buffer, as floats.
     * @param {Uint32Array} u32 - The instance buffer, as unsigned integers.
     * @param {number} offset - The index of the first value of this billboard in the buffer.
     */
    writeInstance: function (f32, u32, offset)
    {
        var frame = this.frame;
        var visible = this._visible;
        var scale = 1;

        if (this.parent)
        {
            //  A child is drawn where its parent puts it, and grows with it.
            var m = this.getWorldMatrix();

            f32[offset] = m[3];
            f32[offset + 1] = m[7];
            f32[offset + 2] = m[11];

            visible = this.isShown();
            scale = this.getParentScale();
        }
        else
        {
            f32[offset] = this._x;
            f32[offset + 1] = this._y;
            f32[offset + 2] = this._z;
        }

        f32[offset + 3] = this._rotation;

        //  With no size, all of its vertices land on one point, so nothing is drawn.
        f32[offset + 4] = (visible) ? this._width * this._scaleX * scale : 0;
        f32[offset + 5] = (visible) ? this._height * this._scaleY * scale : 0;
        f32[offset + 6] = this._originX;
        f32[offset + 7] = this._originY;

        //  The part of the billboard its frame covers, once a texture packer has trimmed it.
        f32[offset + 8] = frame.x / frame.realWidth;
        f32[offset + 9] = frame.y / frame.realHeight;
        f32[offset + 10] = frame.cutWidth / frame.realWidth;
        f32[offset + 11] = frame.cutHeight / frame.realHeight;

        this.writeMaterial(f32, u32, offset);

        if (this._flipX)
        {
            f32[offset + 12] += f32[offset + 14];
            f32[offset + 14] *= -1;
        }

        if (this._flipY)
        {
            f32[offset + 13] += f32[offset + 15];
            f32[offset + 15] *= -1;
        }
    },

    /**
     * How much the parents of this billboard scale it: the scale they give to
     * their y axis, or 1 if it has no parent.
     *
     * @method Phaser.GameObjects.Billboard3D#getParentScale
     * @private
     * @since 4.3.0
     *
     * @return {number} The scale.
     */
    getParentScale: function ()
    {
        var parent = this.parent;

        if (!parent)
        {
            return 1;
        }

        var m = parent.getWorldMatrix();

        return Math.sqrt(m[1] * m[1] + m[5] * m[5] + m[9] * m[9]);
    },

    /**
     * Tests a ray against the bounds of this billboard: a sphere around its middle.
     *
     * @method Phaser.GameObjects.Billboard3D#intersectRay
     * @since 4.3.0
     *
     * @param {number} originX - The x position the ray starts from.
     * @param {number} originY - The y position the ray starts from.
     * @param {number} originZ - The z position the ray starts from.
     * @param {number} directionX - The x component of the direction of the ray.
     * @param {number} directionY - The y component of the direction of the ray.
     * @param {number} directionZ - The z component of the direction of the ray.
     * @param {Phaser.Math.Vector3} [normal] - A Vector3, or any object, to hold the direction the billboard faces where the ray met it, which is back along the ray. It is only set if the ray meets this billboard.
     *
     * @return {number} How far along the ray it meets this billboard, as a multiple of the length of the direction, or -1 if it misses.
     */
    intersectRay: function (originX, originY, originZ, directionX, directionY, directionZ, normal)
    {
        if (!this.isShown())
        {
            return -1;
        }

        var scale = this.getParentScale();
        var width = this._width * this._scaleX * scale;
        var height = this._height * this._scaleY * scale;
        var radius = Math.max(width, height) * 0.5;

        var m = this.getWorldMatrix();

        //  From the middle of the billboard to the start of the ray.
        var x = originX - m[3];
        var y = originY - (m[7] + (this._originY - 0.5) * height);
        var z = originZ - m[11];

        var a = directionX * directionX + directionY * directionY + directionZ * directionZ;
        var b = 2 * (x * directionX + y * directionY + z * directionZ);
        var c = x * x + y * y + z * z - radius * radius;

        var discriminant = b * b - 4 * a * c;

        if (discriminant < 0 || a === 0)
        {
            return -1;
        }

        var root = Math.sqrt(discriminant);
        var far = (-b + root) / (2 * a);

        if (far < 0)
        {
            return -1;
        }

        if (normal)
        {
            var length = Math.sqrt(a);

            normal.x = -directionX / length;
            normal.y = -directionY / length;
            normal.z = -directionZ / length;
        }

        return Math.max(0, (-b - root) / (2 * a));
    },

    /**
     * How far this billboard reaches from its position in the world, at the most.
     *
     * @method Phaser.GameObjects.Billboard3D#getRadius
     * @private
     * @since 4.3.0
     *
     * @return {number} The radius of a sphere, around the position of this billboard, which holds all of it.
     */
    getRadius: function ()
    {
        var scale = this.getParentScale();

        return (Math.abs(this._width * this._scaleX) + Math.abs(this._height * this._scaleY)) * scale;
    },

    /**
     * Grows a bounds to hold this billboard, whichever way it turns.
     *
     * @method Phaser.GameObjects.Billboard3D#expandBounds
     * @private
     * @since 4.3.0
     *
     * @param {Phaser.Types.GameObjects.World3D.Bounds3D} out - The bounds to grow.
     * @param {boolean} includeChildren - Grow it to hold the children of this billboard too?
     */
    expandBounds: function (out, includeChildren)
    {
        var scale = this.getParentScale();
        var width = Math.abs(this._width * this._scaleX * scale);
        var height = Math.abs(this._height * this._scaleY * scale);

        var m = this.getWorldMatrix();

        var x = m[3];
        var y = m[7];
        var z = m[11];

        //  How far it reaches to each side, at the most, as it turns around its origin.
        var half = width * Math.max(this._originX, 1 - this._originX);

        out.minX = Math.min(out.minX, x - half);
        out.maxX = Math.max(out.maxX, x + half);
        out.minY = Math.min(out.minY, y + (this._originY - 1) * height);
        out.maxY = Math.max(out.maxY, y + this._originY * height);
        out.minZ = Math.min(out.minZ, z - half);
        out.maxZ = Math.max(out.maxZ, z + half);

        if (includeChildren)
        {
            var children = this.children;

            for (var i = 0; i < children.length; i++)
            {
                children[i].expandBounds(out, true);
            }
        }
    },

    /**
     * Copies the look of another billboard to this one. An animation it is playing isn't copied.
     *
     * @method Phaser.GameObjects.Billboard3D#copy
     * @private
     * @since 4.3.0
     *
     * @param {Phaser.GameObjects.Billboard3D} source - The billboard to copy.
     */
    copy: function (source)
    {
        this.upright = source.upright;
        this.unitsPerPixel = source.unitsPerPixel;

        this._rotation = source._rotation;
        this._originX = source._originX;
        this._originY = source._originY;
        this._flipX = source._flipX;
        this._flipY = source._flipY;

        Mesh3D.prototype.copy.call(this, source);
    },

    /**
     * Removes this billboard from its world, and destroys it.
     *
     * @method Phaser.GameObjects.Billboard3D#destroy
     * @since 4.3.0
     */
    destroy: function ()
    {
        if (this.anims)
        {
            this.anims.destroy();

            this.anims = null;
        }

        this.removeAllListeners();

        Mesh3D.prototype.destroy.call(this);

        this.scene = null;
    },

    /**
     * The rotation of this billboard, in radians, as it faces the camera.
     *
     * @name Phaser.GameObjects.Billboard3D#rotation
     * @type {number}
     * @default 0
     * @since 4.3.0
     */
    rotation: {

        get: function ()
        {
            return this._rotation;
        },

        set: function (value)
        {
            this._rotation = value;

            this.setDirty();
        }

    },

    /**
     * Is this billboard flipped horizontally?
     *
     * @name Phaser.GameObjects.Billboard3D#flipX
     * @type {boolean}
     * @default false
     * @since 4.3.0
     */
    flipX: {

        get: function ()
        {
            return this._flipX;
        },

        set: function (value)
        {
            this._flipX = value;

            this.setDirty();
        }

    }

});

module.exports = Billboard3D;

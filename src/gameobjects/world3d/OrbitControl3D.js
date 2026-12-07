/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var Clamp = require('../../math/Clamp');
var Class = require('../../utils/Class');
var GetValue = require('../../utils/object/GetValue');
var InputEvents = require('../../input/events');
var Vector3 = require('../../math/Vector3');

/**
 * @classdesc
 * An Orbit Control moves the camera of a World3D around a point, which it
 * always looks at, as you drag the pointer.
 *
 * Drag to turn the camera around the point. Turn the mouse wheel, or pinch
 * with two fingers, to move nearer to it or further away. Drag with the right
 * mouse button, or with the shift key held, to move the point itself.
 *
 * Create one with `World3D.createOrbitControl`. The world updates it each
 * frame, so there is nothing to call:
 *
 * ```javascript
 * const world = this.add.world3D(400, 300, 800, 600);
 *
 * world.createOrbitControl({ target: { x: 0, y: 1, z: 0 }, distance: 8 });
 * ```
 *
 * Where the camera is comes from the `target`, the `distance`, and two
 * angles: `yaw`, which is how far around the target it is, and `pitch`,
 * which is how far above it. Set them yourself to move the camera from code.
 *
 * Dragging with the right button also opens the menu of the browser, unless
 * you call `this.input.mouse.disableContextMenu()`. A pinch needs a second
 * touch pointer, which `this.input.addPointer(1)` adds.
 *
 * @class OrbitControl3D
 * @memberof Phaser.GameObjects
 * @constructor
 * @since 4.3.0
 *
 * @param {Phaser.GameObjects.World3D} world - The World3D this control belongs to.
 * @param {Phaser.Types.GameObjects.World3D.OrbitControl3DConfig} [config] - The configuration of this control.
 */
var OrbitControl3D = new Class({

    initialize:

    function OrbitControl3D (world, config)
    {
        /**
         * The World3D this control belongs to.
         *
         * @name Phaser.GameObjects.OrbitControl3D#world
         * @type {Phaser.GameObjects.World3D}
         * @since 4.3.0
         */
        this.world = world;

        /**
         * The camera this control moves.
         *
         * @name Phaser.GameObjects.OrbitControl3D#camera
         * @type {Phaser.GameObjects.Camera3D}
         * @since 4.3.0
         */
        this.camera = GetValue(config, 'camera', world.camera);

        /**
         * Is this control moving the camera? If not, it ignores the pointer too.
         *
         * @name Phaser.GameObjects.OrbitControl3D#active
         * @type {boolean}
         * @default true
         * @since 4.3.0
         */
        this.active = GetValue(config, 'active', true);

        var camera = this.camera;
        var target = GetValue(config, 'target', null);

        /**
         * The point the camera turns around, and looks at.
         *
         * @name Phaser.GameObjects.OrbitControl3D#target
         * @type {Phaser.Math.Vector3}
         * @since 4.3.0
         */
        this.target = new Vector3();

        if (target)
        {
            this.target.set(target.x || 0, target.y || 0, target.z || 0);
        }

        //  Unless they are given, the distance and the angles come from where the camera is, so it doesn't jump.
        var dx = camera.x - this.target.x;
        var dy = camera.y - this.target.y;
        var dz = camera.z - this.target.z;
        var length = Math.sqrt(dx * dx + dy * dy + dz * dz);

        if (length < 0.0001)
        {
            dx = 0;
            dy = 0;
            dz = 1;
            length = 10;
        }

        /**
         * How far the camera is from the target.
         *
         * @name Phaser.GameObjects.OrbitControl3D#distance
         * @type {number}
         * @since 4.3.0
         */
        this.distance = GetValue(config, 'distance', length);

        /**
         * The nearest the camera can get to the target.
         *
         * @name Phaser.GameObjects.OrbitControl3D#minDistance
         * @type {number}
         * @default 0.5
         * @since 4.3.0
         */
        this.minDistance = GetValue(config, 'minDistance', 0.5);

        /**
         * The furthest the camera can get from the target.
         *
         * @name Phaser.GameObjects.OrbitControl3D#maxDistance
         * @type {number}
         * @default 1000
         * @since 4.3.0
         */
        this.maxDistance = GetValue(config, 'maxDistance', 1000);

        /**
         * How far around the target the camera is, in radians. At 0 the camera
         * is on the positive z side of the target, looking down the negative z axis.
         *
         * @name Phaser.GameObjects.OrbitControl3D#yaw
         * @type {number}
         * @since 4.3.0
         */
        this.yaw = GetValue(config, 'yaw', Math.atan2(dx, dz));

        /**
         * How far above the target the camera is, in radians. At 0 the camera
         * is level with the target, and at half of PI it looks straight down at it.
         *
         * @name Phaser.GameObjects.OrbitControl3D#pitch
         * @type {number}
         * @since 4.3.0
         */
        this.pitch = GetValue(config, 'pitch', Math.asin(Clamp(dy / length, -1, 1)));

        /**
         * The lowest the pitch can be, in radians. Set it to 0 to keep the camera above the ground.
         *
         * @name Phaser.GameObjects.OrbitControl3D#minPitch
         * @type {number}
         * @default -1.55
         * @since 4.3.0
         */
        this.minPitch = GetValue(config, 'minPitch', -1.55);

        /**
         * The highest the pitch can be, in radians.
         *
         * @name Phaser.GameObjects.OrbitControl3D#maxPitch
         * @type {number}
         * @default 1.55
         * @since 4.3.0
         */
        this.maxPitch = GetValue(config, 'maxPitch', 1.55);

        /**
         * How far the camera turns, in radians, for each pixel the pointer is dragged. 0 stops it turning.
         *
         * @name Phaser.GameObjects.OrbitControl3D#rotateSpeed
         * @type {number}
         * @default 0.005
         * @since 4.3.0
         */
        this.rotateSpeed = GetValue(config, 'rotateSpeed', 0.005);

        /**
         * How much of the distance each step of the mouse wheel adds or takes away. 0 stops it zooming.
         *
         * @name Phaser.GameObjects.OrbitControl3D#zoomSpeed
         * @type {number}
         * @default 0.1
         * @since 4.3.0
         */
        this.zoomSpeed = GetValue(config, 'zoomSpeed', 0.1);

        /**
         * How fast the target moves when it is dragged. At 1 it keeps up with the pointer. 0 stops it moving.
         *
         * @name Phaser.GameObjects.OrbitControl3D#panSpeed
         * @type {number}
         * @default 1
         * @since 4.3.0
         */
        this.panSpeed = GetValue(config, 'panSpeed', 1);

        /**
         * How fast the camera turns around the target by itself, in radians a second, while it isn't being dragged.
         *
         * @name Phaser.GameObjects.OrbitControl3D#autoRotate
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.autoRotate = GetValue(config, 'autoRotate', 0);

        /**
         * How quickly the camera catches up with the target, the distance and
         * the angles, from just above 0 to 1. At 1 it is always there. A value
         * such as 0.15 lets it glide to a stop.
         *
         * @name Phaser.GameObjects.OrbitControl3D#lerp
         * @type {number}
         * @default 1
         * @since 4.3.0
         */
        this.lerp = GetValue(config, 'lerp', 1);

        /**
         * Is a pointer dragging this control?
         *
         * @name Phaser.GameObjects.OrbitControl3D#isDragging
         * @type {boolean}
         * @readonly
         * @since 4.3.0
         */
        this.isDragging = false;

        //  Where the camera is now, on its way to the values above.
        this._target = new Vector3().copy(this.target);
        this._distance = this.distance;
        this._yaw = this.yaw;
        this._pitch = this.pitch;

        //  The pointers which are dragging, where the first was last seen, and how far apart they were.
        this._pointer = null;
        this._pointer2 = null;
        this._lastX = 0;
        this._lastY = 0;
        this._pinch = 0;
        this._pan = false;

        var input = world.scene.sys.input;

        if (input)
        {
            input.on(InputEvents.POINTER_DOWN, this.onPointerDown, this);
            input.on(InputEvents.POINTER_MOVE, this.onPointerMove, this);
            input.on(InputEvents.POINTER_UP, this.onPointerUp, this);
            input.on(InputEvents.POINTER_UP_OUTSIDE, this.onPointerUp, this);
            input.on(InputEvents.POINTER_WHEEL, this.onWheel, this);
        }

        this.update(0);
    },

    /**
     * Sets the point the camera turns around, and looks at.
     *
     * @method Phaser.GameObjects.OrbitControl3D#setTarget
     * @since 4.3.0
     *
     * @param {number} x - The x position of the target.
     * @param {number} y - The y position of the target.
     * @param {number} z - The z position of the target.
     *
     * @return {this} This control.
     */
    setTarget: function (x, y, z)
    {
        this.target.set(x, y, z);

        return this;
    },

    /**
     * Sets how far the camera is from the target, within `minDistance` and `maxDistance`.
     *
     * @method Phaser.GameObjects.OrbitControl3D#setDistance
     * @since 4.3.0
     *
     * @param {number} distance - How far the camera is from the target.
     *
     * @return {this} This control.
     */
    setDistance: function (distance)
    {
        this.distance = Clamp(distance, this.minDistance, this.maxDistance);

        return this;
    },

    /**
     * Sets the angles of the camera around the target, in radians.
     *
     * @method Phaser.GameObjects.OrbitControl3D#setRotation
     * @since 4.3.0
     *
     * @param {number} yaw - How far around the target the camera is.
     * @param {number} [pitch] - How far above the target the camera is. If not given, it doesn't change.
     *
     * @return {this} This control.
     */
    setRotation: function (yaw, pitch)
    {
        this.yaw = yaw;

        if (pitch !== undefined)
        {
            this.pitch = Clamp(pitch, this.minPitch, this.maxPitch);
        }

        return this;
    },

    /**
     * Sets if this control moves the camera. While it doesn't, it ignores the pointer too.
     *
     * @method Phaser.GameObjects.OrbitControl3D#setActive
     * @since 4.3.0
     *
     * @param {boolean} value - Should this control move the camera?
     *
     * @return {this} This control.
     */
    setActive: function (value)
    {
        this.active = value;

        if (!value)
        {
            this.stopDrag();
        }

        return this;
    },

    /**
     * Moves the camera to where the target, distance and angles put it, without gliding there.
     *
     * @method Phaser.GameObjects.OrbitControl3D#snap
     * @since 4.3.0
     *
     * @return {this} This control.
     */
    snap: function ()
    {
        var lerp = this.lerp;

        this.lerp = 1;

        this.update(0);

        this.lerp = lerp;

        return this;
    },

    /**
     * Ends any drag which is going on.
     *
     * @method Phaser.GameObjects.OrbitControl3D#stopDrag
     * @private
     * @since 4.3.0
     */
    stopDrag: function ()
    {
        this._pointer = null;
        this._pointer2 = null;
        this.isDragging = false;
    },

    /**
     * A pointer went down. If it is over the world, and nothing interactive is above it, it starts a drag.
     *
     * @method Phaser.GameObjects.OrbitControl3D#onPointerDown
     * @private
     * @since 4.3.0
     *
     * @param {Phaser.Input.Pointer} pointer - The Pointer.
     * @param {Phaser.GameObjects.GameObject[]} currentlyOver - The interactive Game Objects the pointer is over.
     */
    onPointerDown: function (pointer, currentlyOver)
    {
        var world = this.world;

        if (!this.active || !world.active || !world.visible)
        {
            return;
        }

        if (this._pointer)
        {
            //  A second finger starts a pinch.
            if (!this._pointer2 && pointer !== this._pointer)
            {
                this._pointer2 = pointer;
                this._pinch = this.getPinch();
            }

            return;
        }

        if ((currentlyOver && currentlyOver.length > 0 && currentlyOver[0] !== world) || !world.isPointerOver(pointer))
        {
            return;
        }

        this._pointer = pointer;
        this._lastX = pointer.x;
        this._lastY = pointer.y;
        this._pan = (pointer.rightButtonDown() || !!(pointer.event && pointer.event.shiftKey));

        this.isDragging = true;
    },

    /**
     * A pointer moved. If it is dragging, it turns the camera, moves the target, or pinches.
     *
     * @method Phaser.GameObjects.OrbitControl3D#onPointerMove
     * @private
     * @since 4.3.0
     *
     * @param {Phaser.Input.Pointer} pointer - The Pointer.
     */
    onPointerMove: function (pointer)
    {
        if (!this.active || !this._pointer)
        {
            return;
        }

        if (this._pointer2)
        {
            if (pointer === this._pointer || pointer === this._pointer2)
            {
                var pinch = this.getPinch();

                if (pinch > 0 && this._pinch > 0 && this.zoomSpeed > 0)
                {
                    this.setDistance(this.distance * this._pinch / pinch);
                }

                this._pinch = pinch;
            }
        }
        else if (pointer === this._pointer)
        {
            var dx = pointer.x - this._lastX;
            var dy = pointer.y - this._lastY;

            if (this._pan)
            {
                this.pan(dx, dy);
            }
            else
            {
                this.yaw -= dx * this.rotateSpeed;
                this.pitch = Clamp(this.pitch + dy * this.rotateSpeed, this.minPitch, this.maxPitch);
            }
        }

        if (pointer === this._pointer)
        {
            this._lastX = pointer.x;
            this._lastY = pointer.y;
        }
    },

    /**
     * A pointer went up, which ends its part in a drag.
     *
     * @method Phaser.GameObjects.OrbitControl3D#onPointerUp
     * @private
     * @since 4.3.0
     *
     * @param {Phaser.Input.Pointer} pointer - The Pointer.
     */
    onPointerUp: function (pointer)
    {
        if (pointer === this._pointer2)
        {
            this._pointer2 = null;
        }
        else if (pointer === this._pointer)
        {
            //  The other finger of a pinch carries on the drag.
            this._pointer = this._pointer2;
            this._pointer2 = null;

            if (this._pointer)
            {
                this._lastX = this._pointer.x;
                this._lastY = this._pointer.y;
                this._pan = false;
            }
            else
            {
                this.isDragging = false;
            }
        }
    },

    /**
     * The mouse wheel turned. If the pointer is over the world, the camera moves nearer or further away.
     *
     * @method Phaser.GameObjects.OrbitControl3D#onWheel
     * @private
     * @since 4.3.0
     *
     * @param {Phaser.Input.Pointer} pointer - The Pointer.
     * @param {Phaser.GameObjects.GameObject[]} currentlyOver - The interactive Game Objects the pointer is over.
     * @param {number} deltaX - How far the wheel turned sideways.
     * @param {number} deltaY - How far the wheel turned. It is negative when turned away from you.
     */
    onWheel: function (pointer, currentlyOver, deltaX, deltaY)
    {
        var world = this.world;

        if (!this.active || !world.active || !world.visible || this.zoomSpeed <= 0 || !deltaY || !world.isPointerOver(pointer))
        {
            return;
        }

        var step = 1 + this.zoomSpeed;

        this.setDistance(this.distance * ((deltaY > 0) ? step : 1 / step));
    },

    /**
     * Gets how far apart the two pointers of a pinch are, in pixels.
     *
     * @method Phaser.GameObjects.OrbitControl3D#getPinch
     * @private
     * @since 4.3.0
     *
     * @return {number} How far apart they are.
     */
    getPinch: function ()
    {
        var dx = this._pointer.x - this._pointer2.x;
        var dy = this._pointer.y - this._pointer2.y;

        return Math.sqrt(dx * dx + dy * dy);
    },

    /**
     * Moves the target across the view, by an amount in pixels, so that it
     * keeps up with a pointer which is dragging it.
     *
     * @method Phaser.GameObjects.OrbitControl3D#pan
     * @since 4.3.0
     *
     * @param {number} x - How far to move it across the view, in pixels.
     * @param {number} y - How far to move it down the view, in pixels.
     *
     * @return {this} This control.
     */
    pan: function (x, y)
    {
        var camera = this.camera;
        var height = this.world.height * Math.abs(this.world.scaleY);

        //  How much of the world a pixel covers, at the distance of the target.
        var visible = (camera.orthographicHeight > 0) ? camera.orthographicHeight : 2 * this.distance * Math.tan(camera.fov * Math.PI / 360);
        var scale = this.panSpeed * visible / Math.max(height, 1);

        var sinYaw = Math.sin(this.yaw);
        var cosYaw = Math.cos(this.yaw);
        var sinPitch = Math.sin(this.pitch);
        var cosPitch = Math.cos(this.pitch);

        x *= -scale;
        y *= scale;

        //  Across is along the right of the camera, and down is along its up.
        this.target.x += cosYaw * x - sinPitch * sinYaw * y;
        this.target.y += cosPitch * y;
        this.target.z += -sinYaw * x - sinPitch * cosYaw * y;

        return this;
    },

    /**
     * Moves the camera towards where the target, distance and angles put it.
     *
     * The world calls this each frame.
     *
     * @method Phaser.GameObjects.OrbitControl3D#update
     * @since 4.3.0
     *
     * @param {number} delta - The delta time, in ms, elapsed since the last frame.
     */
    update: function (delta)
    {
        if (!this.active)
        {
            return;
        }

        if (this.autoRotate !== 0 && !this.isDragging)
        {
            this.yaw += this.autoRotate * delta / 1000;
        }

        //  The same glide whatever the frame rate.
        var t = (this.lerp >= 1) ? 1 : 1 - Math.pow(1 - Math.max(this.lerp, 0.0001), delta / (1000 / 60));

        var target = this._target;
        var distance = this._distance;

        target.x += (this.target.x - target.x) * t;
        target.y += (this.target.y - target.y) * t;
        target.z += (this.target.z - target.z) * t;

        this._distance += (this.distance - distance) * t;
        this._yaw += (this.yaw - this._yaw) * t;
        this._pitch += (this.pitch - this._pitch) * t;

        var camera = this.camera;
        var level = Math.cos(this._pitch) * this._distance;

        camera.x = target.x + Math.sin(this._yaw) * level;
        camera.y = target.y + Math.sin(this._pitch) * this._distance;
        camera.z = target.z + Math.cos(this._yaw) * level;

        camera.rotationX = -this._pitch;
        camera.rotationY = this._yaw;
        camera.rotationZ = 0;

        //  An orthographic camera shows the same size from any distance, so zoom its view instead.
        if (camera.orthographicHeight > 0 && distance > 0)
        {
            camera.orthographicHeight *= this._distance / distance;
        }
    },

    /**
     * Destroys this control, and removes it from its world. The camera stays where it is.
     *
     * @method Phaser.GameObjects.OrbitControl3D#destroy
     * @since 4.3.0
     */
    destroy: function ()
    {
        var world = this.world;

        if (!world)
        {
            return;
        }

        var input = world.scene.sys.input;

        if (input)
        {
            input.off(InputEvents.POINTER_DOWN, this.onPointerDown, this);
            input.off(InputEvents.POINTER_MOVE, this.onPointerMove, this);
            input.off(InputEvents.POINTER_UP, this.onPointerUp, this);
            input.off(InputEvents.POINTER_UP_OUTSIDE, this.onPointerUp, this);
            input.off(InputEvents.POINTER_WHEEL, this.onWheel, this);
        }

        var index = world.controls.indexOf(this);

        if (index !== -1)
        {
            world.controls.splice(index, 1);
        }

        this.stopDrag();

        this.world = null;
        this.camera = null;
    }

});

module.exports = OrbitControl3D;

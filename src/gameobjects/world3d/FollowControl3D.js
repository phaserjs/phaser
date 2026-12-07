/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var Class = require('../../utils/Class');
var GetValue = require('../../utils/object/GetValue');
var Vector3 = require('../../math/Vector3');

/**
 * @classdesc
 * A Follow Control keeps the camera of a World3D behind, and above, a mesh,
 * and looking at it: the camera of a driving game, or of a third person game.
 *
 * Create one with `World3D.createFollowControl`. The world updates it each
 * frame, after the Scene has updated, so there is nothing to call:
 *
 * ```javascript
 * const world = this.add.world3D(400, 300, 800, 600);
 * const car = world.addBox(0, 0.5, 0, 1, 1, 2);
 *
 * world.createFollowControl({ target: car, distance: 6, height: 2.5 });
 * ```
 *
 * The camera stays behind the way the mesh faces, which is along its own z
 * axis, towards the negative, as `Mesh3D.getForward` gives. So turn the mesh
 * with its `rotationY`, and move it along its forward direction, and the
 * camera swings around behind it. Set `followRotation` to `false` to keep
 * the camera on one side of the mesh, whichever way it turns.
 *
 * A `lerp` below 1 lets the camera catch up smoothly, at the same pace
 * whatever the frame rate.
 *
 * @class FollowControl3D
 * @memberof Phaser.GameObjects
 * @constructor
 * @since 4.3.0
 *
 * @param {Phaser.GameObjects.World3D} world - The World3D this control belongs to.
 * @param {Phaser.Types.GameObjects.World3D.FollowControl3DConfig} [config] - The configuration of this control.
 */
var FollowControl3D = new Class({

    initialize:

    function FollowControl3D (world, config)
    {
        /**
         * The World3D this control belongs to.
         *
         * @name Phaser.GameObjects.FollowControl3D#world
         * @type {Phaser.GameObjects.World3D}
         * @since 4.3.0
         */
        this.world = world;

        /**
         * The camera this control moves.
         *
         * @name Phaser.GameObjects.FollowControl3D#camera
         * @type {Phaser.GameObjects.Camera3D}
         * @since 4.3.0
         */
        this.camera = GetValue(config, 'camera', world.camera);

        /**
         * What the camera follows: a Mesh3D, or any object with `x`, `y` and `z` properties.
         *
         * @name Phaser.GameObjects.FollowControl3D#target
         * @type {?(Phaser.GameObjects.Mesh3D|Phaser.Types.Math.Vector3Like)}
         * @since 4.3.0
         */
        this.target = GetValue(config, 'target', null);

        /**
         * Is this control moving the camera?
         *
         * @name Phaser.GameObjects.FollowControl3D#active
         * @type {boolean}
         * @default true
         * @since 4.3.0
         */
        this.active = GetValue(config, 'active', true);

        /**
         * How far behind the target the camera stays, along the ground.
         *
         * @name Phaser.GameObjects.FollowControl3D#distance
         * @type {number}
         * @default 6
         * @since 4.3.0
         */
        this.distance = GetValue(config, 'distance', 6);

        /**
         * How far above the target the camera stays.
         *
         * @name Phaser.GameObjects.FollowControl3D#height
         * @type {number}
         * @default 2.5
         * @since 4.3.0
         */
        this.height = GetValue(config, 'height', 2.5);

        /**
         * How far above the target the camera looks.
         *
         * @name Phaser.GameObjects.FollowControl3D#lookHeight
         * @type {number}
         * @default 1
         * @since 4.3.0
         */
        this.lookHeight = GetValue(config, 'lookHeight', 1);

        /**
         * An angle to turn the camera around the target by, in radians. At 0
         * it is behind the target. At half of pi it is to one side of it.
         *
         * @name Phaser.GameObjects.FollowControl3D#yaw
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.yaw = GetValue(config, 'yaw', 0);

        /**
         * Does the camera stay behind the way the target faces? If not, it
         * stays to the same side of it, whichever way it turns.
         *
         * @name Phaser.GameObjects.FollowControl3D#followRotation
         * @type {boolean}
         * @default true
         * @since 4.3.0
         */
        this.followRotation = GetValue(config, 'followRotation', true);

        /**
         * How quickly the camera catches up, from just above 0 to 1. At 1 it is always in place.
         *
         * @name Phaser.GameObjects.FollowControl3D#lerp
         * @type {number}
         * @default 0.1
         * @since 4.3.0
         */
        this.lerp = GetValue(config, 'lerp', 0.1);

        /**
         * The lowest the camera can go. Set it to keep the camera above the ground.
         *
         * @name Phaser.GameObjects.FollowControl3D#minY
         * @type {number}
         * @default -Infinity
         * @since 4.3.0
         */
        this.minY = GetValue(config, 'minY', -Infinity);

        //  The time since the camera was last moved, and if it should jump to its place.
        this._delta = 0;
        this._snap = true;

        this._position = new Vector3();
        this._forward = new Vector3();
    },

    /**
     * Sets what the camera follows.
     *
     * @method Phaser.GameObjects.FollowControl3D#setTarget
     * @since 4.3.0
     *
     * @param {?(Phaser.GameObjects.Mesh3D|Phaser.Types.Math.Vector3Like)} target - A Mesh3D, or any object with `x`, `y` and `z` properties.
     * @param {boolean} [snap=false] - Does the camera jump to its place, and not glide there?
     *
     * @return {this} This control.
     */
    setTarget: function (target, snap)
    {
        this.target = target;

        if (snap)
        {
            this._snap = true;
        }

        return this;
    },

    /**
     * Moves the camera to its place at once, with no glide, when it is next updated.
     *
     * @method Phaser.GameObjects.FollowControl3D#snap
     * @since 4.3.0
     *
     * @return {this} This control.
     */
    snap: function ()
    {
        this._snap = true;

        return this;
    },

    /**
     * Notes the time which has passed. The world calls this each frame.
     *
     * @method Phaser.GameObjects.FollowControl3D#update
     * @since 4.3.0
     *
     * @param {number} delta - The time since the last frame, in ms.
     */
    update: function (delta)
    {
        this._delta += delta;
    },

    /**
     * Moves the camera to follow the target. The world calls this before it
     * draws, so the camera goes where the target went in this frame.
     *
     * @method Phaser.GameObjects.FollowControl3D#lateUpdate
     * @since 4.3.0
     */
    lateUpdate: function ()
    {
        var delta = this._delta;
        var target = this.target;
        var camera = this.camera;

        this._delta = 0;

        if (!this.active || !target || !camera)
        {
            return;
        }

        var position = this._position;
        var forward = this._forward;

        if (target.getWorldPosition)
        {
            if (!target.world)
            {
                //  The mesh has been destroyed.
                this.target = null;

                return;
            }

            target.getWorldPosition(position);
        }
        else
        {
            position.x = target.x;
            position.y = target.y;
            position.z = target.z;
        }

        //  The way the camera looks, along the ground.
        var x = 0;
        var z = -1;

        if (this.followRotation && target.getForward)
        {
            target.getForward(forward);

            var length = Math.sqrt(forward.x * forward.x + forward.z * forward.z);

            if (length > 0.0001)
            {
                x = forward.x / length;
                z = forward.z / length;
            }
        }

        var yaw = this.yaw;

        if (yaw !== 0)
        {
            var c = Math.cos(yaw);
            var s = Math.sin(yaw);
            var turned = x * c + z * s;

            z = z * c - x * s;
            x = turned;
        }

        var cameraX = position.x - x * this.distance;
        var cameraY = Math.max(this.minY, position.y + this.height);
        var cameraZ = position.z - z * this.distance;

        var t = 1;

        if (!this._snap && this.lerp < 1)
        {
            t = 1 - Math.pow(1 - Math.max(this.lerp, 0.0001), delta / (1000 / 60));
        }

        this._snap = false;

        camera.x += (cameraX - camera.x) * t;
        camera.y += (cameraY - camera.y) * t;
        camera.z += (cameraZ - camera.z) * t;

        camera.lookAt(position.x, position.y + this.lookHeight, position.z);
    },

    /**
     * Destroys this control, and removes it from its world.
     *
     * @method Phaser.GameObjects.FollowControl3D#destroy
     * @since 4.3.0
     */
    destroy: function ()
    {
        var world = this.world;

        if (!world)
        {
            return;
        }

        var index = world.controls.indexOf(this);

        if (index !== -1)
        {
            world.controls.splice(index, 1);
        }

        this.world = null;
        this.camera = null;
        this.target = null;
    }

});

module.exports = FollowControl3D;

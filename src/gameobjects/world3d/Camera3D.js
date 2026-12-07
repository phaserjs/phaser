/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var Class = require('../../utils/Class');
var DegToRad = require('../../math/DegToRad');
var Matrix4 = require('../../math/Matrix4');
var Vector3 = require('../../math/Vector3');

/**
 * @classdesc
 * A Camera3D is the point of view from which a World3D is drawn.
 *
 * Each World3D has one, in its `camera` property. It has nothing to do with
 * the Cameras of the Scene, which still position and scale the World3D itself.
 *
 * The camera has a position, and a rotation around each axis, in radians. With
 * no rotation it looks along the negative z axis, with the y axis pointing up.
 * `rotationY` turns it left and right, and `rotationX` tips it up and down, so
 * those two are all a first person game needs. `moveForward` and `moveRight`
 * walk it in the direction it faces.
 *
 * @class Camera3D
 * @memberof Phaser.GameObjects
 * @constructor
 * @since 4.3.0
 *
 * @param {Phaser.GameObjects.World3D} world - The World3D this camera belongs to.
 */
var Camera3D = new Class({

    initialize:

    function Camera3D (world)
    {
        /**
         * The World3D this camera belongs to.
         *
         * @name Phaser.GameObjects.Camera3D#world
         * @type {Phaser.GameObjects.World3D}
         * @since 4.3.0
         */
        this.world = world;

        /**
         * The x position of this camera.
         *
         * @name Phaser.GameObjects.Camera3D#x
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.x = 0;

        /**
         * The y position of this camera. The y axis points up.
         *
         * @name Phaser.GameObjects.Camera3D#y
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.y = 0;

        /**
         * The z position of this camera.
         *
         * @name Phaser.GameObjects.Camera3D#z
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.z = 0;

        /**
         * The rotation of this camera around its x axis, in radians. A positive value looks up.
         *
         * @name Phaser.GameObjects.Camera3D#rotationX
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.rotationX = 0;

        /**
         * The rotation of this camera around the y axis, in radians. A positive value turns left.
         *
         * @name Phaser.GameObjects.Camera3D#rotationY
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.rotationY = 0;

        /**
         * The rotation of this camera around the direction it faces, in radians, which rolls it to one side.
         *
         * @name Phaser.GameObjects.Camera3D#rotationZ
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.rotationZ = 0;

        /**
         * The vertical field of view of this camera, in degrees.
         *
         * @name Phaser.GameObjects.Camera3D#fov
         * @type {number}
         * @default 60
         * @since 4.3.0
         */
        this.fov = 60;

        /**
         * The nearest distance this camera draws. Anything closer is cut away.
         *
         * The depth buffer is most exact when `near` is as large, and `far` as
         * small, as your world allows.
         *
         * @name Phaser.GameObjects.Camera3D#near
         * @type {number}
         * @default 0.1
         * @since 4.3.0
         */
        this.near = 0.1;

        /**
         * The furthest distance this camera draws. Anything beyond it is cut away.
         *
         * @name Phaser.GameObjects.Camera3D#far
         * @type {number}
         * @default 500
         * @since 4.3.0
         */
        this.far = 500;

        /**
         * The height of the view of this camera, in the units of the world, if
         * it is orthographic: one in which distant things are not smaller. If
         * this is 0, the camera has perspective. See `setOrthographic`.
         *
         * @name Phaser.GameObjects.Camera3D#orthographicHeight
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.orthographicHeight = 0;

        /**
         * The view matrix of this camera, which moves the world into the space of the camera.
         *
         * This, and the matrices and directions below, are worked out each time the world is drawn, and by `update`.
         *
         * @name Phaser.GameObjects.Camera3D#viewMatrix
         * @type {Phaser.Math.Matrix4}
         * @readonly
         * @since 4.3.0
         */
        this.viewMatrix = new Matrix4();

        /**
         * The projection matrix of this camera.
         *
         * @name Phaser.GameObjects.Camera3D#projectionMatrix
         * @type {Phaser.Math.Matrix4}
         * @readonly
         * @since 4.3.0
         */
        this.projectionMatrix = new Matrix4();

        /**
         * The view matrix multiplied by the projection matrix.
         *
         * @name Phaser.GameObjects.Camera3D#matrix
         * @type {Phaser.Math.Matrix4}
         * @readonly
         * @since 4.3.0
         */
        this.matrix = new Matrix4();

        /**
         * The direction this camera faces.
         *
         * @name Phaser.GameObjects.Camera3D#forward
         * @type {Phaser.Math.Vector3}
         * @readonly
         * @since 4.3.0
         */
        this.forward = new Vector3(0, 0, -1);

        /**
         * The direction to the right of this camera.
         *
         * @name Phaser.GameObjects.Camera3D#right
         * @type {Phaser.Math.Vector3}
         * @readonly
         * @since 4.3.0
         */
        this.right = new Vector3(1, 0, 0);

        /**
         * The direction above this camera.
         *
         * @name Phaser.GameObjects.Camera3D#up
         * @type {Phaser.Math.Vector3}
         * @readonly
         * @since 4.3.0
         */
        this.up = new Vector3(0, 1, 0);
    },

    /**
     * Sets the position of this camera.
     *
     * @method Phaser.GameObjects.Camera3D#setPosition
     * @since 4.3.0
     *
     * @param {number} x - The x position.
     * @param {number} y - The y position.
     * @param {number} z - The z position.
     *
     * @return {this} This camera.
     */
    setPosition: function (x, y, z)
    {
        this.x = x;
        this.y = y;
        this.z = z;

        return this;
    },

    /**
     * Sets the rotation of this camera, in radians, around each axis.
     *
     * @method Phaser.GameObjects.Camera3D#setRotation
     * @since 4.3.0
     *
     * @param {number} [x=0] - The rotation around its x axis. A positive value looks up.
     * @param {number} [y=0] - The rotation around the y axis. A positive value turns left.
     * @param {number} [z=0] - The rotation around the direction it faces, which rolls it.
     *
     * @return {this} This camera.
     */
    setRotation: function (x, y, z)
    {
        if (x === undefined) { x = 0; }
        if (y === undefined) { y = 0; }
        if (z === undefined) { z = 0; }

        this.rotationX = x;
        this.rotationY = y;
        this.rotationZ = z;

        return this;
    },

    /**
     * Turns this camera to face a position.
     *
     * @method Phaser.GameObjects.Camera3D#lookAt
     * @since 4.3.0
     *
     * @param {number} x - The x position to face.
     * @param {number} y - The y position to face.
     * @param {number} z - The z position to face.
     *
     * @return {this} This camera.
     */
    lookAt: function (x, y, z)
    {
        var dx = x - this.x;
        var dy = y - this.y;
        var dz = z - this.z;

        this.rotationX = Math.atan2(dy, Math.sqrt(dx * dx + dz * dz));
        this.rotationY = Math.atan2(-dx, -dz);
        this.rotationZ = 0;

        return this;
    },

    /**
     * Gives this camera perspective, in which distant things are smaller. This is the default.
     *
     * @method Phaser.GameObjects.Camera3D#setPerspective
     * @since 4.3.0
     *
     * @param {number} [fov=60] - The vertical field of view, in degrees.
     * @param {number} [near=0.1] - The nearest distance this camera draws.
     * @param {number} [far=500] - The furthest distance this camera draws.
     *
     * @return {this} This camera.
     */
    setPerspective: function (fov, near, far)
    {
        if (fov === undefined) { fov = 60; }
        if (near === undefined) { near = 0.1; }
        if (far === undefined) { far = 500; }

        this.fov = fov;
        this.near = near;
        this.far = far;
        this.orthographicHeight = 0;

        return this;
    },

    /**
     * Makes this camera orthographic: distant things are not smaller. Use it
     * for an isometric, or a top-down, view.
     *
     * @method Phaser.GameObjects.Camera3D#setOrthographic
     * @since 4.3.0
     *
     * @param {number} height - The height of the view, in the units of the world.
     * @param {number} [near=0.1] - The nearest distance this camera draws.
     * @param {number} [far=500] - The furthest distance this camera draws.
     *
     * @return {this} This camera.
     */
    setOrthographic: function (height, near, far)
    {
        if (near === undefined) { near = 0.1; }
        if (far === undefined) { far = 500; }

        this.orthographicHeight = height;
        this.near = near;
        this.far = far;

        return this;
    },

    /**
     * Moves this camera in the direction it faces.
     *
     * @method Phaser.GameObjects.Camera3D#moveForward
     * @since 4.3.0
     *
     * @param {number} distance - How far to move. A negative value moves back.
     * @param {boolean} [fly=false] - Move up and down too, if the camera is looking up or down? If not, it stays level, as if walking.
     *
     * @return {this} This camera.
     */
    moveForward: function (distance, fly)
    {
        var level = (fly) ? Math.cos(this.rotationX) : 1;

        this.x -= Math.sin(this.rotationY) * level * distance;
        this.z -= Math.cos(this.rotationY) * level * distance;

        if (fly)
        {
            this.y += Math.sin(this.rotationX) * distance;
        }

        return this;
    },

    /**
     * Moves this camera to its right, staying level.
     *
     * @method Phaser.GameObjects.Camera3D#moveRight
     * @since 4.3.0
     *
     * @param {number} distance - How far to move. A negative value moves left.
     *
     * @return {this} This camera.
     */
    moveRight: function (distance)
    {
        this.x += Math.cos(this.rotationY) * distance;
        this.z -= Math.sin(this.rotationY) * distance;

        return this;
    },

    /**
     * Moves this camera up.
     *
     * @method Phaser.GameObjects.Camera3D#moveUp
     * @since 4.3.0
     *
     * @param {number} distance - How far to move. A negative value moves down.
     *
     * @return {this} This camera.
     */
    moveUp: function (distance)
    {
        this.y += distance;

        return this;
    },

    /**
     * Works out the matrices and directions of this camera, from its position and rotation.
     *
     * The world calls this each time it is drawn. Call it yourself if you move
     * the camera and then need `project` or `getRay` before the next frame is drawn.
     *
     * @method Phaser.GameObjects.Camera3D#update
     * @since 4.3.0
     *
     * @return {this} This camera.
     */
    update: function ()
    {
        var a = Math.cos(this.rotationX);
        var b = Math.sin(this.rotationX);
        var c = Math.cos(this.rotationY);
        var d = Math.sin(this.rotationY);
        var e = Math.cos(this.rotationZ);
        var f = Math.sin(this.rotationZ);

        var right = this.right.set(c * e + d * b * f, a * f, c * b * f - d * e);
        var up = this.up.set(d * b * e - c * f, a * e, d * f + c * b * e);

        //  The camera looks back along its z axis.
        var backX = a * d;
        var backY = -b;
        var backZ = a * c;

        this.forward.set(-backX, -backY, -backZ);

        var x = this.x;
        var y = this.y;
        var z = this.z;

        var view = this.viewMatrix.val;

        view[0] = right.x;
        view[1] = up.x;
        view[2] = backX;
        view[3] = 0;
        view[4] = right.y;
        view[5] = up.y;
        view[6] = backY;
        view[7] = 0;
        view[8] = right.z;
        view[9] = up.z;
        view[10] = backZ;
        view[11] = 0;
        view[12] = -(right.x * x + right.y * y + right.z * z);
        view[13] = -(up.x * x + up.y * y + up.z * z);
        view[14] = -(backX * x + backY * y + backZ * z);
        view[15] = 1;

        var aspect = this.world.width / this.world.height;
        var near = this.near;
        var far = this.far;
        var projection = this.projectionMatrix.val;

        for (var i = 0; i < 16; i++)
        {
            projection[i] = 0;
        }

        if (this.orthographicHeight > 0)
        {
            var halfHeight = this.orthographicHeight * 0.5;

            projection[0] = 1 / (halfHeight * aspect);
            projection[5] = 1 / halfHeight;
            projection[10] = -2 / (far - near);
            projection[14] = -(far + near) / (far - near);
            projection[15] = 1;
        }
        else
        {
            var scale = 1 / Math.tan(DegToRad(this.fov) * 0.5);

            projection[0] = scale / aspect;
            projection[5] = scale;
            projection[10] = (far + near) / (near - far);
            projection[11] = -1;
            projection[14] = (2 * far * near) / (near - far);
        }

        this.matrix.multiplyMatrices(this.projectionMatrix, this.viewMatrix);

        return this;
    },

    /**
     * Finds where a position in the world is on screen, in the pixels of the
     * World3D, from its top-left. Use it to put a label, or a health bar, over a mesh.
     *
     * The `z` of the result is how far the position is in front of the camera.
     * If it is not above 0, the position is behind the camera, and `x` and `y` mean nothing.
     *
     * The result is as of the last time the world was drawn, or `update` was called.
     *
     * @method Phaser.GameObjects.Camera3D#project
     * @since 4.3.0
     *
     * @param {number} x - The x position in the world.
     * @param {number} y - The y position in the world.
     * @param {number} z - The z position in the world.
     * @param {Phaser.Math.Vector3} [out] - A Vector3 to hold the result. If not given, one is created.
     *
     * @return {Phaser.Math.Vector3} The position on screen, and the distance in front of the camera.
     */
    project: function (x, y, z, out)
    {
        if (out === undefined) { out = new Vector3(); }

        var m = this.matrix.val;

        var clipX = m[0] * x + m[4] * y + m[8] * z + m[12];
        var clipY = m[1] * x + m[5] * y + m[9] * z + m[13];
        var clipW = m[3] * x + m[7] * y + m[11] * z + m[15];

        var forward = this.forward;
        var distance = (x - this.x) * forward.x + (y - this.y) * forward.y + (z - this.z) * forward.z;

        if (clipW === 0)
        {
            clipW = 0.000001;
        }

        out.x = (clipX / clipW * 0.5 + 0.5) * this.world.width;
        out.y = (0.5 - clipY / clipW * 0.5) * this.world.height;
        out.z = distance;

        return out;
    },

    /**
     * Gets the ray which runs from this camera through a point on screen, given
     * in the pixels of the World3D, from its top-left.
     *
     * The result is as of the last time the world was drawn, or `update` was called.
     *
     * @method Phaser.GameObjects.Camera3D#getRay
     * @since 4.3.0
     *
     * @param {number} x - The x position on screen.
     * @param {number} y - The y position on screen.
     * @param {Phaser.Types.GameObjects.World3D.Ray3D} [out] - An object to hold the result. If not given, one is created.
     *
     * @return {Phaser.Types.GameObjects.World3D.Ray3D} The ray: where it starts, and its direction, which has a length of 1.
     */
    getRay: function (x, y, out)
    {
        if (out === undefined) { out = { origin: new Vector3(), direction: new Vector3() }; }

        var width = this.world.width;
        var height = this.world.height;

        var right = this.right;
        var up = this.up;
        var forward = this.forward;

        //  From -1 to 1 across the view, and up it.
        var across = x / width * 2 - 1;
        var upward = 1 - y / height * 2;

        if (this.orthographicHeight > 0)
        {
            across *= this.orthographicHeight * 0.5 * width / height;
            upward *= this.orthographicHeight * 0.5;

            out.origin.set(
                this.x + right.x * across + up.x * upward,
                this.y + right.y * across + up.y * upward,
                this.z + right.z * across + up.z * upward
            );

            out.direction.copy(forward);
        }
        else
        {
            var slope = Math.tan(DegToRad(this.fov) * 0.5);

            across *= slope * width / height;
            upward *= slope;

            out.origin.set(this.x, this.y, this.z);

            out.direction.set(
                forward.x + right.x * across + up.x * upward,
                forward.y + right.y * across + up.y * upward,
                forward.z + right.z * across + up.z * upward
            ).normalize();
        }

        return out;
    }

});

module.exports = Camera3D;

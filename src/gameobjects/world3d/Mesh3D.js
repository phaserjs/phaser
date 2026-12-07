/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var BlendModes = require('../../renderer/BlendModes');
var Class = require('../../utils/Class');
var Vector3 = require('../../math/Vector3');

//  What a mesh with no children holds in its `children` property. It is shared, and can't be added to.
var NO_CHILDREN = Object.freeze([]);

//  The matrix of a mesh which has no parent and no children, which is worked out when it's asked for, and not kept.
var TEMP_MATRIX = new Float64Array(12);

//  The inverse of the top left of a matrix.
var TEMP_INVERSE = new Float64Array(9);

var TEMP_POINT = new Vector3();

/**
 * Inverts the rotation and scale of a matrix: its first three columns, each
 * multiplied by a size.
 *
 * @ignore
 *
 * @param {Float64Array} m - The matrix, as three rows of four.
 * @param {number} w - What the first column is multiplied by.
 * @param {number} h - What the second column is multiplied by.
 * @param {number} d - What the third column is multiplied by.
 * @param {Float64Array} out - The nine values of the inverse, in rows.
 *
 * @return {boolean} `false` if it can't be inverted, as when a scale is 0.
 */
var Invert = function (m, w, h, d, out)
{
    var a00 = m[0] * w;
    var a01 = m[1] * h;
    var a02 = m[2] * d;
    var a10 = m[4] * w;
    var a11 = m[5] * h;
    var a12 = m[6] * d;
    var a20 = m[8] * w;
    var a21 = m[9] * h;
    var a22 = m[10] * d;

    var c0 = a11 * a22 - a12 * a21;
    var c1 = a12 * a20 - a10 * a22;
    var c2 = a10 * a21 - a11 * a20;

    var det = a00 * c0 + a01 * c1 + a02 * c2;

    if (det === 0 || isNaN(det))
    {
        return false;
    }

    det = 1 / det;

    out[0] = c0 * det;
    out[1] = (a02 * a21 - a01 * a22) * det;
    out[2] = (a01 * a12 - a02 * a11) * det;
    out[3] = c1 * det;
    out[4] = (a00 * a22 - a02 * a20) * det;
    out[5] = (a02 * a10 - a00 * a12) * det;
    out[6] = c2 * det;
    out[7] = (a01 * a20 - a00 * a21) * det;
    out[8] = (a00 * a11 - a01 * a10) * det;

    return true;
};

/**
 * @classdesc
 * A Mesh3D is a single 3D object in a World3D: a box, a sphere, a wall, or a shape of your own.
 *
 * You don't create one directly. The `add` methods of the World3D, such as
 * `addBox` and `addMesh`, create them. It is not a Game Object, and is not on the
 * display list of the Scene. It belongs to its World3D, which draws it.
 *
 * A Mesh3D has a position, a rotation, a scale and a size in the 3D space of its
 * world, where the y axis points up. It shows one frame of a texture, which can
 * repeat and scroll across it, and it can be tinted and faded.
 *
 * Meshes which share a geometry and a texture are drawn together in one draw
 * call, however many there are, and a mesh which doesn't change costs nothing
 * to draw again. To keep that speed, use frames of one texture atlas where you can.
 *
 * A mesh can be the parent of other meshes: give it children with `add`, and
 * they move, turn and scale with it, as the turret of a tank does with its
 * hull, and the barrel with the turret. The position, rotation and scale of
 * a child are then measured from its parent. A mesh with no geometry, from
 * `World3D.addContainer`, draws nothing, and is there to hold children.
 * `getWorldPosition`, `getWorldPoint` and `getBounds` say where a mesh is in
 * the world, whatever it is a child of.
 *
 * To move a mesh with a physics library, such as Crashcat, step the library
 * yourself, then give each mesh the position and quaternion of its body with
 * `setTransform`. The `body` property is there to hold the body.
 *
 * @class Mesh3D
 * @memberof Phaser.GameObjects
 * @constructor
 * @since 4.3.0
 *
 * @param {Phaser.GameObjects.World3D} world - The World3D this mesh belongs to.
 * @param {Phaser.GameObjects.Geometry3D} geometry - The geometry this mesh draws.
 * @param {number} [x=0] - The x position of this mesh.
 * @param {number} [y=0] - The y position of this mesh.
 * @param {number} [z=0] - The z position of this mesh.
 */
var Mesh3D = new Class({

    initialize:

    function Mesh3D (world, geometry, x, y, z)
    {
        if (x === undefined) { x = 0; }
        if (y === undefined) { y = 0; }
        if (z === undefined) { z = 0; }

        /**
         * The World3D this mesh belongs to.
         *
         * @name Phaser.GameObjects.Mesh3D#world
         * @type {Phaser.GameObjects.World3D}
         * @since 4.3.0
         */
        this.world = world;

        /**
         * The geometry this mesh draws.
         *
         * @name Phaser.GameObjects.Mesh3D#geometry
         * @type {Phaser.GameObjects.Geometry3D}
         * @readonly
         * @since 4.3.0
         */
        this.geometry = geometry;

        /**
         * A textual representation of this object, such as `Mesh3D` or `Billboard3D`.
         *
         * @name Phaser.GameObjects.Mesh3D#type
         * @type {string}
         * @since 4.3.0
         */
        this.type = 'Mesh3D';

        /**
         * The name of this mesh. It isn't used by Phaser, and is yours to set.
         *
         * @name Phaser.GameObjects.Mesh3D#name
         * @type {string}
         * @default ''
         * @since 4.3.0
         */
        this.name = '';

        /**
         * Any data of your own to keep with this mesh.
         *
         * A mesh made by `World3D.addTilemapLayer` holds its Tile here.
         *
         * @name Phaser.GameObjects.Mesh3D#data
         * @type {any}
         * @default null
         * @since 4.3.0
         */
        this.data = null;

        /**
         * The physics body of this mesh, if you have given it one.
         *
         * It isn't used by Phaser. Set it to the body from your physics library,
         * then call `setTransform` with its position and quaternion after each step.
         *
         * @name Phaser.GameObjects.Mesh3D#body
         * @type {any}
         * @default null
         * @since 4.3.0
         */
        this.body = null;

        /**
         * The Texture this mesh shows.
         *
         * @name Phaser.GameObjects.Mesh3D#texture
         * @type {Phaser.Textures.Texture}
         * @readonly
         * @since 4.3.0
         */
        this.texture = null;

        /**
         * The Frame of the texture this mesh shows.
         *
         * @name Phaser.GameObjects.Mesh3D#frame
         * @type {Phaser.Textures.Frame}
         * @readonly
         * @since 4.3.0
         */
        this.frame = null;

        /**
         * Is this mesh lit by the lights of its world? If not, it shows its texture at full brightness.
         *
         * Set it with `setLighting`.
         *
         * @name Phaser.GameObjects.Mesh3D#lighting
         * @type {boolean}
         * @readonly
         * @default true
         * @since 4.3.0
         */
        this.lighting = true;

        /**
         * Are both sides of this mesh drawn? If not, its triangles are only seen from the front.
         *
         * Set it with `setDoubleSided`.
         *
         * @name Phaser.GameObjects.Mesh3D#doubleSided
         * @type {boolean}
         * @readonly
         * @default false
         * @since 4.3.0
         */
        this.doubleSided = false;

        /**
         * Is this mesh drawn in the transparent pass, even at an alpha of 1?
         *
         * Set it with `setTransparent`.
         *
         * @name Phaser.GameObjects.Mesh3D#transparent
         * @type {boolean}
         * @readonly
         * @default false
         * @since 4.3.0
         */
        this.transparent = false;

        /**
         * How much this mesh reflects, from 0, for not at all, to 1, for a mirror.
         *
         * Set it with `setReflection`.
         *
         * @name Phaser.GameObjects.Mesh3D#reflection
         * @type {number}
         * @readonly
         * @default 0
         * @since 4.3.0
         */
        this.reflection = 0;

        /**
         * Does this mesh cast a shadow, when its world has shadows? A transparent mesh never does.
         *
         * Set it with `setCastShadow`.
         *
         * @name Phaser.GameObjects.Mesh3D#castShadow
         * @type {boolean}
         * @readonly
         * @default true
         * @since 4.3.0
         */
        this.castShadow = true;

        /**
         * The blend mode of this mesh.
         *
         * Set it with `setBlendMode`.
         *
         * @name Phaser.GameObjects.Mesh3D#blendMode
         * @type {Phaser.BlendModes}
         * @readonly
         * @default Phaser.BlendModes.NORMAL
         * @since 4.3.0
         */
        this.blendMode = BlendModes.NORMAL;

        /**
         * The batch this mesh is drawn in.
         *
         * @name Phaser.GameObjects.Mesh3D#batch
         * @type {?Phaser.GameObjects.Batch3D}
         * @private
         * @since 4.3.0
         */
        this.batch = null;

        /**
         * The index of this mesh in its batch.
         *
         * @name Phaser.GameObjects.Mesh3D#batchIndex
         * @type {number}
         * @private
         * @since 4.3.0
         */
        this.batchIndex = -1;

        /**
         * The distance of this mesh from the camera, used to sort the transparent pass.
         *
         * @name Phaser.GameObjects.Mesh3D#sortDepth
         * @type {number}
         * @private
         * @since 4.3.0
         */
        this.sortDepth = 0;

        /**
         * The mesh this mesh is a child of, if any. It moves, turns and scales with its parent.
         *
         * Set it with the `add` method of the parent.
         *
         * @name Phaser.GameObjects.Mesh3D#parent
         * @type {?Phaser.GameObjects.Mesh3D}
         * @readonly
         * @default null
         * @since 4.3.0
         */
        this.parent = null;

        /**
         * The children of this mesh. Don't change this array: use `add` and `remove`.
         *
         * @name Phaser.GameObjects.Mesh3D#children
         * @type {Phaser.GameObjects.Mesh3D[]}
         * @readonly
         * @since 4.3.0
         */
        this.children = NO_CHILDREN;

        /**
         * How much this mesh glows, when its world has a glow. See `setGlow`.
         *
         * @name Phaser.GameObjects.Mesh3D#glow
         * @type {number}
         * @readonly
         * @default 0
         * @since 4.3.0
         */
        this.glow = 0;

        /**
         * Is this mesh a decal, drawn on top of the surface it lies on? See `World3D.addDecal`.
         *
         * @name Phaser.GameObjects.Mesh3D#decal
         * @type {boolean}
         * @readonly
         * @default false
         * @since 4.3.0
         */
        this.decal = false;

        //  The matrix which takes this mesh to the world, as three rows of four,
        //  without its size. It is only kept by a mesh with a parent or children.
        this._matrix = null;
        this._matrixDirty = true;

        //  The cell of the culling grid this mesh was last put in.
        this._cell = '';

        //  The transform. These are read and set through the properties below.

        this._x = x;
        this._y = y;
        this._z = z;

        this._rotationX = 0;
        this._rotationY = 0;
        this._rotationZ = 0;

        this._qx = 0;
        this._qy = 0;
        this._qz = 0;
        this._qw = 1;

        this._scaleX = 1;
        this._scaleY = 1;
        this._scaleZ = 1;

        this._width = 1;
        this._height = 1;
        this._depth = 1;

        //  The frame, as the left and top texture coordinates, then the width and height.

        //  The image the frame is from.
        this._source = null;

        this._u = 0;
        this._v = 0;
        this._uw = 1;
        this._vh = 1;

        this._repeatX = 1;
        this._repeatY = 1;
        this._scrollX = 0;
        this._scrollY = 0;

        this._tint = 0xffffff;
        this._alpha = 1;
        this._visible = true;

        //  Has this mesh changed since it was last drawn?
        this._dirty = false;

        //  Has it changed in a way which may move it to another batch?
        this._rebatch = false;
    },

    /**
     * Marks this mesh as changed, so its world updates it before it next draws.
     *
     * @method Phaser.GameObjects.Mesh3D#setDirty
     * @private
     * @since 4.3.0
     *
     * @param {boolean} [rebatch=false] - Has the mesh changed in a way which may move it to another batch?
     */
    setDirty: function (rebatch)
    {
        if (rebatch)
        {
            this._rebatch = true;
        }

        //  A mesh which has been removed from its world has nothing to update.
        if (!this._dirty && this.world)
        {
            this._dirty = true;

            this.world.dirtyMeshes.push(this);
        }
    },

    /**
     * Marks this mesh as moved, and so each of its children too.
     *
     * @method Phaser.GameObjects.Mesh3D#setMoved
     * @private
     * @since 4.3.0
     */
    setMoved: function ()
    {
        this._matrixDirty = true;

        this.setDirty();

        var children = this.children;

        for (var i = 0; i < children.length; i++)
        {
            children[i].setMoved();
        }
    },

    /**
     * Gets the matrix which takes this mesh to the world, as three rows of
     * four values: its position, rotation and scale, and those of its parents,
     * but not its size.
     *
     * The matrix belongs to the mesh, or is shared, so read it and don't keep it.
     *
     * @method Phaser.GameObjects.Mesh3D#getWorldMatrix
     * @private
     * @since 4.3.0
     *
     * @return {Float64Array} The matrix.
     */
    getWorldMatrix: function ()
    {
        var parent = this.parent;
        var m = TEMP_MATRIX;

        if (parent || this.children.length > 0)
        {
            m = this._matrix;

            if (!m)
            {
                m = new Float64Array(12);

                this._matrix = m;
                this._matrixDirty = true;
            }

            if (!this._matrixDirty)
            {
                return m;
            }

            this._matrixDirty = false;
        }

        var x = this._qx;
        var y = this._qy;
        var z = this._qz;
        var w = this._qw;

        var x2 = x + x;
        var y2 = y + y;
        var z2 = z + z;

        var xx = x * x2;
        var xy = x * y2;
        var xz = x * z2;
        var yy = y * y2;
        var yz = y * z2;
        var zz = z * z2;
        var wx = w * x2;
        var wy = w * y2;
        var wz = w * z2;

        var sx = this._scaleX;
        var sy = this._scaleY;
        var sz = this._scaleZ;

        m[0] = (1 - (yy + zz)) * sx;
        m[1] = (xy - wz) * sy;
        m[2] = (xz + wy) * sz;
        m[3] = this._x;

        m[4] = (xy + wz) * sx;
        m[5] = (1 - (xx + zz)) * sy;
        m[6] = (yz - wx) * sz;
        m[7] = this._y;

        m[8] = (xz - wy) * sx;
        m[9] = (yz + wx) * sy;
        m[10] = (1 - (xx + yy)) * sz;
        m[11] = this._z;

        if (parent)
        {
            var p = parent.getWorldMatrix();

            for (var i = 0; i < 4; i++)
            {
                var a = m[i];
                var b = m[4 + i];
                var c = m[8 + i];

                m[i] = p[0] * a + p[1] * b + p[2] * c;
                m[4 + i] = p[4] * a + p[5] * b + p[6] * c;
                m[8 + i] = p[8] * a + p[9] * b + p[10] * c;
            }

            m[3] += p[3];
            m[7] += p[7];
            m[11] += p[11];
        }

        return m;
    },

    /**
     * Is this mesh seen? It is if it is visible, and each of its parents is.
     *
     * @method Phaser.GameObjects.Mesh3D#isShown
     * @since 4.3.0
     *
     * @return {boolean} `true` if this mesh, and each of its parents, is visible.
     */
    isShown: function ()
    {
        if (!this._visible)
        {
            return false;
        }

        var mesh = this.parent;

        while (mesh)
        {
            if (!mesh._visible)
            {
                return false;
            }

            mesh = mesh.parent;
        }

        return true;
    },

    /**
     * Makes a mesh, or each of an array of them, a child of this mesh.
     *
     * A child moves, turns and scales with its parent, and is hidden when its
     * parent is. Its position, rotation and scale are then measured from the
     * parent: a child at 0, 1, 0 sits 1 unit above the middle of its parent,
     * along the y axis of the parent, wherever that points. The size of the
     * parent, from `setSize` or an `add` method of the world, doesn't change its
     * children. Its scale does.
     *
     * A child can have children of its own, to any depth. A mesh has one
     * parent: adding it to another takes it from the first. Destroying a
     * parent destroys its children.
     *
     * A child keeps its own place in the batches of the world, so 1,000 tanks
     * of five parts each are still five draw calls.
     *
     * @method Phaser.GameObjects.Mesh3D#add
     * @since 4.3.0
     *
     * @param {(Phaser.GameObjects.Mesh3D|Phaser.GameObjects.Mesh3D[])} child - The mesh, or meshes, to add. Each must be in the same world as this mesh.
     *
     * @return {this} This mesh.
     */
    add: function (child)
    {
        if (Array.isArray(child))
        {
            for (var i = 0; i < child.length; i++)
            {
                this.add(child[i]);
            }

            return this;
        }

        if (!child || child === this || !this.world || child.world !== this.world || child.parent === this || child === this.world.sky)
        {
            return this;
        }

        //  A mesh can't be the child of one of its own children.
        var mesh = this.parent;

        while (mesh)
        {
            if (mesh === child)
            {
                return this;
            }

            mesh = mesh.parent;
        }

        if (child.parent)
        {
            child.parent.remove(child);
        }

        if (this.children === NO_CHILDREN)
        {
            this.children = [];
        }

        this.children.push(child);

        child.parent = this;

        child.setMoved();

        return this;
    },

    /**
     * Takes a child from this mesh. The child stays in the world, with no
     * parent, so its position, rotation and scale are then measured from the world.
     *
     * To keep it where it is, read its `getWorldPosition` first, and set its position to that after.
     *
     * @method Phaser.GameObjects.Mesh3D#remove
     * @since 4.3.0
     *
     * @param {Phaser.GameObjects.Mesh3D} child - The child to take from this mesh.
     *
     * @return {this} This mesh.
     */
    remove: function (child)
    {
        var index = this.children.indexOf(child);

        if (index !== -1)
        {
            this.children.splice(index, 1);

            if (this.children.length === 0)
            {
                this.children = NO_CHILDREN;
            }

            child.parent = null;

            child.setMoved();
        }

        return this;
    },

    /**
     * Gets the position of this mesh in the world, which isn't its `x`, `y` and `z` if it has a parent.
     *
     * @method Phaser.GameObjects.Mesh3D#getWorldPosition
     * @since 4.3.0
     *
     * @param {Phaser.Math.Vector3} [out] - A Vector3, or any object, to hold the result. If not given, a Vector3 is created.
     *
     * @return {Phaser.Math.Vector3} The position of this mesh in the world.
     */
    getWorldPosition: function (out)
    {
        return this.getWorldPoint(0, 0, 0, out);
    },

    /**
     * Takes a point from the space of this mesh to the world: where a child at that position would be.
     *
     * Use it to find the end of a barrel, the tip of a wing, or a seat in a car.
     * The size of the mesh isn't part of its space, so the end of a barrel
     * which is 3 long, with its middle at the mesh, is at 0, 0, -1.5.
     *
     * @method Phaser.GameObjects.Mesh3D#getWorldPoint
     * @since 4.3.0
     *
     * @param {number} x - The x position of the point, in the space of this mesh.
     * @param {number} y - The y position of the point, in the space of this mesh.
     * @param {number} z - The z position of the point, in the space of this mesh.
     * @param {Phaser.Math.Vector3} [out] - A Vector3, or any object, to hold the result. If not given, a Vector3 is created.
     *
     * @return {Phaser.Math.Vector3} The point, in the world.
     */
    getWorldPoint: function (x, y, z, out)
    {
        if (out === undefined) { out = new Vector3(); }

        var m = this.getWorldMatrix();

        out.x = m[0] * x + m[1] * y + m[2] * z + m[3];
        out.y = m[4] * x + m[5] * y + m[6] * z + m[7];
        out.z = m[8] * x + m[9] * y + m[10] * z + m[11];

        return out;
    },

    /**
     * Takes a point from the world to the space of this mesh: the position a
     * child of this mesh would need, to be at that point. See `getWorldPoint`.
     *
     * @method Phaser.GameObjects.Mesh3D#getLocalPoint
     * @since 4.3.0
     *
     * @param {number} x - The x position of the point, in the world.
     * @param {number} y - The y position of the point, in the world.
     * @param {number} z - The z position of the point, in the world.
     * @param {Phaser.Math.Vector3} [out] - A Vector3, or any object, to hold the result. If not given, a Vector3 is created.
     *
     * @return {Phaser.Math.Vector3} The point, in the space of this mesh.
     */
    getLocalPoint: function (x, y, z, out)
    {
        if (out === undefined) { out = new Vector3(); }

        var m = this.getWorldMatrix();
        var inverse = TEMP_INVERSE;

        x -= m[3];
        y -= m[7];
        z -= m[11];

        if (Invert(m, 1, 1, 1, inverse))
        {
            out.x = inverse[0] * x + inverse[1] * y + inverse[2] * z;
            out.y = inverse[3] * x + inverse[4] * y + inverse[5] * z;
            out.z = inverse[6] * x + inverse[7] * y + inverse[8] * z;
        }
        else
        {
            out.x = 0;
            out.y = 0;
            out.z = 0;
        }

        return out;
    },

    /**
     * Gets the direction this mesh faces in the world, with a length of 1.
     *
     * A mesh faces along its own z axis, towards the negative, as the camera
     * does. So a mesh with no rotation faces 0, 0, -1, and `lookAt` turns this
     * direction towards a point.
     *
     * @method Phaser.GameObjects.Mesh3D#getForward
     * @since 4.3.0
     *
     * @param {Phaser.Math.Vector3} [out] - A Vector3, or any object, to hold the result. If not given, a Vector3 is created.
     *
     * @return {Phaser.Math.Vector3} The direction this mesh faces.
     */
    getForward: function (out)
    {
        if (out === undefined) { out = new Vector3(); }

        var m = this.getWorldMatrix();

        var x = -m[2];
        var y = -m[6];
        var z = -m[10];

        var length = Math.sqrt(x * x + y * y + z * z) || 1;

        out.x = x / length;
        out.y = y / length;
        out.z = z / length;

        return out;
    },

    /**
     * Turns this mesh to face a point in the world, by setting its rotation around its x and y axes.
     *
     * It faces along its own z axis, towards the negative. See `getForward`.
     *
     * @method Phaser.GameObjects.Mesh3D#lookAt
     * @since 4.3.0
     *
     * @param {number} x - The x position to face, in the world.
     * @param {number} y - The y position to face, in the world.
     * @param {number} z - The z position to face, in the world.
     *
     * @return {this} This mesh.
     */
    lookAt: function (x, y, z)
    {
        if (this.parent)
        {
            //  The rotation of a child is measured from its parent.
            var point = this.parent.getLocalPoint(x, y, z, TEMP_POINT);

            x = point.x;
            y = point.y;
            z = point.z;
        }

        x -= this._x;
        y -= this._y;
        z -= this._z;

        //  Straight up or down, it keeps facing along the z axis.
        return this.setRotation(Math.atan2(y, Math.sqrt(x * x + z * z)), (x === 0 && z === 0) ? 0 : Math.atan2(-x, -z), 0);
    },

    /**
     * Gets the bounds of this mesh in the world: a box, in line with the axes
     * of the world, around its geometry, and around its children.
     *
     * Use it to find how big a model is, where its top is, or if two things may touch.
     *
     * @method Phaser.GameObjects.Mesh3D#getBounds
     * @since 4.3.0
     *
     * @param {Phaser.Types.GameObjects.World3D.Bounds3D} [out] - An object to hold the result. If not given, one is created.
     * @param {boolean} [includeChildren=true] - Are the children of this mesh, and theirs, inside the bounds?
     *
     * @return {Phaser.Types.GameObjects.World3D.Bounds3D} The bounds of this mesh.
     */
    getBounds: function (out, includeChildren)
    {
        if (out === undefined) { out = {}; }
        if (includeChildren === undefined) { includeChildren = true; }

        out.minX = Infinity;
        out.minY = Infinity;
        out.minZ = Infinity;
        out.maxX = -Infinity;
        out.maxY = -Infinity;
        out.maxZ = -Infinity;

        this.expandBounds(out, includeChildren);

        if (out.minX === Infinity)
        {
            //  It has nothing to draw, so its bounds are where it is.
            var point = this.getWorldPosition(TEMP_POINT);

            out.minX = point.x;
            out.minY = point.y;
            out.minZ = point.z;
            out.maxX = point.x;
            out.maxY = point.y;
            out.maxZ = point.z;
        }

        return out;
    },

    /**
     * Grows a bounds to hold this mesh.
     *
     * @method Phaser.GameObjects.Mesh3D#expandBounds
     * @private
     * @since 4.3.0
     *
     * @param {Phaser.Types.GameObjects.World3D.Bounds3D} out - The bounds to grow.
     * @param {boolean} includeChildren - Grow it to hold the children of this mesh too?
     */
    expandBounds: function (out, includeChildren)
    {
        var geometry = this.geometry;

        if (geometry)
        {
            var m = this.getWorldMatrix();
            var min = geometry.min;
            var max = geometry.max;

            //  The middle of the geometry, and half its size.
            var cx = (min[0] + max[0]) * 0.5 * this._width;
            var cy = (min[1] + max[1]) * 0.5 * this._height;
            var cz = (min[2] + max[2]) * 0.5 * this._depth;

            var hx = Math.abs((max[0] - min[0]) * 0.5 * this._width);
            var hy = Math.abs((max[1] - min[1]) * 0.5 * this._height);
            var hz = Math.abs((max[2] - min[2]) * 0.5 * this._depth);

            var middle = m[0] * cx + m[1] * cy + m[2] * cz + m[3];
            var half = Math.abs(m[0]) * hx + Math.abs(m[1]) * hy + Math.abs(m[2]) * hz;

            out.minX = Math.min(out.minX, middle - half);
            out.maxX = Math.max(out.maxX, middle + half);

            middle = m[4] * cx + m[5] * cy + m[6] * cz + m[7];
            half = Math.abs(m[4]) * hx + Math.abs(m[5]) * hy + Math.abs(m[6]) * hz;

            out.minY = Math.min(out.minY, middle - half);
            out.maxY = Math.max(out.maxY, middle + half);

            middle = m[8] * cx + m[9] * cy + m[10] * cz + m[11];
            half = Math.abs(m[8]) * hx + Math.abs(m[9]) * hy + Math.abs(m[10]) * hz;

            out.minZ = Math.min(out.minZ, middle - half);
            out.maxZ = Math.max(out.maxZ, middle + half);
        }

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
     * How far this mesh reaches from its position in the world, at the most.
     *
     * @method Phaser.GameObjects.Mesh3D#getRadius
     * @private
     * @since 4.3.0
     *
     * @return {number} The radius of a sphere, around the position of this mesh, which holds all of it.
     */
    getRadius: function ()
    {
        var geometry = this.geometry;

        if (!geometry)
        {
            return 0;
        }

        var m = this.getWorldMatrix();
        var min = geometry.min;
        var max = geometry.max;

        //  The furthest corner of its geometry, along each of its axes.
        var x = Math.max(Math.abs(min[0]), Math.abs(max[0])) * Math.abs(this._width);
        var y = Math.max(Math.abs(min[1]), Math.abs(max[1])) * Math.abs(this._height);
        var z = Math.max(Math.abs(min[2]), Math.abs(max[2])) * Math.abs(this._depth);

        return x * Math.sqrt(m[0] * m[0] + m[4] * m[4] + m[8] * m[8]) +
            y * Math.sqrt(m[1] * m[1] + m[5] * m[5] + m[9] * m[9]) +
            z * Math.sqrt(m[2] * m[2] + m[6] * m[6] + m[10] * m[10]);
    },

    /**
     * Makes a copy of this mesh, in the same world, with the same parent. Its
     * children are copied too, and theirs, so one call copies a whole model.
     *
     * The copy shares the geometry and the texture, so it is drawn in the same draw call.
     * Its `data` is the same object, and it has no `body`.
     *
     * @method Phaser.GameObjects.Mesh3D#clone
     * @since 4.3.0
     *
     * @return {this} The copy, or `null` if this mesh has been removed from its world.
     */
    clone: function ()
    {
        var world = this.world;

        if (!world)
        {
            return null;
        }

        var mesh = new this.constructor(world, this.geometry, this._x, this._y, this._z);

        world.meshes.push(mesh);

        mesh.copy(this);

        if (this.parent)
        {
            this.parent.add(mesh);
        }

        var children = this.children;
        var total = children.length;

        for (var i = 0; i < total; i++)
        {
            //  The copy of a child starts as a child of this mesh.
            mesh.add(children[i].clone());
        }

        return mesh;
    },

    /**
     * Copies the rotation, scale, size, texture and look of another mesh to this one.
     *
     * @method Phaser.GameObjects.Mesh3D#copy
     * @private
     * @since 4.3.0
     *
     * @param {Phaser.GameObjects.Mesh3D} source - The mesh to copy.
     */
    copy: function (source)
    {
        this.name = source.name;
        this.data = source.data;

        this.texture = source.texture;
        this.frame = source.frame;

        this.lighting = source.lighting;
        this.doubleSided = source.doubleSided;
        this.transparent = source.transparent;
        this.reflection = source.reflection;
        this.castShadow = source.castShadow;
        this.blendMode = source.blendMode;
        this.glow = source.glow;
        this.decal = source.decal;

        this._rotationX = source._rotationX;
        this._rotationY = source._rotationY;
        this._rotationZ = source._rotationZ;

        this._qx = source._qx;
        this._qy = source._qy;
        this._qz = source._qz;
        this._qw = source._qw;

        this._scaleX = source._scaleX;
        this._scaleY = source._scaleY;
        this._scaleZ = source._scaleZ;

        this._width = source._width;
        this._height = source._height;
        this._depth = source._depth;

        this._source = source._source;

        this._u = source._u;
        this._v = source._v;
        this._uw = source._uw;
        this._vh = source._vh;

        this._repeatX = source._repeatX;
        this._repeatY = source._repeatY;
        this._scrollX = source._scrollX;
        this._scrollY = source._scrollY;

        this._tint = source._tint;
        this._alpha = source._alpha;
        this._visible = source._visible;

        this._matrixDirty = true;

        this.setDirty(true);
    },

    /**
     * Sets the position of this mesh.
     *
     * @method Phaser.GameObjects.Mesh3D#setPosition
     * @since 4.3.0
     *
     * @param {number} [x=0] - The x position.
     * @param {number} [y=x] - The y position.
     * @param {number} [z=y] - The z position.
     *
     * @return {this} This mesh.
     */
    setPosition: function (x, y, z)
    {
        if (x === undefined) { x = 0; }
        if (y === undefined) { y = x; }
        if (z === undefined) { z = y; }

        this._x = x;
        this._y = y;
        this._z = z;

        this.setMoved();

        return this;
    },

    /**
     * Sets the rotation of this mesh, in radians, around each axis.
     *
     * The mesh turns around its z axis first, then its x axis, then its y axis.
     * So for an object standing on the ground, `y` turns it to face a direction,
     * `x` tips it forwards or back and `z` rolls it to one side.
     *
     * @method Phaser.GameObjects.Mesh3D#setRotation
     * @since 4.3.0
     *
     * @param {number} [x=0] - The rotation around the x axis, in radians.
     * @param {number} [y=0] - The rotation around the y axis, in radians.
     * @param {number} [z=0] - The rotation around the z axis, in radians.
     *
     * @return {this} This mesh.
     */
    setRotation: function (x, y, z)
    {
        if (x === undefined) { x = 0; }
        if (y === undefined) { y = 0; }
        if (z === undefined) { z = 0; }

        this._rotationX = x;
        this._rotationY = y;
        this._rotationZ = z;

        var cx = Math.cos(x * 0.5);
        var sx = Math.sin(x * 0.5);
        var cy = Math.cos(y * 0.5);
        var sy = Math.sin(y * 0.5);
        var cz = Math.cos(z * 0.5);
        var sz = Math.sin(z * 0.5);

        this._qx = sx * cy * cz + cx * sy * sz;
        this._qy = cx * sy * cz - sx * cy * sz;
        this._qz = cx * cy * sz - sx * sy * cz;
        this._qw = cx * cy * cz + sx * sy * sz;

        this.setMoved();

        return this;
    },

    /**
     * Sets the rotation of this mesh from a quaternion, such as that of a physics body.
     *
     * The `rotationX`, `rotationY` and `rotationZ` properties are not updated to match it.
     *
     * @method Phaser.GameObjects.Mesh3D#setQuaternion
     * @since 4.3.0
     *
     * @param {number} x - The x component of the quaternion.
     * @param {number} y - The y component of the quaternion.
     * @param {number} z - The z component of the quaternion.
     * @param {number} w - The w component of the quaternion.
     *
     * @return {this} This mesh.
     */
    setQuaternion: function (x, y, z, w)
    {
        this._qx = x;
        this._qy = y;
        this._qz = z;
        this._qw = w;

        this.setMoved();

        return this;
    },

    /**
     * Sets the position and rotation of this mesh from those of a physics body.
     *
     * Each can be an array, such as the `[ x, y, z ]` and `[ x, y, z, w ]` of
     * Crashcat, or an object with `x`, `y`, `z` and `w` properties.
     *
     * @method Phaser.GameObjects.Mesh3D#setTransform
     * @since 4.3.0
     *
     * @param {(number[]|Phaser.Types.Math.Vector3Like)} position - The position.
     * @param {(number[]|Phaser.Types.Math.Vector4Like)} [quaternion] - The rotation, as a quaternion.
     *
     * @return {this} This mesh.
     */
    setTransform: function (position, quaternion)
    {
        if (position.x === undefined)
        {
            this._x = position[0];
            this._y = position[1];
            this._z = position[2];
        }
        else
        {
            this._x = position.x;
            this._y = position.y;
            this._z = position.z;
        }

        if (quaternion)
        {
            if (quaternion.x === undefined)
            {
                this._qx = quaternion[0];
                this._qy = quaternion[1];
                this._qz = quaternion[2];
                this._qw = quaternion[3];
            }
            else
            {
                this._qx = quaternion.x;
                this._qy = quaternion.y;
                this._qz = quaternion.z;
                this._qw = quaternion.w;
            }
        }

        this.setMoved();

        return this;
    },

    /**
     * Sets the scale of this mesh. Its size is multiplied by its scale.
     *
     * @method Phaser.GameObjects.Mesh3D#setScale
     * @since 4.3.0
     *
     * @param {number} [x=1] - The scale along the x axis.
     * @param {number} [y=x] - The scale along the y axis.
     * @param {number} [z=y] - The scale along the z axis.
     *
     * @return {this} This mesh.
     */
    setScale: function (x, y, z)
    {
        if (x === undefined) { x = 1; }
        if (y === undefined) { y = x; }
        if (z === undefined) { z = y; }

        this._scaleX = x;
        this._scaleY = y;
        this._scaleZ = z;

        this.setMoved();

        return this;
    },

    /**
     * Sets the size of this mesh, before it is scaled.
     *
     * The shapes made by the World3D are 1 unit across, so this is their size in
     * the world. For a geometry of your own, it multiplies its vertices.
     *
     * @method Phaser.GameObjects.Mesh3D#setSize
     * @since 4.3.0
     *
     * @param {number} width - The size along the x axis.
     * @param {number} [height=width] - The size along the y axis.
     * @param {number} [depth=width] - The size along the z axis.
     *
     * @return {this} This mesh.
     */
    setSize: function (width, height, depth)
    {
        if (height === undefined) { height = width; }
        if (depth === undefined) { depth = width; }

        this._width = width;
        this._height = height;
        this._depth = depth;

        this.setDirty();

        return this;
    },

    /**
     * Sets the texture, and the frame of it, which this mesh shows.
     *
     * Meshes which show frames of the same texture are drawn together.
     *
     * A frame which a texture packer has rotated is not supported.
     *
     * @method Phaser.GameObjects.Mesh3D#setTexture
     * @since 4.3.0
     *
     * @param {(string|Phaser.Textures.Texture)} key - The key of the texture, or the Texture.
     * @param {(string|number)} [frame] - The name or index of the frame.
     *
     * @return {this} This mesh.
     */
    setTexture: function (key, frame)
    {
        this.texture = this.world.scene.sys.textures.get(key);

        return this.setFrame(frame);
    },

    /**
     * Sets the frame of its texture which this mesh shows.
     *
     * @method Phaser.GameObjects.Mesh3D#setFrame
     * @since 4.3.0
     *
     * @param {(string|number|Phaser.Textures.Frame)} [frame] - The name or index of the frame, or the Frame.
     *
     * @return {this} This mesh.
     */
    setFrame: function (frame)
    {
        if (!frame || typeof frame === 'string' || typeof frame === 'number')
        {
            frame = this.texture.get(frame);
        }
        else
        {
            this.texture = frame.texture;
        }

        var source = this._source;

        this.frame = frame;
        this._source = frame.source;

        this._u = frame.u0;
        this._v = frame.v0;
        this._uw = frame.u1 - frame.u0;
        this._vh = frame.v1 - frame.v0;

        //  The batch only changes if the frame is from another image.
        this.setDirty(source !== frame.source);

        return this;
    },

    /**
     * Sets the part of its texture which this mesh shows, as texture coordinates
     * from 0 to 1, rather than as a frame. `World3D.addTilemapLayer` uses this to show a tile.
     *
     * They are measured as those of a Frame are, such as its `u0` and `v0`:
     * `u` from the left of the texture, and `v` up from the bottom of it.
     *
     * @method Phaser.GameObjects.Mesh3D#setUVs
     * @since 4.3.0
     *
     * @param {number} u0 - The left edge.
     * @param {number} v0 - The top edge, which is 1 at the top of the texture.
     * @param {number} u1 - The right edge.
     * @param {number} v1 - The bottom edge, which is 0 at the bottom of the texture.
     *
     * @return {this} This mesh.
     */
    setUVs: function (u0, v0, u1, v1)
    {
        this._u = u0;
        this._v = v0;
        this._uw = u1 - u0;
        this._vh = v1 - v0;

        this.setDirty();

        return this;
    },

    /**
     * Sets how many times the frame repeats across this mesh.
     *
     * A floor 32 units across, with a repeat of 32, shows its texture once in every unit.
     *
     * @method Phaser.GameObjects.Mesh3D#setTextureRepeat
     * @since 4.3.0
     *
     * @param {number} [x=1] - How many times the frame repeats across.
     * @param {number} [y=x] - How many times the frame repeats down.
     *
     * @return {this} This mesh.
     */
    setTextureRepeat: function (x, y)
    {
        if (x === undefined) { x = 1; }
        if (y === undefined) { y = x; }

        this._repeatX = x;
        this._repeatY = y;

        this.setDirty();

        return this;
    },

    /**
     * Sets how far the frame is scrolled across this mesh, where 1 is the whole frame.
     *
     * Change it a little each frame to make water flow, or a conveyor belt move.
     *
     * @method Phaser.GameObjects.Mesh3D#setTextureScroll
     * @since 4.3.0
     *
     * @param {number} [x=0] - How far the frame is scrolled across.
     * @param {number} [y=0] - How far the frame is scrolled down.
     *
     * @return {this} This mesh.
     */
    setTextureScroll: function (x, y)
    {
        if (x === undefined) { x = 0; }
        if (y === undefined) { y = 0; }

        this._scrollX = x;
        this._scrollY = y;

        this.setDirty();

        return this;
    },

    /**
     * Sets the tint of this mesh, which multiplies the color of its texture.
     *
     * @method Phaser.GameObjects.Mesh3D#setTint
     * @since 4.3.0
     *
     * @param {number} [color=0xffffff] - The tint, as a `0xRRGGBB` value. White leaves the texture as it is.
     *
     * @return {this} This mesh.
     */
    setTint: function (color)
    {
        if (color === undefined) { color = 0xffffff; }

        this._tint = color;

        this.setDirty();

        return this;
    },

    /**
     * Sets the alpha of this mesh.
     *
     * A mesh with an alpha below 1 is drawn in the transparent pass. See `setTransparent`.
     *
     * @method Phaser.GameObjects.Mesh3D#setAlpha
     * @since 4.3.0
     *
     * @param {number} [value=1] - The alpha, from 0, which can't be seen, to 1, which is solid.
     *
     * @return {this} This mesh.
     */
    setAlpha: function (value)
    {
        if (value === undefined) { value = 1; }

        this._alpha = value;

        this.setDirty(true);

        return this;
    },

    /**
     * Sets if this mesh is drawn.
     *
     * @method Phaser.GameObjects.Mesh3D#setVisible
     * @since 4.3.0
     *
     * @param {boolean} value - Is this mesh drawn?
     *
     * @return {this} This mesh.
     */
    setVisible: function (value)
    {
        this._visible = value;

        this.setMoved();

        return this;
    },

    /**
     * Sets if this mesh is lit by the lights of its world.
     *
     * A mesh which isn't lit shows its texture at full brightness. Use that for
     * things which glow, such as a lamp, a sky or an explosion.
     *
     * @method Phaser.GameObjects.Mesh3D#setLighting
     * @since 4.3.0
     *
     * @param {boolean} value - Is this mesh lit?
     *
     * @return {this} This mesh.
     */
    setLighting: function (value)
    {
        this.lighting = value;

        this.setDirty();

        return this;
    },

    /**
     * Sets if both sides of this mesh are drawn.
     *
     * By default a triangle is only seen from the front, which is all a closed
     * shape needs. Draw both sides of a flat shape which is seen from either
     * side, such as a wall with nothing behind it.
     *
     * @method Phaser.GameObjects.Mesh3D#setDoubleSided
     * @since 4.3.0
     *
     * @param {boolean} [value=true] - Are both sides drawn?
     *
     * @return {this} This mesh.
     */
    setDoubleSided: function (value)
    {
        if (value === undefined) { value = true; }

        this.doubleSided = value;

        this.setDirty(true);

        return this;
    },

    /**
     * Sets if this mesh is drawn in the transparent pass.
     *
     * A solid mesh is drawn with the depth buffer, in any order, and pixels of
     * its texture with an alpha below 0.5 are left out. That is fast, and suits
     * most sprites and fences.
     *
     * A transparent mesh is drawn afterwards, blended with what is behind it,
     * in order from the furthest to the nearest. A mesh is transparent if its
     * alpha is below 1, if its blend mode isn't `NORMAL`, or if you set it here,
     * which a texture with soft edges, such as smoke or glass, needs.
     *
     * @method Phaser.GameObjects.Mesh3D#setTransparent
     * @since 4.3.0
     *
     * @param {boolean} [value=true] - Is this mesh drawn in the transparent pass?
     *
     * @return {this} This mesh.
     */
    setTransparent: function (value)
    {
        if (value === undefined) { value = true; }

        this.transparent = value;

        this.setDirty(true);

        return this;
    },

    /**
     * Sets how much this mesh reflects.
     *
     * A mesh which reflects shows the environment of its world in its surface:
     * the sky, or the texture given to `World3D.setEnvironment`. The reflection
     * takes the color of the mesh, as it does on metal, so a white mesh at 1 is
     * chrome, and a yellow one is gold. A little, such as 0.2, suits a polished
     * floor. It also catches a highlight from each light, even with no
     * environment to reflect.
     *
     * @method Phaser.GameObjects.Mesh3D#setReflection
     * @since 4.3.0
     *
     * @param {number} [value=1] - How much this mesh reflects, from 0 to 1.
     *
     * @return {this} This mesh.
     */
    setReflection: function (value)
    {
        if (value === undefined) { value = 1; }

        this.reflection = value;

        this.setDirty();

        return this;
    },

    /**
     * Sets how much this mesh glows: how much of its color spreads past its
     * edges, as light does from a lamp, a flame, lava or a laser bolt.
     *
     * The world must have a glow for it to show: call `World3D.setGlow`. A
     * mesh which glows usually isn't lit, so call `setLighting(false)` too,
     * or it only glows as brightly as its texture is drawn. What is in front
     * of it hides its glow, as it hides the mesh.
     *
     * The amount can change every frame, to make a light flicker or pulse, at no cost.
     *
     * @method Phaser.GameObjects.Mesh3D#setGlow
     * @since 4.3.0
     *
     * @param {number} [amount=1] - How much this mesh glows, from 0, for not at all, to 1.
     *
     * @return {this} This mesh.
     */
    setGlow: function (amount)
    {
        if (amount === undefined) { amount = 1; }

        //  Meshes which glow are drawn in batches of their own.
        var rebatch = ((this.glow > 0) !== (amount > 0));

        this.glow = amount;

        this.setDirty(rebatch);

        return this;
    },

    /**
     * Sets if this mesh is a decal: a mark on a surface, such as a scorch, a
     * splash of blood, a bullet hole, a sign or a line on a road.
     *
     * A decal is drawn after the solid meshes of the world, on top of the
     * surface it lies on, with no flicker where the two meet. Its texture
     * can fade to nothing at its edges, and it needs no sorting, so decals
     * which share a texture are one draw call, however many there are. It is
     * lit, and shadowed, as the surface is. It casts no shadow.
     *
     * `World3D.addDecal` makes one, facing the way you give.
     *
     * @method Phaser.GameObjects.Mesh3D#setDecal
     * @since 4.3.0
     *
     * @param {boolean} [value=true] - Is this mesh a decal?
     *
     * @return {this} This mesh.
     */
    setDecal: function (value)
    {
        if (value === undefined) { value = true; }

        this.decal = value;

        this.setDirty(true);

        return this;
    },

    /**
     * Sets if this mesh casts a shadow.
     *
     * Shadows are cast by the directional light of the world, once they are
     * turned on with `World3D.setShadows`. A mesh casts one by default, and a
     * billboard doesn't. A mesh drawn in the transparent pass never does.
     * Every mesh which is lit receives them.
     *
     * @method Phaser.GameObjects.Mesh3D#setCastShadow
     * @since 4.3.0
     *
     * @param {boolean} [value=true] - Does this mesh cast a shadow?
     *
     * @return {this} This mesh.
     */
    setCastShadow: function (value)
    {
        if (value === undefined) { value = true; }

        this.castShadow = value;

        this.setDirty(true);

        return this;
    },

    /**
     * Sets the blend mode of this mesh.
     *
     * A mesh with a blend mode other than `NORMAL` is drawn in the transparent
     * pass. `ADD` suits fire, sparks and beams of light.
     *
     * @method Phaser.GameObjects.Mesh3D#setBlendMode
     * @since 4.3.0
     *
     * @param {(string|Phaser.BlendModes|number)} value - The blend mode, or its name: `NORMAL`, `ADD`, `MULTIPLY` or `SCREEN`.
     *
     * @return {this} This mesh.
     */
    setBlendMode: function (value)
    {
        if (typeof value === 'string')
        {
            value = BlendModes[value.toUpperCase()];
        }

        this.blendMode = (value === undefined) ? BlendModes.NORMAL : value;

        this.setDirty(true);

        return this;
    },

    /**
     * Is this mesh drawn in the transparent pass?
     *
     * @method Phaser.GameObjects.Mesh3D#isTransparent
     * @since 4.3.0
     *
     * @return {boolean} `true` if this mesh is drawn in the transparent pass.
     */
    isTransparent: function ()
    {
        return (this.transparent || this._alpha < 1 || this.blendMode !== BlendModes.NORMAL);
    },

    /**
     * The kind of batch this mesh is drawn in: 0 for a mesh.
     *
     * @method Phaser.GameObjects.Mesh3D#getBatchType
     * @private
     * @since 4.3.0
     *
     * @return {number} The kind of batch.
     */
    getBatchType: function ()
    {
        return 0;
    },

    /**
     * Writes this mesh to the instance buffer of its batch.
     *
     * @method Phaser.GameObjects.Mesh3D#writeInstance
     * @private
     * @since 4.3.0
     *
     * @param {Float32Array} f32 - The instance buffer, as floats.
     * @param {Uint32Array} u32 - The instance buffer, as unsigned integers.
     * @param {number} offset - The index of the first value of this mesh in the buffer.
     */
    writeInstance: function (f32, u32, offset)
    {
        var parent = this.parent;

        if (!this._visible || (parent && !parent.isShown()))
        {
            //  All of its vertices land on one point, so nothing is drawn.
            for (var i = 0; i < 12; i++)
            {
                f32[offset + i] = 0;
            }

            return;
        }

        if (parent)
        {
            var m = this.getWorldMatrix();
            var width = this._width;
            var height = this._height;
            var depth = this._depth;

            f32[offset] = m[0] * width;
            f32[offset + 1] = m[1] * height;
            f32[offset + 2] = m[2] * depth;
            f32[offset + 3] = m[3];

            f32[offset + 4] = m[4] * width;
            f32[offset + 5] = m[5] * height;
            f32[offset + 6] = m[6] * depth;
            f32[offset + 7] = m[7];

            f32[offset + 8] = m[8] * width;
            f32[offset + 9] = m[9] * height;
            f32[offset + 10] = m[10] * depth;
            f32[offset + 11] = m[11];

            this.writeMaterial(f32, u32, offset);

            return;
        }

        var x = this._qx;
        var y = this._qy;
        var z = this._qz;
        var w = this._qw;

        var x2 = x + x;
        var y2 = y + y;
        var z2 = z + z;

        var xx = x * x2;
        var xy = x * y2;
        var xz = x * z2;
        var yy = y * y2;
        var yz = y * z2;
        var zz = z * z2;
        var wx = w * x2;
        var wy = w * y2;
        var wz = w * z2;

        var sx = this._scaleX * this._width;
        var sy = this._scaleY * this._height;
        var sz = this._scaleZ * this._depth;

        f32[offset] = (1 - (yy + zz)) * sx;
        f32[offset + 1] = (xy - wz) * sy;
        f32[offset + 2] = (xz + wy) * sz;
        f32[offset + 3] = this._x;

        f32[offset + 4] = (xy + wz) * sx;
        f32[offset + 5] = (1 - (xx + zz)) * sy;
        f32[offset + 6] = (yz - wx) * sz;
        f32[offset + 7] = this._y;

        f32[offset + 8] = (xz - wy) * sx;
        f32[offset + 9] = (yz + wx) * sy;
        f32[offset + 10] = (1 - (xx + yy)) * sz;
        f32[offset + 11] = this._z;

        this.writeMaterial(f32, u32, offset);
    },

    /**
     * Writes the frame, tint and flags of this mesh to the instance buffer of its batch.
     *
     * @method Phaser.GameObjects.Mesh3D#writeMaterial
     * @private
     * @since 4.3.0
     *
     * @param {Float32Array} f32 - The instance buffer, as floats.
     * @param {Uint32Array} u32 - The instance buffer, as unsigned integers.
     * @param {number} offset - The index of the first value of this mesh in the buffer.
     */
    writeMaterial: function (f32, u32, offset)
    {
        f32[offset + 12] = this._u;
        f32[offset + 13] = this._v;
        f32[offset + 14] = this._uw;
        f32[offset + 15] = this._vh;

        f32[offset + 16] = this._repeatX;
        f32[offset + 17] = this._repeatY;
        f32[offset + 18] = this._scrollX;
        f32[offset + 19] = this._scrollY;

        var tint = this._tint;
        var alpha = Math.max(0, Math.min(255, Math.round(this._alpha * 255)));

        //  The bytes are read as red, green, blue and alpha.
        u32[offset + 20] = ((alpha << 24) | ((tint & 0xff) << 16) | (tint & 0xff00) | ((tint >> 16) & 0xff)) >>> 0;

        //  The first byte holds three bits. The first is set if the mesh isn't lit, and the second if its texture repeats.
        var tiles = (this._repeatX !== 1 || this._repeatY !== 1 || this._scrollX !== 0 || this._scrollY !== 0);

        //  The third is set if the frame is the whole of a texture which the GPU
        //  repeats, as it does one with a power of two size. The shader then leaves
        //  the repeating to the GPU, which is the only way mipmaps stay free of
        //  a seam where the texture repeats. 10497 is gl.REPEAT.
        var glTexture = (this._source) ? this._source.glTexture : null;

        var wraps = (
            glTexture && glTexture.wrapS === 10497 && glTexture.wrapT === 10497 &&
            this._u === 0 && this._uw === 1 && (this._v === 0 || this._v === 1) && Math.abs(this._vh) === 1
        );

        //  The second byte is how much the mesh glows, and the fourth how much it reflects.
        var glow = Math.max(0, Math.min(255, Math.round(this.glow * 255)));
        var reflection = Math.max(0, Math.min(255, Math.round(this.reflection * 255)));

        u32[offset + 21] = (((this.lighting) ? 0 : 1) | ((tiles) ? 2 : 0) | ((wraps) ? 4 : 0) | (glow << 8) | (reflection << 24)) >>> 0;
    },

    /**
     * Tests a ray against the bounds of this mesh: a box around its geometry,
     * which moves, turns and scales with it.
     *
     * @method Phaser.GameObjects.Mesh3D#intersectRay
     * @since 4.3.0
     *
     * @param {number} originX - The x position the ray starts from.
     * @param {number} originY - The y position the ray starts from.
     * @param {number} originZ - The z position the ray starts from.
     * @param {number} directionX - The x component of the direction of the ray.
     * @param {number} directionY - The y component of the direction of the ray.
     * @param {number} directionZ - The z component of the direction of the ray.
     * @param {Phaser.Math.Vector3} [normal] - A Vector3, or any object, to hold the direction the face the ray met points in, with a length of 1. It is only set if the ray meets this mesh.
     *
     * @return {number} How far along the ray it meets this mesh, as a multiple of the length of the direction, or -1 if it misses.
     */
    intersectRay: function (originX, originY, originZ, directionX, directionY, directionZ, normal)
    {
        var geometry = this.geometry;

        if (!geometry || !this.isShown())
        {
            return -1;
        }

        //  Move the ray into the space of the geometry, with the inverse of the matrix of the mesh.

        var m = this.getWorldMatrix();
        var inverse = TEMP_INVERSE;

        if (!Invert(m, this._width, this._height, this._depth, inverse))
        {
            return -1;
        }

        var px = originX - m[3];
        var py = originY - m[7];
        var pz = originZ - m[11];

        var min = geometry.min;
        var max = geometry.max;

        var near = 0;
        var far = Infinity;
        var axis = -1;
        var side = 1;

        for (var i = 0; i < 3; i++)
        {
            var row = i * 3;
            var origin = inverse[row] * px + inverse[row + 1] * py + inverse[row + 2] * pz;
            var direction = inverse[row] * directionX + inverse[row + 1] * directionY + inverse[row + 2] * directionZ;

            //  A flat geometry is given a little thickness, so a ray can meet it.
            var low = min[i];
            var high = Math.max(max[i], low + 0.0001);

            if (direction === 0)
            {
                if (origin < low || origin > high)
                {
                    return -1;
                }
            }
            else
            {
                var t1 = (low - origin) / direction;
                var t2 = (high - origin) / direction;
                var entered = -1;

                if (t1 > t2)
                {
                    var swap = t1;

                    t1 = t2;
                    t2 = swap;

                    entered = 1;
                }

                if (t1 > near)
                {
                    near = t1;
                    axis = i;
                    side = entered;
                }

                if (t2 < far) { far = t2; }

                if (near > far)
                {
                    return -1;
                }
            }
        }

        if (normal)
        {
            var nx = -directionX;
            var ny = -directionY;
            var nz = -directionZ;

            if (axis !== -1)
            {
                //  A normal is turned by the transpose of the inverse: here, a row of it.
                nx = inverse[axis * 3] * side;
                ny = inverse[axis * 3 + 1] * side;
                nz = inverse[axis * 3 + 2] * side;
            }

            var length = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;

            normal.x = nx / length;
            normal.y = ny / length;
            normal.z = nz / length;
        }

        return near;
    },

    /**
     * Removes this mesh from its world, and destroys it, and each of its children.
     *
     * @method Phaser.GameObjects.Mesh3D#destroy
     * @since 4.3.0
     */
    destroy: function ()
    {
        var children = this.children;

        while (children.length > 0)
        {
            children[children.length - 1].destroy();

            children = this.children;
        }

        if (this.parent)
        {
            this.parent.remove(this);
        }

        if (this.world)
        {
            this.world.remove(this);
        }

        this.world = null;
        this.geometry = null;
        this.texture = null;
        this.frame = null;
        this.data = null;
        this.body = null;
    },

    /**
     * The x position of this mesh.
     *
     * @name Phaser.GameObjects.Mesh3D#x
     * @type {number}
     * @since 4.3.0
     */
    x: {

        get: function ()
        {
            return this._x;
        },

        set: function (value)
        {
            this._x = value;

            this.setMoved();
        }

    },

    /**
     * The y position of this mesh. The y axis points up.
     *
     * @name Phaser.GameObjects.Mesh3D#y
     * @type {number}
     * @since 4.3.0
     */
    y: {

        get: function ()
        {
            return this._y;
        },

        set: function (value)
        {
            this._y = value;

            this.setMoved();
        }

    },

    /**
     * The z position of this mesh.
     *
     * @name Phaser.GameObjects.Mesh3D#z
     * @type {number}
     * @since 4.3.0
     */
    z: {

        get: function ()
        {
            return this._z;
        },

        set: function (value)
        {
            this._z = value;

            this.setMoved();
        }

    },

    /**
     * The rotation of this mesh around its x axis, in radians. See `setRotation`.
     *
     * @name Phaser.GameObjects.Mesh3D#rotationX
     * @type {number}
     * @since 4.3.0
     */
    rotationX: {

        get: function ()
        {
            return this._rotationX;
        },

        set: function (value)
        {
            this.setRotation(value, this._rotationY, this._rotationZ);
        }

    },

    /**
     * The rotation of this mesh around its y axis, in radians. See `setRotation`.
     *
     * @name Phaser.GameObjects.Mesh3D#rotationY
     * @type {number}
     * @since 4.3.0
     */
    rotationY: {

        get: function ()
        {
            return this._rotationY;
        },

        set: function (value)
        {
            this.setRotation(this._rotationX, value, this._rotationZ);
        }

    },

    /**
     * The rotation of this mesh around its z axis, in radians. See `setRotation`.
     *
     * @name Phaser.GameObjects.Mesh3D#rotationZ
     * @type {number}
     * @since 4.3.0
     */
    rotationZ: {

        get: function ()
        {
            return this._rotationZ;
        },

        set: function (value)
        {
            this.setRotation(this._rotationX, this._rotationY, value);
        }

    },

    /**
     * The scale of this mesh along its x axis.
     *
     * @name Phaser.GameObjects.Mesh3D#scaleX
     * @type {number}
     * @default 1
     * @since 4.3.0
     */
    scaleX: {

        get: function ()
        {
            return this._scaleX;
        },

        set: function (value)
        {
            this._scaleX = value;

            this.setMoved();
        }

    },

    /**
     * The scale of this mesh along its y axis.
     *
     * @name Phaser.GameObjects.Mesh3D#scaleY
     * @type {number}
     * @default 1
     * @since 4.3.0
     */
    scaleY: {

        get: function ()
        {
            return this._scaleY;
        },

        set: function (value)
        {
            this._scaleY = value;

            this.setMoved();
        }

    },

    /**
     * The scale of this mesh along its z axis.
     *
     * @name Phaser.GameObjects.Mesh3D#scaleZ
     * @type {number}
     * @default 1
     * @since 4.3.0
     */
    scaleZ: {

        get: function ()
        {
            return this._scaleZ;
        },

        set: function (value)
        {
            this._scaleZ = value;

            this.setMoved();
        }

    },

    /**
     * The size of this mesh along its x axis, before it is scaled. See `setSize`.
     *
     * @name Phaser.GameObjects.Mesh3D#width
     * @type {number}
     * @default 1
     * @since 4.3.0
     */
    width: {

        get: function ()
        {
            return this._width;
        },

        set: function (value)
        {
            this._width = value;

            this.setDirty();
        }

    },

    /**
     * The size of this mesh along its y axis, before it is scaled. See `setSize`.
     *
     * @name Phaser.GameObjects.Mesh3D#height
     * @type {number}
     * @default 1
     * @since 4.3.0
     */
    height: {

        get: function ()
        {
            return this._height;
        },

        set: function (value)
        {
            this._height = value;

            this.setDirty();
        }

    },

    /**
     * The size of this mesh along its z axis, before it is scaled. See `setSize`.
     *
     * @name Phaser.GameObjects.Mesh3D#depth
     * @type {number}
     * @default 1
     * @since 4.3.0
     */
    depth: {

        get: function ()
        {
            return this._depth;
        },

        set: function (value)
        {
            this._depth = value;

            this.setDirty();
        }

    },

    /**
     * The tint of this mesh, as a `0xRRGGBB` value, which multiplies the color of its texture.
     *
     * @name Phaser.GameObjects.Mesh3D#tint
     * @type {number}
     * @default 0xffffff
     * @since 4.3.0
     */
    tint: {

        get: function ()
        {
            return this._tint;
        },

        set: function (value)
        {
            this._tint = value;

            this.setDirty();
        }

    },

    /**
     * The alpha of this mesh, from 0 to 1. See `setAlpha`.
     *
     * @name Phaser.GameObjects.Mesh3D#alpha
     * @type {number}
     * @default 1
     * @since 4.3.0
     */
    alpha: {

        get: function ()
        {
            return this._alpha;
        },

        set: function (value)
        {
            this._alpha = value;

            this.setDirty(true);
        }

    },

    /**
     * Is this mesh drawn?
     *
     * @name Phaser.GameObjects.Mesh3D#visible
     * @type {boolean}
     * @default true
     * @since 4.3.0
     */
    visible: {

        get: function ()
        {
            return this._visible;
        },

        set: function (value)
        {
            this._visible = value;

            this.setMoved();
        }

    },

    /**
     * How far the frame is scrolled across this mesh, where 1 is the whole frame. See `setTextureScroll`.
     *
     * @name Phaser.GameObjects.Mesh3D#textureScrollX
     * @type {number}
     * @default 0
     * @since 4.3.0
     */
    textureScrollX: {

        get: function ()
        {
            return this._scrollX;
        },

        set: function (value)
        {
            this._scrollX = value;

            this.setDirty();
        }

    },

    /**
     * How far the frame is scrolled down this mesh, where 1 is the whole frame. See `setTextureScroll`.
     *
     * @name Phaser.GameObjects.Mesh3D#textureScrollY
     * @type {number}
     * @default 0
     * @since 4.3.0
     */
    textureScrollY: {

        get: function ()
        {
            return this._scrollY;
        },

        set: function (value)
        {
            this._scrollY = value;

            this.setDirty();
        }

    }

});

module.exports = Mesh3D;

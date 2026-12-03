/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 */

var BlendModes = require('../../renderer/BlendModes');
var Class = require('../../utils/Class');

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

        this.setDirty();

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

        this.setDirty();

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

        this.setDirty();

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

        this.setDirty();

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

        this.setDirty();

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

        this.setDirty();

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
     * @param {Phaser.BlendModes} value - The blend mode: `NORMAL`, `ADD`, `MULTIPLY` or `SCREEN`.
     *
     * @return {this} This mesh.
     */
    setBlendMode: function (value)
    {
        this.blendMode = value;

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
        if (!this._visible)
        {
            //  All of its vertices land on one point, so nothing is drawn.
            for (var i = 0; i < 12; i++)
            {
                f32[offset + i] = 0;
            }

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

        //  The first byte is 255 if the mesh isn't lit, and the second if its texture repeats.
        var tiles = (this._repeatX !== 1 || this._repeatY !== 1 || this._scrollX !== 0 || this._scrollY !== 0);

        //  The third is 255 if the frame is the whole of a texture which the GPU
        //  repeats, as it does one with a power of two size. The shader then leaves
        //  the repeating to the GPU, which is the only way mipmaps stay free of
        //  a seam where the texture repeats. 10497 is gl.REPEAT.
        var glTexture = (this._source) ? this._source.glTexture : null;

        var wraps = (
            glTexture && glTexture.wrapS === 10497 && glTexture.wrapT === 10497 &&
            this._u === 0 && this._uw === 1 && (this._v === 0 || this._v === 1) && Math.abs(this._vh) === 1
        );

        //  The fourth is how much the mesh reflects.
        var reflection = Math.max(0, Math.min(255, Math.round(this.reflection * 255)));

        u32[offset + 21] = (((this.lighting) ? 0 : 0xff) | ((tiles) ? 0xff00 : 0) | ((wraps) ? 0xff0000 : 0) | (reflection << 24)) >>> 0;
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
     *
     * @return {number} How far along the ray it meets this mesh, as a multiple of the length of the direction, or -1 if it misses.
     */
    intersectRay: function (originX, originY, originZ, directionX, directionY, directionZ)
    {
        if (!this._visible)
        {
            return -1;
        }

        //  Move the ray into the space of the geometry: undo the position,
        //  then the rotation, with the inverse of the quaternion, then the scale.

        var px = originX - this._x;
        var py = originY - this._y;
        var pz = originZ - this._z;

        var qx = -this._qx;
        var qy = -this._qy;
        var qz = -this._qz;
        var qw = this._qw;

        var sx = this._scaleX * this._width;
        var sy = this._scaleY * this._height;
        var sz = this._scaleZ * this._depth;

        //  Rotating v by q is v + 2 * cross(q, cross(q, v) + w * v).

        var cx = qy * pz - qz * py + qw * px;
        var cy = qz * px - qx * pz + qw * py;
        var cz = qx * py - qy * px + qw * pz;

        var ox = (px + 2 * (qy * cz - qz * cy)) / sx;
        var oy = (py + 2 * (qz * cx - qx * cz)) / sy;
        var oz = (pz + 2 * (qx * cy - qy * cx)) / sz;

        cx = qy * directionZ - qz * directionY + qw * directionX;
        cy = qz * directionX - qx * directionZ + qw * directionY;
        cz = qx * directionY - qy * directionX + qw * directionZ;

        var dx = (directionX + 2 * (qy * cz - qz * cy)) / sx;
        var dy = (directionY + 2 * (qz * cx - qx * cz)) / sy;
        var dz = (directionZ + 2 * (qx * cy - qy * cx)) / sz;

        var min = this.geometry.min;
        var max = this.geometry.max;

        var near = 0;
        var far = Infinity;

        var origin = [ ox, oy, oz ];
        var direction = [ dx, dy, dz ];

        for (var i = 0; i < 3; i++)
        {
            //  A flat geometry is given a little thickness, so a ray can meet it.
            var low = min[i];
            var high = Math.max(max[i], low + 0.0001);

            if (direction[i] === 0)
            {
                if (origin[i] < low || origin[i] > high)
                {
                    return -1;
                }
            }
            else
            {
                var t1 = (low - origin[i]) / direction[i];
                var t2 = (high - origin[i]) / direction[i];

                if (t1 > t2)
                {
                    var swap = t1;

                    t1 = t2;
                    t2 = swap;
                }

                if (t1 > near) { near = t1; }
                if (t2 < far) { far = t2; }

                if (near > far)
                {
                    return -1;
                }
            }
        }

        return near;
    },

    /**
     * Removes this mesh from its world, and destroys it.
     *
     * @method Phaser.GameObjects.Mesh3D#destroy
     * @since 4.3.0
     */
    destroy: function ()
    {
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

            this.setDirty();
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

            this.setDirty();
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

            this.setDirty();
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

            this.setDirty();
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

            this.setDirty();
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

            this.setDirty();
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

            this.setDirty();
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

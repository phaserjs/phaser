/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 */

var Batch3D = require('./Batch3D');
var Billboard3D = require('./Billboard3D');
var Camera3D = require('./Camera3D');
var Class = require('../../utils/Class');
var DrawingContext = require('../../renderer/webgl/DrawingContext');
var FragmentShader = require('./shaders/World3D-frag');
var FreeControl3D = require('./FreeControl3D');
var Geometry3D = require('./Geometry3D');
var Image = require('../image/Image');
var Light3D = require('./Light3D');
var Mesh3D = require('./Mesh3D');
var OrbitControl3D = require('./OrbitControl3D');
var ParticleEmitter3D = require('./ParticleEmitter3D');
var ParticleShader = require('./shaders/Particles3D-vert');
var UUID = require('../../utils/string/UUID');
var Vector2 = require('../../math/Vector2');
var VertexShader = require('./shaders/World3D-vert');
var World3DRender = require('./World3DRender');

var INSTANCE_SIZE = Batch3D.INSTANCE_SIZE;
var INSTANCE_BYTES = Batch3D.INSTANCE_BYTES;

//  Sorts the transparent meshes, so the furthest is drawn first.
var SortByDepth = function (a, b)
{
    return b.sortDepth - a.sortDepth;
};

//  Sorts the lights, so the nearest are chosen first.
var SortByNearest = function (a, b)
{
    return a.sortDepth - b.sortDepth;
};

//  Writes a 0xRRGGBB color to an array, as three values from 0 to 1, multiplied by a scale.
var SetColor = function (out, offset, color, scale)
{
    out[offset] = ((color >> 16) & 0xff) / 255 * scale;
    out[offset + 1] = ((color >> 8) & 0xff) / 255 * scale;
    out[offset + 2] = (color & 0xff) / 255 * scale;
};

/**
 * @classdesc
 * A World3D is a Game Object which holds, and draws, a small 3D world: boxes,
 * spheres, floors, walls, billboards and shapes of your own, with textures,
 * lights and fog, seen through a 3D camera which you move around it.
 *
 * It is made for games in the style of the first 3D consoles and of early first
 * person shooters: a modest number of simple, textured shapes, drawn very
 * quickly. It is not a general 3D engine. It has no model loader, no shadows,
 * no skeletal animation and no physics.
 *
 * ```js
 * const world = this.add.world3D(400, 300, 800, 600);
 *
 * world.addPlane(0, 0, 0, 32, 32, 'floor').setTextureRepeat(32);
 * world.addBox(0, 0.5, -4, 1, 1, 1, 'crate');
 * world.addBillboard(2, 0, -5, 'atlas', 'tree');
 * world.addLight(0, 2, -3, 8, 0xffaa66);
 *
 * world.camera.setPosition(0, 1.6, 0);
 * ```
 *
 * The world is drawn to a texture of its own, the size you give it, and the
 * World3D shows that texture as an Image does. So everything an Image can do
 * still works: place it, scale it, fade it, tint it, give it filters, and put
 * other Game Objects in front of it or behind it. A world which is created
 * small and then scaled up, with `setDisplaySize`, gives the chunky pixels of
 * the era for no extra cost.
 *
 * Within the world, the y axis points up, and the camera starts at the origin,
 * looking along the negative z axis. The units are your own: a floor tile, a
 * metre, whatever suits.
 *
 * Each `add` method returns a Mesh3D, which you move, turn, scale, texture
 * and tint. Meshes which share a geometry and a texture are drawn in a single
 * draw call, however many there are, and a mesh which hasn't changed costs
 * nothing to draw again. So take the textures of a world from one atlas if you
 * can. `drawCalls` reports how many draw calls the last frame took.
 *
 * Solid meshes are drawn with a depth buffer. Pixels of a texture with an alpha
 * below 0.5 are left out, which suits sprites. Meshes which are transparent
 * (see `Mesh3D.setTransparent`) are drawn afterwards, sorted from the furthest
 * to the nearest.
 *
 * A World3D can only be used with the WebGL Renderer.
 *
 * @class World3D
 * @extends Phaser.GameObjects.Image
 * @memberof Phaser.GameObjects
 * @constructor
 * @since 4.3.0
 *
 * @param {Phaser.Scene} scene - The Scene to which this Game Object belongs. A Game Object can only belong to one Scene at a time.
 * @param {number} [x=0] - The horizontal position of this Game Object in the Scene.
 * @param {number} [y=0] - The vertical position of this Game Object in the Scene.
 * @param {number} [width] - The width of the texture the world is drawn to, in pixels. The default is the width of the game.
 * @param {number} [height] - The height of the texture the world is drawn to, in pixels. The default is the height of the game.
 */
var World3D = new Class({

    Extends: Image,

    Mixins: [
        World3DRender
    ],

    initialize:

    function World3D (scene, x, y, width, height)
    {
        if (x === undefined) { x = 0; }
        if (y === undefined) { y = 0; }
        if (width === undefined) { width = scene.sys.scale.width; }
        if (height === undefined) { height = scene.sys.scale.height; }

        var renderer = scene.sys.renderer;

        /**
         * The WebGL Renderer which draws this world.
         *
         * @name Phaser.GameObjects.World3D#renderer
         * @type {Phaser.Renderer.WebGL.WebGLRenderer}
         * @since 4.3.0
         */
        this.renderer = renderer;

        /**
         * The Drawing Context this world is drawn to. It holds a framebuffer
         * the size of the world, with a depth buffer.
         *
         * This is `null` under the Canvas Renderer, and in a headless game, where nothing is drawn.
         *
         * @name Phaser.GameObjects.World3D#drawingContext
         * @type {?Phaser.Renderer.WebGL.DrawingContext}
         * @since 4.3.0
         */
        this.drawingContext = null;

        var texture = '__DEFAULT';

        if (renderer && renderer.gl)
        {
            this.drawingContext = new DrawingContext(renderer, {
                width: width,
                height: height,
                depthBuffer: true,
                autoClear: false
            });

            texture = scene.sys.textures.addGLTexture(UUID(), this.drawingContext.texture);
        }

        Image.call(this, scene, x, y, texture);

        this.type = 'World3D';

        if (!this.drawingContext)
        {
            //  With nothing to draw to, it shows the default texture. It still
            //  takes the size it was given, as its camera works from that.
            this.setSize(width, height);
            this.updateDisplayOrigin();
        }

        /**
         * The camera this world is seen through.
         *
         * @name Phaser.GameObjects.World3D#camera
         * @type {Phaser.GameObjects.Camera3D}
         * @since 4.3.0
         */
        this.camera = new Camera3D(this);

        /**
         * The meshes and billboards in this world.
         *
         * Do not change this array. Use the `add` methods and `remove`.
         *
         * @name Phaser.GameObjects.World3D#meshes
         * @type {Phaser.GameObjects.Mesh3D[]}
         * @readonly
         * @since 4.3.0
         */
        this.meshes = [];

        /**
         * The point lights in this world.
         *
         * Do not change this array. Use `addLight` and `removeLight`.
         *
         * @name Phaser.GameObjects.World3D#lights
         * @type {Phaser.GameObjects.Light3D[]}
         * @readonly
         * @since 4.3.0
         */
        this.lights = [];

        /**
         * The camera controls of this world, made with `createOrbitControl`
         * and `createFreeControl`. The world updates each one which is active, every frame.
         *
         * Do not change this array. Destroy a control to remove it.
         *
         * @name Phaser.GameObjects.World3D#controls
         * @type {Array.<(Phaser.GameObjects.OrbitControl3D|Phaser.GameObjects.FreeControl3D)>}
         * @readonly
         * @since 4.3.0
         */
        this.controls = [];

        /**
         * The particle emitters in this world, made with `addParticles`.
         * The world updates each one every frame.
         *
         * Do not change this array. Destroy an emitter to remove it.
         *
         * @name Phaser.GameObjects.World3D#emitters
         * @type {Phaser.GameObjects.ParticleEmitter3D[]}
         * @readonly
         * @since 4.3.0
         */
        this.emitters = [];

        /**
         * The shader program which draws the particles, which is made when it is first needed.
         *
         * @name Phaser.GameObjects.World3D#particleProgram
         * @type {?Phaser.Renderer.WebGL.Wrappers.WebGLProgramWrapper}
         * @private
         * @since 4.3.0
         */
        this.particleProgram = null;

        /**
         * The most point lights drawn in a frame. If the world has more, those
         * nearest to the camera are drawn.
         *
         * Every pixel of every lit mesh works out every light, so fewer are faster.
         *
         * @name Phaser.GameObjects.World3D#maxLights
         * @type {number}
         * @default 8
         * @since 4.3.0
         */
        this.maxLights = 8;

        /**
         * The color of the light which reaches every mesh, from every side, as a `0xRRGGBB` value.
         *
         * It starts as white, which shows every texture at full brightness. To
         * see your lights, make it darker.
         *
         * @name Phaser.GameObjects.World3D#ambientColor
         * @type {number}
         * @default 0xffffff
         * @since 4.3.0
         */
        this.ambientColor = 0xffffff;

        /**
         * The direction the directional light shines in, as `x, y, z` values. See `setDirectionalLight`.
         *
         * @name Phaser.GameObjects.World3D#lightDirection
         * @type {number[]}
         * @since 4.3.0
         */
        this.lightDirection = [ -0.5, -1, -0.25 ];

        /**
         * The color of the directional light, as a `0xRRGGBB` value. See `setDirectionalLight`.
         *
         * @name Phaser.GameObjects.World3D#lightColor
         * @type {number}
         * @default 0xffffff
         * @since 4.3.0
         */
        this.lightColor = 0xffffff;

        /**
         * The brightness of the directional light. It starts at 0, which is off. See `setDirectionalLight`.
         *
         * @name Phaser.GameObjects.World3D#lightIntensity
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.lightIntensity = 0;

        /**
         * The color of the fog, as a `0xRRGGBB` value. See `setFog`.
         *
         * @name Phaser.GameObjects.World3D#fogColor
         * @type {number}
         * @default 0x000000
         * @since 4.3.0
         */
        this.fogColor = 0x000000;

        /**
         * The distance from the camera at which the fog starts. See `setFog`.
         *
         * @name Phaser.GameObjects.World3D#fogNear
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.fogNear = 0;

        /**
         * The distance from the camera at which the fog hides everything. If
         * this is 0, there is no fog. See `setFog`.
         *
         * @name Phaser.GameObjects.World3D#fogFar
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.fogFar = 0;

        /**
         * The color the world is cleared to before it is drawn, as a `0xRRGGBB` value. See `setBackgroundColor`.
         *
         * @name Phaser.GameObjects.World3D#backgroundColor
         * @type {number}
         * @default 0x000000
         * @since 4.3.0
         */
        this.backgroundColor = 0x000000;

        /**
         * The alpha of the background color. It starts at 0, so what is behind
         * the World3D in the Scene shows through wherever no mesh is drawn.
         *
         * @name Phaser.GameObjects.World3D#backgroundAlpha
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.backgroundAlpha = 0;

        /**
         * The number of draw calls it took to draw the world in the last frame.
         *
         * @name Phaser.GameObjects.World3D#drawCalls
         * @type {number}
         * @readonly
         * @since 4.3.0
         */
        this.drawCalls = 0;

        /**
         * The meshes which have changed since the world was last drawn.
         *
         * @name Phaser.GameObjects.World3D#dirtyMeshes
         * @type {Phaser.GameObjects.Mesh3D[]}
         * @private
         * @since 4.3.0
         */
        this.dirtyMeshes = [];

        /**
         * The billboards which have played an animation.
         *
         * @name Phaser.GameObjects.World3D#animated
         * @type {Phaser.GameObjects.Billboard3D[]}
         * @private
         * @since 4.3.0
         */
        this.animated = [];

        /**
         * The geometries of this world, by key.
         *
         * @name Phaser.GameObjects.World3D#geometries
         * @type {Object.<string, Phaser.GameObjects.Geometry3D>}
         * @private
         * @since 4.3.0
         */
        this.geometries = {};

        /**
         * The batches of this world, by key.
         *
         * @name Phaser.GameObjects.World3D#batches
         * @type {Object.<string, Phaser.GameObjects.Batch3D>}
         * @private
         * @since 4.3.0
         */
        this.batches = {};

        /**
         * The batches of this world, in the order they are drawn.
         *
         * @name Phaser.GameObjects.World3D#batchList
         * @type {Phaser.GameObjects.Batch3D[]}
         * @private
         * @since 4.3.0
         */
        this.batchList = [];

        /**
         * The shader programs of this world, by the number of lights they draw.
         *
         * @name Phaser.GameObjects.World3D#programs
         * @type {object}
         * @private
         * @since 4.3.0
         */
        this.programs = {};

        /**
         * The frame of the game in which the world was last drawn.
         *
         * @name Phaser.GameObjects.World3D#renderedFrame
         * @type {number}
         * @private
         * @since 4.3.0
         */
        this.renderedFrame = -1;

        //  Values which are worked out for each frame, kept here so none are created as it is drawn.

        this._point = new Vector2();
        this._ray = this.camera.getRay(0, 0);
        this._sorted = [];
        this._lights = [];
        this._textures = [];
        this._scratch = new Uint32Array(INSTANCE_SIZE * 64);
        this._cameraPosition = [ 0, 0, 0 ];
        this._ambient = [ 1, 1, 1 ];
        this._sunDirection = [ 0, 1, 0 ];
        this._sunColor = [ 0, 0, 0 ];
        this._fogColor = [ 0, 0, 0 ];
        this._fogRange = [ 0, 0 ];
        this._zero = [ 0, 0, 0 ];
        this._uprightRight = [ 1, 0, 0 ];
        this._uprightUp = [ 0, 1, 0 ];
        this._facingRight = [ 1, 0, 0 ];
        this._facingUp = [ 0, 1, 0 ];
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
     * Updates the camera controls and particle emitters of this world, and the animations of its billboards.
     *
     * @method Phaser.GameObjects.World3D#preUpdate
     * @protected
     * @since 4.3.0
     *
     * @param {number} time - The current timestamp.
     * @param {number} delta - The delta time, in ms, elapsed since the last frame.
     */
    preUpdate: function (time, delta)
    {
        var animated = this.animated;

        for (var i = 0; i < animated.length; i++)
        {
            animated[i].anims.update(time, delta);
        }

        var controls = this.controls;

        for (i = 0; i < controls.length; i++)
        {
            controls[i].update(delta);
        }

        var emitters = this.emitters;

        for (i = 0; i < emitters.length; i++)
        {
            emitters[i].update(delta);
        }
    },

    /**
     * Gets one of the geometries of this world: one of the built-in shapes,
     * which are made when they are first asked for, or one you made with `createGeometry`.
     *
     * The built-in shapes are `quad`, `plane`, `box`, `sphere`, `cylinder` and
     * `cone`. Each is 1 unit across. A number after the key of a round one sets
     * how many faces it has around it, such as `sphere8`.
     *
     * @method Phaser.GameObjects.World3D#getGeometry
     * @since 4.3.0
     *
     * @param {string} key - The key of the geometry.
     *
     * @return {?Phaser.GameObjects.Geometry3D} The geometry, or `null` if there is none with that key.
     */
    getGeometry: function (key)
    {
        var geometry = this.geometries[key];

        if (!geometry)
        {
            var match = (/^(quad|plane|box|sphere|cylinder|cone)(\d*)$/).exec(key);

            if (!match)
            {
                return null;
            }

            var shape = match[1];
            var segments = (match[2]) ? parseInt(match[2], 10) : undefined;

            if (shape === 'quad')
            {
                geometry = Geometry3D.Quad();
            }
            else if (shape === 'plane')
            {
                geometry = Geometry3D.Plane(segments);
            }
            else if (shape === 'box')
            {
                geometry = Geometry3D.Box();
            }
            else if (shape === 'sphere')
            {
                geometry = Geometry3D.Sphere(segments);
            }
            else if (shape === 'cylinder')
            {
                geometry = Geometry3D.Cylinder(segments);
            }
            else
            {
                geometry = Geometry3D.Cylinder(segments, 0);
            }

            this.geometries[key] = geometry;
        }

        return geometry;
    },

    /**
     * Creates a geometry from your own vertices, and keeps it in this world
     * under the key you give. Pass the key, or the geometry, to `addMesh`.
     *
     * A geometry is a list of triangles. The front of a triangle is the side
     * from which its vertices run counter-clockwise.
     *
     * @method Phaser.GameObjects.World3D#createGeometry
     * @since 4.3.0
     *
     * @param {string} key - The key to keep the geometry under.
     * @param {(number[]|Float32Array)} vertices - The positions of the vertices, as `x, y, z` values.
     * @param {(number[]|Float32Array)} [uvs] - The texture coordinates of the vertices, as `u, v` values, from 0 to 1, starting at the top-left of the texture. If not given, they are all 0.
     * @param {(number[]|Uint16Array)} [indices] - The index of the vertex at each corner of each triangle. If not given, each three vertices are a triangle.
     * @param {(number[]|Float32Array)} [normals] - The normals of the vertices, as `x, y, z` values. If not given, they are worked out from the triangles.
     * @param {number[]} [colors] - The color of each vertex, as a `0xRRGGBB` value, which tints the texture. If not given, they are all white.
     *
     * @return {Phaser.GameObjects.Geometry3D} The new geometry.
     */
    createGeometry: function (key, vertices, uvs, indices, normals, colors)
    {
        var geometry = new Geometry3D(vertices, uvs, indices, normals, colors);

        this.geometries[key] = geometry;

        return geometry;
    },

    /**
     * Adds a mesh which draws a geometry: one of your own, or a built-in shape.
     *
     * @method Phaser.GameObjects.World3D#addMesh
     * @since 4.3.0
     *
     * @param {number} x - The x position of the mesh.
     * @param {number} y - The y position of the mesh.
     * @param {number} z - The z position of the mesh.
     * @param {(string|Phaser.GameObjects.Geometry3D)} geometry - The geometry, or the key of one. See `getGeometry` and `createGeometry`.
     * @param {(string|Phaser.Textures.Texture)} [texture] - The key of the texture, or the Texture, the mesh shows. If not given, it is plain white, for you to tint.
     * @param {(string|number)} [frame] - The name or index of the frame of the texture.
     *
     * @return {Phaser.GameObjects.Mesh3D} The new mesh.
     */
    addMesh: function (x, y, z, geometry, texture, frame)
    {
        if (typeof geometry === 'string')
        {
            geometry = this.getGeometry(geometry);
        }

        var mesh = new Mesh3D(this, geometry, x, y, z);

        this.meshes.push(mesh);

        return mesh.setTexture(texture || '__WHITE', frame);
    },

    /**
     * Adds a box. Each face shows the whole frame.
     *
     * @method Phaser.GameObjects.World3D#addBox
     * @since 4.3.0
     *
     * @param {number} x - The x position of the middle of the box.
     * @param {number} y - The y position of the middle of the box.
     * @param {number} z - The z position of the middle of the box.
     * @param {number} [width=1] - The size of the box along the x axis.
     * @param {number} [height=width] - The size of the box along the y axis.
     * @param {number} [depth=width] - The size of the box along the z axis.
     * @param {(string|Phaser.Textures.Texture)} [texture] - The key of the texture, or the Texture, the box shows. If not given, it is plain white, for you to tint.
     * @param {(string|number)} [frame] - The name or index of the frame of the texture.
     *
     * @return {Phaser.GameObjects.Mesh3D} The new mesh.
     */
    addBox: function (x, y, z, width, height, depth, texture, frame)
    {
        if (width === undefined) { width = 1; }

        return this.addMesh(x, y, z, 'box', texture, frame).setSize(width, height, depth);
    },

    /**
     * Adds a sphere. The frame wraps once around it.
     *
     * @method Phaser.GameObjects.World3D#addSphere
     * @since 4.3.0
     *
     * @param {number} x - The x position of the middle of the sphere.
     * @param {number} y - The y position of the middle of the sphere.
     * @param {number} z - The z position of the middle of the sphere.
     * @param {number} [radius=0.5] - The radius of the sphere.
     * @param {(string|Phaser.Textures.Texture)} [texture] - The key of the texture, or the Texture, the sphere shows. If not given, it is plain white, for you to tint.
     * @param {(string|number)} [frame] - The name or index of the frame of the texture.
     * @param {number} [segments=16] - The number of faces around the sphere. Fewer are faster, and look more of the era.
     *
     * @return {Phaser.GameObjects.Mesh3D} The new mesh.
     */
    addSphere: function (x, y, z, radius, texture, frame, segments)
    {
        if (radius === undefined) { radius = 0.5; }
        if (segments === undefined) { segments = 16; }

        return this.addMesh(x, y, z, 'sphere' + segments, texture, frame).setSize(radius * 2);
    },

    /**
     * Adds a cylinder, standing upright. The frame wraps once around its side.
     *
     * @method Phaser.GameObjects.World3D#addCylinder
     * @since 4.3.0
     *
     * @param {number} x - The x position of the middle of the cylinder.
     * @param {number} y - The y position of the middle of the cylinder.
     * @param {number} z - The z position of the middle of the cylinder.
     * @param {number} [radius=0.5] - The radius of the cylinder.
     * @param {number} [height=1] - The height of the cylinder.
     * @param {(string|Phaser.Textures.Texture)} [texture] - The key of the texture, or the Texture, the cylinder shows. If not given, it is plain white, for you to tint.
     * @param {(string|number)} [frame] - The name or index of the frame of the texture.
     * @param {number} [segments=16] - The number of faces around the cylinder.
     *
     * @return {Phaser.GameObjects.Mesh3D} The new mesh.
     */
    addCylinder: function (x, y, z, radius, height, texture, frame, segments)
    {
        if (radius === undefined) { radius = 0.5; }
        if (height === undefined) { height = 1; }
        if (segments === undefined) { segments = 16; }

        return this.addMesh(x, y, z, 'cylinder' + segments, texture, frame).setSize(radius * 2, height, radius * 2);
    },

    /**
     * Adds a cone, standing on its base. The frame wraps once around its side.
     *
     * @method Phaser.GameObjects.World3D#addCone
     * @since 4.3.0
     *
     * @param {number} x - The x position of the middle of the cone.
     * @param {number} y - The y position of the middle of the cone, half way up it.
     * @param {number} z - The z position of the middle of the cone.
     * @param {number} [radius=0.5] - The radius of the base of the cone.
     * @param {number} [height=1] - The height of the cone.
     * @param {(string|Phaser.Textures.Texture)} [texture] - The key of the texture, or the Texture, the cone shows. If not given, it is plain white, for you to tint.
     * @param {(string|number)} [frame] - The name or index of the frame of the texture.
     * @param {number} [segments=16] - The number of faces around the cone.
     *
     * @return {Phaser.GameObjects.Mesh3D} The new mesh.
     */
    addCone: function (x, y, z, radius, height, texture, frame, segments)
    {
        if (radius === undefined) { radius = 0.5; }
        if (height === undefined) { height = 1; }
        if (segments === undefined) { segments = 16; }

        return this.addMesh(x, y, z, 'cone' + segments, texture, frame).setSize(radius * 2, height, radius * 2);
    },

    /**
     * Adds a flat, level rectangle which faces up: a floor. Turn it over, with
     * `setRotation(Math.PI)`, to make a ceiling.
     *
     * The top of the frame is at the far edge, along the negative z axis. Call
     * `setTextureRepeat` on the mesh to repeat the frame across it.
     *
     * @method Phaser.GameObjects.World3D#addPlane
     * @since 4.3.0
     *
     * @param {number} x - The x position of the middle of the plane.
     * @param {number} y - The y position of the plane.
     * @param {number} z - The z position of the middle of the plane.
     * @param {number} [width=1] - The size of the plane along the x axis.
     * @param {number} [depth=width] - The size of the plane along the z axis.
     * @param {(string|Phaser.Textures.Texture)} [texture] - The key of the texture, or the Texture, the plane shows. If not given, it is plain white, for you to tint.
     * @param {(string|number)} [frame] - The name or index of the frame of the texture.
     *
     * @return {Phaser.GameObjects.Mesh3D} The new mesh.
     */
    addPlane: function (x, y, z, width, depth, texture, frame)
    {
        if (width === undefined) { width = 1; }
        if (depth === undefined) { depth = width; }

        return this.addMesh(x, y, z, 'plane', texture, frame).setSize(width, 1, depth);
    },

    /**
     * Adds a flat, upright rectangle, which faces along the positive z axis
     * until you turn it. It is only seen from the front, unless you call
     * `setDoubleSided` on the mesh.
     *
     * @method Phaser.GameObjects.World3D#addQuad
     * @since 4.3.0
     *
     * @param {number} x - The x position of the middle of the quad.
     * @param {number} y - The y position of the middle of the quad.
     * @param {number} z - The z position of the middle of the quad.
     * @param {number} [width=1] - The width of the quad.
     * @param {number} [height=width] - The height of the quad.
     * @param {(string|Phaser.Textures.Texture)} [texture] - The key of the texture, or the Texture, the quad shows. If not given, it is plain white, for you to tint.
     * @param {(string|number)} [frame] - The name or index of the frame of the texture.
     *
     * @return {Phaser.GameObjects.Mesh3D} The new mesh.
     */
    addQuad: function (x, y, z, width, height, texture, frame)
    {
        if (width === undefined) { width = 1; }
        if (height === undefined) { height = width; }

        return this.addMesh(x, y, z, 'quad', texture, frame).setSize(width, height, 1);
    },

    /**
     * Adds a wall: a flat, upright rectangle which runs between two points on the ground.
     *
     * The front of the wall is on your right as you go from the first point to
     * the second. It is only seen from the front, unless you call
     * `setDoubleSided` on the mesh.
     *
     * @method Phaser.GameObjects.World3D#addWall
     * @since 4.3.0
     *
     * @param {number} x1 - The x position of the first end of the wall.
     * @param {number} z1 - The z position of the first end of the wall.
     * @param {number} x2 - The x position of the second end of the wall.
     * @param {number} z2 - The z position of the second end of the wall.
     * @param {number} [height=1] - The height of the wall.
     * @param {number} [y=0] - The y position of the bottom of the wall.
     * @param {(string|Phaser.Textures.Texture)} [texture] - The key of the texture, or the Texture, the wall shows. If not given, it is plain white, for you to tint.
     * @param {(string|number)} [frame] - The name or index of the frame of the texture.
     *
     * @return {Phaser.GameObjects.Mesh3D} The new mesh.
     */
    addWall: function (x1, z1, x2, z2, height, y, texture, frame)
    {
        if (height === undefined) { height = 1; }
        if (y === undefined) { y = 0; }

        var dx = x2 - x1;
        var dz = z2 - z1;

        var mesh = this.addMesh((x1 + x2) * 0.5, y + height * 0.5, (z1 + z2) * 0.5, 'quad', texture, frame);

        mesh.setSize(Math.sqrt(dx * dx + dz * dz), height, 1);

        return mesh.setRotation(0, Math.atan2(-dz, dx), 0);
    },

    /**
     * Adds a billboard: a flat sprite which always turns to face the camera.
     *
     * It is 1 unit high, and stands on the position you give. Change that with
     * its `setSizeToFrame`, `setSize` and `setOrigin` methods.
     *
     * @method Phaser.GameObjects.World3D#addBillboard
     * @since 4.3.0
     *
     * @param {number} x - The x position of the billboard.
     * @param {number} y - The y position of the billboard.
     * @param {number} z - The z position of the billboard.
     * @param {(string|Phaser.Textures.Texture)} texture - The key of the texture, or the Texture, the billboard shows.
     * @param {(string|number)} [frame] - The name or index of the frame of the texture.
     *
     * @return {Phaser.GameObjects.Billboard3D} The new billboard.
     */
    addBillboard: function (x, y, z, texture, frame)
    {
        var billboard = new Billboard3D(this, this.getGeometry('quad'), x, y, z);

        this.meshes.push(billboard);

        return billboard.setTexture(texture, frame).setSizeToFrame();
    },

    /**
     * Adds a mesh for each tile of a layer of a Tilemap, each showing its tile.
     * The whole layer is drawn in one draw call.
     *
     * The layer is laid on the ground: the x axis of the map runs along the x
     * axis of the world, and its y axis along the z axis, so the tile at
     * `tileX, tileY` covers the ground from `tileX * tileSize, tileY * tileSize`.
     *
     * If you give a height, each tile becomes a box that high, which makes
     * walls from a layer. With no height, each becomes a flat plane, which
     * makes a floor.
     *
     * Add the image of each Tileset to the Tilemap first, with its
     * `addTilesetImage` method. The layer does not need a TilemapLayer, and
     * none is created. A tile which is flipped or rotated in the map is drawn
     * as if it was not. Each mesh holds its Tile in its `data` property. The Tilemap can still be used to
     * find the tile at a position, such as to stop the camera walking through a wall.
     *
     * @method Phaser.GameObjects.World3D#addTilemapLayer
     * @since 4.3.0
     *
     * @param {Phaser.Tilemaps.Tilemap} tilemap - The Tilemap.
     * @param {(string|number)} [layer] - The name or index of the layer. If not given, the current layer of the map is used.
     * @param {number} [tileSize=1] - The size of a tile on the ground, in the units of the world.
     * @param {number} [height=0] - The height of the box made for each tile. With 0, each tile is a flat plane.
     * @param {number} [y=0] - The y position of the bottom of the boxes, or of the planes.
     *
     * @return {Phaser.GameObjects.Mesh3D[]} The new meshes.
     */
    addTilemapLayer: function (tilemap, layer, tileSize, height, y)
    {
        if (tileSize === undefined) { tileSize = 1; }
        if (height === undefined) { height = 0; }
        if (y === undefined) { y = 0; }

        var meshes = [];
        var layerData = tilemap.getLayer(layer);

        if (!layerData)
        {
            return meshes;
        }

        var rows = layerData.data;
        var tilesets = tilemap.tilesets;

        for (var tileY = 0; tileY < rows.length; tileY++)
        {
            var row = rows[tileY];

            for (var tileX = 0; tileX < row.length; tileX++)
            {
                var tile = row[tileX];
                var tileset = null;

                //  A Tile only knows its Tileset once it is in a TilemapLayer, so find it here.
                for (var i = 0; tile && tile.index > -1 && i < tilesets.length; i++)
                {
                    if (tilesets[i].containsTileIndex(tile.index))
                    {
                        tileset = tilesets[i];

                        break;
                    }
                }

                if (!tileset || !tileset.image)
                {
                    continue;
                }

                var coordinates = tileset.getTileTextureCoordinates(tile.index);
                var source = tileset.image.source[0];

                var x = (tileX + 0.5) * tileSize;
                var z = (tileY + 0.5) * tileSize;

                var mesh = (height > 0)
                    ? this.addBox(x, y + height * 0.5, z, tileSize, height, tileSize, tileset.image)
                    : this.addPlane(x, y, z, tileSize, tileSize, tileset.image);

                //  Frames are measured up from the bottom of the texture.
                mesh.setUVs(
                    coordinates.x / source.width,
                    1 - coordinates.y / source.height,
                    (coordinates.x + tileset.tileWidth) / source.width,
                    1 - (coordinates.y + tileset.tileHeight) / source.height
                );

                mesh.data = tile;

                meshes.push(mesh);
            }
        }

        return meshes;
    },

    /**
     * Removes a mesh, or a billboard, from this world. It can't be added again:
     * to hide one for a while, use its `setVisible` method.
     *
     * @method Phaser.GameObjects.World3D#remove
     * @since 4.3.0
     *
     * @param {Phaser.GameObjects.Mesh3D} mesh - The mesh to remove.
     *
     * @return {this} This World3D.
     */
    remove: function (mesh)
    {
        var meshes = this.meshes;
        var index = meshes.lastIndexOf(mesh);

        if (index !== -1)
        {
            //  The last mesh takes its place, which is faster than closing the gap.
            var last = meshes.pop();

            if (last !== mesh)
            {
                meshes[index] = last;
            }

            if (mesh.batch)
            {
                mesh.batch.remove(mesh);
            }

            index = this.animated.indexOf(mesh);

            if (index !== -1)
            {
                this.animated.splice(index, 1);
            }

            mesh.world = null;
        }

        return this;
    },

    /**
     * Removes, and destroys, every mesh and billboard in this world. Its lights and geometries are kept.
     *
     * @method Phaser.GameObjects.World3D#removeAll
     * @since 4.3.0
     *
     * @return {this} This World3D.
     */
    removeAll: function ()
    {
        var meshes = this.meshes;

        while (meshes.length > 0)
        {
            meshes[meshes.length - 1].destroy();
        }

        this.dirtyMeshes.length = 0;

        return this;
    },

    /**
     * Adds a point light, which lights the meshes around it, in every direction, and fades to nothing at its radius.
     *
     * Lights add to the ambient color, which starts as white, so make that darker to see them. See `setAmbientColor`.
     *
     * @method Phaser.GameObjects.World3D#addLight
     * @since 4.3.0
     *
     * @param {number} [x=0] - The x position of the light.
     * @param {number} [y=0] - The y position of the light.
     * @param {number} [z=0] - The z position of the light.
     * @param {number} [radius=10] - How far the light reaches.
     * @param {number} [color=0xffffff] - The color of the light, as a `0xRRGGBB` value.
     * @param {number} [intensity=1] - The brightness of the light.
     *
     * @return {Phaser.GameObjects.Light3D} The new light.
     */
    addLight: function (x, y, z, radius, color, intensity)
    {
        var light = new Light3D(x, y, z, radius, color, intensity);

        this.lights.push(light);

        return light;
    },

    /**
     * Removes a point light from this world.
     *
     * @method Phaser.GameObjects.World3D#removeLight
     * @since 4.3.0
     *
     * @param {Phaser.GameObjects.Light3D} light - The light to remove.
     *
     * @return {this} This World3D.
     */
    removeLight: function (light)
    {
        var index = this.lights.indexOf(light);

        if (index !== -1)
        {
            this.lights.splice(index, 1);
        }

        return this;
    },

    /**
     * Sets the color of the light which reaches every mesh, from every side.
     *
     * It starts as white, which shows every texture at full brightness, as if
     * there were no lighting. Make it darker, then add lights.
     *
     * @method Phaser.GameObjects.World3D#setAmbientColor
     * @since 4.3.0
     *
     * @param {number} color - The color, as a `0xRRGGBB` value.
     *
     * @return {this} This World3D.
     */
    setAmbientColor: function (color)
    {
        this.ambientColor = color;

        return this;
    },

    /**
     * Sets the directional light, which shines on the whole world from one
     * direction, like the sun. It is off until you call this.
     *
     * @method Phaser.GameObjects.World3D#setDirectionalLight
     * @since 4.3.0
     *
     * @param {number} x - The x component of the direction the light shines in.
     * @param {number} y - The y component of the direction the light shines in. A negative value shines down.
     * @param {number} z - The z component of the direction the light shines in.
     * @param {number} [color=0xffffff] - The color of the light, as a `0xRRGGBB` value.
     * @param {number} [intensity=1] - The brightness of the light. 0 turns it off.
     *
     * @return {this} This World3D.
     */
    setDirectionalLight: function (x, y, z, color, intensity)
    {
        if (color === undefined) { color = 0xffffff; }
        if (intensity === undefined) { intensity = 1; }

        this.lightDirection[0] = x;
        this.lightDirection[1] = y;
        this.lightDirection[2] = z;
        this.lightColor = color;
        this.lightIntensity = intensity;

        return this;
    },

    /**
     * Sets the fog, which fades each mesh towards a color the further it is from the camera.
     *
     * Black fog gives the darkness of a dungeon. Fog the color of the
     * background hides the far edge of the world.
     *
     * @method Phaser.GameObjects.World3D#setFog
     * @since 4.3.0
     *
     * @param {number} color - The color of the fog, as a `0xRRGGBB` value.
     * @param {number} near - The distance from the camera at which the fog starts.
     * @param {number} far - The distance from the camera at which the fog hides everything.
     *
     * @return {this} This World3D.
     */
    setFog: function (color, near, far)
    {
        this.fogColor = color;
        this.fogNear = near;
        this.fogFar = far;

        return this;
    },

    /**
     * Removes the fog.
     *
     * @method Phaser.GameObjects.World3D#clearFog
     * @since 4.3.0
     *
     * @return {this} This World3D.
     */
    clearFog: function ()
    {
        this.fogFar = 0;

        return this;
    },

    /**
     * Sets the color the world is cleared to before it is drawn.
     *
     * By default the background is transparent, so what is behind the World3D
     * in the Scene shows through wherever no mesh is drawn.
     *
     * @method Phaser.GameObjects.World3D#setBackgroundColor
     * @since 4.3.0
     *
     * @param {number} [color=0x000000] - The color, as a `0xRRGGBB` value.
     * @param {number} [alpha=1] - The alpha of the color. 0 is transparent.
     *
     * @return {this} This World3D.
     */
    setBackgroundColor: function (color, alpha)
    {
        if (color === undefined) { color = 0x000000; }
        if (alpha === undefined) { alpha = 1; }

        this.backgroundColor = color;
        this.backgroundAlpha = alpha;

        return this;
    },

    /**
     * Changes the size of the texture this world is drawn to. This Game Object
     * takes the same size, before it is scaled.
     *
     * @method Phaser.GameObjects.World3D#resize
     * @since 4.3.0
     *
     * @param {number} width - The new width, in pixels.
     * @param {number} [height=width] - The new height, in pixels.
     *
     * @return {this} This World3D.
     */
    resize: function (width, height)
    {
        if (height === undefined) { height = width; }

        if (this.drawingContext)
        {
            this.drawingContext.resize(width, height);

            var frame = this.texture.get();

            frame.source.updateSize(width, height);
            frame.setSize(width, height);
        }

        this.setSize(width, height);
        this.updateDisplayOrigin();

        return this;
    },

    /**
     * Adds a particle emitter to this world, which throws out small flat
     * sprites which face the camera: sparks, smoke, fire, rain, a trail.
     *
     * The particles are moved by the GPU, so they cost no script time while
     * they are alive, and each emitter is one draw call. See `ParticleEmitter3D`
     * for what that allows, and what it doesn't.
     *
     * The world updates the emitter each frame. Destroy it to remove it.
     *
     * @method Phaser.GameObjects.World3D#addParticles
     * @since 4.3.0
     *
     * @param {number} x - The x position of the emitter.
     * @param {number} y - The y position of the emitter.
     * @param {number} z - The z position of the emitter.
     * @param {(string|Phaser.Textures.Texture)} texture - The key of the texture of the particles, or the Texture.
     * @param {Phaser.Types.GameObjects.World3D.ParticleEmitter3DConfig} [config] - The configuration of the emitter.
     *
     * @return {Phaser.GameObjects.ParticleEmitter3D} The emitter.
     */
    addParticles: function (x, y, z, texture, config)
    {
        var emitter = new ParticleEmitter3D(this, x, y, z, texture, config);

        this.emitters.push(emitter);

        return emitter;
    },

    /**
     * Creates an Orbit Control, which moves the camera around a point as you
     * drag the pointer, zooms with the mouse wheel or a pinch, and moves the
     * point with the right mouse button, or with the shift key held.
     *
     * The world updates it each frame. Destroy it to remove it.
     *
     * @method Phaser.GameObjects.World3D#createOrbitControl
     * @since 4.3.0
     *
     * @param {Phaser.Types.GameObjects.World3D.OrbitControl3DConfig} [config] - The configuration of the control. Without one, the camera turns around the middle of the world, from where it is now.
     *
     * @return {Phaser.GameObjects.OrbitControl3D} The control.
     */
    createOrbitControl: function (config)
    {
        var control = new OrbitControl3D(this, config);

        this.controls.push(control);

        return control;
    },

    /**
     * Creates a Free Control, which moves the camera with the keyboard, and
     * turns it with the pointer, to fly around the world or walk through it.
     *
     * By default it uses the W, A, S and D keys, and the cursor keys, with E
     * and Q to go up and down, and you drag to look around.
     *
     * The world updates it each frame. Destroy it to remove it.
     *
     * @method Phaser.GameObjects.World3D#createFreeControl
     * @since 4.3.0
     *
     * @param {Phaser.Types.GameObjects.World3D.FreeControl3DConfig} [config] - The configuration of the control.
     *
     * @return {Phaser.GameObjects.FreeControl3D} The control.
     */
    createFreeControl: function (config)
    {
        var control = new FreeControl3D(this, config);

        this.controls.push(control);

        return control;
    },

    /**
     * Is a Pointer over this World3D?
     *
     * It allows for the position, scale and rotation of this Game Object in the Scene.
     *
     * @method Phaser.GameObjects.World3D#isPointerOver
     * @since 4.3.0
     *
     * @param {Phaser.Input.Pointer} pointer - The Pointer.
     * @param {Phaser.Cameras.Scene2D.Camera} [camera] - The Scene Camera the World3D is seen through. The default is the main camera.
     *
     * @return {boolean} `true` if the Pointer is over this World3D.
     */
    isPointerOver: function (pointer, camera)
    {
        if (!camera) { camera = this.scene.sys.cameras.main; }

        var world = pointer.positionToCamera(camera, this._point);
        var point = this.getLocalPoint(world.x, world.y, this._point, camera);

        return (point.x >= 0 && point.y >= 0 && point.x <= this.width && point.y <= this.height);
    },

    /**
     * Gets the ray which runs from the camera of this world through the position of a Pointer.
     *
     * It allows for the position, scale and rotation of this Game Object in the Scene.
     *
     * @method Phaser.GameObjects.World3D#getPointerRay
     * @since 4.3.0
     *
     * @param {Phaser.Input.Pointer} pointer - The Pointer.
     * @param {Phaser.Cameras.Scene2D.Camera} [camera] - The Scene Camera the World3D is seen through. The default is the main camera.
     * @param {Phaser.Types.GameObjects.World3D.Ray3D} [out] - An object to hold the result. If not given, one is created.
     *
     * @return {Phaser.Types.GameObjects.World3D.Ray3D} The ray.
     */
    getPointerRay: function (pointer, camera, out)
    {
        if (!camera) { camera = this.scene.sys.cameras.main; }

        var world = pointer.positionToCamera(camera, this._point);
        var point = this.getLocalPoint(world.x, world.y, this._point, camera);

        return this.camera.getRay(point.x, point.y, out);
    },

    /**
     * Finds the nearest mesh a ray meets.
     *
     * The ray is tested against the bounds of each mesh, which is a box around
     * its geometry, or a sphere around a billboard, not against its triangles.
     * For a box, a wall or a floor the two are the same.
     *
     * Every mesh is tested, so keep this for a click or a shot, rather than
     * every frame, in a world of many thousands. Give a list of meshes to test fewer.
     *
     * @method Phaser.GameObjects.World3D#raycast
     * @since 4.3.0
     *
     * @param {Phaser.Types.GameObjects.World3D.Ray3D} ray - The ray, such as from `Camera3D.getRay` or `getPointerRay`.
     * @param {number} [maxDistance=Infinity] - How far along the ray to look.
     * @param {Phaser.GameObjects.Mesh3D[]} [meshes] - The meshes to test. The default is every mesh in this world.
     *
     * @return {?Phaser.Types.GameObjects.World3D.RayHit3D} The nearest mesh the ray met, and where, or `null` if it met none.
     */
    raycast: function (ray, maxDistance, meshes)
    {
        if (maxDistance === undefined) { maxDistance = Infinity; }
        if (meshes === undefined) { meshes = this.meshes; }

        var origin = ray.origin;
        var direction = ray.direction;
        var length = direction.length();
        var nearest = null;

        //  The distance from a mesh is a multiple of the length of the direction.
        var limit = (length > 0) ? maxDistance / length : 0;

        for (var i = 0; i < meshes.length; i++)
        {
            var distance = meshes[i].intersectRay(origin.x, origin.y, origin.z, direction.x, direction.y, direction.z);

            if (distance >= 0 && distance <= limit)
            {
                limit = distance;
                nearest = meshes[i];
            }
        }

        if (!nearest)
        {
            return null;
        }

        return {
            mesh: nearest,
            distance: limit * length,
            x: origin.x + direction.x * limit,
            y: origin.y + direction.y * limit,
            z: origin.z + direction.z * limit
        };
    },

    /**
     * Finds the nearest mesh under a Pointer.
     *
     * See `raycast` for how the meshes are tested.
     *
     * @method Phaser.GameObjects.World3D#hitTestPointer
     * @since 4.3.0
     *
     * @param {Phaser.Input.Pointer} pointer - The Pointer.
     * @param {Phaser.Cameras.Scene2D.Camera} [camera] - The Scene Camera the World3D is seen through. The default is the main camera.
     * @param {Phaser.GameObjects.Mesh3D[]} [meshes] - The meshes to test. The default is every mesh in this world.
     *
     * @return {?Phaser.Types.GameObjects.World3D.RayHit3D} The nearest mesh under the Pointer, and where, or `null` if there is none.
     */
    hitTestPointer: function (pointer, camera, meshes)
    {
        this.camera.update();

        return this.raycast(this.getPointerRay(pointer, camera, this._ray), Infinity, meshes);
    },

    /**
     * Moves each mesh which has changed into the batch it is drawn in, and
     * writes it to the instance buffer of that batch.
     *
     * @method Phaser.GameObjects.World3D#updateMeshes
     * @private
     * @since 4.3.0
     */
    updateMeshes: function ()
    {
        var dirty = this.dirtyMeshes;
        var batches = this.batches;

        for (var i = 0; i < dirty.length; i++)
        {
            var mesh = dirty[i];

            mesh._dirty = false;

            if (!mesh.world)
            {
                //  It was removed after it changed.
                continue;
            }

            var batch = mesh.batch;

            if (mesh._rebatch || !batch)
            {
                mesh._rebatch = false;

                var frame = mesh.frame;

                var key = mesh.geometry.id + '|' + frame.texture.key + '|' + frame.sourceIndex + '|' + mesh.getBatchType() +
                    ((mesh.isTransparent()) ? 'T' : 'S') + ((mesh.doubleSided) ? 'D' : 'F') + mesh.blendMode;

                if (!batch || batch.key !== key)
                {
                    if (batch)
                    {
                        batch.remove(mesh);
                    }

                    batch = batches[key];

                    if (!batch)
                    {
                        batch = new Batch3D(this, key, mesh);

                        batches[key] = batch;

                        this.batchList.push(batch);
                    }

                    batch.add(mesh);
                }
            }

            batch.write(mesh);
        }

        dirty.length = 0;
    },

    /**
     * Gets the shader program which draws a number of lights, creating it if needed.
     *
     * @method Phaser.GameObjects.World3D#getProgram
     * @private
     * @since 4.3.0
     *
     * @param {number} lightCount - The number of lights the program draws.
     *
     * @return {object} The program, and the arrays which hold its lights.
     */
    getProgram: function (lightCount)
    {
        var entry = this.programs[lightCount];

        if (!entry)
        {
            entry = {
                id: lightCount,
                program: this.renderer.createProgram(VertexShader, '#define LIGHT_COUNT ' + lightCount + '\n' + FragmentShader),
                lightPosition: new Float32Array(Math.max(1, lightCount) * 4),
                lightColor: new Float32Array(Math.max(1, lightCount) * 3)
            };

            this.programs[lightCount] = entry;
        }

        return entry;
    },

    /**
     * Chooses the lights to draw this frame, and gets the shader program which draws that many.
     *
     * @method Phaser.GameObjects.World3D#updateLights
     * @private
     * @since 4.3.0
     *
     * @return {object} The program, and the arrays which hold its lights.
     */
    updateLights: function ()
    {
        var camera = this.camera;
        var lights = this.lights;
        var chosen = this._lights;
        var light;
        var i;

        chosen.length = 0;

        for (i = 0; i < lights.length; i++)
        {
            light = lights[i];

            if (light.visible && light.intensity > 0 && light.radius > 0)
            {
                var dx = light.x - camera.x;
                var dy = light.y - camera.y;
                var dz = light.z - camera.z;

                //  How far the camera is from the edge of the light.
                light.sortDepth = Math.sqrt(dx * dx + dy * dy + dz * dz) - light.radius;

                chosen.push(light);
            }
        }

        if (chosen.length > this.maxLights)
        {
            chosen.sort(SortByNearest);

            chosen.length = this.maxLights;
        }

        //  A program draws a set number of lights, and one is compiled for each
        //  number used. So round the number up to a power of two, to compile few.
        var count = 0;

        if (chosen.length > 0)
        {
            count = 1;

            while (count < chosen.length)
            {
                count *= 2;
            }
        }

        var entry = this.getProgram(count);
        var position = entry.lightPosition;
        var color = entry.lightColor;

        for (i = 0; i < count; i++)
        {
            light = chosen[i];

            if (light)
            {
                position[i * 4] = light.x;
                position[i * 4 + 1] = light.y;
                position[i * 4 + 2] = light.z;
                position[i * 4 + 3] = light.radius;

                SetColor(color, i * 3, light.color, light.intensity);
            }
            else
            {
                //  A spare light, which adds nothing.
                position[i * 4 + 3] = 1;

                SetColor(color, i * 3, 0, 0);
            }
        }

        return entry;
    },

    /**
     * Draws this world to its texture. This is called when the World3D is
     * rendered, and does nothing if the world has already been drawn in this frame.
     *
     * @method Phaser.GameObjects.World3D#renderWorld
     * @private
     * @since 4.3.0
     */
    renderWorld: function ()
    {
        var frame = this.scene.sys.game.loop.frame;
        var drawingContext = this.drawingContext;

        if (!drawingContext || frame === this.renderedFrame)
        {
            return;
        }

        var renderer = this.renderer;
        var gl = renderer.gl;
        var glWrapper = renderer.glWrapper;
        var camera = this.camera;

        camera.update();

        this.updateMeshes();

        var entry = this.updateLights();
        var program = entry.program;

        if (program.compiling)
        {
            program.checkParallelCompile();

            if (program.compiling)
            {
                //  The shader isn't ready. Draw the world when it is.
                return;
            }
        }

        this.renderedFrame = frame;
        this.drawCalls = 0;

        //  Finish whatever the Scene was drawing, then switch to the texture of the world.
        renderer.renderNodes.finishBatch();

        var alpha = this.backgroundAlpha;
        var clearColor = drawingContext.state.colorClearValue;

        SetColor(clearColor, 0, this.backgroundColor, alpha);

        clearColor[3] = alpha;

        drawingContext.beginDraw();

        glWrapper.updateColorClearValue(drawingContext.state, true);
        glWrapper.updateDepthTest({ depthTest: true });

        gl.depthMask(true);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        this._cameraPosition[0] = camera.x;
        this._cameraPosition[1] = camera.y;
        this._cameraPosition[2] = camera.z;

        SetColor(this._ambient, 0, this.ambientColor, 1);
        SetColor(this._sunColor, 0, this.lightColor, this.lightIntensity);
        SetColor(this._fogColor, 0, this.fogColor, 1);

        //  The shader wants the direction to the light, with a length of 1.
        var direction = this.lightDirection;
        var length = Math.sqrt(direction[0] * direction[0] + direction[1] * direction[1] + direction[2] * direction[2]) || 1;

        this._sunDirection[0] = -direction[0] / length;
        this._sunDirection[1] = -direction[1] / length;
        this._sunDirection[2] = -direction[2] / length;

        var fogOn = (this.fogFar > this.fogNear);

        this._fogRange[0] = (fogOn) ? this.fogNear : 0;
        this._fogRange[1] = (fogOn) ? 1 / (this.fogFar - this.fogNear) : 0;

        //  An upright billboard turns around the y axis only. The other kind faces the camera fully.
        var right = camera.right;
        var up = camera.up;
        var flat = Math.sqrt(right.x * right.x + right.z * right.z) || 1;

        this._uprightRight[0] = right.x / flat;
        this._uprightRight[2] = right.z / flat;

        this._facingRight[0] = right.x;
        this._facingRight[1] = right.y;
        this._facingRight[2] = right.z;

        this._facingUp[0] = up.x;
        this._facingUp[1] = up.y;
        this._facingUp[2] = up.z;

        program.setUniform('uViewProjection', camera.matrix.val);
        program.setUniform('uCameraPosition', this._cameraPosition);
        program.setUniform('uAmbientColor', this._ambient);
        program.setUniform('uSunDirection', this._sunDirection);
        program.setUniform('uSunColor', this._sunColor);
        program.setUniform('uFogColor', this._fogColor);
        program.setUniform('uFogRange', this._fogRange);
        program.setUniform('uMainSampler', 0);

        if (entry.id > 0)
        {
            program.setUniform('uLightPosition[0]', entry.lightPosition);
            program.setUniform('uLightColor[0]', entry.lightColor);
        }

        var batchList = this.batchList;
        var sorted = this._sorted;
        var batch;
        var meshes;
        var i;
        var j;

        //  The solid meshes, in any order: the depth buffer sorts them out.

        program.setUniform('uAlphaTest', 0.5);

        glWrapper.updateBlendEnabled({ blend: { enabled: false } });

        sorted.length = 0;

        for (i = batchList.length - 1; i >= 0; i--)
        {
            batch = batchList[i];
            meshes = batch.meshes;

            if (meshes.length === 0)
            {
                //  Its meshes have gone, so it goes too.
                delete this.batches[batch.key];

                batchList.splice(i, 1);

                batch.destroy();
            }
            else if (batch.transparent)
            {
                var forward = camera.forward;

                for (j = 0; j < meshes.length; j++)
                {
                    var mesh = meshes[j];

                    if (mesh._visible)
                    {
                        mesh.sortDepth = (mesh._x - camera.x) * forward.x + (mesh._y - camera.y) * forward.y + (mesh._z - camera.z) * forward.z;

                        sorted.push(mesh);
                    }
                }
            }
            else
            {
                batch.upload();

                this.drawBatch(batch, entry, meshes.length);
            }
        }

        //  The transparent meshes, from the furthest to the nearest. They are
        //  tested against the depth buffer, but don't write to it.

        if (sorted.length > 0)
        {
            sorted.sort(SortByDepth);

            program.setUniform('uAlphaTest', 0.004);

            gl.depthMask(false);

            var scratch = this._scratch;

            if (scratch.length < sorted.length * INSTANCE_SIZE)
            {
                scratch = new Uint32Array(sorted.length * INSTANCE_SIZE * 2);

                this._scratch = scratch;
            }

            i = 0;

            while (i < sorted.length)
            {
                batch = sorted[i].batch;

                var buffer = batch.layout.buffer;
                var source = buffer.viewU32;
                var count = 0;

                //  Gather the run of meshes which share this batch, in their sorted order.
                while (i < sorted.length && sorted[i].batch === batch)
                {
                    var from = sorted[i].batchIndex * INSTANCE_SIZE;

                    scratch.set(source.subarray(from, from + INSTANCE_SIZE), count * INSTANCE_SIZE);

                    count++;
                    i++;
                }

                buffer.bind();

                gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Uint8Array(scratch.buffer, 0, count * INSTANCE_BYTES));

                glWrapper.updateBlend({ blend: renderer.blendModes[batch.blendMode] });

                this.drawBatch(batch, entry, count);
            }

            gl.depthMask(true);
        }

        if (this.emitters.length > 0)
        {
            this.drawParticles();
        }

        //  Put back what the rest of Phaser expects.

        glWrapper.updateDepthTest({ depthTest: false });
        glWrapper.updateCullFace({ cullFace: false });
    },

    /**
     * Draws the particle emitters of this world which have particles alive,
     * from the furthest to the nearest. They are tested against the depth
     * buffer, but don't write to it.
     *
     * @method Phaser.GameObjects.World3D#drawParticles
     * @private
     * @since 4.3.0
     */
    drawParticles: function ()
    {
        var renderer = this.renderer;
        var gl = renderer.gl;
        var camera = this.camera;
        var forward = camera.forward;
        var emitters = this.emitters;
        var sorted = this._sorted;
        var i;

        sorted.length = 0;

        for (i = 0; i < emitters.length; i++)
        {
            var emitter = emitters[i];

            if (emitter.visible && emitter.count > 0 && emitter.isAlive())
            {
                emitter.sortDepth = (emitter.x - camera.x) * forward.x + (emitter.y - camera.y) * forward.y + (emitter.z - camera.z) * forward.z;

                sorted.push(emitter);
            }
        }

        if (sorted.length === 0)
        {
            return;
        }

        var program = this.particleProgram;

        if (!program)
        {
            //  The particles use the fragment shader of the world, with no lights.
            program = renderer.createProgram(ParticleShader, '#define LIGHT_COUNT 0\n' + FragmentShader);

            this.particleProgram = program;
        }

        if (program.compiling)
        {
            program.checkParallelCompile();

            if (program.compiling)
            {
                return;
            }
        }

        sorted.sort(SortByDepth);

        program.setUniform('uViewProjection', camera.matrix.val);
        program.setUniform('uCameraPosition', this._cameraPosition);
        program.setUniform('uFogColor', this._fogColor);
        program.setUniform('uFogRange', this._fogRange);
        program.setUniform('uBillboardRight', this._facingRight);
        program.setUniform('uBillboardUp', this._facingUp);
        program.setUniform('uAlphaTest', 0.004);
        program.setUniform('uMainSampler', 0);

        renderer.glWrapper.updateCullFace({ cullFace: false });

        gl.depthMask(false);

        for (i = 0; i < sorted.length; i++)
        {
            sorted[i].draw(program);

            this.drawCalls++;
        }

        gl.depthMask(true);

        sorted.length = 0;
    },

    /**
     * Draws the first instances of a batch.
     *
     * @method Phaser.GameObjects.World3D#drawBatch
     * @private
     * @since 4.3.0
     *
     * @param {Phaser.GameObjects.Batch3D} batch - The batch to draw.
     * @param {object} entry - The shader program, from `getProgram`.
     * @param {number} count - The number of instances to draw.
     */
    drawBatch: function (batch, entry, count)
    {
        var renderer = this.renderer;
        var gl = renderer.gl;
        var program = entry.program;
        var type = batch.type;

        program.setUniform('uBillboard', (type === 0) ? 0 : 1);

        if (type === 1)
        {
            program.setUniform('uBillboardRight', this._uprightRight);
            program.setUniform('uBillboardUp', this._uprightUp);
        }
        else if (type === 2)
        {
            program.setUniform('uBillboardRight', this._facingRight);
            program.setUniform('uBillboardUp', this._facingUp);
        }

        //  A billboard always faces the camera, so it has no back to leave out.
        renderer.glWrapper.updateCullFace({ cullFace: (type === 0 && !batch.doubleSided) });

        program.bind();

        batch.getVAO(program, entry.id).bind();

        this._textures[0] = batch.source.glTexture;

        renderer.glTextureUnits.bindUnits(this._textures);

        gl.drawElementsInstanced(gl.TRIANGLES, batch.geometry.indexCount, gl.UNSIGNED_SHORT, 0, count);

        this.drawCalls++;
    },

    /**
     * Destroys the meshes, geometries, buffers and texture of this world.
     *
     * @method Phaser.GameObjects.World3D#preDestroy
     * @protected
     * @since 4.3.0
     */
    preDestroy: function ()
    {
        var key;

        while (this.controls.length > 0)
        {
            this.controls[0].destroy();
        }

        while (this.emitters.length > 0)
        {
            this.emitters[0].destroy();
        }

        if (this.particleProgram)
        {
            this.renderer.deleteProgram(this.particleProgram);
        }

        this.removeAll();

        for (key in this.batches)
        {
            this.batches[key].destroy();
        }

        for (key in this.geometries)
        {
            this.geometries[key].destroy();
        }

        for (key in this.programs)
        {
            this.renderer.deleteProgram(this.programs[key].program);
        }

        if (this.drawingContext)
        {
            this.drawingContext.destroy();

            this.texture.destroy();
        }

        this.drawingContext = null;
        this.camera = null;
        this.batches = null;
        this.batchList = null;
        this.geometries = null;
        this.programs = null;
        this.lights = null;
        this.controls = null;
        this.emitters = null;
        this.particleProgram = null;
        this.renderer = null;
    }

});

module.exports = World3D;

/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var Batch3D = require('./Batch3D');
var Billboard3D = require('./Billboard3D');
var BlendModes = require('../../renderer/BlendModes');
var Camera3D = require('./Camera3D');
var CanvasPool = require('../../display/canvas/CanvasPool');
var Class = require('../../utils/Class');
var DrawingContext = require('../../renderer/webgl/DrawingContext');
var FollowControl3D = require('./FollowControl3D');
var FragmentShader = require('./shaders/World3D-frag');
var FreeControl3D = require('./FreeControl3D');
var Geometry3D = require('./Geometry3D');
var GlowFragmentShader = require('./shaders/Glow3D-frag');
var GlowVertexShader = require('./shaders/Glow3D-vert');
var Image = require('../image/Image');
var Light3D = require('./Light3D');
var Mesh3D = require('./Mesh3D');
var OrbitControl3D = require('./OrbitControl3D');
var ParticleEmitter3D = require('./ParticleEmitter3D');
var ParticleShader = require('./shaders/Particles3D-vert');
var Terrain3D = require('./Terrain3D');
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

//  The tiled lights split the screen into a grid of tiles, and cut each tile into
//  slices by distance from the camera, each further and deeper than the last,
//  so a pixel only works out the lights which are near it on screen and in depth.
var TILES_X = 32;
var TILES_Y = 24;
var TILES_Z = 16;

//  The texels which hold one light in the texture of the lights.
var LIGHT_TEXELS = 8;

//  Writes a value from 0 to 1 to two bytes of an array, the high byte first.
var Pack16 = function (out, offset, value)
{
    var whole = Math.round(Math.max(0, Math.min(1, value)) * 65535);

    out[offset] = whole >> 8;
    out[offset + 1] = whole & 0xff;
};

//  Finds the slice of depth which holds a distance from the camera.
var GetSlice = function (distance, scale)
{
    return Math.max(0, Math.min(TILES_Z - 1, Math.floor(Math.log(Math.max(distance, 1)) / Math.LN2 * scale)));
};

//  Finds the tiles, along one axis of the screen, which a light reaches, and writes
//  the first and the last to `out`. Returns false if it is off the screen.
//  `center` and `depth` are where the light is, as the camera sees it, along that
//  axis and into the screen. `slope` is the tangent of half the field of view along
//  that axis, or half the size of the view if the camera is orthographic.
var GetTileSpan = function (center, depth, radius, slope, ortho, tiles, out, offset)
{
    var low = -1;
    var high = 1;

    if (ortho)
    {
        low = (center - radius) / slope;
        high = (center + radius) / slope;
    }
    else
    {
        var distance = Math.sqrt(center * center + depth * depth);

        //  If the camera is inside the light, it reaches the whole axis.
        if (distance > radius)
        {
            //  The angles, from straight ahead, of the two edges of the light.
            var angle = Math.atan2(center, depth);
            var spread = Math.asin(radius / distance);
            var limit = Math.PI * 0.5 - 0.0001;

            low = (angle - spread <= -limit) ? -Infinity : Math.tan(angle - spread) / slope;
            high = (angle + spread >= limit) ? Infinity : Math.tan(angle + spread) / slope;

            if (angle - spread >= limit)
            {
                low = Infinity;
            }

            if (angle + spread <= -limit)
            {
                high = -Infinity;
            }
        }
    }

    if (high < -1 || low > 1)
    {
        return false;
    }

    out[offset] = Math.max(0, Math.min(tiles - 1, Math.floor((low * 0.5 + 0.5) * tiles)));
    out[offset + 1] = Math.max(0, Math.min(tiles - 1, Math.floor((high * 0.5 + 0.5) * tiles)));

    return true;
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
 * It is made for games in the style of the first 3D consoles and of the first
 * person shooters of the 1990s: a modest number of simple, textured shapes,
 * drawn very quickly. It is not a general 3D engine. It has no model loader,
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
 * A world can have a sky (see `setSky`), meshes which reflect it (see
 * `Mesh3D.setReflection`), and shadows cast by its directional light (see
 * `setShadows`). A world which uses none of them pays nothing for them.
 *
 * Models are built from shapes, in code. A mesh can be the parent of other
 * meshes (see `Mesh3D.add`), so a tank is a hull, with a turret on it, with
 * a barrel on that, and each part is turned by itself. `createLathe` and
 * `createExtrude` make a shape from an outline, `addTerrain` makes the
 * ground from a heightmap, and `addBox` can show a frame on each face.
 *
 * A texture which was loaded with a normal map is lit with it, with nothing
 * to call. `addSpotLight` adds a light which shines in a cone, and a light or
 * an emitter can follow a mesh. `addDecal` puts a mark on a surface.
 * `setGlow` lets meshes glow, and `setCulling` leaves out the parts of a large
 * world which the camera can't see.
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
         * The camera controls of this world, made with `createOrbitControl`,
         * `createFreeControl` and `createFollowControl`. The world updates each one which is active, every frame.
         *
         * Do not change this array. Destroy a control to remove it.
         *
         * @name Phaser.GameObjects.World3D#controls
         * @type {Array.<(Phaser.GameObjects.OrbitControl3D|Phaser.GameObjects.FreeControl3D|Phaser.GameObjects.FollowControl3D)>}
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
         * For a world with many lights, see `setTiledLights`, which doesn't use this.
         *
         * @name Phaser.GameObjects.World3D#maxLights
         * @type {number}
         * @default 8
         * @since 4.3.0
         */
        this.maxLights = 8;

        /**
         * Are the lights of this world drawn from tiles? Turn it on with
         * `setTiledLights`, and off with `clearTiledLights`.
         *
         * @name Phaser.GameObjects.World3D#tiledLights
         * @type {boolean}
         * @default false
         * @readonly
         * @since 4.3.0
         */
        this.tiledLights = false;

        /**
         * The most lights one tile draws, when the lights are drawn from tiles:
         * 4, 8, 12 or 16. Set it with `setTiledLights`.
         *
         * @name Phaser.GameObjects.World3D#maxTileLights
         * @type {number}
         * @default 16
         * @readonly
         * @since 4.3.0
         */
        this.maxTileLights = 16;

        /**
         * The number of point and spot lights which were drawn in the last frame.
         *
         * @name Phaser.GameObjects.World3D#lightsDrawn
         * @type {number}
         * @readonly
         * @since 4.3.0
         */
        this.lightsDrawn = 0;

        /**
         * The number of point and spot lights which are on, but were left out of
         * the last frame. They are those past `maxLights`, or, with tiled lights,
         * those in view which reach a tile that was full.
         *
         * If it is often above 0 with tiled lights, give the lights a smaller radius.
         *
         * @name Phaser.GameObjects.World3D#lightsDropped
         * @type {number}
         * @readonly
         * @since 4.3.0
         */
        this.lightsDropped = 0;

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
         * The sky of this world, or `null` if it has none. See `setSky`.
         *
         * It is a sphere around the camera, with the texture of the sky on the
         * inside. You can scroll its texture, repeat it, tint it, turn it with
         * `rotationY`, and hide it. The world sets its position and its size.
         *
         * @name Phaser.GameObjects.World3D#sky
         * @type {?Phaser.GameObjects.Mesh3D}
         * @readonly
         * @since 4.3.0
         */
        this.sky = null;

        /**
         * The batch the sky is drawn with.
         *
         * @name Phaser.GameObjects.World3D#skyBatch
         * @type {?Phaser.GameObjects.Batch3D}
         * @private
         * @since 4.3.0
         */
        this.skyBatch = null;

        /**
         * The frame of the texture which meshes that reflect show in their
         * surface, or `null`, in which case they show the sky. See `setEnvironment`.
         *
         * @name Phaser.GameObjects.World3D#environment
         * @type {?Phaser.Textures.Frame}
         * @readonly
         * @since 4.3.0
         */
        this.environment = null;

        /**
         * The Drawing Context the shadow map is drawn to, or `null` if this world has no shadows. See `setShadows`.
         *
         * @name Phaser.GameObjects.World3D#shadowContext
         * @type {?Phaser.Renderer.WebGL.DrawingContext}
         * @readonly
         * @since 4.3.0
         */
        this.shadowContext = null;

        /**
         * The width and depth of the part of the world which has shadows, in
         * the units of the world, or 0 if this world has no shadows. See `setShadows`.
         *
         * The shadow map is spread over it, so a smaller size gives sharper shadows.
         *
         * @name Phaser.GameObjects.World3D#shadowSize
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.shadowSize = 0;

        /**
         * How dark the shadows are, from 0 to 1. At 1, a shadow gets none of
         * the directional light, and only the ambient color and the point lights reach it.
         *
         * @name Phaser.GameObjects.World3D#shadowStrength
         * @type {number}
         * @default 1
         * @since 4.3.0
         */
        this.shadowStrength = 1;

        /**
         * How far a surface is moved towards the light before it is tested
         * against the shadow map, as a multiple of the size of a texel of the map.
         *
         * If lit surfaces show stripes of shadow, make it larger. If a shadow
         * doesn't meet the foot of what casts it, make it smaller.
         *
         * @name Phaser.GameObjects.World3D#shadowBias
         * @type {number}
         * @default 1
         * @since 4.3.0
         */
        this.shadowBias = 1;

        /**
         * The middle of the part of the world which has shadows: any object with
         * `x`, `y` and `z` properties, such as a Mesh3D, to keep the shadows
         * around the player, or a Vector3.
         *
         * If this is `null`, which is the default, the shadows stay in front of the camera.
         *
         * @name Phaser.GameObjects.World3D#shadowTarget
         * @type {?Phaser.Types.Math.Vector3Like}
         * @default null
         * @since 4.3.0
         */
        this.shadowTarget = null;

        /**
         * The size of a cell of the culling grid, in the units of the world, or
         * 0 if nothing is culled, which is the default. See `setCulling`.
         *
         * @name Phaser.GameObjects.World3D#cullSize
         * @type {number}
         * @readonly
         * @default 0
         * @since 4.3.0
         */
        this.cullSize = 0;

        /**
         * The number of batches which were left out of the last frame, as the
         * camera couldn't see them. See `setCulling`.
         *
         * @name Phaser.GameObjects.World3D#culledBatches
         * @type {number}
         * @readonly
         * @since 4.3.0
         */
        this.culledBatches = 0;

        /**
         * How bright the glow of this world is, or 0 if it has none, which is the default. See `setGlow`.
         *
         * @name Phaser.GameObjects.World3D#glowStrength
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.glowStrength = 0;

        /**
         * How far the glow of this world spreads, up to 2. See `setGlow`.
         *
         * @name Phaser.GameObjects.World3D#glowSize
         * @type {number}
         * @default 1
         * @since 4.3.0
         */
        this.glowSize = 1;

        /**
         * The size of the textures the glow is drawn to, as a part of the size of the world. See `setGlow`.
         *
         * @name Phaser.GameObjects.World3D#glowResolution
         * @type {number}
         * @readonly
         * @default 0.25
         * @since 4.3.0
         */
        this.glowResolution = 0.25;

        /**
         * The Drawing Context the glow is drawn to, or `null` if this world has no glow. See `setGlow`.
         *
         * @name Phaser.GameObjects.World3D#glowContext
         * @type {?Phaser.Renderer.WebGL.DrawingContext}
         * @readonly
         * @since 4.3.0
         */
        this.glowContext = null;

        /**
         * The Drawing Context the glow is blurred with.
         *
         * @name Phaser.GameObjects.World3D#glowBlurContext
         * @type {?Phaser.Renderer.WebGL.DrawingContext}
         * @private
         * @since 4.3.0
         */
        this.glowBlurContext = null;

        /**
         * How strongly normal maps change the lighting of this world. At 0 they aren't read at all.
         *
         * A mesh has a normal map if its texture was loaded with one, as
         * `this.load.image('wall', [ 'wall.png', 'wall-normal.png' ])` does.
         *
         * @name Phaser.GameObjects.World3D#normalStrength
         * @type {number}
         * @default 1
         * @since 4.3.0
         */
        this.normalStrength = 1;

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
        this._textures = [ null, null, null, null ];

        //  The tiled lights: a texture of the lights, one to a row, and a texture
        //  of which lights reach each tile. Both are only made by `setTiledLights`.
        this._lightTexture = null;
        this._lightData = null;
        this._tileTexture = null;
        this._tileData = null;
        this._tileCounts = null;
        this._tileTexels = 0;
        this._tilesEmpty = true;
        this._tileSpot = false;
        this._delta = 0;
        this._tile = new Float32Array(4);
        this._lightRange = new Float32Array(3);
        this._cluster = new Float32Array(3);
        this._planes = new Float32Array(24);
        this._decals = [];
        this._normal = { x: 0, y: 0, z: 0 };
        this._glowDirection = [ 0, 0 ];
        this._glowTextures = [ null ];
        this._colorMask = [ true, true, true, true ];

        //  The shader which blurs the glow, and what it draws.
        this.glowProgram = null;
        this.glowVAO = null;
        this._envFrame = [ 0, 0, 0, 0 ];
        this._envRepeat = [ 1, 1, 0, 0 ];
        this._shadow = [ 0, 1, 0 ];
        this._shadowMatrix = new Float32Array(16);
        this._shadowClip = new Float32Array(16);
        this._shadowOffset = 0;
        this._noFog = [ 0, 0 ];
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
        this._delta = delta;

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
     * how many faces it has around it, such as `sphere8`. Add `flat` to the
     * end of a key for the same shape with flat faces, which the light picks
     * out one by one, such as `sphere8flat` or `cylinder6flat`.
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
            var match = (/^(quad|plane|box|sphere|cylinder|cone)(\d*)(flat)?$/).exec(key);

            if (!match)
            {
                return null;
            }

            if (match[3])
            {
                geometry = Geometry3D.Flat(this.getGeometry(match[1] + match[2]));

                this.geometries[key] = geometry;

                return geometry;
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
     * If this world already has a geometry under the key, it logs a warning,
     * and returns that geometry, without making a new one. Use another key for
     * another shape.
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
     * @return {Phaser.GameObjects.Geometry3D} The new geometry, or the geometry which already has the key.
     */
    createGeometry: function (key, vertices, uvs, indices, normals, colors)
    {
        var existing = this.geometries[key];

        if (existing)
        {
            console.warn('Geometry key already in use: ' + key);

            return existing;
        }

        var geometry = new Geometry3D(vertices, uvs, indices, normals, colors);

        this.geometries[key] = geometry;

        return geometry;
    },

    /**
     * Creates a geometry by turning an outline around the y axis, as a lathe
     * does, and keeps it in this world under the key you give. Pass the key,
     * or the geometry, to `addMesh`.
     *
     * It makes a vase, a bottle, a wheel, a column, a tower, a dome or a chess
     * piece from a handful of points. Each point is a distance from the
     * axis, as its `x`, and a height, as its `y`:
     *
     * ```js
     * world.createLathe('goblet', [ 0, 0, 0.5, 0, 0.1, 0.2, 0.1, 0.8, 0.5, 1.4, 0.45, 1.4, 0, 0.9 ], 24);
     *
     * world.addMesh(0, 0, 0, 'goblet', 'gold');
     * ```
     *
     * The geometry is the size you draw it. See `Geometry3D.Lathe` for more.
     *
     * If this world already has a geometry under the key, it logs a warning,
     * and returns that geometry, without making a new one. Use another key for
     * another shape.
     *
     * @method Phaser.GameObjects.World3D#createLathe
     * @since 4.3.0
     *
     * @param {string} key - The key to keep the geometry under.
     * @param {(Phaser.Types.Math.Vector2Like[]|number[])} points - The outline: objects with `x` and `y` properties, arrays of two numbers, or the numbers themselves, as `x, y` values. Start or end it at an `x` of 0 to close that end.
     * @param {number} [segments=16] - The number of faces around the axis.
     * @param {boolean} [smooth=true] - Is the surface shaded smoothly? If `false`, every face is flat.
     *
     * @return {Phaser.GameObjects.Geometry3D} The new geometry, or the geometry which already has the key.
     */
    createLathe: function (key, points, segments, smooth)
    {
        var existing = this.geometries[key];

        if (existing)
        {
            console.warn('Geometry key already in use: ' + key);

            return existing;
        }

        var geometry = Geometry3D.Lathe(points, segments, smooth);

        this.geometries[key] = geometry;

        return geometry;
    },

    /**
     * Creates a geometry by giving a flat shape a depth, and keeps it in this
     * world under the key you give. Pass the key, or the geometry, to `addMesh`.
     *
     * It makes a star, an arrow, a gear, a letter, an arch or a ramp from the
     * outline of it, drawn with the x axis to the right and the y axis up:
     *
     * ```js
     * world.createExtrude('ramp', [ 0, 0, 4, 0, 4, 2 ], 3);
     *
     * world.addMesh(0, 0, 0, 'ramp', 'stone');
     * ```
     *
     * The geometry is the size you draw it, and its depth runs along the z
     * axis, half to each side of where the mesh is: a shape 6 deep, in a mesh
     * at a z of 0, runs from -3 to 3. See `Geometry3D.Extrude` for more.
     *
     * If this world already has a geometry under the key, it logs a warning,
     * and returns that geometry, without making a new one. Use another key for
     * another shape.
     *
     * @method Phaser.GameObjects.World3D#createExtrude
     * @since 4.3.0
     *
     * @param {string} key - The key to keep the geometry under.
     * @param {(Phaser.Types.Math.Vector2Like[]|number[])} points - The outline of the shape: objects with `x` and `y` properties, arrays of two numbers, or the numbers themselves, as `x, y` values.
     * @param {number} [depth=1] - The depth of the shape, along the z axis.
     * @param {Array.<(Phaser.Types.Math.Vector2Like[]|number[])>} [holes] - The outline of each hole in the shape, as the points are given.
     * @param {boolean} [smooth=true] - Are the sides shaded smoothly, where the outline turns gently? If `false`, every side is flat.
     *
     * @return {Phaser.GameObjects.Geometry3D} The new geometry, or the geometry which already has the key.
     */
    createExtrude: function (key, points, depth, holes, smooth)
    {
        var existing = this.geometries[key];

        if (existing)
        {
            console.warn('Geometry key already in use: ' + key);

            return existing;
        }

        var geometry = Geometry3D.Extrude(points, depth, holes, smooth);

        this.geometries[key] = geometry;

        return geometry;
    },

    /**
     * Creates a copy of a geometry in which every face is flat, so the light
     * picks out each one, and keeps it in this world under the key you give.
     *
     * For a built-in shape there is no need: add `flat` to its key, as in `sphere8flat`.
     *
     * If this world already has a geometry under the key, it logs a warning,
     * and returns that geometry, without making a new one. Use another key for
     * another shape.
     *
     * @method Phaser.GameObjects.World3D#createFlatGeometry
     * @since 4.3.0
     *
     * @param {string} key - The key to keep the new geometry under.
     * @param {(string|Phaser.GameObjects.Geometry3D)} geometry - The geometry to copy, or the key of it.
     *
     * @return {Phaser.GameObjects.Geometry3D} The new geometry, or the geometry which already has the key.
     */
    createFlatGeometry: function (key, geometry)
    {
        var existing = this.geometries[key];

        if (existing)
        {
            console.warn('Geometry key already in use: ' + key);

            return existing;
        }

        if (typeof geometry === 'string')
        {
            geometry = this.getGeometry(geometry);
        }

        var flat = Geometry3D.Flat(geometry);

        this.geometries[key] = flat;

        return flat;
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
     * Adds a mesh which draws nothing, and is there to be the parent of other meshes.
     *
     * Use it to move, turn, scale or hide a group of meshes as one: a whole
     * model, or a part of one which turns around a point which isn't its
     * middle, as a door does around its hinge.
     *
     * ```js
     * const tank = world.addContainer(0, 0, 0);
     * const hull = world.addBox(0, 0.4, 0, 2, 0.8, 3, 'metal');
     * const turret = world.addBox(0, 1.1, 0, 1.2, 0.6, 1.2, 'metal');
     * const barrel = world.addBox(0, 0, -1.2, 0.2, 0.2, 1.6, 'metal');
     *
     * tank.add([ hull, turret ]);
     * turret.add(barrel);
     *
     * tank.x = 5;
     * turret.rotationY = 0.5;
     * ```
     *
     * @method Phaser.GameObjects.World3D#addContainer
     * @since 4.3.0
     *
     * @param {number} [x=0] - The x position of the container.
     * @param {number} [y=0] - The y position of the container.
     * @param {number} [z=0] - The z position of the container.
     * @param {(Phaser.GameObjects.Mesh3D|Phaser.GameObjects.Mesh3D[])} [children] - A mesh, or meshes, to make children of it.
     *
     * @return {Phaser.GameObjects.Mesh3D} The new mesh, which has no geometry.
     */
    addContainer: function (x, y, z, children)
    {
        var mesh = new Mesh3D(this, null, x, y, z);

        this.meshes.push(mesh);

        if (children)
        {
            mesh.add(children);
        }

        return mesh;
    },

    /**
     * Adds a box. Each face shows the whole frame.
     *
     * To show a different frame on each face, as a crate with a lid or a
     * block of grass over earth has, give an array of frames from the one
     * texture: six, for the right, left, top, bottom, front and back, or
     * three, for the top, the bottom and the sides. The front faces along the
     * z axis, towards the positive. Boxes which share the frames are still
     * drawn in one draw call. Such a box shows those frames only: `setFrame`
     * and `setTextureRepeat` aren't for it.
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
     * @param {(string|number|Array.<(string|number)>)} [frame] - The name or index of the frame of the texture, or an array of six or three of them, for the faces.
     *
     * @return {Phaser.GameObjects.Mesh3D} The new mesh.
     */
    addBox: function (x, y, z, width, height, depth, texture, frame)
    {
        if (width === undefined) { width = 1; }

        if (Array.isArray(frame))
        {
            if (typeof texture === 'string')
            {
                texture = this.scene.sys.textures.get(texture);
            }

            //  The right, left, top, bottom, front and back.
            var names = (frame.length < 6) ? [ frame[2], frame[2], frame[0], frame[1], frame[2], frame[2] ] : frame;
            var key = 'box|' + texture.key + '|' + names.join('|');
            var geometry = this.geometries[key];

            if (!geometry)
            {
                //  The faces of the geometry are the front, back, right, left, top and bottom.
                var order = [ 4, 5, 0, 1, 2, 3 ];
                var parts = [];

                for (var i = 0; i < 6; i++)
                {
                    var part = texture.get(names[order[i]]);

                    parts.push([ part.u0, part.v0, part.u1 - part.u0, part.v1 - part.v0 ]);
                }

                geometry = Geometry3D.Box(parts);

                this.geometries[key] = geometry;
            }

            //  The geometry holds the frames, so the mesh shows the whole of the image they are from.
            return this.addMesh(x, y, z, geometry, texture, names[0]).setUVs(0, 0, 1, 1).setSize(width, height, depth);
        }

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
     * Adds a terrain: the ground, as hills and valleys, from a grid of
     * heights. It is one mesh, drawn in one draw call.
     *
     * Give the heights as an array of rows, each an array of numbers from 0
     * to 1, where the first row is the far side of the terrain, at the lowest
     * z, and a row runs along the x axis. Or give the key of a texture which
     * holds a heightmap: an image in which the brighter a pixel is, the
     * higher the ground is there. The red of each pixel is read.
     *
     * The terrain is `width` by `depth`, and a height of 1 is `height` above
     * its `y`. Its texture covers it once: call `setTextureRepeat` on it to
     * repeat it. `Terrain3D.getHeightAt` gives the height of the ground at a
     * position, to stand things on it.
     *
     * A terrain has a vertex for each height, and can have no more than 65,535
     * of them, which is 255 by 255. A heightmap is read at `segments + 1`
     * points along each side, whatever its size.
     *
     * @method Phaser.GameObjects.World3D#addTerrain
     * @since 4.3.0
     *
     * @param {number} x - The x position of the middle of the terrain.
     * @param {number} y - The y position of the lowest the terrain can be.
     * @param {number} z - The z position of the middle of the terrain.
     * @param {number} width - The size of the terrain along the x axis.
     * @param {number} height - How far above its `y` a height of 1 is.
     * @param {number} depth - The size of the terrain along the z axis.
     * @param {(Array.<number[]>|string|Phaser.Textures.Texture)} heights - The heights, as rows of numbers from 0 to 1, or the key of a texture which holds a heightmap, or the Texture.
     * @param {(string|Phaser.Textures.Texture)} [texture] - The key of the texture, or the Texture, the terrain shows. If not given, it is plain white, for you to tint.
     * @param {(string|number)} [frame] - The name or index of the frame of the texture.
     * @param {number} [segments=64] - The number of squares along each side of a terrain made from a heightmap, up to 254.
     *
     * @return {Phaser.GameObjects.Terrain3D} The new terrain.
     */
    addTerrain: function (x, y, z, width, height, depth, heights, texture, frame, segments)
    {
        if (segments === undefined) { segments = 64; }

        var columns;
        var rows;
        var data;
        var i;

        if (Array.isArray(heights))
        {
            rows = heights.length;
            columns = heights[0].length;
            data = new Float32Array(columns * rows);

            for (i = 0; i < rows; i++)
            {
                data.set(heights[i], i * columns);
            }
        }
        else
        {
            if (typeof heights === 'string')
            {
                heights = this.scene.sys.textures.get(heights);
            }

            segments = Math.max(1, Math.min(254, Math.round(segments)));

            columns = segments + 1;
            rows = segments + 1;
            data = new Float32Array(columns * rows);

            //  Draw the heightmap at the size of the grid, and read it back.
            var canvas = CanvasPool.create2D(this, columns, rows);
            var context = canvas.getContext('2d', { willReadFrequently: true });

            context.drawImage(heights.getSourceImage(), 0, 0, columns, rows);

            var pixels = context.getImageData(0, 0, columns, rows).data;

            for (i = 0; i < data.length; i++)
            {
                data[i] = pixels[i * 4] / 255;
            }

            CanvasPool.remove(canvas);
        }

        var geometry = Geometry3D.Terrain(data, columns, rows);

        this.geometries['terrain' + geometry.id] = geometry;

        var terrain = new Terrain3D(this, geometry, x, y, z);

        terrain.heights = data;
        terrain.columns = columns;
        terrain.rows = rows;

        this.meshes.push(terrain);

        return terrain.setTexture(texture || '__WHITE', frame).setSize(width, height, depth);
    },

    /**
     * Adds a decal: a mark on a surface, such as a scorch, a splash of blood,
     * a bullet hole, a sign or a line on a road.
     *
     * It is a flat mesh which faces along the direction you give, which is the
     * way the surface faces: 0, 1, 0 for a floor. `raycast` gives that
     * direction for the surface a ray met, so a shot can leave a mark where it lands:
     *
     * ```js
     * const hit = world.raycast(ray);
     *
     * if (hit)
     * {
     *     world.addDecal(hit.x, hit.y, hit.z, hit.normalX, hit.normalY, hit.normalZ, 0.5, 'marks', 'scorch');
     * }
     * ```
     *
     * A decal is drawn on top of the surface it lies on, with no flicker
     * where the two meet, and decals which share a texture are one draw
     * call, however many there are. Its texture can fade to nothing at its
     * edges. It is lit and shadowed as the surface is. To put one on a mesh
     * which moves, make it a child of that mesh. See `Mesh3D.setDecal`.
     *
     * A decal is flat, and isn't cut to the surface, so one put at the edge
     * of a wall hangs over the edge, and one put on a curve stands off it.
     *
     * Decals aren't removed for you. Keep a list, and destroy the oldest when it grows too long.
     *
     * @method Phaser.GameObjects.World3D#addDecal
     * @since 4.3.0
     *
     * @param {number} x - The x position of the middle of the decal.
     * @param {number} y - The y position of the middle of the decal.
     * @param {number} z - The z position of the middle of the decal.
     * @param {number} [normalX=0] - The x component of the direction the surface faces.
     * @param {number} [normalY] - The y component of the direction the surface faces. If not given, it is 1 when `normalX` is 0, and 0 otherwise.
     * @param {number} [normalZ=0] - The z component of the direction the surface faces.
     * @param {number} [size=1] - The width and height of the decal.
     * @param {(string|Phaser.Textures.Texture)} [texture] - The key of the texture, or the Texture, the decal shows.
     * @param {(string|number)} [frame] - The name or index of the frame of the texture.
     * @param {number} [rotation=0] - How far the decal is turned on the surface, in radians.
     *
     * @return {Phaser.GameObjects.Mesh3D} The new mesh.
     */
    addDecal: function (x, y, z, normalX, normalY, normalZ, size, texture, frame, rotation)
    {
        if (normalX === undefined) { normalX = 0; }
        if (normalY === undefined) { normalY = (normalX === 0) ? 1 : 0; }
        if (normalZ === undefined) { normalZ = 0; }
        if (size === undefined) { size = 1; }
        if (rotation === undefined) { rotation = 0; }

        var mesh = new Mesh3D(this, this.getGeometry('quad'), x, y, z);

        mesh.decal = true;
        mesh.castShadow = false;

        this.meshes.push(mesh);

        mesh.setTexture(texture || '__WHITE', frame);

        //  The quad faces along its z axis, so look the other way to face along the normal.
        mesh.lookAt(x - normalX, y - normalY, z - normalZ);

        mesh.rotationZ = rotation;

        return mesh.setSize(size, size, 1);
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
     * Removes a mesh, or a billboard, from this world, and each of its children. It can't be added again:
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
        if (mesh === this.sky)
        {
            return this.clearSky();
        }

        var meshes = this.meshes;
        var index = meshes.lastIndexOf(mesh);

        if (index !== -1)
        {
            while (mesh.children.length > 0)
            {
                this.remove(mesh.children[mesh.children.length - 1]);
            }

            if (mesh.parent)
            {
                mesh.parent.remove(mesh);
            }

            //  Removing its children may have moved it.
            index = meshes.lastIndexOf(mesh);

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
     * Adds a spot light, which lights a cone, as a torch, a headlight or a
     * searchlight does, and fades to nothing at its radius.
     *
     * It shines straight down until you call its `setDirection` or `lookAt`
     * method. It is a Light3D, and counts towards `maxLights` as a point
     * light does. A world with a spot light draws its lights with a slightly
     * longer shader, and a world with none isn't slowed by them.
     *
     * @method Phaser.GameObjects.World3D#addSpotLight
     * @since 4.3.0
     *
     * @param {number} [x=0] - The x position of the light.
     * @param {number} [y=0] - The y position of the light.
     * @param {number} [z=0] - The z position of the light.
     * @param {number} [radius=10] - How far the light reaches.
     * @param {number} [color=0xffffff] - The color of the light, as a `0xRRGGBB` value.
     * @param {number} [intensity=1] - The brightness of the light.
     * @param {number} [angle=0.8] - The angle of the cone, from one side to the other, in radians.
     * @param {number} [softness=0.5] - How much of the cone fades out towards its edge, from 0, for a hard edge, to 1.
     *
     * @return {Phaser.GameObjects.Light3D} The new light.
     */
    addSpotLight: function (x, y, z, radius, color, intensity, angle, softness)
    {
        return this.addLight(x, y, z, radius, color, intensity).setCone(angle, softness);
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
     * Gives this world a sky: a texture which is drawn behind everything, and
     * turns as the camera turns, but never gets nearer or further away.
     *
     * The texture is wrapped around the inside of a sphere. Its middle is
     * ahead of a camera which hasn't turned, its top edge is straight up and
     * its bottom edge is straight down, so the horizon is half way down it. An
     * image twice as wide as it is high, made as a 360 degree panorama, fits
     * without being stretched.
     *
     * The sky is the Mesh3D in the `sky` property. To use an image of the sky
     * above the horizon only, repeat it twice down the sphere, and as often
     * around it as suits the image: `world.sky.setTextureRepeat(4, 2)`. To
     * drift the clouds, change its `textureScrollX`, or its `rotationY`.
     *
     * The sky isn't lit, and fog doesn't hide it. It isn't drawn by an orthographic camera.
     *
     * Meshes which reflect show the sky, unless you call `setEnvironment`.
     *
     * @method Phaser.GameObjects.World3D#setSky
     * @since 4.3.0
     *
     * @param {(string|Phaser.Textures.Texture)} texture - The key of the texture of the sky, or the Texture.
     * @param {(string|number)} [frame] - The name or index of the frame of the texture.
     *
     * @return {this} This World3D.
     */
    setSky: function (texture, frame)
    {
        var sky = this.sky;

        if (!sky)
        {
            //  A fine sphere, so the image isn't pinched much where it meets, straight up and down.
            sky = new Mesh3D(this, this.getGeometry('sphere64'));

            sky.lighting = false;

            this.sky = sky;
        }

        sky.setTexture(texture, frame);

        return this;
    },

    /**
     * Removes the sky of this world.
     *
     * @method Phaser.GameObjects.World3D#clearSky
     * @since 4.3.0
     *
     * @return {this} This World3D.
     */
    clearSky: function ()
    {
        if (this.skyBatch)
        {
            this.skyBatch.destroy();
        }

        if (this.sky)
        {
            this.sky.world = null;
        }

        this.sky = null;
        this.skyBatch = null;

        return this;
    },

    /**
     * Sets the texture which meshes that reflect show in their surface. See `Mesh3D.setReflection`.
     *
     * It is laid out as the sky is: a panorama, twice as wide as it is high.
     * A world with a sky needs no environment, as the sky is reflected. Set one
     * to reflect something else, such as a blurred copy of the sky, or the
     * inside of a room, or for a world with no sky.
     *
     * It reflects a picture, not the world, so a mesh isn't seen in another.
     *
     * Call this with no arguments to go back to reflecting the sky.
     *
     * @method Phaser.GameObjects.World3D#setEnvironment
     * @since 4.3.0
     *
     * @param {(string|Phaser.Textures.Texture)} [texture] - The key of the texture to reflect, or the Texture.
     * @param {(string|number)} [frame] - The name or index of the frame of the texture.
     *
     * @return {this} This World3D.
     */
    setEnvironment: function (texture, frame)
    {
        this.environment = (texture) ? this.scene.sys.textures.get(texture).get(frame) : null;

        return this;
    },

    /**
     * Turns on shadows, which the directional light casts. See `setDirectionalLight`.
     *
     * Each frame, the meshes which cast shadows are drawn once more, from the
     * light, to a texture: the shadow map. Every lit mesh then tests itself
     * against it. A solid mesh casts a shadow unless you call
     * `setCastShadow(false)` on it. Billboards don't, unless you ask them to,
     * and transparent meshes and particles never do. Point lights cast none.
     *
     * The shadow map covers a square of the world, `size` units across, in
     * front of the camera, or around the `shadowTarget` if you set one. Beyond
     * it nothing is in shadow, and shadows fade out towards its edge. Make it
     * as small as your view allows, as the shadows get sharper: a size of 32
     * with a map of 1024 gives 32 texels to each unit of the world.
     *
     * The shadow map uses memory on the GPU, of 8 bytes for each texel: 8 MB
     * at 1024, and 32 MB at 2048. It should have a power of two size.
     *
     * @method Phaser.GameObjects.World3D#setShadows
     * @since 4.3.0
     *
     * @param {number} [size=32] - The width and depth of the part of the world which has shadows, in the units of the world.
     * @param {number} [resolution=1024] - The width and height of the shadow map, in texels.
     * @param {number} [strength=1] - How dark the shadows are, from 0 to 1.
     *
     * @return {this} This World3D.
     */
    setShadows: function (size, resolution, strength)
    {
        if (size === undefined) { size = 32; }
        if (resolution === undefined) { resolution = 1024; }
        if (strength === undefined) { strength = 1; }

        this.shadowSize = size;
        this.shadowStrength = strength;

        var context = this.shadowContext;

        if (context)
        {
            if (context.width !== resolution)
            {
                context.resize(resolution, resolution);
            }
        }
        else if (this.drawingContext)
        {
            //  A texel which nothing is drawn to holds the furthest depth there is.
            this.shadowContext = new DrawingContext(this.renderer, {
                width: resolution,
                height: resolution,
                depthBuffer: true,
                autoClear: false,
                clearColor: [ 1, 1, 1, 1 ]
            });
        }

        return this;
    },

    /**
     * Turns off shadows, and destroys the shadow map.
     *
     * @method Phaser.GameObjects.World3D#clearShadows
     * @since 4.3.0
     *
     * @return {this} This World3D.
     */
    clearShadows: function ()
    {
        if (this.shadowContext)
        {
            this.shadowContext.destroy();
        }

        this.shadowContext = null;
        this.shadowSize = 0;

        return this;
    },

    /**
     * Leaves out of each frame the parts of this world which its camera can't see.
     *
     * The world is split into a grid of cubes, of the size you give. The
     * meshes in each cube are batched together, and a batch is only drawn
     * when its cube is in view. So a large level, most of which is behind the
     * camera or far to the side of it, costs the GPU only what is in front.
     * Meshes which don't move still cost nothing each frame: what is tested
     * is the cubes, not the meshes.
     *
     * Each cube which holds meshes adds draw calls of its own, so a small
     * world is faster without this, and a cell should be large: a room, or a
     * quarter of what the camera sees, not a single mesh. `culledBatches` and
     * `drawCalls` report what it did in the last frame. This isn't a level of
     * detail system: what is in view is drawn in full.
     *
     * @method Phaser.GameObjects.World3D#setCulling
     * @since 4.3.0
     *
     * @param {number} [cellSize=0] - The size of each cube of the grid, in the units of the world. 0 turns culling off, which is the default.
     *
     * @return {this} This World3D.
     */
    setCulling: function (cellSize)
    {
        if (cellSize === undefined) { cellSize = 0; }

        if (cellSize !== this.cullSize)
        {
            this.cullSize = cellSize;

            //  Every mesh changes batch.
            var meshes = this.meshes;

            for (var i = 0; i < meshes.length; i++)
            {
                meshes[i].setDirty(true);
            }
        }

        return this;
    },

    /**
     * Draws the point and spot lights of this world from tiles, so that it can
     * have many more of them in view than `maxLights`: up to 255.
     *
     * As it starts, every pixel of every lit mesh works out every light which
     * is drawn, so a world draws only the `maxLights` nearest to its camera.
     * With this, the screen is split into a grid of 32 by 24 tiles, each cut
     * into 16 slices by distance from the camera, and a pixel works out only
     * the lights which reach its tile, at its depth. Every light in view is
     * drawn, and `maxLights` isn't used. The world looks as it did.
     *
     * Use it for a world with many small lights: one on each rocket, torch or
     * street lamp. A world with a handful of lights gains nothing from it.
     *
     * `max` is the most lights one tile draws. If more reach a tile, the
     * furthest of them from the camera fades out, in every tile, and fades
     * back in when there is room. `lightsDropped` counts them, and
     * `lightsDrawn` the rest.
     *
     * This creates two textures: one of the lights, and one of the tiles.
     * Together they use from 56 KB of GPU memory, with a `max` of 4, to 200 KB,
     * with 16, and as much again in memory, and are sent to the GPU in each
     * frame which has a light in view. They are only made when you call this,
     * and `clearTiledLights` frees them.
     *
     * It needs a GPU with high precision in its fragment shaders, and 6
     * texture units, which nearly all have. On one without, this does nothing,
     * and `tiledLights` stays false.
     *
     * @method Phaser.GameObjects.World3D#setTiledLights
     * @since 4.3.0
     *
     * @param {number} [max=16] - The most lights one tile draws: 4, 8, 12 or 16.
     *
     * @return {this} This World3D.
     */
    setTiledLights: function (max)
    {
        if (max === undefined) { max = 16; }

        var texels = Math.max(1, Math.min(4, Math.round(max / 4)));

        if (this.drawingContext)
        {
            var renderer = this.renderer;
            var gl = renderer.gl;
            var precision = (gl.getShaderPrecisionFormat) ? gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT) : null;

            //  The lights are unpacked from two bytes each, which medium precision can't hold.
            if (renderer.maxTextures < 6 || !precision || precision.precision === 0)
            {
                return this;
            }

            if (!this._lightTexture)
            {
                this._lightData = new Uint8Array(LIGHT_TEXELS * 256 * 4);
                this._tileCounts = new Uint8Array(TILES_X * TILES_Y * TILES_Z);
                this._lightTexture = renderer.createUint8ArrayTexture(this._lightData, LIGHT_TEXELS, 256, false, false);
            }

            if (this._tileTexels !== texels)
            {
                if (this._tileTexture)
                {
                    renderer.deleteTexture(this._tileTexture);
                }

                //  It starts as zeroes, which is a list with no lights for every tile.
                this._tileData = new Uint8Array(TILES_X * TILES_Y * TILES_Z * texels * 4);
                this._tileTexture = renderer.createUint8ArrayTexture(this._tileData, TILES_X * texels, TILES_Y * TILES_Z, false, false);
                this._tilesEmpty = true;
            }
        }

        this._tileTexels = texels;

        this.tiledLights = true;
        this.maxTileLights = texels * 4;

        return this;
    },

    /**
     * Stops drawing the lights of this world from tiles, and destroys the
     * two textures which that used. The world then draws the nearest
     * `maxLights` lights to its camera, as it did before `setTiledLights`.
     *
     * @method Phaser.GameObjects.World3D#clearTiledLights
     * @since 4.3.0
     *
     * @return {this} This World3D.
     */
    clearTiledLights: function ()
    {
        if (this._lightTexture)
        {
            this.renderer.deleteTexture(this._lightTexture);
            this.renderer.deleteTexture(this._tileTexture);
        }

        this._lightTexture = null;
        this._lightData = null;
        this._tileTexture = null;
        this._tileData = null;
        this._tileCounts = null;
        this._tileTexels = 0;
        this._tileSpot = false;

        this.tiledLights = false;

        return this;
    },

    /**
     * Gives this world a glow: the meshes, and particles, which have been
     * told to glow spread their color past their edges, as a lamp, a flame,
     * lava or a laser bolt does. Call `Mesh3D.setGlow` on each mesh which
     * should, or give an emitter a `glow`.
     *
     * Only what glows is drawn again, to a small texture, with the depth of
     * the solid meshes, so what stands in front of a glow hides it. That
     * texture is blurred, and added to the world. A world which has no mesh
     * that glows in view skips all of it.
     *
     * This creates two textures, each `resolution` times the size of the
     * world. They use about 12 bytes of GPU memory for each of their pixels:
     * 360 KB for a world of 800 by 600 at the default resolution. They are
     * only made when you call this, and `clearGlow` frees them.
     *
     * To bloom the whole world, bright parts and all, give the World3D a Phaser filter instead.
     *
     * @method Phaser.GameObjects.World3D#setGlow
     * @since 4.3.0
     *
     * @param {number} [strength=2] - How bright the glow is. 0 turns it off, but keeps its textures.
     * @param {number} [size=1] - How far the glow spreads, up to 2. 1 is about 12 pixels of the glow texture.
     * @param {number} [resolution=0.25] - The size of the glow textures, as a part of the size of the world. A smaller one is faster, and spreads the glow further.
     *
     * @return {this} This World3D.
     */
    setGlow: function (strength, size, resolution)
    {
        if (strength === undefined) { strength = 2; }
        if (size === undefined) { size = 1; }
        if (resolution === undefined) { resolution = 0.25; }

        this.glowStrength = strength;
        this.glowSize = size;
        this.glowResolution = resolution;

        var drawingContext = this.drawingContext;

        if (drawingContext)
        {
            var width = Math.max(1, Math.round(drawingContext.width * resolution));
            var height = Math.max(1, Math.round(drawingContext.height * resolution));

            if (this.glowContext)
            {
                if (this.glowContext.width !== width || this.glowContext.height !== height)
                {
                    this.glowContext.resize(width, height);
                    this.glowBlurContext.resize(width, height);
                }
            }
            else
            {
                this.glowContext = new DrawingContext(this.renderer, {
                    width: width,
                    height: height,
                    depthBuffer: true,
                    autoClear: false
                });

                this.glowBlurContext = new DrawingContext(this.renderer, {
                    width: width,
                    height: height,
                    autoClear: false
                });
            }
        }

        return this;
    },

    /**
     * Turns off the glow of this world, and destroys the textures it was drawn to.
     *
     * @method Phaser.GameObjects.World3D#clearGlow
     * @since 4.3.0
     *
     * @return {this} This World3D.
     */
    clearGlow: function ()
    {
        if (this.glowContext)
        {
            this.glowContext.destroy();
            this.glowBlurContext.destroy();
        }

        this.glowContext = null;
        this.glowBlurContext = null;
        this.glowStrength = 0;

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

            if (this.glowContext)
            {
                this.setGlow(this.glowStrength, this.glowSize, this.glowResolution);
            }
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
     * Creates a Follow Control, which keeps the camera behind, and above, a
     * mesh, and looking at it, as in a driving game or a third person game.
     *
     * The camera stays behind the way the mesh faces, and glides to its
     * place. See `FollowControl3D` for what can be set.
     *
     * The world updates it each frame, after the Scene has updated. Destroy it to remove it.
     *
     * @method Phaser.GameObjects.World3D#createFollowControl
     * @since 4.3.0
     *
     * @param {Phaser.Types.GameObjects.World3D.FollowControl3DConfig} [config] - The configuration of the control.
     *
     * @return {Phaser.GameObjects.FollowControl3D} The control.
     */
    createFollowControl: function (config)
    {
        var control = new FollowControl3D(this, config);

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
     * The result holds the direction the face it met points in, as
     * `normalX`, `normalY` and `normalZ`, which is what `addDecal` needs to
     * leave a mark there, and what a shot needs to bounce.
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

        //  Test the nearest again, for the face the ray met.
        var normal = this._normal;

        nearest.intersectRay(origin.x, origin.y, origin.z, direction.x, direction.y, direction.z, normal);

        return {
            mesh: nearest,
            distance: limit * length,
            x: origin.x + direction.x * limit,
            y: origin.y + direction.y * limit,
            z: origin.z + direction.z * limit,
            normalX: normal.x,
            normalY: normal.y,
            normalZ: normal.z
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
        var cullSize = this.cullSize;
        var cellX = 0;
        var cellY = 0;
        var cellZ = 0;

        for (var i = 0; i < dirty.length; i++)
        {
            var mesh = dirty[i];

            mesh._dirty = false;

            if (!mesh.world || mesh === this.sky || !mesh.geometry)
            {
                //  It was removed after it changed, or it's the sky, which is
                //  drawn by itself, or it has nothing to draw.
                continue;
            }

            var batch = mesh.batch;
            var cell = '';

            if (cullSize > 0)
            {
                //  The cell of the culling grid it is in.
                if (mesh.parent)
                {
                    var matrix = mesh.getWorldMatrix();

                    cellX = Math.floor(matrix[3] / cullSize);
                    cellY = Math.floor(matrix[7] / cullSize);
                    cellZ = Math.floor(matrix[11] / cullSize);
                }
                else
                {
                    cellX = Math.floor(mesh._x / cullSize);
                    cellY = Math.floor(mesh._y / cullSize);
                    cellZ = Math.floor(mesh._z / cullSize);
                }

                cell = cellX + ',' + cellY + ',' + cellZ;
            }

            if (cell !== mesh._cell)
            {
                mesh._cell = cell;
                mesh._rebatch = true;
            }

            if (mesh._rebatch || !batch)
            {
                mesh._rebatch = false;

                var frame = mesh.frame;

                var key = mesh.geometry.id + '|' + frame.texture.key + '|' + frame.sourceIndex + '|' + mesh.getBatchType() +
                    ((mesh.isTransparent()) ? 'T' : 'S') + ((mesh.doubleSided) ? 'D' : 'F') + ((mesh.castShadow) ? 'C' : 'N') +
                    ((mesh.glow > 0) ? 'G' : '') + ((mesh.decal) ? 'X' : '') + mesh.blendMode + '|' + cell;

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

                        if (cullSize > 0)
                        {
                            batch.cull = true;

                            batch.center[0] = (cellX + 0.5) * cullSize;
                            batch.center[1] = (cellY + 0.5) * cullSize;
                            batch.center[2] = (cellZ + 0.5) * cullSize;
                        }
                    }

                    batch.add(mesh);
                }
            }

            if (batch.cull)
            {
                //  The middle of a cube is 0.866 of its size from its corners.
                var reach = cullSize * 0.866 + mesh.getRadius();

                if (reach > batch.radius)
                {
                    batch.radius = reach;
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
     * @param {boolean} [spot=false] - Is one of the lights a spot light?
     *
     * @return {object} The program, and the arrays which hold its lights.
     */
    getProgram: function (lightCount, spot)
    {
        var id = (spot) ? lightCount + 's' : lightCount;
        var entry = this.programs[id];

        if (!entry)
        {
            entry = {
                id: id,
                lights: lightCount,
                program: this.renderer.createProgram(VertexShader, '#define LIGHT_COUNT ' + lightCount + '\n' + ((spot) ? '#define SPOT_LIGHTS\n' : '') + FragmentShader),
                lightPosition: new Float32Array(Math.max(1, lightCount) * 4),
                lightColor: new Float32Array(Math.max(1, lightCount) * 3),
                lightSpot: (spot) ? new Float32Array(Math.max(1, lightCount) * 4) : null
            };

            this.programs[id] = entry;
        }

        return entry;
    },

    /**
     * Gets the shader program which draws the lights from tiles, creating it if needed.
     *
     * @method Phaser.GameObjects.World3D#getTiledProgram
     * @private
     * @since 4.3.0
     *
     * @param {number} texels - The number of texels which hold the lights of a tile, four to each.
     * @param {boolean} [spot=false] - Is one of the lights a spot light?
     *
     * @return {object} The program.
     */
    getTiledProgram: function (texels, spot)
    {
        var id = 't' + texels + ((spot) ? 's' : '');
        var entry = this.programs[id];

        if (!entry)
        {
            entry = {
                id: id,
                lights: 0,
                tiled: true,
                program: this.renderer.createProgram(VertexShader, '#define LIGHT_COUNT 0\n#define TILED_LIGHTS\n#define TILE_TEXELS ' + texels + '\n' + ((spot) ? '#define SPOT_LIGHTS\n' : '') + FragmentShader),
                lightPosition: null,
                lightColor: null,
                lightSpot: null
            };

            this.programs[id] = entry;
        }

        return entry;
    },

    /**
     * Chooses the lights in view, writes them to a texture, and writes which
     * of them reach each tile of the screen, at each depth, to another.
     *
     * @method Phaser.GameObjects.World3D#updateTiledLights
     * @private
     * @since 4.3.0
     *
     * @return {object} The program which draws them.
     */
    updateTiledLights: function ()
    {
        var gl = this.renderer.gl;
        var camera = this.camera;
        var lights = this.lights;
        var chosen = this._lights;
        var texels = this._tileTexels;
        var cap = texels * 4;
        var light;
        var i;
        var x;
        var y;
        var z;
        var dx;
        var dy;
        var dz;
        var tile;

        var right = camera.right;
        var up = camera.up;
        var forward = camera.forward;
        var near = camera.near;
        var far = camera.far;

        var ortho = (camera.orthographicHeight > 0);
        var slopeY = (ortho) ? camera.orthographicHeight * 0.5 : Math.tan(camera.fov * Math.PI / 360);
        var slopeX = slopeY * this.width / this.height;

        chosen.length = 0;

        for (i = 0; i < lights.length; i++)
        {
            light = lights[i];

            if (light.visible && light.intensity > 0 && light.radius > 0)
            {
                if (light.follow || light.spot)
                {
                    light.update();
                }

                dx = light.x - camera.x;
                dy = light.y - camera.y;
                dz = light.z - camera.z;

                var radius = light.radius;
                var viewX = dx * right.x + dy * right.y + dz * right.z;
                var viewY = dx * up.x + dy * up.y + dz * up.z;
                var viewZ = dx * forward.x + dy * forward.y + dz * forward.z;

                //  Leave out a light which reaches nothing the camera sees. It lights no pixel.
                if (viewZ + radius < near || viewZ - radius > far ||
                    !GetTileSpan(viewX, viewZ, radius, slopeX, ortho, TILES_X, light._tiles, 0) ||
                    !GetTileSpan(viewY, viewZ, radius, slopeY, ortho, TILES_Y, light._tiles, 2))
                {
                    //  It comes back at full strength.
                    light._fade = -1;

                    continue;
                }

                //  How far the camera is from the edge of the light.
                light.sortDepth = Math.sqrt(dx * dx + dy * dy + dz * dz) - radius;

                chosen.push(light);
            }
        }

        var seen = chosen.length;

        if (seen === 0 && this._tilesEmpty)
        {
            //  No lights, and the tiles say so already.
            this.lightsDrawn = 0;
            this.lightsDropped = 0;

            return this.getTiledProgram(texels, this._tileSpot);
        }

        //  The order only matters when a tile fills up, which it can't with this few.
        if (seen > cap)
        {
            chosen.sort(SortByNearest);
        }

        var data = this._lightData;
        var tiles = this._tileData;
        var counts = this._tileCounts;
        var tileCount = TILES_X * TILES_Y * TILES_Z;

        for (i = 0; i < tileCount; i++)
        {
            counts[i] = 0;
        }

        //  The slices get deeper with distance: this many to each doubling of it.
        var sliceScale = TILES_Z / (Math.log(Math.max(far, 2)) / Math.LN2);

        //  Positions and brightness are stored as parts of the furthest and the brightest,
        //  rounded up to a power of two, so that they don't all shift a little as one light moves.
        var reach = 1;
        var brightest = 0.0625;

        for (i = 0; i < seen; i++)
        {
            light = chosen[i];

            reach = Math.max(reach, Math.abs(light.x - camera.x), Math.abs(light.y - camera.y), Math.abs(light.z - camera.z), light.radius);
            brightest = Math.max(brightest, light.intensity);
        }

        reach = Math.pow(2, Math.ceil(Math.log(reach) / Math.LN2));
        brightest = Math.pow(2, Math.ceil(Math.log(brightest) / Math.LN2));

        //  A light fades in and out over a quarter of a second.
        var fadeStep = Math.min(this._delta / 250, 1);

        //  Point lights take the rows of the texture from the first up, and spot lights
        //  from the last down, so the shader knows which is which from the row.
        var pointRow = 1;
        var spotRow = 255;
        var drawn = 0;
        var dropped = 0;

        for (i = 0; i < seen; i++)
        {
            light = chosen[i];

            var span = light._tiles;
            var x0 = span[0];
            var x1 = span[1];
            var y0 = span[2];
            var y1 = span[3];
            var z0 = GetSlice(light.sortDepth, sliceScale);
            var z1 = GetSlice(light.sortDepth + light.radius * 2, sliceScale);

            //  Is there room for it in every tile it reaches? The nearest lights come first.
            var fits = (drawn < 255);

            for (z = z0; fits && z <= z1; z++)
            {
                for (y = y0; fits && y <= y1; y++)
                {
                    tile = (z * TILES_Y + y) * TILES_X + x0;

                    for (x = x0; x <= x1; x++)
                    {
                        if (counts[tile++] >= cap)
                        {
                            fits = false;

                            break;
                        }
                    }
                }
            }

            //  A light which is left out of one tile would end at the edge of it,
            //  so it fades out of them all, and back in when there is room.
            var fade = light._fade;

            if (fade < 0)
            {
                //  It has just come into view.
                fade = (fits) ? 1 : 0;
            }
            else
            {
                fade = (fits) ? Math.min(fade + fadeStep, 1) : Math.max(fade - fadeStep, 0);
            }

            light._fade = fade;

            if (!fits)
            {
                dropped++;
            }

            if (fade === 0 || drawn === 255)
            {
                continue;
            }

            drawn++;

            var row = (light.spot) ? spotRow-- : pointRow++;
            var offset = (row - 1) * LIGHT_TEXELS * 4;

            Pack16(data, offset, (light.x - camera.x) / reach * 0.5 + 0.5);
            Pack16(data, offset + 2, (light.y - camera.y) / reach * 0.5 + 0.5);
            Pack16(data, offset + 4, (light.z - camera.z) / reach * 0.5 + 0.5);
            Pack16(data, offset + 6, light.radius / reach);

            //  The color, at its brightest, and how bright it is, as a square root to keep the dim ones exact.
            var r = (light.color >> 16) & 0xff;
            var g = (light.color >> 8) & 0xff;
            var b = light.color & 0xff;
            var peak = Math.max(r, g, b, 1);

            data[offset + 8] = Math.round(r / peak * 255);
            data[offset + 9] = Math.round(g / peak * 255);
            data[offset + 10] = Math.round(b / peak * 255);
            data[offset + 11] = Math.round(Math.sqrt(Math.min(peak / 255 * light.intensity * fade / brightest, 1)) * 255);

            if (light.spot)
            {
                //  The cosine of the angle from the middle of the cone to its edge,
                //  and to where it starts to fade.
                var half = light.cone * 0.5;
                var outer = Math.cos(half);
                var inner = Math.cos(half * (1 - Math.max(0, Math.min(1, light.softness))));

                Pack16(data, offset + 12, light._directionX * 0.5 + 0.5);
                Pack16(data, offset + 14, light._directionY * 0.5 + 0.5);
                Pack16(data, offset + 16, light._directionZ * 0.5 + 0.5);
                Pack16(data, offset + 18, outer * 0.5 + 0.5);
                Pack16(data, offset + 20, (inner - outer) * 0.5);
            }

            //  Add it to each tile it reaches which has room.
            for (z = z0; z <= z1; z++)
            {
                for (y = y0; y <= y1; y++)
                {
                    tile = (z * TILES_Y + y) * TILES_X + x0;

                    for (x = x0; x <= x1; x++)
                    {
                        var count = counts[tile];

                        if (count < cap)
                        {
                            tiles[tile * cap + count] = row;

                            counts[tile] = count + 1;
                        }

                        tile++;
                    }
                }
            }
        }

        //  A 0 ends the list of a tile which isn't full.
        for (i = 0; i < tileCount; i++)
        {
            if (counts[i] < cap)
            {
                tiles[i * cap + counts[i]] = 0;
            }
        }

        this.lightsDrawn = drawn;
        this.lightsDropped = dropped;

        this._tilesEmpty = (drawn === 0);

        this._lightTexture.update(data, LIGHT_TEXELS, 256, false, gl.CLAMP_TO_EDGE, gl.CLAMP_TO_EDGE, gl.NEAREST, gl.NEAREST, gl.RGBA);
        this._tileTexture.update(tiles, TILES_X * texels, TILES_Y * TILES_Z, false, gl.CLAMP_TO_EDGE, gl.CLAMP_TO_EDGE, gl.NEAREST, gl.NEAREST, gl.RGBA);

        this._lightRange[0] = reach;
        this._lightRange[1] = brightest;
        this._lightRange[2] = spotRow + 0.5;

        this._cluster[0] = sliceScale;
        this._cluster[1] = TILES_Z - 1;
        this._cluster[2] = TILES_Y;

        //  Once a spot light has been drawn, keep to the program which draws them,
        //  as changing program can cost a frame the first time.
        if (spotRow < 255)
        {
            this._tileSpot = true;
        }

        return this.getTiledProgram(texels, this._tileSpot);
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
        if (this.tiledLights && this._lightTexture)
        {
            return this.updateTiledLights();
        }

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
                if (light.follow || light.spot)
                {
                    light.update();
                }

                var dx = light.x - camera.x;
                var dy = light.y - camera.y;
                var dz = light.z - camera.z;

                //  How far the camera is from the edge of the light.
                light.sortDepth = Math.sqrt(dx * dx + dy * dy + dz * dz) - light.radius;

                chosen.push(light);
            }
        }

        this.lightsDropped = 0;

        if (chosen.length > this.maxLights)
        {
            chosen.sort(SortByNearest);

            this.lightsDropped = chosen.length - this.maxLights;

            chosen.length = this.maxLights;
        }

        this.lightsDrawn = chosen.length;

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

        var spot = false;

        for (i = 0; i < chosen.length; i++)
        {
            if (chosen[i].spot)
            {
                spot = true;
            }
        }

        var entry = this.getProgram(count, spot);
        var position = entry.lightPosition;
        var color = entry.lightColor;
        var cone = entry.lightSpot;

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

            if (cone)
            {
                if (light && light.spot)
                {
                    //  The cosine of the angle from the middle of the cone to its edge,
                    //  and to where it starts to fade.
                    var half = light.cone * 0.5;
                    var outer = Math.cos(half);
                    var inner = Math.cos(half * (1 - Math.max(0, Math.min(1, light.softness))));
                    var scale = 1 / Math.max(inner - outer, 0.001);

                    cone[i * 4] = light._directionX * scale;
                    cone[i * 4 + 1] = light._directionY * scale;
                    cone[i * 4 + 2] = light._directionZ * scale;
                    cone[i * 4 + 3] = outer * scale;
                }
                else
                {
                    //  A point light, which has no cone.
                    cone[i * 4] = 0;
                    cone[i * 4 + 1] = 0;
                    cone[i * 4 + 2] = 0;
                    cone[i * 4 + 3] = -1;
                }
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
        var emitters = this.emitters;
        var controls = this.controls;
        var i;

        //  What follows a mesh goes where the Scene moved it to in this frame.

        for (i = 0; i < emitters.length; i++)
        {
            emitters[i].lateUpdate();
        }

        for (i = 0; i < controls.length; i++)
        {
            if (controls[i].lateUpdate)
            {
                controls[i].lateUpdate();
            }
        }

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

        program.setUniform('uCameraPosition', this._cameraPosition);
        program.setUniform('uMainSampler', 0);
        program.setUniform('uEnvSampler', 1);
        program.setUniform('uShadowSampler', 2);
        program.setUniform('uNormalSampler', 3);
        program.setUniform('uGlowPass', 0);

        var textures = this._textures;

        if (entry.tiled)
        {
            //  The tiles are of the texture of the world. The shadow map and the glow
            //  are other sizes, but neither is lit.
            this._tile[0] = TILES_X / drawingContext.width;
            this._tile[1] = TILES_Y / drawingContext.height;
            this._tile[2] = 1 / (TILES_X * this._tileTexels);
            this._tile[3] = 1 / (TILES_Y * TILES_Z);

            program.setUniform('uLightSampler', 4);
            program.setUniform('uTileSampler', 5);
            program.setUniform('uTile', this._tile);
            program.setUniform('uLightRange', this._lightRange);
            program.setUniform('uCluster', this._cluster);

            textures[4] = this._lightTexture;
            textures[5] = this._tileTexture;
        }
        else
        {
            textures.length = 4;
        }
        var shadowContext = this.shadowContext;
        var culling = (this.cullSize > 0);

        textures[1] = renderer.whiteTexture;
        textures[2] = renderer.whiteTexture;
        textures[3] = renderer.whiteTexture;

        this.culledBatches = 0;

        if (culling)
        {
            //  The six sides of what the camera sees, each as a plane which faces inwards.
            var view = camera.matrix.val;
            var planes = this._planes;

            for (i = 0; i < 6; i++)
            {
                var axis = i >> 1;
                var side = (i & 1) ? -1 : 1;

                var planeX = view[3] + side * view[axis];
                var planeY = view[7] + side * view[4 + axis];
                var planeZ = view[11] + side * view[8 + axis];
                var planeW = view[15] + side * view[12 + axis];
                var planeLength = Math.sqrt(planeX * planeX + planeY * planeY + planeZ * planeZ) || 1;

                planes[i * 4] = planeX / planeLength;
                planes[i * 4 + 1] = planeY / planeLength;
                planes[i * 4 + 2] = planeZ / planeLength;
                planes[i * 4 + 3] = planeW / planeLength;
            }
        }

        this._shadow[0] = 0;

        //  The shadow map is drawn first, as the world is then drawn with it.
        if (shadowContext && this.shadowSize > 0 && this.lightIntensity > 0)
        {
            this.drawShadows(entry);

            textures[2] = shadowContext.texture;
        }

        //  What meshes which reflect show: the environment, or else the sky.
        var sky = this.sky;
        var environment = this.environment;
        var envFrame = this._envFrame;
        var envRepeat = this._envRepeat;

        envFrame[2] = 0;

        if (environment)
        {
            envFrame[0] = environment.u0;
            envFrame[1] = environment.v0;
            envFrame[2] = environment.u1 - environment.u0;
            envFrame[3] = environment.v1 - environment.v0;

            envRepeat[0] = 1;
            envRepeat[1] = 1;
            envRepeat[2] = 0;
            envRepeat[3] = 0;

            textures[1] = environment.source.glTexture;
        }
        else if (sky)
        {
            envFrame[0] = sky._u;
            envFrame[1] = sky._v;
            envFrame[2] = sky._uw;
            envFrame[3] = sky._vh;

            //  The reflection turns and scrolls as the sky does.
            envRepeat[0] = sky._repeatX;
            envRepeat[1] = sky._repeatY;
            envRepeat[2] = sky._scrollX + sky._rotationY / (Math.PI * 2) * sky._repeatX;
            envRepeat[3] = sky._scrollY;

            textures[1] = sky._source.glTexture;
        }

        var alpha = this.backgroundAlpha;
        var clearColor = drawingContext.state.colorClearValue;

        SetColor(clearColor, 0, this.backgroundColor, alpha);

        clearColor[3] = alpha;

        drawingContext.beginDraw();

        glWrapper.updateColorClearValue(drawingContext.state, true);
        glWrapper.updateDepthTest({ depthTest: true });
        glWrapper.updateBlendEnabled({ blend: { enabled: false } });

        gl.depthMask(true);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        program.setUniform('uViewProjection', camera.matrix.val);
        program.setUniform('uAmbientColor', this._ambient);
        program.setUniform('uSunDirection', this._sunDirection);
        program.setUniform('uSunColor', this._sunColor);
        program.setUniform('uFogColor', this._fogColor);
        program.setUniform('uEnvFrame', envFrame);
        program.setUniform('uEnvRepeat', envRepeat);
        program.setUniform('uShadow', this._shadow);
        program.setUniform('uShadowMatrix', this._shadowMatrix);
        program.setUniform('uShadowOffset', this._shadowOffset);
        program.setUniform('uShadowPass', 0);

        //  The sky, behind everything. An orthographic camera sees along one direction only, so it has none.
        if (sky && sky._visible && camera.orthographicHeight <= 0)
        {
            this.drawSky(entry);
        }

        program.setUniform('uFogRange', this._fogRange);

        if (entry.lights > 0)
        {
            program.setUniform('uLightPosition[0]', entry.lightPosition);
            program.setUniform('uLightColor[0]', entry.lightColor);

            if (entry.lightSpot)
            {
                program.setUniform('uLightSpot[0]', entry.lightSpot);
            }
        }

        var batchList = this.batchList;
        var sorted = this._sorted;
        var decals = this._decals;
        var glowing = false;
        var batch;
        var meshes;
        var j;

        decals.length = 0;

        //  The solid meshes, in any order: the depth buffer sorts them out.

        program.setUniform('uAlphaTest', 0.5);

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

                continue;
            }

            batch.culled = (culling && batch.cull && !this.isSphereVisible(batch.center, batch.radius));

            if (batch.culled)
            {
                //  The camera can't see any of it.
                this.culledBatches++;

                continue;
            }

            if (batch.glow)
            {
                glowing = true;
            }

            if (batch.decal)
            {
                decals.push(batch);
            }
            else if (batch.transparent)
            {
                var forward = camera.forward;

                for (j = 0; j < meshes.length; j++)
                {
                    var mesh = meshes[j];

                    if (mesh._visible)
                    {
                        if (mesh.parent)
                        {
                            var matrix = mesh.getWorldMatrix();

                            mesh.sortDepth = (matrix[3] - camera.x) * forward.x + (matrix[7] - camera.y) * forward.y + (matrix[11] - camera.z) * forward.z;
                        }
                        else
                        {
                            mesh.sortDepth = (mesh._x - camera.x) * forward.x + (mesh._y - camera.y) * forward.y + (mesh._z - camera.z) * forward.z;
                        }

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

        //  The decals, on top of the solid meshes they lie on. They are tested
        //  against the depth buffer, as if a little nearer than they are, and
        //  don't write to it.

        if (decals.length > 0)
        {
            program.setUniform('uAlphaTest', 0.004);

            gl.depthMask(false);
            gl.enable(gl.POLYGON_OFFSET_FILL);
            gl.polygonOffset(-2, -6);

            for (i = 0; i < decals.length; i++)
            {
                batch = decals[i];

                batch.upload();

                glWrapper.updateBlend({ blend: renderer.blendModes[batch.blendMode] });

                this.drawBatch(batch, entry, batch.meshes.length);
            }

            gl.disable(gl.POLYGON_OFFSET_FILL);
            gl.depthMask(true);

            decals.length = 0;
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

        if (emitters.length > 0)
        {
            this.drawParticles(false);
        }

        if (this.glowContext && this.glowStrength > 0)
        {
            for (i = 0; i < emitters.length && !glowing; i++)
            {
                var emitter = emitters[i];

                glowing = (emitter.glow > 0 && emitter.visible && emitter.count > 0 && emitter.isAlive());
            }

            if (glowing)
            {
                this.drawGlow(entry);
            }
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
     *
     * @param {boolean} glow - Draw only the emitters which glow, and only their glow?
     */
    drawParticles: function (glow)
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

            if (emitter.visible && emitter.count > 0 && emitter.isAlive() && (!glow || emitter.glow > 0))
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
        program.setUniform('uGlowPass', (glow) ? 1 : 0);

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

        //  The normal map of its texture, if it has one.
        var normalSource = batch.normalSource;
        var strength = (normalSource && normalSource.glTexture) ? this.normalStrength : 0;

        program.setUniform('uNormalMap', strength);

        program.bind();

        batch.getVAO(program, entry.id).bind();

        this._textures[0] = batch.source.glTexture;
        this._textures[3] = (strength > 0) ? normalSource.glTexture : renderer.whiteTexture;

        renderer.glTextureUnits.bindUnits(this._textures);

        gl.drawElementsInstanced(gl.TRIANGLES, batch.geometry.indexCount, gl.UNSIGNED_SHORT, 0, count);

        this.drawCalls++;
    },

    /**
     * Draws the sky: a sphere around the camera, which nothing is tested against.
     *
     * @method Phaser.GameObjects.World3D#drawSky
     * @private
     * @since 4.3.0
     *
     * @param {object} entry - The shader program, from `getProgram`.
     */
    drawSky: function (entry)
    {
        var renderer = this.renderer;
        var gl = renderer.gl;
        var glWrapper = renderer.glWrapper;
        var program = entry.program;
        var camera = this.camera;
        var sky = this.sky;
        var batch = this.skyBatch;

        if (!batch)
        {
            batch = new Batch3D(this, 'sky', sky);

            batch.add(sky);

            this.skyBatch = batch;
        }

        //  As it isn't tested against the depth buffer, any size between the near and far planes will do.
        var size = camera.near + camera.far;

        sky._x = camera.x;
        sky._y = camera.y;
        sky._z = camera.z;

        sky._width = size;
        sky._height = size;

        //  It is turned inside out, which puts the texture on the inside, the right way round.
        sky._depth = -size;

        batch.source = sky._source;

        batch.write(sky);
        batch.upload();

        glWrapper.updateDepthTest({ depthTest: false });

        gl.depthMask(false);

        program.setUniform('uFogRange', this._noFog);
        program.setUniform('uAlphaTest', 0);

        this.drawBatch(batch, entry, 1);

        glWrapper.updateDepthTest({ depthTest: true });

        gl.depthMask(true);
    },

    /**
     * Draws the shadow map: the depth of every mesh which casts a shadow, as
     * the directional light sees it, and works out the matrix which takes a
     * position in the world to its place in the map.
     *
     * @method Phaser.GameObjects.World3D#drawShadows
     * @private
     * @since 4.3.0
     *
     * @param {object} entry - The shader program, from `getProgram`.
     */
    drawShadows: function (entry)
    {
        var renderer = this.renderer;
        var gl = renderer.gl;
        var glWrapper = renderer.glWrapper;
        var program = entry.program;
        var context = this.shadowContext;
        var camera = this.camera;
        var size = this.shadowSize;
        var resolution = context.width;
        var texel = size / resolution;

        //  The map is twice as deep as it is wide, to take in what stands above its edges.
        var depth = size * 2;

        //  The axes of the light: the way it shines, then across and up the map.
        var fx = -this._sunDirection[0];
        var fy = -this._sunDirection[1];
        var fz = -this._sunDirection[2];

        var ux = 0;
        var uy = (Math.abs(fy) > 0.99) ? 0 : 1;
        var uz = 1 - uy;

        var rx = fy * uz - fz * uy;
        var ry = fz * ux - fx * uz;
        var rz = fx * uy - fy * ux;

        var length = Math.sqrt(rx * rx + ry * ry + rz * rz);

        rx /= length;
        ry /= length;
        rz /= length;

        ux = ry * fz - rz * fy;
        uy = rz * fx - rx * fz;
        uz = rx * fy - ry * fx;

        //  The middle of the map.
        var target = this.shadowTarget;
        var x;
        var y;
        var z;

        if (target)
        {
            x = target.x;
            y = target.y;
            z = target.z;
        }
        else
        {
            var forward = camera.forward;
            var reach = size * 0.35;

            x = camera.x + forward.x * reach;
            y = camera.y + forward.y * reach;
            z = camera.z + forward.z * reach;
        }

        //  It moves across the map a whole texel at a time, or the edges of the shadows would shimmer as it moved.
        var right = Math.round((rx * x + ry * y + rz * z) / texel) * texel;
        var up = Math.round((ux * x + uy * y + uz * z) / texel) * texel;
        var along = fx * x + fy * y + fz * z;

        var matrix = this._shadowMatrix;

        matrix[0] = rx / size;
        matrix[1] = ux / size;
        matrix[2] = fx / depth;
        matrix[4] = ry / size;
        matrix[5] = uy / size;
        matrix[6] = fy / depth;
        matrix[8] = rz / size;
        matrix[9] = uz / size;
        matrix[10] = fz / depth;
        matrix[12] = 0.5 - right / size;
        matrix[13] = 0.5 - up / size;
        matrix[14] = 0.5 - along / depth;
        matrix[15] = 1;

        //  The same, from -1 to 1, to draw the map with.
        var clip = this._shadowClip;

        for (var i = 0; i < 15; i++)
        {
            clip[i] = matrix[i] * 2;
        }

        clip[12] -= 1;
        clip[13] -= 1;
        clip[14] -= 1;
        clip[15] = 1;

        this._shadow[0] = this.shadowStrength;
        this._shadow[1] = resolution;
        this._shadow[2] = this.shadowBias * texel / depth;

        this._shadowOffset = this.shadowBias * texel * 1.5;

        context.beginDraw();

        glWrapper.updateColorClearValue(context.state, true);
        glWrapper.updateDepthTest({ depthTest: true });
        glWrapper.updateBlendEnabled({ blend: { enabled: false } });

        gl.depthMask(true);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        program.setUniform('uViewProjection', clip);
        program.setUniform('uShadowPass', 1);
        program.setUniform('uAlphaTest', 0.5);

        var batchList = this.batchList;

        //  A sphere which holds all of the part of the world the map covers.
        var mapRadius = size * 1.23;

        for (i = 0; i < batchList.length; i++)
        {
            var batch = batchList[i];
            var count = batch.meshes.length;

            if (count > 0 && batch.castShadow && !batch.transparent && !batch.decal)
            {
                if (batch.cull)
                {
                    //  Leave out a cell of the culling grid which is too far away to reach the map.
                    var dx = batch.center[0] - x;
                    var dy = batch.center[1] - y;
                    var dz = batch.center[2] - z;
                    var range = batch.radius + mapRadius;

                    if (dx * dx + dy * dy + dz * dz > range * range)
                    {
                        continue;
                    }
                }

                batch.upload();

                this.drawBatch(batch, entry, count);
            }
        }
    },

    /**
     * Tests a sphere against what the camera sees.
     *
     * @method Phaser.GameObjects.World3D#isSphereVisible
     * @private
     * @since 4.3.0
     *
     * @param {number[]} center - The middle of the sphere, as `x, y, z` values.
     * @param {number} radius - The radius of the sphere.
     *
     * @return {boolean} `false` if all of the sphere is out of sight.
     */
    isSphereVisible: function (center, radius)
    {
        var planes = this._planes;

        for (var i = 0; i < 24; i += 4)
        {
            if (planes[i] * center[0] + planes[i + 1] * center[1] + planes[i + 2] * center[2] + planes[i + 3] < -radius)
            {
                return false;
            }
        }

        return true;
    },

    /**
     * Draws the glow of the meshes and particles which have one to a small
     * texture, blurs it, and adds it to the world.
     *
     * @method Phaser.GameObjects.World3D#drawGlow
     * @private
     * @since 4.3.0
     *
     * @param {object} entry - The shader program, from `getProgram`.
     */
    drawGlow: function (entry)
    {
        var renderer = this.renderer;
        var gl = renderer.gl;
        var glWrapper = renderer.glWrapper;
        var program = entry.program;
        var context = this.glowContext;
        var blur = this.glowBlurContext;
        var batchList = this.batchList;
        var blurProgram = this.glowProgram;
        var batch;
        var count;
        var i;

        if (!blurProgram)
        {
            blurProgram = renderer.createProgram(GlowVertexShader, GlowFragmentShader);

            this.glowProgram = blurProgram;
        }

        if (blurProgram.compiling)
        {
            blurProgram.checkParallelCompile();

            if (blurProgram.compiling)
            {
                return;
            }
        }

        context.beginDraw();

        glWrapper.updateColorClearValue(context.state, true);
        glWrapper.updateDepthTest({ depthTest: true });
        glWrapper.updateBlendEnabled({ blend: { enabled: false } });

        gl.depthMask(true);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        //  What stands in front of a glow hides it. So first draw the solid
        //  meshes which don't glow, as their depth and nothing more.

        var mask = this._colorMask;

        mask[0] = mask[1] = mask[2] = mask[3] = false;

        glWrapper.updateColorWritemask({ colorWritemask: mask });

        program.setUniform('uShadowPass', 1);
        program.setUniform('uAlphaTest', 0.5);

        for (i = 0; i < batchList.length; i++)
        {
            batch = batchList[i];
            count = batch.meshes.length;

            if (count > 0 && !batch.culled && !batch.transparent && !batch.decal && !batch.glow)
            {
                this.drawBatch(batch, entry, count);
            }
        }

        mask[0] = mask[1] = mask[2] = mask[3] = true;

        glWrapper.updateColorWritemask({ colorWritemask: mask });

        program.setUniform('uShadowPass', 0);
        program.setUniform('uGlowPass', 1);

        //  Then the solid meshes which glow.

        for (i = 0; i < batchList.length; i++)
        {
            batch = batchList[i];
            count = batch.meshes.length;

            if (count > 0 && batch.glow && !batch.culled && !batch.transparent && !batch.decal)
            {
                this.drawBatch(batch, entry, count);
            }
        }

        //  Then the transparent ones, in any order.

        program.setUniform('uAlphaTest', 0.004);

        gl.depthMask(false);

        for (i = 0; i < batchList.length; i++)
        {
            batch = batchList[i];
            count = batch.meshes.length;

            if (count > 0 && batch.glow && !batch.culled && (batch.transparent || batch.decal))
            {
                //  The transparent pass left its sorted meshes at the start of the buffer. Send them all again.
                var buffer = batch.layout.buffer;
                var view = buffer.viewU32;

                buffer.bind();

                gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Uint8Array(view.buffer, view.byteOffset, count * INSTANCE_BYTES));

                glWrapper.updateBlend({ blend: renderer.blendModes[batch.blendMode] });

                this.drawBatch(batch, entry, count);
            }
        }

        program.setUniform('uGlowPass', 0);

        if (this.emitters.length > 0)
        {
            this.drawParticles(true);
        }

        gl.depthMask(true);

        //  Blur it, across and then down, twice over, the second time further.

        var quad = this.getGeometry('quad');

        quad.createBuffers(renderer);

        if (!this.glowVAO)
        {
            this.glowVAO = renderer.createVAO(blurProgram, quad.indexBuffer, [ quad.vertexBufferLayout ]);
        }

        glWrapper.updateDepthTest({ depthTest: false });
        glWrapper.updateCullFace({ cullFace: false });
        glWrapper.updateBlendEnabled({ blend: { enabled: false } });

        var direction = this._glowDirection;
        var textures = this._glowTextures;

        blurProgram.setUniform('uMainSampler', 0);
        blurProgram.setUniform('uStrength', 1);

        for (var pass = 0; pass <= 4; pass++)
        {
            var across = (pass % 2 === 0);
            var source = (across) ? context : blur;
            var target = (across) ? blur : context;

            //  The first blur is never coarser than the texture, or a thin glow breaks up into lines.
            var step = (pass < 2) ? Math.min(this.glowSize, 1) : Math.min(this.glowSize * 2, 4);

            direction[0] = (across) ? step / context.width : 0;
            direction[1] = (across) ? 0 : step / context.height;

            if (pass === 4)
            {
                //  The last pass adds the glow to the world.
                target = this.drawingContext;

                direction[0] = 0;

                blurProgram.setUniform('uStrength', this.glowStrength);
            }

            //  This sets the blend mode of the context, so set ours after it.
            target.beginDraw();

            if (pass === 4)
            {
                glWrapper.updateBlend({ blend: renderer.blendModes[BlendModes.ADD] });
            }
            else
            {
                glWrapper.updateBlendEnabled({ blend: { enabled: false } });
            }

            blurProgram.setUniform('uDirection', direction);

            blurProgram.bind();

            this.glowVAO.bind();

            textures[0] = source.texture;

            renderer.glTextureUnits.bindUnits(textures);

            gl.drawElements(gl.TRIANGLES, quad.indexCount, gl.UNSIGNED_SHORT, 0);

            this.drawCalls++;
        }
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

        this.clearSky();
        this.clearShadows();
        this.clearGlow();

        this.clearTiledLights();

        if (this.glowProgram)
        {
            this.renderer.deleteProgram(this.glowProgram);
        }

        if (this.glowVAO)
        {
            //  Make sure the Vertex Array Object isn't still bound.
            this.renderer.glWrapper.updateVAO({ vao: null });

            var index = this.renderer.glVAOWrappers.indexOf(this.glowVAO);

            //  The renderer has no method to delete one, so take it off its list here.
            if (index !== -1)
            {
                this.renderer.glVAOWrappers.splice(index, 1);
            }

            this.glowVAO.destroy();
        }

        this.glowProgram = null;
        this.glowVAO = null;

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

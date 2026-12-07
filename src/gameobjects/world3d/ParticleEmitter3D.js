/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var BlendModes = require('../../renderer/BlendModes');
var Class = require('../../utils/Class');
var GetValue = require('../../utils/object/GetValue');
var Vector3 = require('../../math/Vector3');
var WebGLVertexBufferLayoutWrapper = require('../../renderer/webgl/wrappers/WebGLVertexBufferLayoutWrapper');

//  The number of floats a particle takes in the instance buffer: where it was
//  born and when, its velocity and how long it lives, its frame, then its
//  rotation, spin, scale and the shape of its frame.
var PARTICLE_SIZE = 16;

//  The time of an emitter is kept below this many seconds, so that it stays exact as a 32-bit float.
var TIME_LIMIT = 1800;

//  Reads a range, such as `{ min: 1, max: 2 }`, a single number, or two values under other names.
var GetRange = function (config, key, a, b, defaultA, defaultB)
{
    var value = GetValue(config, key, null);
    var out = {};

    if (typeof value === 'number')
    {
        out[a] = value;
        out[b] = value;
    }
    else
    {
        out[a] = GetValue(value, a, defaultA);
        out[b] = GetValue(value, b, defaultB);
    }

    return out;
};

var Between = function (range)
{
    return range.min + (range.max - range.min) * Math.random();
};

//  Writes a color, multiplied by its alpha, as the shader wants it.
var SetColor = function (out, color, alpha)
{
    out[0] = ((color >> 16) & 0xff) / 255 * alpha;
    out[1] = ((color >> 8) & 0xff) / 255 * alpha;
    out[2] = (color & 0xff) / 255 * alpha;
    out[3] = alpha;
};

/**
 * @classdesc
 * A Particle Emitter 3D throws out particles in a World3D: sparks, smoke,
 * fire, rain, blood, the trail of a rocket. Each particle is a small flat
 * sprite which faces the camera.
 *
 * Create one with `World3D.addParticles`:
 *
 * ```javascript
 * const sparks = world.addParticles(0, 1, 0, 'flares', {
 *     frame: 'yellow',
 *     lifespan: { min: 400, max: 900 },
 *     speed: { min: 2, max: 5 },
 *     direction: { x: 0, y: 1, z: 0 },
 *     spread: 30,
 *     gravityY: -9,
 *     size: { start: 0.3, end: 0 },
 *     blendMode: 'ADD'
 * });
 * ```
 *
 * It emits `quantity` particles every `frequency` ms, while `emitting` is
 * `true`. Set `emitting` to `false` in the config, and call `explode`, to
 * throw out a burst when you want one.
 *
 * It is built to be fast. A particle is written to the GPU once, when it is
 * born, and JavaScript never touches it again: the vertex shader works out
 * where it is from when it was born, how fast it was going, and the gravity.
 * So thousands of live particles cost no more script time than none, and
 * every particle of an emitter is drawn in one draw call.
 *
 * That has a price. A particle can't bounce, or be stopped by a wall, and
 * there is no callback when one dies. The `size`, `alpha`, `tint` and
 * `gravity` of an emitter belong to all its particles, so changing one
 * changes those in flight too.
 *
 * An emitter holds up to `maxParticles` particles, which is set when it is
 * made, and is the size of its buffer on the GPU. When it is full, the
 * oldest particle is replaced.
 *
 * Particles aren't lit, are faded by the fog, and are drawn after everything
 * else in the world. Those of one emitter aren't sorted, which doesn't show
 * with the `ADD` blend mode, and rarely shows with small or faint ones.
 *
 * @class ParticleEmitter3D
 * @memberof Phaser.GameObjects
 * @constructor
 * @since 4.3.0
 *
 * @param {Phaser.GameObjects.World3D} world - The World3D this emitter belongs to.
 * @param {number} x - The x position of the emitter.
 * @param {number} y - The y position of the emitter.
 * @param {number} z - The z position of the emitter.
 * @param {(string|Phaser.Textures.Texture)} texture - The key of the texture of the particles, or the Texture.
 * @param {Phaser.Types.GameObjects.World3D.ParticleEmitter3DConfig} [config] - The configuration of this emitter.
 */
var ParticleEmitter3D = new Class({

    initialize:

    function ParticleEmitter3D (world, x, y, z, texture, config)
    {
        /**
         * The World3D this emitter belongs to.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#world
         * @type {Phaser.GameObjects.World3D}
         * @since 4.3.0
         */
        this.world = world;

        /**
         * The x position of this emitter, which is where its particles are born.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#x
         * @type {number}
         * @since 4.3.0
         */
        this.x = x;

        /**
         * The y position of this emitter.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#y
         * @type {number}
         * @since 4.3.0
         */
        this.y = y;

        /**
         * The z position of this emitter.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#z
         * @type {number}
         * @since 4.3.0
         */
        this.z = z;

        /**
         * A name for this emitter. Phaser doesn't use it.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#name
         * @type {string}
         * @since 4.3.0
         */
        this.name = GetValue(config, 'name', '');

        /**
         * Are the particles of this emitter drawn?
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#visible
         * @type {boolean}
         * @default true
         * @since 4.3.0
         */
        this.visible = GetValue(config, 'visible', true);

        /**
         * Does time pass for this emitter? If not, its particles hang where they are, and no more are born.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#active
         * @type {boolean}
         * @default true
         * @since 4.3.0
         */
        this.active = GetValue(config, 'active', true);

        /**
         * Is this emitter emitting particles by itself, `quantity` of them every `frequency` ms?
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#emitting
         * @type {boolean}
         * @default true
         * @since 4.3.0
         */
        this.emitting = GetValue(config, 'emitting', true);

        /**
         * How long there is between each emission, in ms. At 0, it emits every frame.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#frequency
         * @type {number}
         * @default 50
         * @since 4.3.0
         */
        this.frequency = GetValue(config, 'frequency', 50);

        /**
         * How many particles are born in each emission.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#quantity
         * @type {number}
         * @default 1
         * @since 4.3.0
         */
        this.quantity = GetValue(config, 'quantity', 1);

        /**
         * The most particles this emitter holds, which is the size of its
         * buffer on the GPU. It is set when the emitter is made.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#maxParticles
         * @type {number}
         * @default 500
         * @readonly
         * @since 4.3.0
         */
        this.maxParticles = Math.max(1, Math.floor(GetValue(config, 'maxParticles', 500)));

        /**
         * How long a particle lives, in ms, as a `min` and a `max`. Each particle gets a random value between them.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#lifespan
         * @type {Phaser.Types.GameObjects.World3D.ParticleRange3D}
         * @since 4.3.0
         */
        this.lifespan = GetRange(config, 'lifespan', 'min', 'max', 1000, 1000);

        /**
         * How fast a particle is thrown out, in units a second, as a `min` and a `max`.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#speed
         * @type {Phaser.Types.GameObjects.World3D.ParticleRange3D}
         * @since 4.3.0
         */
        this.speed = GetRange(config, 'speed', 'min', 'max', 1, 1);

        /**
         * The direction the particles are thrown in. It needn't have a length of 1.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#direction
         * @type {Phaser.Math.Vector3}
         * @since 4.3.0
         */
        this.direction = new Vector3(0, 1, 0);

        var direction = GetValue(config, 'direction', null);

        if (direction)
        {
            this.direction.set(direction.x || 0, direction.y || 0, direction.z || 0);
        }

        /**
         * How far from the `direction` a particle can be thrown, in degrees.
         * At 0 they all go the same way. At 180, the default, they go every way.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#spread
         * @type {number}
         * @default 180
         * @since 4.3.0
         */
        this.spread = GetValue(config, 'spread', 180);

        /**
         * The size of the box around the emitter which particles are born in. The default is a point.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#zone
         * @type {Phaser.Math.Vector3}
         * @since 4.3.0
         */
        this.zone = new Vector3();

        var zone = GetValue(config, 'zone', null);

        if (zone)
        {
            this.zone.set(zone.x || 0, zone.y || 0, zone.z || 0);
        }

        /**
         * The gravity which pulls on every particle of this emitter, in units
         * a second, each second. A `y` of -9.8 is that of the Earth, if a unit is a meter.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#gravity
         * @type {Phaser.Math.Vector3}
         * @since 4.3.0
         */
        this.gravity = new Vector3(GetValue(config, 'gravityX', 0), GetValue(config, 'gravityY', 0), GetValue(config, 'gravityZ', 0));

        /**
         * The height of a particle, in the units of the world, when it is born and when it dies.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#size
         * @type {Phaser.Types.GameObjects.World3D.ParticleEase3D}
         * @since 4.3.0
         */
        this.size = GetRange(config, 'size', 'start', 'end', 0.25, 0.25);

        /**
         * What the size of each particle is multiplied by, as a `min` and a `max`, so they aren't all the same.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#scale
         * @type {Phaser.Types.GameObjects.World3D.ParticleRange3D}
         * @since 4.3.0
         */
        this.scale = GetRange(config, 'scale', 'min', 'max', 1, 1);

        /**
         * The alpha of a particle when it is born and when it dies.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#alpha
         * @type {Phaser.Types.GameObjects.World3D.ParticleEase3D}
         * @since 4.3.0
         */
        this.alpha = GetRange(config, 'alpha', 'start', 'end', 1, 0);

        /**
         * The tint of a particle when it is born and when it dies.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#tint
         * @type {Phaser.Types.GameObjects.World3D.ParticleEase3D}
         * @since 4.3.0
         */
        this.tint = GetRange(config, 'tint', 'start', 'end', 0xffffff, 0xffffff);

        /**
         * The angle a particle is born turned to, in radians, as a `min` and a `max`.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#rotation
         * @type {Phaser.Types.GameObjects.World3D.ParticleRange3D}
         * @since 4.3.0
         */
        this.rotation = GetRange(config, 'rotation', 'min', 'max', 0, 0);

        /**
         * How fast a particle spins, in radians a second, as a `min` and a `max`.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#spin
         * @type {Phaser.Types.GameObjects.World3D.ParticleRange3D}
         * @since 4.3.0
         */
        this.spin = GetRange(config, 'spin', 'min', 'max', 0, 0);

        /**
         * The blend mode the particles are drawn with.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#blendMode
         * @type {Phaser.BlendModes}
         * @default Phaser.BlendModes.NORMAL
         * @since 4.3.0
         */
        this.blendMode = BlendModes.NORMAL;

        this.setBlendMode(GetValue(config, 'blendMode', BlendModes.NORMAL));

        /**
         * The texture of the particles.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#texture
         * @type {Phaser.Textures.Texture}
         * @since 4.3.0
         */
        this.texture = null;

        /**
         * The frames of the texture the particles show. Each particle gets one of them, at random.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#frames
         * @type {Phaser.Textures.Frame[]}
         * @since 4.3.0
         */
        this.frames = [];

        /**
         * The time of this emitter, in seconds. It only passes while the emitter is active.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#time
         * @type {number}
         * @readonly
         * @since 4.3.0
         */
        this.time = 1;

        /**
         * The time at which the last of the particles dies. If it has passed, there is nothing to draw.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#aliveUntil
         * @type {number}
         * @readonly
         * @since 4.3.0
         */
        this.aliveUntil = 0;

        /**
         * The number of particles in the buffer, alive or dead. It never goes above `maxParticles`.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#count
         * @type {number}
         * @readonly
         * @since 4.3.0
         */
        this.count = 0;

        /**
         * The particles, as they are sent to the GPU.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#data
         * @type {Float32Array}
         * @private
         * @since 4.3.0
         */
        this.data = new Float32Array(this.maxParticles * PARTICLE_SIZE);

        //  The instance buffer and the Vertex Array Object, which are made when the emitter is first drawn.
        this.layout = null;
        this.vao = null;

        //  How far the camera is from this emitter, for sorting.
        this.sortDepth = 0;

        /**
         * The mesh this emitter follows, if any. See `startFollow`.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#follow
         * @type {?Phaser.GameObjects.Mesh3D}
         * @readonly
         * @default null
         * @since 4.3.0
         */
        this.follow = null;

        /**
         * Where this emitter is, in the space of the mesh it follows, along the x axis.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#followX
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.followX = 0;

        /**
         * Where this emitter is, in the space of the mesh it follows, along the y axis.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#followY
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.followY = 0;

        /**
         * Where this emitter is, in the space of the mesh it follows, along the z axis.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#followZ
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.followZ = 0;

        /**
         * How much the particles of this emitter glow, when its world has a glow. See `World3D.setGlow`.
         *
         * @name Phaser.GameObjects.ParticleEmitter3D#glow
         * @type {number}
         * @default 0
         * @since 4.3.0
         */
        this.glow = GetValue(config, 'glow', 0);

        //  The next particle to write, the particles which have changed, and the time since the last emission.
        this._next = 0;
        this._dirtyStart = Infinity;
        this._dirtyEnd = -1;
        this._counter = 0;

        //  The time which has passed, but hasn't been used yet, while it follows a mesh.
        this._delta = 0;

        this._colorStart = [ 1, 1, 1, 1 ];
        this._colorEnd = [ 1, 1, 1, 1 ];
        this._size = [ 0, 0 ];
        this._gravity = [ 0, 0, 0 ];
        this._textures = [ null ];

        this.setTexture(texture, GetValue(config, 'frame', null));
    },

    /**
     * Makes this emitter follow a mesh: it is moved to the mesh each frame, and
     * its particles are born along the way the mesh went, so a fast rocket
     * leaves a trail with no gaps.
     *
     * The offset is in the space of the mesh, so it turns and scales with it,
     * as a child of the mesh would: an offset of 0, 0, 2 is 2 units behind the mesh.
     * The directions the particles are born in don't turn with the mesh.
     *
     * The emitter stops following if the mesh is destroyed.
     *
     * @method Phaser.GameObjects.ParticleEmitter3D#startFollow
     * @since 4.3.0
     *
     * @param {Phaser.GameObjects.Mesh3D} mesh - The mesh to follow.
     * @param {number} [offsetX=0] - Where the emitter is, in the space of the mesh, along the x axis.
     * @param {number} [offsetY=0] - Where the emitter is, in the space of the mesh, along the y axis.
     * @param {number} [offsetZ=0] - Where the emitter is, in the space of the mesh, along the z axis.
     *
     * @return {this} This emitter.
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

        if (mesh && mesh.world)
        {
            mesh.getWorldPoint(offsetX, offsetY, offsetZ, this);
        }

        return this;
    },

    /**
     * Stops this emitter from following a mesh. It stays where it is.
     *
     * @method Phaser.GameObjects.ParticleEmitter3D#stopFollow
     * @since 4.3.0
     *
     * @return {this} This emitter.
     */
    stopFollow: function ()
    {
        this.follow = null;

        return this;
    },

    /**
     * Sets how much the particles of this emitter glow, when its world has a glow. See `World3D.setGlow`.
     *
     * @method Phaser.GameObjects.ParticleEmitter3D#setGlow
     * @since 4.3.0
     *
     * @param {number} [amount=1] - How much they glow, from 0, for not at all, to 1.
     *
     * @return {this} This emitter.
     */
    setGlow: function (amount)
    {
        if (amount === undefined) { amount = 1; }

        this.glow = amount;

        return this;
    },

    /**
     * Sets the position of this emitter. Particles which have been born stay on their way.
     *
     * @method Phaser.GameObjects.ParticleEmitter3D#setPosition
     * @since 4.3.0
     *
     * @param {number} x - The x position.
     * @param {number} y - The y position.
     * @param {number} z - The z position.
     *
     * @return {this} This emitter.
     */
    setPosition: function (x, y, z)
    {
        this.x = x;
        this.y = y;
        this.z = z;

        return this;
    },

    /**
     * Sets the texture of the particles, and the frames of it they show.
     *
     * Every frame must be from the same image of the texture, as those of an atlas with one image are.
     *
     * @method Phaser.GameObjects.ParticleEmitter3D#setTexture
     * @since 4.3.0
     *
     * @param {(string|Phaser.Textures.Texture)} key - The key of the texture, or the Texture.
     * @param {(string|number|Array.<(string|number)>)} [frame] - The name or index of the frame, or an array of them, from which each particle gets one at random.
     *
     * @return {this} This emitter.
     */
    setTexture: function (key, frame)
    {
        var texture = this.world.scene.sys.textures.get(key);

        this.texture = texture;
        this.frames.length = 0;

        if (!Array.isArray(frame))
        {
            frame = [ frame ];
        }

        for (var i = 0; i < frame.length; i++)
        {
            this.frames.push(texture.get(frame[i]));
        }

        return this;
    },

    /**
     * Sets the blend mode the particles are drawn with. `ADD` suits fire, sparks and anything which glows.
     *
     * @method Phaser.GameObjects.ParticleEmitter3D#setBlendMode
     * @since 4.3.0
     *
     * @param {(string|Phaser.BlendModes|number)} value - The blend mode, or its name.
     *
     * @return {this} This emitter.
     */
    setBlendMode: function (value)
    {
        if (typeof value === 'string')
        {
            value = BlendModes[value.toUpperCase()];
        }

        this.blendMode = (value === undefined) ? BlendModes.NORMAL : value;

        return this;
    },

    /**
     * Sets if the particles of this emitter are drawn.
     *
     * @method Phaser.GameObjects.ParticleEmitter3D#setVisible
     * @since 4.3.0
     *
     * @param {boolean} value - Are they drawn?
     *
     * @return {this} This emitter.
     */
    setVisible: function (value)
    {
        this.visible = value;

        return this;
    },

    /**
     * Starts this emitter emitting particles by itself.
     *
     * @method Phaser.GameObjects.ParticleEmitter3D#start
     * @since 4.3.0
     *
     * @return {this} This emitter.
     */
    start: function ()
    {
        this.emitting = true;
        this._counter = 0;

        return this;
    },

    /**
     * Stops this emitter emitting particles by itself. Those which have been born live on.
     *
     * @method Phaser.GameObjects.ParticleEmitter3D#stop
     * @since 4.3.0
     *
     * @return {this} This emitter.
     */
    stop: function ()
    {
        this.emitting = false;

        return this;
    },

    /**
     * Throws out a burst of particles at once, and stops this emitter emitting by itself.
     *
     * @method Phaser.GameObjects.ParticleEmitter3D#explode
     * @since 4.3.0
     *
     * @param {number} [count] - The number of particles. The default is the `quantity` of this emitter.
     * @param {number} [x] - The x position to emit from. The default is that of this emitter, which doesn't move.
     * @param {number} [y] - The y position to emit from.
     * @param {number} [z] - The z position to emit from.
     *
     * @return {this} This emitter.
     */
    explode: function (count, x, y, z)
    {
        this.emitting = false;

        return this.emitParticle(count, x, y, z);
    },

    /**
     * Emits particles now, whether this emitter is emitting by itself or not.
     *
     * @method Phaser.GameObjects.ParticleEmitter3D#emitParticle
     * @since 4.3.0
     *
     * @param {number} [count] - The number of particles. The default is the `quantity` of this emitter.
     * @param {number} [x] - The x position to emit from. The default is that of this emitter, which doesn't move.
     * @param {number} [y] - The y position to emit from.
     * @param {number} [z] - The z position to emit from.
     * @param {number} [age=0] - How long ago the particles were born, in seconds. The emitter uses this to spread out those it emits between frames.
     *
     * @return {this} This emitter.
     */
    emitParticle: function (count, x, y, z, age)
    {
        if (count === undefined) { count = this.quantity; }
        if (x === undefined) { x = this.x; }
        if (y === undefined) { y = this.y; }
        if (z === undefined) { z = this.z; }
        if (age === undefined) { age = 0; }

        var frames = this.frames;
        var max = this.maxParticles;

        count = Math.min(count, max);

        if (count <= 0 || frames.length === 0)
        {
            return this;
        }

        var data = this.data;
        var zone = this.zone;
        var birth = this.time - age;

        //  The direction, and two more at right angles to it, to throw the particles around it.
        var direction = this.direction;
        var length = Math.sqrt(direction.x * direction.x + direction.y * direction.y + direction.z * direction.z) || 1;
        var dx = direction.x / length;
        var dy = direction.y / length;
        var dz = direction.z / length;

        //  The cross product of the direction with whichever axis it is furthest from.
        var ux = (Math.abs(dy) < 0.99) ? dz : 0;
        var uy = (Math.abs(dy) < 0.99) ? 0 : -dz;
        var uz = (Math.abs(dy) < 0.99) ? -dx : dy;

        length = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1;

        ux /= length;
        uy /= length;
        uz /= length;

        var vx = dy * uz - dz * uy;
        var vy = dz * ux - dx * uz;
        var vz = dx * uy - dy * ux;

        var cosSpread = Math.cos(Math.min(Math.max(this.spread, 0), 180) * Math.PI / 180);

        for (var i = 0; i < count; i++)
        {
            var index = this._next;
            var offset = index * PARTICLE_SIZE;

            var cosAngle = 1 - Math.random() * (1 - cosSpread);
            var sinAngle = Math.sqrt(Math.max(0, 1 - cosAngle * cosAngle));
            var around = Math.random() * Math.PI * 2;
            var cosAround = Math.cos(around) * sinAngle;
            var sinAround = Math.sin(around) * sinAngle;

            var speed = Between(this.speed);
            var life = Math.max(Between(this.lifespan), 1) / 1000;
            var frame = frames[(frames.length === 1) ? 0 : Math.floor(Math.random() * frames.length)];

            data[offset] = x + (Math.random() - 0.5) * zone.x;
            data[offset + 1] = y + (Math.random() - 0.5) * zone.y;
            data[offset + 2] = z + (Math.random() - 0.5) * zone.z;
            data[offset + 3] = birth;

            data[offset + 4] = (dx * cosAngle + ux * cosAround + vx * sinAround) * speed;
            data[offset + 5] = (dy * cosAngle + uy * cosAround + vy * sinAround) * speed;
            data[offset + 6] = (dz * cosAngle + uz * cosAround + vz * sinAround) * speed;
            data[offset + 7] = life;

            data[offset + 8] = frame.u0;
            data[offset + 9] = frame.v0;
            data[offset + 10] = frame.u1 - frame.u0;
            data[offset + 11] = frame.v1 - frame.v0;

            data[offset + 12] = Between(this.rotation);
            data[offset + 13] = Between(this.spin);
            data[offset + 14] = Between(this.scale);
            data[offset + 15] = frame.cutWidth / (frame.cutHeight || 1);

            if (index < this._dirtyStart) { this._dirtyStart = index; }
            if (index > this._dirtyEnd) { this._dirtyEnd = index; }

            if (birth + life > this.aliveUntil)
            {
                this.aliveUntil = birth + life;
            }

            this._next = (index + 1) % max;

            if (this.count < max)
            {
                this.count++;
            }
        }

        return this;
    },

    /**
     * Kills every particle of this emitter at once.
     *
     * @method Phaser.GameObjects.ParticleEmitter3D#killAll
     * @since 4.3.0
     *
     * @return {this} This emitter.
     */
    killAll: function ()
    {
        this.data.fill(0);

        this.count = 0;
        this.aliveUntil = 0;

        this._next = 0;
        this._dirtyStart = 0;
        this._dirtyEnd = this.maxParticles - 1;

        return this;
    },

    /**
     * Are any particles of this emitter alive?
     *
     * @method Phaser.GameObjects.ParticleEmitter3D#isAlive
     * @since 4.3.0
     *
     * @return {boolean} `true` if any are alive.
     */
    isAlive: function ()
    {
        return (this.time < this.aliveUntil);
    },

    /**
     * Updates this emitter. The world calls this each frame.
     *
     * An emitter which follows a mesh waits until the world is about to be
     * drawn, so its particles are born where the mesh has moved to in this frame.
     *
     * @method Phaser.GameObjects.ParticleEmitter3D#update
     * @since 4.3.0
     *
     * @param {number} delta - The time since the last frame, in ms.
     */
    update: function (delta)
    {
        if (this.follow)
        {
            this._delta += delta;
        }
        else
        {
            this.step(delta);
        }
    },

    /**
     * Updates this emitter with the time it has been waiting to use. The world calls this before it draws.
     *
     * @method Phaser.GameObjects.ParticleEmitter3D#lateUpdate
     * @private
     * @since 4.3.0
     */
    lateUpdate: function ()
    {
        var delta = this._delta;

        if (delta > 0)
        {
            this._delta = 0;

            this.step(delta);
        }
    },

    /**
     * Moves time on for this emitter, and emits the particles which are due.
     *
     * @method Phaser.GameObjects.ParticleEmitter3D#step
     * @private
     * @since 4.3.0
     *
     * @param {number} delta - The time which has passed, in ms.
     */
    step: function (delta)
    {
        if (!this.active)
        {
            return;
        }

        this.time += delta / 1000;

        if (this.time > TIME_LIMIT)
        {
            this.rebase();
        }

        //  Where it was, and how far it has come since, if it follows a mesh.
        var x = this.x;
        var y = this.y;
        var z = this.z;
        var mesh = this.follow;

        if (mesh)
        {
            if (mesh.world)
            {
                mesh.getWorldPoint(this.followX, this.followY, this.followZ, this);
            }
            else
            {
                //  The mesh has been destroyed.
                this.follow = null;
            }
        }

        x -= this.x;
        y -= this.y;
        z -= this.z;

        if (!this.emitting || this.frequency < 0)
        {
            return;
        }

        var frequency = this.frequency;

        if (frequency === 0)
        {
            this.emitParticle();

            return;
        }

        this._counter += delta;

        //  After a long gap, such as a hidden tab, emit no more than would still be alive.
        if (this._counter > this.lifespan.max + frequency)
        {
            this._counter = this.lifespan.max + frequency;
        }

        while (this._counter >= frequency)
        {
            this._counter -= frequency;

            //  Each emission is born when it was due, not all at the end of the
            //  frame, and where the emitter was then.
            var back = (delta > 0) ? Math.min(1, this._counter / delta) : 0;

            this.emitParticle(this.quantity, this.x + x * back, this.y + y * back, this.z + z * back, this._counter / 1000);
        }
    },

    /**
     * Moves the time of this emitter, and of its particles, back towards 0,
     * so that it stays exact however long the emitter runs.
     *
     * @method Phaser.GameObjects.ParticleEmitter3D#rebase
     * @private
     * @since 4.3.0
     */
    rebase: function ()
    {
        var data = this.data;
        var shift = this.time - 1;

        for (var i = 0; i < this.count; i++)
        {
            //  One which died long ago stays dead.
            data[i * PARTICLE_SIZE + 3] = Math.max(data[i * PARTICLE_SIZE + 3] - shift, -TIME_LIMIT);
        }

        this.time = 1;
        this.aliveUntil = Math.max(this.aliveUntil - shift, 0);

        if (this.count > 0)
        {
            this._dirtyStart = 0;
            this._dirtyEnd = this.count - 1;
        }
    },

    /**
     * Sends the particles which have changed to the GPU, and draws this emitter.
     *
     * @method Phaser.GameObjects.ParticleEmitter3D#draw
     * @private
     * @since 4.3.0
     *
     * @param {Phaser.Renderer.WebGL.Wrappers.WebGLProgramWrapper} program - The shader program of the particles.
     */
    draw: function (program)
    {
        var world = this.world;
        var renderer = world.renderer;
        var gl = renderer.gl;
        var geometry = world.getGeometry('quad');
        var data = this.data;

        if (!this.layout)
        {
            geometry.createBuffers(renderer);

            this.layout = new WebGLVertexBufferLayoutWrapper(
                renderer,
                {
                    usage: gl.DYNAMIC_DRAW,
                    count: this.maxParticles,
                    instanceDivisor: 1,
                    layout: [
                        { name: 'inStart', size: 4, type: gl.FLOAT, normalized: false },
                        { name: 'inVelocity', size: 4, type: gl.FLOAT, normalized: false },
                        { name: 'inFrame', size: 4, type: gl.FLOAT, normalized: false },
                        { name: 'inSpin', size: 4, type: gl.FLOAT, normalized: false }
                    ]
                },
                renderer.createVertexBuffer(data.buffer, gl.DYNAMIC_DRAW)
            );

            this.vao = renderer.createVAO(program, geometry.indexBuffer, [ geometry.vertexBufferLayout, this.layout ]);

            //  Creating the buffer sent everything.
            this._dirtyEnd = -1;
        }

        var start = this._dirtyStart;
        var end = this._dirtyEnd;

        if (end >= start)
        {
            this.layout.buffer.bind();

            gl.bufferSubData(gl.ARRAY_BUFFER, start * PARTICLE_SIZE * 4, data.subarray(start * PARTICLE_SIZE, (end + 1) * PARTICLE_SIZE));
        }

        this._dirtyStart = Infinity;
        this._dirtyEnd = -1;

        var size = this.size;
        var alpha = this.alpha;
        var tint = this.tint;
        var gravity = this.gravity;

        this._size[0] = size.start;
        this._size[1] = size.end;

        this._gravity[0] = gravity.x;
        this._gravity[1] = gravity.y;
        this._gravity[2] = gravity.z;

        SetColor(this._colorStart, tint.start, alpha.start);
        SetColor(this._colorEnd, tint.end, alpha.end);

        program.setUniform('uTime', this.time);
        program.setUniform('uGlow', this.glow);
        program.setUniform('uSize', this._size);
        program.setUniform('uGravity', this._gravity);
        program.setUniform('uColorStart', this._colorStart);
        program.setUniform('uColorEnd', this._colorEnd);

        renderer.glWrapper.updateBlend({ blend: renderer.blendModes[this.blendMode] });

        program.bind();

        this.vao.bind();

        this._textures[0] = this.frames[0].source.glTexture;

        renderer.glTextureUnits.bindUnits(this._textures);

        gl.drawElementsInstanced(gl.TRIANGLES, geometry.indexCount, gl.UNSIGNED_SHORT, 0, this.count);
    },

    /**
     * Destroys this emitter, its particles and its buffer, and removes it from its world.
     *
     * @method Phaser.GameObjects.ParticleEmitter3D#destroy
     * @since 4.3.0
     */
    destroy: function ()
    {
        var world = this.world;

        if (!world)
        {
            return;
        }

        var index = world.emitters.indexOf(this);

        if (index !== -1)
        {
            world.emitters.splice(index, 1);
        }

        if (this.layout)
        {
            var renderer = world.renderer;

            //  Make sure the Vertex Array Object isn't still bound.
            renderer.glWrapper.updateVAO({ vao: null });

            index = renderer.glVAOWrappers.indexOf(this.vao);

            //  The renderer has no method to delete one, so take it off its list here,
            //  or it would be created again when a lost WebGL context is restored.
            if (index !== -1)
            {
                renderer.glVAOWrappers.splice(index, 1);
            }

            this.vao.destroy();

            renderer.deleteBuffer(this.layout.buffer);
        }

        this.vao = null;
        this.layout = null;
        this.data = null;
        this.follow = null;
        this.frames = null;
        this.texture = null;
        this.world = null;
    }

});

module.exports = ParticleEmitter3D;

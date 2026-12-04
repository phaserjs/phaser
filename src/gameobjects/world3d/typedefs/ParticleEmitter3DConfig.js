/**
 * A value which is random for each particle, between a `min` and a `max`.
 *
 * @typedef {object} Phaser.Types.GameObjects.World3D.ParticleRange3D
 * @since 4.3.0
 *
 * @property {number} min - The least it can be.
 * @property {number} max - The most it can be.
 */

/**
 * A value which changes over the life of a particle, from `start` to `end`.
 *
 * @typedef {object} Phaser.Types.GameObjects.World3D.ParticleEase3D
 * @since 4.3.0
 *
 * @property {number} start - The value when the particle is born.
 * @property {number} end - The value when the particle dies.
 */

/**
 * The configuration of a Particle Emitter 3D.
 *
 * @typedef {object} Phaser.Types.GameObjects.World3D.ParticleEmitter3DConfig
 * @since 4.3.0
 *
 * @property {(string|number|Array.<(string|number)>)} [frame] - The frame of the texture the particles show, or an array of frames, from which each particle gets one at random.
 * @property {number} [maxParticles=500] - The most particles the emitter holds, which is the size of its buffer on the GPU. When it is full, the oldest is replaced.
 * @property {boolean} [emitting=true] - Does the emitter emit particles by itself? Set it to `false` to only emit them with `explode` or `emitParticle`.
 * @property {number} [frequency=50] - How long there is between each emission, in ms. At 0, it emits every frame.
 * @property {number} [quantity=1] - How many particles are born in each emission.
 * @property {(number|Phaser.Types.GameObjects.World3D.ParticleRange3D)} [lifespan=1000] - How long a particle lives, in ms.
 * @property {(number|Phaser.Types.GameObjects.World3D.ParticleRange3D)} [speed=1] - How fast a particle is thrown out, in units a second.
 * @property {Phaser.Types.Math.Vector3Like} [direction] - The direction the particles are thrown in. The default is up.
 * @property {number} [spread=180] - How far from the direction a particle can be thrown, in degrees. At 180 they go every way.
 * @property {Phaser.Types.Math.Vector3Like} [zone] - The size of the box around the emitter which particles are born in. The default is a point.
 * @property {number} [gravityX=0] - The gravity along the x axis, in units a second, each second.
 * @property {number} [gravityY=0] - The gravity along the y axis. A negative value pulls the particles down.
 * @property {number} [gravityZ=0] - The gravity along the z axis.
 * @property {(number|Phaser.Types.GameObjects.World3D.ParticleEase3D)} [size=0.25] - The height of a particle, in the units of the world, when it is born and when it dies.
 * @property {(number|Phaser.Types.GameObjects.World3D.ParticleRange3D)} [scale=1] - What the size of each particle is multiplied by, so they aren't all the same.
 * @property {(number|Phaser.Types.GameObjects.World3D.ParticleEase3D)} [alpha] - The alpha of a particle when it is born and when it dies. The default is from 1 to 0.
 * @property {(number|Phaser.Types.GameObjects.World3D.ParticleEase3D)} [tint=0xffffff] - The tint of a particle when it is born and when it dies.
 * @property {(number|Phaser.Types.GameObjects.World3D.ParticleRange3D)} [rotation=0] - The angle a particle is born turned to, in radians.
 * @property {(number|Phaser.Types.GameObjects.World3D.ParticleRange3D)} [spin=0] - How fast a particle spins, in radians a second.
 * @property {(string|Phaser.BlendModes|number)} [blendMode] - The blend mode the particles are drawn with. The default is `NORMAL`.
 * @property {number} [glow=0] - How much the particles glow, from 0 to 1, when the world has a glow. See `World3D.setGlow`.
 * @property {boolean} [visible=true] - Are the particles drawn?
 * @property {boolean} [active=true] - Does time pass for the emitter?
 * @property {string} [name] - A name for the emitter.
 */

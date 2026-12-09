/**
 * @typedef {object} Phaser.Types.Physics.Matter.MatterWorldConfig
 * @since 3.0.0
 *
 * @property {(Phaser.Types.Math.Vector2Like|false)} [gravity] - Sets the gravity of the World, with {@link Phaser.Physics.Matter.World#setGravity}. An object can also have a `scale`, the gravity scale factor, which is 0.001 if not given. `false` turns gravity off, as `disableGravity` does.
 * @property {(object|boolean)} [setBounds] - Should the world have bounds enabled by default?
 * @property {number} [setBounds.x=0] - The x coordinate of the world bounds.
 * @property {number} [setBounds.y=0] - The y coordinate of the world bounds.
 * @property {number} [setBounds.width] - The width of the world bounds.
 * @property {number} [setBounds.height] - The height of the world bounds.
 * @property {number} [setBounds.thickness=64] - The thickness of the walls of the world bounds.
 * @property {boolean} [setBounds.left=true] - Should the left-side world bounds wall be created?
 * @property {boolean} [setBounds.right=true] - Should the right-side world bounds wall be created?
 * @property {boolean} [setBounds.top=true] - Should the top world bounds wall be created?
 * @property {boolean} [setBounds.bottom=true] - Should the bottom world bounds wall be created?
 * @property {number} [positionIterations=6] - The number of position iterations to perform each update. The higher the value, the higher quality the simulation will be at the expense of performance.
 * @property {number} [velocityIterations=4] - The number of velocity iterations to perform each update. The higher the value, the higher quality the simulation will be at the expense of performance.
 * @property {number} [constraintIterations=2] - The number of constraint iterations to perform each update. The higher the value, the higher quality the simulation will be at the expense of performance.
 * @property {boolean} [enableSleeping=false] - A flag that specifies whether the engine should allow sleeping via the `Matter.Sleeping` module. Sleeping can improve stability and performance, but often at the expense of accuracy.
 * @property {number} [timing.timestamp=0] - A `Number` that specifies the current simulation-time in milliseconds starting from `0`. It is incremented on every `Engine.update` by the given `delta` argument.
 * @property {number} [timing.timeScale=1] - A `Number` that specifies the global scaling factor of time for all bodies. A value of `0` freezes the simulation. A value of `0.1` gives a slow-motion effect. A value of `1.2` gives a speed-up effect.
 * @property {boolean} [enabled=true] - Toggles if the world is enabled or not.
 * @property {number} [correction=1] - No longer used. Matter applies its own time correction to each body, when the delta changes between updates.
 * @property {function} [getDelta] - No longer used, as `World.update` uses the Matter Runner to step the Engine. To change the timestep, set `runner.fps` instead.
 * @property {boolean} [autoUpdate=true] - Automatically call Engine.update every time the game steps.
 * @property {number} [restingThresh=2] - Sets the Resolver resting threshold property. This is the speed, in pixels per step at 60 fps, below which a collision is treated as a resting contact rather than an impact. Resting contacts are solved more stably, so stacked bodies settle, but they don't bounce, so the higher this is, the sooner bodies with `restitution` stop bouncing. The default changed from 4 to 2 in Phaser 4.3, to match Matter. Set it to 4 to restore the previous behaviour.
 * @property {number} [restingThreshTangent=2.449] - Sets the Resolver resting threshold tangent property. This is the sliding speed, in pixels per step at 60 fps, below which the friction of a contact is solved as a resting contact. The default changed from 6 to the square root of 6, about 2.449, in Phaser 4.3, to match Matter. Set it to 6 to restore the previous behaviour.
 * @property {number} [positionDampen=0.9] - Sets the Resolver position dampen property.
 * @property {number} [positionWarming=0.8] - Sets the Resolver position warming property.
 * @property {number} [frictionNormalMultiplier=5] - Sets the Resolver friction normal multiplier property.
 * @property {(boolean|Phaser.Types.Physics.Matter.MatterDebugConfig)} [debug=false] - Controls the Matter Debug Rendering options. If a boolean it will use the default values, otherwise, specify a Debug Config object.
 * @property {Phaser.Types.Physics.Matter.MatterRunnerConfig} [runner] - Sets the Matter Runner options.
 */

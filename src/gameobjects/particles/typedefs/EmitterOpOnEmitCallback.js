/**
 * The returned value sets what the property will be at the START of the particle's life, on emit.
 * 
 * @callback Phaser.Types.GameObjects.Particles.EmitterOpOnEmitCallback
 * @since 3.0.0
 *
 * @param {Phaser.GameObjects.Particles.Particle} [particle] - The particle.
 * @param {string} [key] - The name of the property.
 * @param {number} [value] - Not used. The callback is only sent the particle and the name of the property, and the `quantity` callback is sent neither.
 *
 * @return {number} The new value of the property.
 */

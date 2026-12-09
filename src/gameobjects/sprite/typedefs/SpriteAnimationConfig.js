/**
 * The `anims` object of a Sprite config. The keys of the `PlayAnimationConfig` which it has are
 * used, and those it doesn't have are taken from the animation, as they are by `Sprite.play`.
 *
 * @typedef {object} Phaser.Types.GameObjects.Sprite.SpriteAnimationConfig
 * @extends Phaser.Types.Animations.PlayAnimationConfig
 * @since 4.3.0
 *
 * @property {boolean} [play=false] - Play the animation as soon as the Sprite is made? If `false`, the animation is only loaded, ready to play later, unless `delayedPlay` is set.
 * @property {number} [delayedPlay=0] - The number of milliseconds to wait before playing the animation. It is ignored if `play` is `true`.
 */

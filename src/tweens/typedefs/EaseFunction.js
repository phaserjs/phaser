/**
 * An ease function, which a tween uses to change the rate at which a property moves from its start value to its end value.
 * The functions in `Phaser.Math.Easing` are ease functions, and you can use your own.
 *
 * @callback Phaser.Types.Tweens.EaseFunction
 * @since 4.3.0
 *
 * @param {number} v - The progress of the tween, from 0 to 1.
 * @param {...any} params - Any values given in the `easeParams` of the tween.
 *
 * @return {number} The eased value. It's usually from 0 to 1, but can go past either of them, such as with a Back or Elastic ease.
 */

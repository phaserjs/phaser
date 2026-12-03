/**
 * An interpolation function, which a tween uses when the `value` of a property is an array of numbers.
 * The functions in `Phaser.Math.Interpolation` are interpolation functions, and you can use your own.
 *
 * @callback Phaser.Types.Tweens.InterpolationFunction
 * @since 4.3.0
 *
 * @param {number[]} v - The array of values to interpolate between.
 * @param {number} k - The eased progress of the tween, from 0 to 1.
 *
 * @return {number} The interpolated value.
 */

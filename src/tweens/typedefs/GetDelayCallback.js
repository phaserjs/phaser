/**
 * A function which returns the delay, in milliseconds, before a property of a target starts to tween.
 * It's called for each property of each target. The function returned by `TweenManager.stagger` is one.
 *
 * @callback Phaser.Types.Tweens.GetDelayCallback
 * @since 4.3.0
 *
 * @param {any} target - The tween target.
 * @param {string} key - The target property.
 * @param {number} value - The current value of the target property.
 * @param {number} targetIndex - The index of the target within the Tween.
 * @param {number} totalTargets - The total number of targets in this Tween.
 * @param {Phaser.Tweens.Tween} tween - The Tween that invoked this callback.
 *
 * @return {number} - The delay, in milliseconds.
 */

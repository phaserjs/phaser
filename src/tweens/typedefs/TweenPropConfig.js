/**
 * @typedef {object} Phaser.Types.Tweens.TweenPropConfig
 * @since 3.18.0
 *
 * @property {(number|number[]|string|Phaser.Types.Tweens.GetEndCallback|Phaser.Types.Tweens.TweenPropConfig)} [value] - What the property will be at the END of the Tween.
 * @property {Phaser.Types.Tweens.GetActiveCallback} [getActive] - What the property will be set to immediately when this tween becomes active.
 * @property {Phaser.Types.Tweens.GetEndCallback} [getEnd] - What the property will be at the END of the Tween.
 * @property {Phaser.Types.Tweens.GetStartCallback} [getStart] - What the property will be at the START of the Tween.
 * @property {(number|number[]|string|Phaser.Types.Tweens.GetEndCallback)} [from] - What the property will be at the START of the Tween. Only used with `to`.
 * @property {(number|number[]|string|Phaser.Types.Tweens.GetEndCallback)} [to] - What the property will be at the END of the Tween. Only used if `from` or `start` is given too. To give only the end value, use `value`.
 * @property {(number|number[]|string|Phaser.Types.Tweens.GetEndCallback)} [start] - What the property will be set to immediately when this tween becomes active. Only used with `to`. If `from` isn't given, the Tween runs from this value to `to`.
 * @property {(string|Phaser.Types.Tweens.EaseFunction|function)} [ease] - The ease this property uses. Either the name of an ease, such as 'Sine.easeInOut' or 'sine.inout', or an ease function.
 * @property {any[]} [easeParams] - Optional easing parameters for this property, passed to the ease function after the progress of the tween.
 * @property {(number|Phaser.Types.Tweens.GetDelayCallback|function)} [delay] - Time in milliseconds before tween will start, or a function which returns it for each target.
 * @property {number} [duration] - Duration of the tween in milliseconds.
 * @property {boolean} [yoyo] - Determines whether the tween should return back to its start value after hold has expired.
 * @property {number} [hold] - Time in milliseconds the tween will pause before repeating or returning to its starting value if yoyo is set to true.
 * @property {number} [repeat] - Number of times to repeat the tween. The tween will always run once regardless, so a repeat value of '1' will play the tween twice.
 * @property {number} [repeatDelay] - Time in milliseconds before the repeat will start.
 * @property {boolean} [flipX] - Should toggleFlipX be called when yoyo or repeat happens?
 * @property {boolean} [flipY] - Should toggleFlipY be called when yoyo or repeat happens?
 * @property {(string|Phaser.Types.Tweens.InterpolationFunction|function)} [interpolation] - The interpolation function to use if the `value` given is an array of numbers. Either 'linear', 'bezier', 'catmull' or 'catmullrom', or an interpolation function.
 */

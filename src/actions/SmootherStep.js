/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var MathSmootherStep = require('../math/SmootherStep');

/**
 * Takes an array of Game Objects and sets the given property of each one to a value from the
 * smootherstep function, `Phaser.Math.SmootherStep`, based on its position in the array.
 *
 * The values are between 0 and 1, not between `min` and `max`. `min` and `max` are the left
 * and right edges of the smootherstep, which returns 0 for an input at or below `min`, 1 for an
 * input at or above `max`, and eases between 0 and 1 in between.
 *
 * The input for each Game Object is `index * step`, where `step` is `Math.abs(max - min) / items.length`.
 * The inputs start at 0, not at `min`, so every Game Object whose input is at or below `min` is given 0,
 * and the last Game Object is given less than 1. To give the Game Objects values from 0 to just below 1,
 * use a `min` of 0. To spread values between two numbers, multiply the results, or use
 * `Phaser.Actions.Spread`.
 *
 * @function Phaser.Actions.SmootherStep
 * @since 3.0.0
 *
 * @generic {Phaser.GameObjects.GameObject[]} G - [items,$return]
 *
 * @param {(array|Phaser.GameObjects.GameObject[])} items - An array of Game Objects. The contents of this array are updated by this Action.
 * @param {string} property - The property of the Game Object to set, or to increment if `inc` is `true`.
 * @param {number} min - The left edge of the smootherstep. This value should be smaller than `max`.
 * @param {number} max - The right edge of the smootherstep. This value should be larger than `min`.
 * @param {boolean} [inc=false] - If `true`, the values are incremented. If `false` (default), the values are set.
 *
 * @return {(array|Phaser.GameObjects.GameObject[])} The array of Game Objects that was passed to this Action.
 */
var SmootherStep = function (items, property, min, max, inc)
{
    if (inc === undefined) { inc = false; }

    var step = Math.abs(max - min) / items.length;
    var i;

    if (inc)
    {
        for (i = 0; i < items.length; i++)
        {
            items[i][property] += MathSmootherStep(i * step, min, max);
        }
    }
    else
    {
        for (i = 0; i < items.length; i++)
        {
            items[i][property] = MathSmootherStep(i * step, min, max);
        }
    }

    return items;
};

module.exports = SmootherStep;

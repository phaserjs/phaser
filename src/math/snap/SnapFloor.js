/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

/**
 * Snap a value to the nearest lower grid slice, using floor.
 *
 * Example: if you have an interval gap of `5` and a position of `12`... you will snap to `10`.
 * As will `14` snap to `10`... but `16` will snap to `15`.
 *
 * @function Phaser.Math.Snap.Floor
 * @since 3.0.0
 *
 * @param {number} value - The value to snap.
 * @param {number} gap - The interval gap of the grid.
 * @param {number} [start=0] - Optional starting offset for gap.
 * @param {boolean} [divide=false] - If `true` it will divide the snapped value by the gap before returning.
 *
 * @return {number} The snapped value.
 */
var SnapFloor = function (value, gap, start, divide)
{
    if (start === undefined) { start = 0; }

    if (gap === 0)
    {
        return value;
    }

    value -= start;

    var steps = value / gap;
    var nearest = Math.round(steps);

    //  value / gap can land a rounding error away from a whole number of steps
    //  (0.7 / 0.1 is 6.999999999999999), which would floor to the wrong step
    if (Math.abs(steps - nearest) <= 1e-12 * Math.abs(nearest))
    {
        steps = nearest;
    }

    value = gap * Math.floor(steps);

    return (divide) ? (start + value) / gap : start + value;
};

module.exports = SnapFloor;

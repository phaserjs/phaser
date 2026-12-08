/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

/**
 * Floors to some place comparative to a `base`, default is 10 for decimal place.
 *
 * The `place` is represented by the power applied to `base` to get that place.
 *
 * @function Phaser.Math.FloorTo
 * @since 3.0.0
 *
 * @param {number} value - The value to floor.
 * @param {number} [place=0] - The place to floor to.
 * @param {number} [base=10] - The base to floor in. Default is 10 for decimal.
 *
 * @return {number} The floored value.
 */
var FloorTo = function (value, place, base)
{
    if (place === undefined) { place = 0; }
    if (base === undefined) { base = 10; }

    var p = Math.pow(base, -place);
    var scaled = value * p;
    var nearest = Math.round(scaled);

    //  value * p can land a rounding error away from a whole number
    //  (1.15 * 100 is 114.99999999999999), which would floor to the wrong place
    if (Math.abs(scaled - nearest) <= 1e-12 * Math.abs(nearest))
    {
        scaled = nearest;
    }

    return Math.floor(scaled) / p;
};

module.exports = FloorTo;

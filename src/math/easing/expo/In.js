/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaser.io
 */

/**
 * Exponential ease-in.
 *
 * @function Phaser.Math.Easing.Expo.In
 * @since 3.0.0
 *
 * @param {number} v - The value to be eased.
 *
 * @return {number} The eased value.
 */
var In = function (v)
{
    //  2^(10(v-1)) - 0.001 is only about 0 and 1 at the ends, so return them exactly
    if (v === 0)
    {
        return 0;
    }
    else if (v === 1)
    {
        return 1;
    }

    return Math.pow(2, 10 * (v - 1)) - 0.001;
};

module.exports = In;

/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaser.io
 */

/**
 * Exponential ease-out.
 *
 * @function Phaser.Math.Easing.Expo.Out
 * @since 3.0.0
 *
 * @param {number} v - The value to be eased.
 *
 * @return {number} The eased value.
 */
var Out = function (v)
{
    //  2^-10v only reaches 0 at infinity, so return the ends exactly
    if (v === 0)
    {
        return 0;
    }
    else if (v === 1)
    {
        return 1;
    }

    return 1 - Math.pow(2, -10 * v);
};

module.exports = Out;

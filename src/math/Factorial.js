/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

/**
 * Calculates the factorial of a given number.
 *
 * The factorial is only defined for whole numbers of 0 or more. For any other
 * value, such as a negative or fractional number, this returns `NaN`.
 *
 * The factorial of any number above 170 is too large for a JavaScript number,
 * so this returns `Infinity` instead.
 *
 * @function Phaser.Math.Factorial
 * @since 3.0.0
 *
 * @param {number} value - A whole number of 0 or more to calculate the factorial of.
 *
 * @return {number} The factorial of the given number, or `NaN` if it isn't a whole number of 0 or more.
 */
var Factorial = function (value)
{
    if (value === 0)
    {
        return 1;
    }

    //  Negative, fractional, NaN and Infinity values would never end the loop below.
    if (value < 0 || value % 1 !== 0)
    {
        return NaN;
    }

    if (value > 170)
    {
        return Infinity;
    }

    var res = value;

    while (--value)
    {
        res *= value;
    }

    return res;
};

module.exports = Factorial;

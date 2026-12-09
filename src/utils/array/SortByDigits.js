/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

/**
 * Takes the given array and runs a numeric sort on it, ignoring any non-digits that
 * may be in the entries.
 *
 * Entries with no digits in them are placed at the start of the array, in the order they were in.
 *
 * You should only run this on arrays containing strings.
 *
 * @function Phaser.Utils.Array.SortByDigits
 * @since 3.50.0
 *
 * @param {string[]} array - The input array of strings.
 *
 * @return {string[]} The sorted input array.
 */
var SortByDigits = function (array)
{
    var re = /\D/g;

    array.sort(function (a, b)
    {
        var numA = parseInt(a.replace(re, ''), 10);
        var numB = parseInt(b.replace(re, ''), 10);

        //  An entry with no digits is NaN, which would make the sort treat it as equal to every other entry
        if (isNaN(numA))
        {
            return isNaN(numB) ? 0 : -1;
        }

        if (isNaN(numB))
        {
            return 1;
        }

        return numA - numB;
    });

    return array;
};

module.exports = SortByDigits;

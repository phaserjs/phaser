/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var ValueToColor = require('../../display/color/ValueToColor');
var SkyPresets = require('./SkyPresets');

/**
 * Sorts two stops by their position.
 *
 * @ignore
 */
var SortStops = function (a, b)
{
    return a.position - b.position;
};

/**
 * Turns the colors given to a Sky into a list of stops, sorted from the top
 * of the Sky to the bottom.
 *
 * The colors can be the name of a preset in `Phaser.GameObjects.Sky.Presets`,
 * a single color, or an array of colors. Each entry in the array is either a
 * color, an array of `[ color, percent, alpha ]`, or a `SkyColorStop` object.
 *
 * A color given without a percent is spaced evenly between its neighbors.
 * The first defaults to 0 percent, and the last to 100.
 *
 * @function Phaser.GameObjects.GetSkyStops
 * @since 4.3.0
 *
 * @param {(string|Phaser.Types.GameObjects.Sky.SkyColor|Phaser.Types.GameObjects.Sky.SkyColor[])} [colors='day'] - The colors to read.
 *
 * @return {Phaser.Types.GameObjects.Sky.SkyStop[]} The stops, sorted by position.
 */
var GetSkyStops = function (colors)
{
    if (colors === undefined || colors === null) { colors = 'day'; }

    if (typeof colors === 'string' && SkyPresets[colors])
    {
        colors = SkyPresets[colors];
    }

    if (!Array.isArray(colors))
    {
        colors = [ colors ];
    }

    var stops = [];
    var i;
    var percent;
    var alpha;

    for (i = 0; i < colors.length; i++)
    {
        var entry = colors[i];
        var value = entry;

        percent = undefined;
        alpha = undefined;

        if (Array.isArray(entry))
        {
            value = entry[0];
            percent = entry[1];
            alpha = entry[2];
        }
        else if (entry && entry.color !== undefined)
        {
            value = entry.color;
            percent = entry.percent;
            alpha = entry.alpha;
        }

        var color = ValueToColor(value);

        stops.push({
            position: (typeof percent === 'number') ? percent / 100 : -1,
            r: color.red,
            g: color.green,
            b: color.blue,
            a: (typeof alpha === 'number') ? alpha : 1
        });
    }

    var last = stops.length - 1;

    if (last < 0)
    {
        return stops;
    }

    if (stops[0].position < 0)
    {
        stops[0].position = 0;
    }

    if (stops[last].position < 0)
    {
        stops[last].position = 1;
    }

    //  Space the stops which weren't given a percent evenly between those which were.
    var from = 0;

    for (i = 1; i <= last; i++)
    {
        if (stops[i].position >= 0)
        {
            for (var j = from + 1; j < i; j++)
            {
                stops[j].position = stops[from].position + (stops[i].position - stops[from].position) * (j - from) / (i - from);
            }

            from = i;
        }
    }

    return stops.sort(SortStops);
};

module.exports = GetSkyStops;

/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

/**
 * Takes the stops of a gradient as they are given to the gradient methods
 * of a Graphics object or a Shape, such as `fillLinearGradient`, and
 * returns them in the form the renderers use.
 *
 * Each stop is either a color, or an object with a `color`, an `alpha`
 * and an `offset`, all of which are optional. A stop with no offset is
 * spaced evenly between the stops on either side of it which have one.
 * The first stop is at 0 and the last is at 1, unless they say otherwise.
 * An offset is kept between 0 and 1, and is never lower than the one
 * before it, so two stops in the same place make a hard edge.
 *
 * @function Phaser.GameObjects.Graphics.GetGradientStops
 * @private
 * @since 4.3.0
 *
 * @param {Array.<(number|Phaser.Types.GameObjects.Graphics.GradientStop)>} stops - The stops of the gradient, in order.
 * @param {boolean} [reverse=false] - Turn the gradient round, so that it runs from its last stop to its first?
 *
 * @return {Phaser.Types.GameObjects.Graphics.GradientStops} The stops of the gradient.
 */
var GetGradientStops = function (stops, reverse)
{
    var offsets = [];
    var colors = [];
    var alphas = [];
    var i;

    if (!Array.isArray(stops))
    {
        stops = (stops === undefined || stops === null) ? [] : [ stops ];
    }

    var count = stops.length;

    for (i = 0; i < count; i++)
    {
        var stop = stops[i];
        var color = 0xffffff;
        var alpha = 1;
        var offset = NaN;

        if (typeof stop === 'number')
        {
            color = stop;
        }
        else if (stop)
        {
            if (typeof stop.color === 'number') { color = stop.color; }
            if (typeof stop.alpha === 'number') { alpha = stop.alpha; }
            if (typeof stop.offset === 'number') { offset = stop.offset; }
        }

        colors.push(color & 0xffffff);
        alphas.push(Math.min(Math.max(alpha, 0), 1));
        offsets.push(Math.min(Math.max(offset, 0), 1));
    }

    if (count === 0)
    {
        // A gradient with nothing in it is white.
        colors.push(0xffffff);
        alphas.push(1);
        offsets.push(0);

        count = 1;
    }

    // The ends have a place, whether they were given one or not.
    if (isNaN(offsets[0])) { offsets[0] = 0; }
    if (isNaN(offsets[count - 1])) { offsets[count - 1] = (count === 1) ? offsets[0] : 1; }

    // No stop is before the one in front of it.
    var highest = 0;

    for (i = 0; i < count; i++)
    {
        if (offsets[i] < highest)
        {
            offsets[i] = highest;
        }
        else if (offsets[i] > highest)
        {
            highest = offsets[i];
        }
    }

    // Space the stops which have no offset evenly between
    // the ones on either side of them which do.
    for (i = 1; i < count - 1; i++)
    {
        if (isNaN(offsets[i]))
        {
            var next = i + 1;

            while (isNaN(offsets[next]))
            {
                next++;
            }

            var from = offsets[i - 1];
            var step = (offsets[next] - from) / (next - i + 1);

            for (var j = i; j < next; j++)
            {
                offsets[j] = from + step * (j - i + 1);
            }

            i = next;
        }
    }

    if (reverse)
    {
        offsets.reverse();
        colors.reverse();
        alphas.reverse();

        for (i = 0; i < count; i++)
        {
            offsets[i] = 1 - offsets[i];
        }
    }

    return {
        offsets: offsets,
        colors: colors,
        alphas: alphas,
        key: offsets.join(',') + '|' + colors.join(',') + '|' + alphas.join(',')
    };
};

module.exports = GetGradientStops;

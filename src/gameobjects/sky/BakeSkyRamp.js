/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

//  The color used when there are no stops
var CLEAR = { position: 0, r: 0, g: 0, b: 0, a: 0 };

/**
 * Bakes a list of Sky stops into a row of pixels, blending smoothly from each
 * stop to the next. The first pixel is the color at the top of the Sky and the
 * last pixel is the color at the bottom.
 *
 * The pixels are RGBA, and the colors are multiplied by their alpha.
 *
 * @function Phaser.GameObjects.BakeSkyRamp
 * @since 4.3.0
 *
 * @param {Phaser.Types.GameObjects.Sky.SkyStop[]} stops - The stops to bake, sorted by position, as given by `GetSkyStops`.
 * @param {Uint8Array} [data] - The pixels to write to. Its length sets how many are baked. If not given, 256 pixels are created.
 *
 * @return {Uint8Array} The pixels.
 */
var BakeSkyRamp = function (stops, data)
{
    if (data === undefined) { data = new Uint8Array(1024); }

    var size = data.length / 4;
    var last = stops.length - 1;
    var index = 0;

    for (var i = 0; i < size; i++)
    {
        var t = (size > 1) ? i / (size - 1) : 0;

        //  Move to the last stop at or before this pixel
        while (index < last && stops[index + 1].position <= t)
        {
            index++;
        }

        var a = stops[index];
        var b = a;
        var f = 0;

        if (!a)
        {
            //  With no stops, the ramp is clear
            a = b = CLEAR;
        }
        else if (index < last && a.position <= t)
        {
            b = stops[index + 1];
            f = (t - a.position) / (b.position - a.position);
        }

        var alpha = a.a + (b.a - a.a) * f;
        var offset = i * 4;

        data[offset] = Math.round((a.r + (b.r - a.r) * f) * alpha);
        data[offset + 1] = Math.round((a.g + (b.g - a.g) * f) * alpha);
        data[offset + 2] = Math.round((a.b + (b.b - a.b) * f) * alpha);
        data[offset + 3] = Math.round(alpha * 255);
    }

    return data;
};

module.exports = BakeSkyRamp;

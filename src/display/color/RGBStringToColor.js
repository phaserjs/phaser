/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaser.io
 */

var Color = require('./Color');

//  A CSS <number>, decimals and exponents included, optionally a percentage
var NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?%?$/;

//  Reads one channel or alpha token, returning NaN when it is not a CSS number.
//  A percentage is a fraction of `max`, and the result is clamped to [0..max]
//  as the browser does.
var parseValue = function (token, max)
{
    if (!NUMBER.test(token))
    {
        return NaN;
    }

    var value = parseFloat(token);

    if (token.charAt(token.length - 1) === '%')
    {
        value = value * max / 100;
    }

    return Math.min(Math.max(value, 0), max);
};

/**
 * Converts a CSS 'web' string into a Phaser Color object.
 *
 * The web string can be in the format `'rgb(r,g,b)'` or `'rgba(r,g,b,a)'` where r/g/b are in the range [0..255] and a is in the range [0..1].
 * The CSS Color 4 space syntax with an optional slash alpha, `'rgb(r g b / a)'`, is also accepted. Each value can be a
 * decimal number or a percentage (`'rgb(100%, 50%, 0%)'`, `'rgba(0, 0, 0, 50%)'`), and out of range values are clamped,
 * as in CSS. Fractional channels are rounded to the nearest integer.
 *
 * @function Phaser.Display.Color.RGBStringToColor
 * @since 3.0.0
 *
 * @param {string} rgb - The CSS format color string, using the `rgb` or `rgba` format.
 * @param {Phaser.Display.Color} [color] - An optional Color object to populate with the parsed values. If not provided, a new Color object is created and returned.
 *
 * @return {Phaser.Display.Color} The Color object populated with the parsed RGB or RGBA values.
 */
var RGBStringToColor = function (rgb, color)
{
    if (!color) { color = new Color(); }

    var result = (/^rgba?\(\s*(.*?)\s*\)$/).exec(rgb.toLowerCase());

    if (!result)
    {
        return color;
    }

    var args = result[1];
    var parts;
    var alpha;

    if (args.indexOf(',') !== -1)
    {
        //  Legacy syntax: rgb(r, g, b) or rgba(r, g, b, a)
        parts = args.split(/\s*,\s*/);

        if (parts.length === 4)
        {
            alpha = parts.pop();
        }
    }
    else
    {
        //  CSS Color 4 syntax: rgb(r g b) or rgb(r g b / a)
        var slash = args.split(/\s*\/\s*/);

        if (slash.length > 2)
        {
            return color;
        }

        parts = slash[0].split(/\s+/);
        alpha = slash[1];
    }

    if (parts.length !== 3)
    {
        return color;
    }

    var r = parseValue(parts[0], 255);
    var g = parseValue(parts[1], 255);
    var b = parseValue(parts[2], 255);
    var a = (alpha !== undefined) ? parseValue(alpha, 1) : 1;

    if (isNaN(r) || isNaN(g) || isNaN(b) || isNaN(a))
    {
        return color;
    }

    color.setTo(Math.round(r), Math.round(g), Math.round(b), a * 255);

    return color;
};

module.exports = RGBStringToColor;

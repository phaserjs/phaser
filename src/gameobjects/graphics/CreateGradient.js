/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var GetGradientStops = require('./GetGradientStops');

/**
 * Creates a gradient for a Shape Game Object to be filled or stroked with.
 *
 * The radii of a radial gradient can't be less than zero. If the inner one
 * is the larger, the two are swapped and the colors run the other way, so
 * the first color is still on the circle of `innerRadius`.
 *
 * @function Phaser.GameObjects.Graphics.CreateGradient
 * @private
 * @since 4.3.0
 *
 * @param {boolean} radial - Is this a radial gradient? If not, it is a linear one.
 * @param {number} x - The x coordinate of the start of a linear gradient, or of the center of a radial one.
 * @param {number} y - The y coordinate of the start of a linear gradient, or of the center of a radial one.
 * @param {number} a - The x coordinate of the end of a linear gradient, or the radius of the inner circle of a radial one.
 * @param {number} b - The y coordinate of the end of a linear gradient, or the radius of the outer circle of a radial one.
 * @param {Array.<(number|Phaser.Types.GameObjects.Graphics.GradientStop)>} stops - The colors of the gradient, in order.
 *
 * @return {Phaser.Types.GameObjects.Graphics.Gradient} The gradient.
 */
var CreateGradient = function (radial, x, y, a, b, stops)
{
    if (!radial)
    {
        return {
            radial: false,
            x0: x,
            y0: y,
            r0: 0,
            x1: a,
            y1: b,
            r1: 0,
            stops: GetGradientStops(stops)
        };
    }

    a = Math.max(a, 0);
    b = Math.max(b, 0);

    var reverse = (a > b);

    return {
        radial: true,
        x0: x,
        y0: y,
        r0: (reverse) ? b : a,
        x1: x,
        y1: y,
        r1: (reverse) ? a : b,
        stops: GetGradientStops(stops, reverse)
    };
};

module.exports = CreateGradient;

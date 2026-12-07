/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

/**
 * Creates a gradient of the Canvas API, for the Canvas Renderer to fill
 * or stroke with, and gives it its colors.
 *
 * @function Phaser.GameObjects.Graphics.GetCanvasGradient
 * @private
 * @since 4.3.0
 *
 * @param {CanvasRenderingContext2D} ctx - The context the gradient is for.
 * @param {boolean} radial - Is this a radial gradient? If not, it is a linear one.
 * @param {number} x - The x coordinate of the start of a linear gradient, or of the center of a radial one.
 * @param {number} y - The y coordinate of the start of a linear gradient, or of the center of a radial one.
 * @param {number} a - The x coordinate of the end of a linear gradient, or the radius of the inner circle of a radial one.
 * @param {number} b - The y coordinate of the end of a linear gradient, or the radius of the outer circle of a radial one.
 * @param {Phaser.Types.GameObjects.Graphics.GradientStops} stops - The colors of the gradient.
 *
 * @return {CanvasGradient} The gradient.
 */
var GetCanvasGradient = function (ctx, radial, x, y, a, b, stops)
{
    var gradient = (radial) ? ctx.createRadialGradient(x, y, a, x, y, b) : ctx.createLinearGradient(x, y, a, b);

    var offsets = stops.offsets;
    var colors = stops.colors;
    var alphas = stops.alphas;

    for (var i = 0; i < offsets.length; i++)
    {
        var color = colors[i];

        gradient.addColorStop(
            offsets[i],
            'rgba(' + ((color & 0xFF0000) >>> 16) + ',' + ((color & 0xFF00) >>> 8) + ',' + (color & 0xFF) + ',' + alphas[i] + ')'
        );
    }

    return gradient;
};

module.exports = GetCanvasGradient;

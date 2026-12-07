/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

/**
 * Works out the values which the WebGL Renderer draws a gradient from,
 * and writes them to `out`. They are the first seven of the eight values
 * which `BatchHandlerShape.batchShape` takes as a gradient. The eighth is
 * the row the colors of the gradient are in, which comes from
 * `BatchHandlerShape.getGradientRow`, and is left as it is.
 *
 * The first six values take a position to where it is in the gradient.
 * For a linear gradient, that is how far along the line the position is:
 * 0 at the start of the line and 1 at the end of it. For a radial gradient,
 * it is the way from the center to the position, in units in which the two
 * circles are 1 apart. The seventh value is the radius of the inner circle
 * in those units, or -1 for a linear gradient.
 *
 * @function Phaser.GameObjects.Graphics.SetGradientValues
 * @private
 * @since 4.3.0
 *
 * @param {number[]} out - The list to write the values to.
 * @param {boolean} radial - Is this a radial gradient? If not, it is a linear one.
 * @param {number} x - The x coordinate of the start of a linear gradient, or of the center of a radial one.
 * @param {number} y - The y coordinate of the start of a linear gradient, or of the center of a radial one.
 * @param {number} a - The x coordinate of the end of a linear gradient, or the radius of the inner circle of a radial one.
 * @param {number} b - The y coordinate of the end of a linear gradient, or the radius of the outer circle of a radial one.
 * @param {number} [offsetX=0] - How far the positions which are drawn are to the left of where they are in the coordinates of the gradient.
 * @param {number} [offsetY=0] - How far the positions which are drawn are above where they are in the coordinates of the gradient.
 *
 * @return {boolean} `true` if the gradient can be drawn, or `false` if it has no length, and so draws nothing.
 */
var SetGradientValues = function (out, radial, x, y, a, b, offsetX, offsetY)
{
    if (offsetX === undefined) { offsetX = 0; }
    if (offsetY === undefined) { offsetY = 0; }

    var scale;

    if (radial)
    {
        x -= offsetX;
        y -= offsetY;
        scale = b - a;

        out[0] = 1 / scale;
        out[1] = 0;
        out[2] = 0;
        out[3] = 1 / scale;
        out[4] = -x / scale;
        out[5] = -y / scale;
        out[6] = a / scale;
    }
    else
    {
        // The line, from its start to its end.
        a -= x;
        b -= y;
        x -= offsetX;
        y -= offsetY;
        scale = a * a + b * b;

        out[0] = a / scale;
        out[1] = 0;
        out[2] = b / scale;
        out[3] = 0;
        out[4] = -(x * a + y * b) / scale;
        out[5] = 0;
        out[6] = -1;
    }

    return (scale > 0 && scale < Infinity);
};

module.exports = SetGradientValues;

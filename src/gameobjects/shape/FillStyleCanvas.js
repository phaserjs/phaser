/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var GetCanvasGradient = require('../graphics/GetCanvasGradient');

/**
 * Sets the fillStyle on the target context based on the given Shape.
 * If the Shape has a gradient to fill with, and no alternative color
 * is given, the fill style is that gradient.
 *
 * @method Phaser.GameObjects.Shape#FillStyleCanvas
 * @since 3.13.0
 * @private
 *
 * @param {CanvasRenderingContext2D} ctx - The context to set the fill style on.
 * @param {Phaser.GameObjects.Shape} src - The Game Object to set the fill style from.
 * @param {number} [altColor] - An alternative color to render with.
 * @param {number} [altAlpha] - An alternative alpha to render with.
 * @param {number} [offsetX] - How far the positions which are drawn are to the left of where they are in the coordinates of the Shape. The default is the display origin of the Shape. Only used for a gradient.
 * @param {number} [offsetY] - How far the positions which are drawn are above where they are in the coordinates of the Shape. The default is the display origin of the Shape. Only used for a gradient.
 */
var FillStyleCanvas = function (ctx, src, altColor, altAlpha, offsetX, offsetY)
{
    var gradient = src.fillGradient;

    if (gradient && !altColor)
    {
        if (offsetX === undefined) { offsetX = src._displayOriginX; }
        if (offsetY === undefined) { offsetY = src._displayOriginY; }

        var radial = gradient.radial;

        ctx.fillStyle = GetCanvasGradient(
            ctx,
            radial,
            gradient.x0 - offsetX,
            gradient.y0 - offsetY,
            (radial) ? gradient.r0 : gradient.x1 - offsetX,
            (radial) ? gradient.r1 : gradient.y1 - offsetY,
            gradient.stops
        );

        return;
    }

    var fillColor = (altColor) ? altColor : src.fillColor;
    var fillAlpha = (altAlpha) ? altAlpha : src.fillAlpha;

    var red = ((fillColor & 0xFF0000) >>> 16);
    var green = ((fillColor & 0xFF00) >>> 8);
    var blue = (fillColor & 0xFF);

    ctx.fillStyle = 'rgba(' + red + ',' + green + ',' + blue + ',' + fillAlpha + ')';
};

module.exports = FillStyleCanvas;

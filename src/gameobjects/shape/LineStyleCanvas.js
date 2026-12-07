/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var GetCanvasGradient = require('../graphics/GetCanvasGradient');

/**
 * Sets the strokeStyle, lineWidth and miterLimit on the target context based on the given Shape.
 * If the Shape has a gradient to stroke with, and no alternative color
 * is given, the stroke style is that gradient.
 *
 * @method Phaser.GameObjects.Shape#LineStyleCanvas
 * @since 3.13.0
 * @private
 *
 * @param {CanvasRenderingContext2D} ctx - The context to set the stroke style on.
 * @param {Phaser.GameObjects.Shape} src - The Game Object to set the stroke style from.
 * @param {number} [altColor] - An alternative color to render with.
 * @param {number} [altAlpha] - An alternative alpha to render with.
 * @param {number} [offsetX] - How far the positions which are drawn are to the left of where they are in the coordinates of the Shape. The default is the display origin of the Shape. Only used for a gradient.
 * @param {number} [offsetY] - How far the positions which are drawn are above where they are in the coordinates of the Shape. The default is the display origin of the Shape. Only used for a gradient.
 */
var LineStyleCanvas = function (ctx, src, altColor, altAlpha, offsetX, offsetY)
{
    var gradient = src.strokeGradient;

    if (gradient && !altColor)
    {
        if (offsetX === undefined) { offsetX = src._displayOriginX; }
        if (offsetY === undefined) { offsetY = src._displayOriginY; }

        var radial = gradient.radial;

        ctx.strokeStyle = GetCanvasGradient(
            ctx,
            radial,
            gradient.x0 - offsetX,
            gradient.y0 - offsetY,
            (radial) ? gradient.r0 : gradient.x1 - offsetX,
            (radial) ? gradient.r1 : gradient.y1 - offsetY,
            gradient.stops
        );
    }
    else
    {
        var strokeColor = (altColor) ? altColor : src.strokeColor;
        var strokeAlpha = (altAlpha) ? altAlpha : src.strokeAlpha;

        var red = ((strokeColor & 0xFF0000) >>> 16);
        var green = ((strokeColor & 0xFF00) >>> 8);
        var blue = (strokeColor & 0xFF);

        ctx.strokeStyle = 'rgba(' + red + ',' + green + ',' + blue + ',' + strokeAlpha + ')';
    }

    ctx.lineWidth = src.lineWidth;

    //  The context ignores a limit which isn't a number above zero.
    ctx.miterLimit = Math.max(src.miterLimit, 1);
    ctx.lineJoin = src.lineJoin || 'miter';
};

module.exports = LineStyleCanvas;

/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var GradientWebGL = require('./GradientWebGL');
var Utils = require('../../renderer/webgl/Utils');

/**
 * Fills and strokes a Shape as a signed distance field, in the WebGL
 * renderer. The Shape is a box, which can have rounded corners, or an
 * ellipse. It is drawn as one quad when it is filled, and another when
 * it is stroked. If the Shape has a gradient to fill or to stroke with,
 * the quad is drawn with that.
 *
 * This is only called if the Submitter node of the Shape can draw shapes,
 * which is to say that its `sdf` property is `true`.
 *
 * @function ShapeSDFWebGL
 * @since 4.3.0
 * @private
 *
 * @param {Phaser.Renderer.WebGL.DrawingContext} drawingContext - The current drawing context.
 * @param {Phaser.Renderer.WebGL.RenderNodes.BatchHandlerShape} submitter - The Submitter node to use.
 * @param {Phaser.GameObjects.Components.TransformMatrix} calcMatrix - The transform matrix of the Shape.
 * @param {Phaser.GameObjects.Shape} src - The Shape being rendered.
 * @param {number} alpha - The alpha of the Shape.
 * @param {number} kind - The kind of shape. 1 is a box, 2 is an ellipse.
 * @param {number} x - The horizontal center of the shape, from the display origin of the Shape.
 * @param {number} y - The vertical center of the shape, from the display origin of the Shape.
 * @param {number} halfWidth - Half the width of the shape.
 * @param {number} halfHeight - Half the height of the shape.
 * @param {number} radius - The radius of the corners of a box.
 * @param {number} dx - The display origin of the Shape, on the x axis.
 * @param {number} dy - The display origin of the Shape, on the y axis.
 */
var ShapeSDFWebGL = function (drawingContext, submitter, calcMatrix, src, alpha, kind, x, y, halfWidth, halfHeight, radius, dx, dy)
{
    var tint;
    var gradient = null;
    var drawn = src.isFilled;

    if (drawn && src.fillGradient)
    {
        gradient = GradientWebGL(drawingContext, submitter, src.fillGradient, alpha, dx, dy);

        // A gradient which has no length draws nothing.
        drawn = !!gradient;
    }

    if (drawn)
    {
        tint = (gradient) ? gradient.tint : Utils.getTintAppendFloatAlpha(src.fillColor, src.fillAlpha * alpha);

        submitter.batchShape(
            drawingContext,
            calcMatrix,
            kind,
            x, y,
            halfWidth, halfHeight,
            0,
            radius, radius, radius, radius,
            tint, tint, tint, tint,
            src.lighting,
            1, 0,
            src.hardEdges,
            (gradient) ? gradient.values : undefined
        );
    }

    gradient = null;
    drawn = (src.isStroked && src.lineWidth > 0);

    if (drawn && src.strokeGradient)
    {
        gradient = GradientWebGL(drawingContext, submitter, src.strokeGradient, alpha, dx, dy, true);

        drawn = !!gradient;
    }

    if (drawn)
    {
        tint = (gradient) ? gradient.tint : Utils.getTintAppendFloatAlpha(src.strokeColor, src.strokeAlpha * alpha);

        submitter.batchShape(
            drawingContext,
            calcMatrix,
            kind,
            x, y,
            halfWidth, halfHeight,
            src.lineWidth / 2,
            radius, radius, radius, radius,
            tint, tint, tint, tint,
            src.lighting,
            1, 0,
            src.hardEdges,
            (gradient) ? gradient.values : undefined
        );
    }
};

module.exports = ShapeSDFWebGL;

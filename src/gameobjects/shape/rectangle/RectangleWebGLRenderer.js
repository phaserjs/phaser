/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 */

var FillPathWebGL = require('../FillPathWebGL');
var GetCalcMatrix = require('../../GetCalcMatrix');
var ShapeSDFWebGL = require('../ShapeSDFWebGL');
var StrokePathWebGL = require('../StrokePathWebGL');
var Utils = require('../../../renderer/webgl/Utils');

/**
 * Renders this Game Object with the WebGL Renderer to the given Camera.
 * The object will not render if any of its renderFlags are set or it is being actively filtered out by the Camera.
 * This method should not be called directly. It is a utility function of the Render module.
 *
 * @method Phaser.GameObjects.Rectangle#renderWebGL
 * @since 3.13.0
 * @private
 *
 * @param {Phaser.Renderer.WebGL.WebGLRenderer} renderer - A reference to the current active WebGL renderer.
 * @param {Phaser.GameObjects.Rectangle} src - The Game Object being rendered in this call.
 * @param {Phaser.Renderer.WebGL.DrawingContext} drawingContext - The current drawing context.
 * @param {Phaser.GameObjects.Components.TransformMatrix} parentMatrix - This transform matrix is defined if the game object is nested
 */
var RectangleWebGLRenderer = function (renderer, src, drawingContext, parentMatrix)
{
    var camera = drawingContext.camera;
    camera.addToRenderList(src);

    var calcMatrix = GetCalcMatrix(src, camera, parentMatrix, !drawingContext.useCanvas).calc;

    var dx = src._displayOriginX;
    var dy = src._displayOriginY;
    var alpha = src.alpha;

    var customRenderNodes = src.customRenderNodes;
    var defaultRenderNodes = src.defaultRenderNodes;
    var submitter = customRenderNodes.Submitter || defaultRenderNodes.Submitter;

    // A Submitter which can draw shapes takes the rounded corners and the
    // stroke as one quad each. A plain fill is still two triangles,
    // so that rectangles which touch have no gap between them.
    var sdf = (submitter && submitter.sdf && !customRenderNodes.StrokePath && src.width >= 0 && src.height >= 0);
    var halfWidth = src.width / 2;
    var halfHeight = src.height / 2;
    var radius = (src.isRounded) ? Math.min(src.radius, halfWidth, halfHeight) : 0;

    if (sdf && (src.isRounded || !src.isFilled))
    {
        ShapeSDFWebGL(drawingContext, submitter, calcMatrix, src, alpha, 1, halfWidth - dx, halfHeight - dy, halfWidth, halfHeight, radius);

        return;
    }

    if (src.isFilled)
    {
        if (src.isRounded)
        {
            FillPathWebGL(drawingContext, submitter, calcMatrix, src, alpha, dx, dy);
        }
        else
        {
            var fillTintColor = Utils.getTintAppendFloatAlpha(src.fillColor, src.fillAlpha * alpha);

            (customRenderNodes.FillRect || defaultRenderNodes.FillRect).run(
                drawingContext,
                calcMatrix,
                submitter,
                -dx, -dy,
                src.width, src.height,
                fillTintColor,
                fillTintColor,
                fillTintColor,
                fillTintColor,
                src.lighting
            );
        }
    }

    if (src.isStroked)
    {
        if (sdf)
        {
            if (src.lineWidth > 0)
            {
                var strokeTintColor = Utils.getTintAppendFloatAlpha(src.strokeColor, src.strokeAlpha * alpha);

                submitter.batchShape(
                    drawingContext,
                    calcMatrix,
                    1,
                    halfWidth - dx, halfHeight - dy,
                    halfWidth, halfHeight,
                    src.lineWidth / 2,
                    0, 0, 0, 0,
                    strokeTintColor,
                    strokeTintColor,
                    strokeTintColor,
                    strokeTintColor,
                    src.lighting,
                    1, 0,
                    src.hardEdges
                );
            }
        }
        else
        {
            StrokePathWebGL(drawingContext, submitter, calcMatrix, src, alpha, dx, dy);
        }
    }
};

module.exports = RectangleWebGLRenderer;

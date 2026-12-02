/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 */

var GetCalcMatrix = require('../../GetCalcMatrix');
var FillPathWebGL = require('../FillPathWebGL');
var ShapeSDFWebGL = require('../ShapeSDFWebGL');
var StrokePathWebGL = require('../StrokePathWebGL');

/**
 * Renders this Game Object with the WebGL Renderer to the given Camera.
 * The object will not render if any of its renderFlags are set or it is being actively filtered out by the Camera.
 * This method should not be called directly. It is a utility function of the Render module.
 *
 * @method Phaser.GameObjects.Arc#renderWebGL
 * @since 3.13.0
 * @private
 *
 * @param {Phaser.Renderer.WebGL.WebGLRenderer} renderer - A reference to the current active WebGL renderer.
 * @param {Phaser.GameObjects.Arc} src - The Game Object being rendered in this call.
 * @param {Phaser.Renderer.WebGL.DrawingContext} drawingContext - The current drawing context.
 * @param {Phaser.GameObjects.Components.TransformMatrix} parentMatrix - This transform matrix is defined if the game object is nested
 */
var ArcWebGLRenderer = function (renderer, src, drawingContext, parentMatrix)
{
    var camera = drawingContext.camera;
    camera.addToRenderList(src);

    var calcMatrix = GetCalcMatrix(src, camera, parentMatrix, !drawingContext.useCanvas).calc;

    var dx = src._displayOriginX;
    var dy = src._displayOriginY;

    var alpha = src.alpha;

    var submitter = src.customRenderNodes.Submitter || src.defaultRenderNodes.Submitter;

    if (submitter && submitter.sdf && !src.customRenderNodes.StrokePath)
    {
        // An arc which goes all the way round is a circle,
        // which the Submitter can draw as a single quad.
        // If `iterations` asks for fewer than 32 sides, it was set to
        // draw a polygon, such as a hexagon, so that is what is drawn.
        var radius = src.geom.radius;
        var sweep = src._endAngle - src._startAngle;

        if (src._anticlockwise)
        {
            sweep = (sweep > 0) ? -360 + sweep % 360 : Math.max(sweep, -360);
        }
        else
        {
            sweep = (sweep < 0) ? 360 + sweep % 360 : Math.min(sweep, 360);
        }

        if (radius > 0 && Math.abs(sweep) >= 359.9999 && src._iterations <= 0.03125)
        {
            ShapeSDFWebGL(drawingContext, submitter, calcMatrix, src, alpha, 1, radius - dx, radius - dy, radius, radius, radius);

            return;
        }
    }

    if (src.isFilled)
    {
        FillPathWebGL(drawingContext, submitter, calcMatrix, src, alpha, dx, dy);
    }

    if (src.isStroked)
    {
        StrokePathWebGL(drawingContext, submitter, calcMatrix, src, alpha, dx, dy);
    }
};

module.exports = ArcWebGLRenderer;

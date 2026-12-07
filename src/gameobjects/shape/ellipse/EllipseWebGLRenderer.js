/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var FillPathWebGL = require('../FillPathWebGL');
var GetCalcMatrix = require('../../GetCalcMatrix');
var ShapeSDFWebGL = require('../ShapeSDFWebGL');
var StrokePathWebGL = require('../StrokePathWebGL');

/**
 * Renders this Game Object with the WebGL Renderer to the given Camera.
 * The object will not render if any of its renderFlags are set or it is being actively filtered out by the Camera.
 * This method should not be called directly. It is a utility function of the Render module.
 *
 * @method Phaser.GameObjects.Ellipse#renderWebGL
 * @since 3.13.0
 * @private
 *
 * @param {Phaser.Renderer.WebGL.WebGLRenderer} renderer - A reference to the current active WebGL renderer.
 * @param {Phaser.GameObjects.Ellipse} src - The Game Object being rendered in this call.
 * @param {Phaser.Renderer.WebGL.DrawingContext} drawingContext - The current drawing context.
 * @param {Phaser.GameObjects.Components.TransformMatrix} parentMatrix - This transform matrix is defined if the game object is nested
 */
var EllipseWebGLRenderer = function (renderer, src, drawingContext, parentMatrix)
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
        var geom = src.geom;
        var halfWidth = geom.width / 2;
        var halfHeight = geom.height / 2;

        // If `smoothness` asks for fewer than 32 sides, it was set to
        // draw a polygon, such as a hexagon, so that is what is drawn.
        if (halfWidth > 0 && halfHeight > 0 && src._smoothness >= 32)
        {
            // An ellipse which is as wide as it is tall is a circle,
            // which is quicker to draw as a box with round corners.
            ShapeSDFWebGL(
                drawingContext, submitter, calcMatrix, src, alpha,
                (halfWidth === halfHeight) ? 1 : 2,
                geom.x - dx, geom.y - dy,
                halfWidth, halfHeight,
                halfWidth,
                dx, dy
            );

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

module.exports = EllipseWebGLRenderer;

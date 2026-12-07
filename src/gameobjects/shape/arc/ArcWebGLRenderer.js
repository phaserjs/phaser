/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var DegToRad = require('../../../math/DegToRad');
var Utils = require('../../../renderer/webgl/Utils');
var GetCalcMatrix = require('../../GetCalcMatrix');
var FillPathWebGL = require('../FillPathWebGL');
var GradientWebGL = require('../GradientWebGL');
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
        // The Submitter can draw a circle, or a part of one, as a single quad.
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

        if (radius > 0 && src._iterations <= 0.03125)
        {
            if (Math.abs(sweep) >= 359.9999)
            {
                // An arc which goes all the way round is a circle.
                ShapeSDFWebGL(drawingContext, submitter, calcMatrix, src, alpha, 1, radius - dx, radius - dy, radius, radius, radius, dx, dy);

                return;
            }

            var stroked = src.isStroked && src.lineWidth > 0;
            var strokeArc = stroked && !src.closePath;
            var filled = src.isFilled;
            var gradient = null;

            if (sweep !== 0 && (filled || strokeArc))
            {
                var middle = DegToRad(src._startAngle + sweep / 2);
                var half = DegToRad(Math.abs(sweep) / 2);
                var middleX = Math.cos(middle);
                var middleY = Math.sin(middle);
                var halfCos = Math.cos(half);
                var halfSin = Math.sin(half);
                var tint;

                if (filled && src.fillGradient)
                {
                    // A gradient which has no length draws nothing.
                    gradient = GradientWebGL(drawingContext, submitter, src.fillGradient, alpha, dx, dy);

                    filled = !!gradient;
                }

                if (filled)
                {
                    // The arc is filled as far as a straight line between its ends.
                    tint = (gradient) ? gradient.tint : Utils.getTintAppendFloatAlpha(src.fillColor, src.fillAlpha * alpha);

                    submitter.batchShape(
                        drawingContext,
                        calcMatrix,
                        4,
                        radius - dx, radius - dy,
                        radius, radius,
                        0,
                        middleX, middleY, halfCos, halfSin,
                        tint, tint, tint, tint,
                        src.lighting,
                        1, 0,
                        src.hardEdges,
                        (gradient) ? gradient.values : undefined
                    );
                }

                gradient = null;

                if (strokeArc && src.strokeGradient)
                {
                    gradient = GradientWebGL(drawingContext, submitter, src.strokeGradient, alpha, dx, dy, true);

                    strokeArc = !!gradient;

                    // Nothing is stroked, so the path isn't either.
                    stroked = strokeArc;
                }

                if (strokeArc)
                {
                    // The path is open, so the stroke is the arc alone.
                    tint = (gradient) ? gradient.tint : Utils.getTintAppendFloatAlpha(src.strokeColor, src.strokeAlpha * alpha);

                    submitter.batchShape(
                        drawingContext,
                        calcMatrix,
                        3,
                        radius - dx, radius - dy,
                        radius, radius,
                        src.lineWidth / 2,
                        middleX, middleY, halfCos, halfSin,
                        tint, tint, tint, tint,
                        src.lighting,
                        1, 0,
                        src.hardEdges,
                        (gradient) ? gradient.values : undefined
                    );
                }
            }

            if (stroked && !strokeArc)
            {
                // A closed path has the straight line stroked as well,
                // and it is joined to the arc with triangles.
                StrokePathWebGL(drawingContext, submitter, calcMatrix, src, alpha, dx, dy);
            }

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

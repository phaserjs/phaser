/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var GetJoinLimit = require('../graphics/GetJoinLimit');
var GradientWebGL = require('./GradientWebGL');
var Utils = require('../../renderer/webgl/Utils');

//  The points of the path being drawn.
//  They are used again for every Shape, rather than created for each one.
var pointPool = [];

/**
 * Renders a stroke outline around the given Shape.
 * If the Shape has a gradient to stroke with, the outline is drawn with that.
 *
 * @method Phaser.GameObjects.Shape#StrokePathWebGL
 * @since 3.13.0
 * @private
 *
 * @param {Phaser.Renderer.WebGL.DrawingContext} drawingContext - The current drawing context.
 * @param {Phaser.Renderer.WebGL.RenderNodes.BatchHandlerTriFlat} submitter - The Submitter node to use.
 * @param {Phaser.GameObjects.Components.TransformMatrix} matrix - The current transform matrix.
 * @param {Phaser.GameObjects.Shape} src - The Game Object shape being rendered in this call.
 * @param {number} alpha - The base alpha value.
 * @param {number} dx - The source displayOriginX.
 * @param {number} dy - The source displayOriginY.
 */
var StrokePathWebGL = function (drawingContext, submitter, matrix, src, alpha, dx, dy)
{
    var strokeTintColor;
    var gradient;

    if (src.strokeGradient)
    {
        gradient = GradientWebGL(drawingContext, submitter, src.strokeGradient, alpha, dx, dy, true);

        if (!gradient)
        {
            return;
        }

        strokeTintColor = gradient.tint;
    }
    else
    {
        strokeTintColor = Utils.getTintAppendFloatAlpha(src.strokeColor, src.strokeAlpha * alpha);
    }

    var path = src.pathData;
    var pathLength = path.length - 1;
    var lineWidth = src.lineWidth;
    var openPath = !src.closePath;

    var strokePath = src.customRenderNodes.StrokePath || src.defaultRenderNodes.StrokePath;

    var pointPath = [];
    var pointCount = 0;

    // Don't add the last point to open paths.
    if (openPath)
    {
        pathLength -= 2;
    }

    for (var i = 0; i < pathLength; i += 2)
    {
        var x = path[i] - dx;
        var y = path[i + 1] - dy;
        if (i > 0)
        {
            if (path[i] === path[i - 2] && path[i + 1] === path[i - 1])
            {
                // Duplicate point, skip it
                continue;
            }
        }

        var point = pointPool[pointCount];

        if (!point)
        {
            point = { x: 0, y: 0, width: 0 };

            pointPool[pointCount] = point;
        }

        point.x = x;
        point.y = y;
        point.width = lineWidth;

        pointPath[pointCount++] = point;
    }

    strokePath.run(
        drawingContext,
        submitter,
        pointPath,
        lineWidth,
        openPath,
        matrix,
        strokeTintColor, strokeTintColor, strokeTintColor, strokeTintColor,
        undefined,
        src.lighting,
        src.hardEdges,
        GetJoinLimit(src.lineJoin, src.miterLimit),
        (gradient) ? gradient.values : undefined
    );
};

module.exports = StrokePathWebGL;

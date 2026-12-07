/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var BatchGradientWebGL = require('../../graphics/BatchGradientWebGL');
var GetCalcMatrix = require('../../GetCalcMatrix');
var GradientWebGL = require('../GradientWebGL');
var Utils = require('../../../renderer/webgl/Utils');

//  The corners of a rectangle which is drawn with a gradient.
var corners = [ 0, 0, 0, 0, 0, 0, 0, 0 ];

//  Draws one rectangle of the Grid, which is a cell or a line.
//  It is drawn with the gradient, if there is one, and with the color if not.
var DrawRect = function (drawingContext, calcMatrix, fillRectNode, submitterNode, gradient, x, y, width, height, color, lighting)
{
    if (gradient)
    {
        corners[0] = x;
        corners[1] = y;
        corners[2] = x;
        corners[3] = y + height;
        corners[4] = x + width;
        corners[5] = y + height;
        corners[6] = x + width;
        corners[7] = y;

        BatchGradientWebGL(gradient.node, drawingContext, calcMatrix, corners, 4, gradient.values, gradient.tint, lighting);
    }
    else
    {
        fillRectNode.run(
            drawingContext,
            calcMatrix,
            submitterNode,
            x, y,
            width, height,
            color, color, color, color,
            lighting
        );
    }
};

/**
 * Renders this Game Object with the WebGL Renderer to the given Camera.
 * The object will not render if any of its renderFlags are set or it is being actively filtered out by the Camera.
 * This method should not be called directly. It is a utility function of the Render module.
 *
 * @method Phaser.GameObjects.Grid#renderWebGL
 * @since 3.13.0
 * @private
 *
 * @param {Phaser.Renderer.WebGL.WebGLRenderer} renderer - A reference to the current active WebGL renderer.
 * @param {Phaser.GameObjects.Grid} src - The Game Object being rendered in this call.
 * @param {Phaser.Renderer.WebGL.DrawingContext} drawingContext - The current drawing context.
 * @param {Phaser.GameObjects.Components.TransformMatrix} parentMatrix - This transform matrix is defined if the game object is nested
 */
var GridWebGLRenderer = function (renderer, src, drawingContext, parentMatrix)
{
    var camera = drawingContext.camera;
    camera.addToRenderList(src);

    var fillRectNode = src.customRenderNodes.FillRect || src.defaultRenderNodes.FillRect;
    var submitterNode = src.customRenderNodes.Submitter || src.defaultRenderNodes.Submitter;

    var calcMatrix = GetCalcMatrix(src, camera, parentMatrix, !drawingContext.useCanvas).calc;

    calcMatrix.translate(-src._displayOriginX, -src._displayOriginY);

    var alpha = src.alpha;

    //  Work out the grid size

    var width = src.width;
    var height = src.height;

    var cellWidth = src.cellWidth;
    var cellHeight = src.cellHeight;

    var gridWidth = Math.ceil(width / cellWidth);
    var gridHeight = Math.ceil(height / cellHeight);

    var cellWidthA = cellWidth;
    var cellHeightA = cellHeight;

    var cellWidthB = cellWidth - ((gridWidth * cellWidth) - width);
    var cellHeightB = cellHeight - ((gridHeight * cellHeight) - height);

    var fillTintColor;

    var showCells = src.isFilled;
    var showAltCells = src.showAltCells;
    var showOutline = src.isStroked;

    var cellPadding = src.cellPadding;

    var lineWidth = src.lineWidth;
    var halfLineWidth = lineWidth / 2;

    var x = 0;
    var y = 0;
    var r = 0;
    var cw = 0;
    var ch = 0;

    if (cellPadding)
    {
        cellWidthA -= cellPadding * 2;
        cellHeightA -= cellPadding * 2;

        cellWidthB -= cellPadding * 2;
        cellHeightB -= cellPadding * 2;
    }

    var gradient = null;

    if (showCells && src.fillGradient)
    {
        // The gradient lies across the whole Grid, and each cell is a
        // window on to it. A gradient which has no length draws nothing.
        gradient = GradientWebGL(drawingContext, submitterNode, src.fillGradient, alpha, 0, 0);

        showCells = !!gradient;
    }

    if (showCells && (gradient || src.fillAlpha > 0))
    {
        fillTintColor = Utils.getTintAppendFloatAlpha(src.fillColor, src.fillAlpha * alpha);

        for (y = 0; y < gridHeight; y++)
        {
            if (showAltCells)
            {
                r = y % 2;
            }

            for (x = 0; x < gridWidth; x++)
            {
                if (showAltCells && r)
                {
                    r = 0;
                    continue;
                }

                r++;

                cw = (x < gridWidth - 1) ? cellWidthA : cellWidthB;
                ch = (y < gridHeight - 1) ? cellHeightA : cellHeightB;

                if (cw > 0 && ch > 0)
                {
                    DrawRect(
                        drawingContext, calcMatrix, fillRectNode, submitterNode, gradient,
                        x * cellWidth + cellPadding, y * cellHeight + cellPadding,
                        cw, ch,
                        fillTintColor,
                        src.lighting
                    );
                }
            }
        }
    }

    if (showAltCells && src.altFillAlpha > 0)
    {
        fillTintColor = Utils.getTintAppendFloatAlpha(src.altFillColor, src.altFillAlpha * alpha);

        for (y = 0; y < gridHeight; y++)
        {
            if (showAltCells)
            {
                r = y % 2;
            }

            for (x = 0; x < gridWidth; x++)
            {
                if (showAltCells && !r)
                {
                    r = 1;
                    continue;
                }

                r = 0;

                cw = (x < gridWidth - 1) ? cellWidthA : cellWidthB;
                ch = (y < gridHeight - 1) ? cellHeightA : cellHeightB;

                if (cw > 0 && ch > 0)
                {
                    fillRectNode.run(
                        drawingContext,
                        calcMatrix,
                        submitterNode,
                        x * cellWidth + cellPadding, y * cellHeight + cellPadding,
                        cw, ch,
                        fillTintColor, fillTintColor, fillTintColor, fillTintColor
                    );
                }
            }
        }
    }

    gradient = null;

    if (showOutline && src.strokeGradient)
    {
        gradient = GradientWebGL(drawingContext, submitterNode, src.strokeGradient, alpha, 0, 0, true);

        showOutline = !!gradient;
    }

    if (showOutline && (gradient || src.strokeAlpha > 0))
    {
        var color = Utils.getTintAppendFloatAlpha(src.strokeColor, src.strokeAlpha * alpha);

        var start = src.strokeOutside ? 0 : 1;

        for (x = start; x < gridWidth; x++)
        {
            var x1 = x * cellWidth - halfLineWidth;

            DrawRect(
                drawingContext, calcMatrix, fillRectNode, submitterNode, gradient,
                x1, 0,
                lineWidth, height,
                color
            );
        }

        for (y = start; y < gridHeight; y++)
        {
            var y1 = y * cellHeight - halfLineWidth;

            DrawRect(
                drawingContext, calcMatrix, fillRectNode, submitterNode, gradient,
                0, y1,
                width, lineWidth,
                color
            );
        }

        // Render remaining outer strokes.
        if (src.strokeOutside && src.strokeOutsideIncomplete)
        {
            if (width > halfLineWidth)
            {
                DrawRect(
                    drawingContext, calcMatrix, fillRectNode, submitterNode, gradient,
                    width - halfLineWidth, 0,
                    lineWidth, height,
                    color
                );
            }

            if (height > halfLineWidth)
            {
                DrawRect(
                    drawingContext, calcMatrix, fillRectNode, submitterNode, gradient,
                    0, height - halfLineWidth,
                    width, lineWidth,
                    color
                );
            }
        }
    }
};

module.exports = GridWebGLRenderer;

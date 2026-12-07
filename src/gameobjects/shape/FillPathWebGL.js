/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var GradientWebGL = require('./GradientWebGL');
var Utils = require('../../renderer/webgl/Utils');

//  The vertices and colors of the path being drawn.
//  They are used again for every Shape, so they are only as long
//  as the longest path drawn so far, and may hold values from another Shape
//  after the end of this one. The indexes never refer to those.
var vertices = [];
var colors = [];

//  Where each vertex is in the gradient the path is filled with.
var coords = [];

/**
 * Renders a filled path for the given Shape.
 * If the Shape has a gradient to fill with, the path is filled with that.
 *
 * @method Phaser.GameObjects.Shape#FillPathWebGL
 * @since 3.13.0
 * @private
 *
 * @param {Phaser.Renderer.WebGL.DrawingContext} drawingContext - The current drawing context.
 * @param {Phaser.Renderer.WebGL.RenderNodes.BatchHandlerTriFlat} submitter - The Submitter node to use.
 * @param {Phaser.GameObjects.Components.TransformMatrix} calcMatrix - The transform matrix used to get the position values.
 * @param {Phaser.GameObjects.Shape} src - The Game Object shape being rendered in this call.
 * @param {number} alpha - The base alpha value.
 * @param {number} dx - The source displayOriginX.
 * @param {number} dy - The source displayOriginY.
 */
var FillPathWebGL = function (drawingContext, submitter, calcMatrix, src, alpha, dx, dy)
{
    // This is very similar to the FillPath RenderNode, but it already
    // has access to the Earcut indexes, so it doesn't need to calculate them.

    var path = src.pathData;
    var pathIndexes = src.pathIndexes;

    var length = path.length;
    var pathIndex, pointX, pointY, x, y;

    var verticesIndex = 0;
    var colorsIndex = 0;

    if (src.fillGradient)
    {
        var gradient = GradientWebGL(drawingContext, submitter, src.fillGradient, alpha, dx, dy);

        if (!gradient)
        {
            return;
        }

        var values = gradient.values;

        for (pathIndex = 0; pathIndex < length; pathIndex += 2)
        {
            pointX = path[pathIndex] - dx;
            pointY = path[pathIndex + 1] - dy;

            coords[verticesIndex] = values[0] * pointX + values[2] * pointY + values[4];
            coords[verticesIndex + 1] = values[1] * pointX + values[3] * pointY + values[5];

            vertices[verticesIndex++] = calcMatrix.getX(pointX, pointY);
            vertices[verticesIndex++] = calcMatrix.getY(pointX, pointY);
        }

        gradient.node.batchGradient(
            drawingContext,
            pathIndexes,
            vertices,
            coords,
            values[6],
            values[7],
            gradient.tint,
            src.lighting
        );

        return;
    }

    var fillTintColor = Utils.getTintAppendFloatAlpha(src.fillColor, src.fillAlpha * alpha);

    for (pathIndex = 0; pathIndex < length; pathIndex += 2)
    {
        pointX = path[pathIndex] - dx;
        pointY = path[pathIndex + 1] - dy;

        // Transform the point.
        x = calcMatrix.getX(pointX, pointY);
        y = calcMatrix.getY(pointX, pointY);

        vertices[verticesIndex++] = x;
        vertices[verticesIndex++] = y;
        colors[colorsIndex++] = fillTintColor;
    }

    submitter.batch(
        drawingContext,
        pathIndexes,
        vertices,
        colors,
        src.lighting
    );
};

module.exports = FillPathWebGL;

/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

//  The indexes of a rectangle and of a triangle.
var rectangleIndexes = [ 0, 1, 2, 2, 3, 0 ];
var triangleIndexes = [ 0, 1, 2 ];

//  Where each corner is on the screen, and where it is in the gradient.
//  These are used again every time.
var vertices = [ 0, 0, 0, 0, 0, 0, 0, 0 ];
var coords = [ 0, 0, 0, 0, 0, 0, 0, 0 ];

/**
 * Fills a rectangle or a triangle with a gradient, in the WebGL Renderer.
 *
 * @function Phaser.GameObjects.Graphics.BatchGradientWebGL
 * @private
 * @since 4.3.0
 *
 * @param {Phaser.Renderer.WebGL.RenderNodes.BatchHandlerShape} node - The node which draws the gradient.
 * @param {Phaser.Renderer.WebGL.DrawingContext} drawingContext - The current drawing context.
 * @param {Phaser.GameObjects.Components.TransformMatrix} matrix - The matrix which takes the corners to the screen.
 * @param {number[]} points - The x and y of each corner. A rectangle has four, in order around it. A triangle has three.
 * @param {number} count - The number of corners, which is 3 or 4.
 * @param {number[]} gradient - The gradient, as the eight values which `BatchHandlerShape.batchShape` takes.
 * @param {number} tint - The tint to multiply the gradient by, as a Uint32 value. This is white, with the alpha of the Game Object.
 * @param {object|false} lighting - The lighting configuration, or `false` if lighting is disabled.
 */
var BatchGradientWebGL = function (node, drawingContext, matrix, points, count, gradient, tint, lighting)
{
    for (var i = 0; i < count * 2; i += 2)
    {
        var x = points[i];
        var y = points[i + 1];

        vertices[i] = matrix.getX(x, y);
        vertices[i + 1] = matrix.getY(x, y);
        coords[i] = gradient[0] * x + gradient[2] * y + gradient[4];
        coords[i + 1] = gradient[1] * x + gradient[3] * y + gradient[5];
    }

    node.batchGradient(
        drawingContext,
        (count === 4) ? rectangleIndexes : triangleIndexes,
        vertices,
        coords,
        gradient[6],
        gradient[7],
        tint,
        lighting
    );
};

module.exports = BatchGradientWebGL;

/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var SetGradientValues = require('../graphics/SetGradientValues');
var Utils = require('../../renderer/webgl/Utils');

//  What the renderer needs to draw the gradient a Shape is filled with, and
//  the one it is stroked with. They are used again for every Shape.
//  `values` is the gradient, as the eight values which
//  `BatchHandlerShape.batchShape` takes. `node` is the node which draws it.
//  `tint` is white, with the alpha of the Shape.
var fill = { values: [ 0, 0, 0, 0, 0, 0, 0, 0 ], node: null, tint: 0 };
var stroke = { values: [ 0, 0, 0, 0, 0, 0, 0, 0 ], node: null, tint: 0 };

/**
 * Gets the gradient which a Shape is filled or stroked with ready to be
 * drawn by the WebGL Renderer. Call this just before the gradient is drawn,
 * every time it is drawn, because the place its colors are kept can change.
 *
 * @function GradientWebGL
 * @since 4.3.0
 * @private
 *
 * @param {Phaser.Renderer.WebGL.DrawingContext} drawingContext - The current drawing context.
 * @param {Phaser.Renderer.WebGL.RenderNodes.BatchHandlerTriFlat} submitter - The Submitter node of the Shape. It draws the gradient if it can. If not, the `BatchHandlerShape` node does.
 * @param {Phaser.Types.GameObjects.Graphics.Gradient} gradient - The gradient.
 * @param {number} alpha - The alpha of the Shape.
 * @param {number} offsetX - How far the positions which are drawn are to the left of where they are in the coordinates of the Shape.
 * @param {number} offsetY - How far the positions which are drawn are above where they are in the coordinates of the Shape.
 * @param {boolean} [forStroke=false] - Is this the gradient the Shape is stroked with?
 *
 * @return {?object} The `values`, `node` and `tint` to draw the gradient with, or `null` if the gradient has no length, and so nothing is to be drawn.
 */
var GradientWebGL = function (drawingContext, submitter, gradient, alpha, offsetX, offsetY, forStroke)
{
    var state = (forStroke) ? stroke : fill;
    var radial = gradient.radial;

    var drawn = SetGradientValues(
        state.values,
        radial,
        gradient.x0,
        gradient.y0,
        (radial) ? gradient.r0 : gradient.x1,
        (radial) ? gradient.r1 : gradient.y1,
        offsetX,
        offsetY
    );

    if (!drawn)
    {
        return null;
    }

    var node = (submitter.batchGradient) ? submitter : drawingContext.renderer.renderNodes.getNode('BatchHandlerShape');

    state.node = node;
    state.values[7] = node.getGradientRow(drawingContext, gradient.stops);
    state.tint = Utils.getTintAppendFloatAlpha(0xffffff, alpha);

    return state;
};

module.exports = GradientWebGL;

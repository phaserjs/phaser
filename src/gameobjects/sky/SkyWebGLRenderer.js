/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

/**
 * Renders this Game Object with the WebGL Renderer to the given Camera.
 * The object will not render if any of its renderFlags are set or it is being actively filtered out by the Camera.
 * This method should not be called directly. It is a utility function of the Render module.
 *
 * @method Phaser.GameObjects.Sky#renderWebGL
 * @since 4.3.0
 * @private
 *
 * @param {Phaser.Renderer.WebGL.WebGLRenderer} renderer - A reference to the current active WebGL renderer.
 * @param {Phaser.GameObjects.Sky} src - The Game Object being rendered in this call.
 * @param {Phaser.Renderer.WebGL.DrawingContext} drawingContext - The current drawing context.
 * @param {Phaser.GameObjects.Components.TransformMatrix} parentMatrix - This transform matrix is defined if the game object is nested
 */
var SkyWebGLRenderer = function (renderer, src, drawingContext, parentMatrix)
{
    var camera = src._camera || drawingContext.camera;
    var renderToTexture = src.renderToTexture;
    var renderNode = src.renderNode;

    drawingContext.camera.addToRenderList(src);

    if (renderToTexture)
    {
        drawingContext = src.drawingContext;

        if (drawingContext.width !== src.width || drawingContext.height !== src.height)
        {
            drawingContext.resize(src.width, src.height);
            drawingContext.camera.setSize(src.width, src.height);
        }

        drawingContext.use();
    }

    renderNode.run(drawingContext, src, parentMatrix);

    if (src.stars.length > 0)
    {
        //  The stars are drawn in the space of the Sky, which the bands have just been drawn in
        src.starsNode.run(drawingContext, src, camera, (renderToTexture) ? null : renderNode.transformerNode.quad);
    }

    if (renderToTexture)
    {
        drawingContext.release();
    }
};

module.exports = SkyWebGLRenderer;

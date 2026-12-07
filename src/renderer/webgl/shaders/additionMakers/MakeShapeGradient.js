/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

/**
 * Return a ShaderAdditionConfig which lets the `Shape` shader draw a shape
 * with a gradient. The colors of the gradient are read from a texture,
 * so the shader needs a sampler, and a varying for where each pixel is in
 * the gradient, which it has no use for otherwise.
 *
 * `BatchHandlerShape` creates this disabled, and enables it the first time
 * it is given a gradient to draw.
 *
 * @function Phaser.Renderer.WebGL.ShaderAdditionMakers.MakeShapeGradient
 * @since 4.3.0
 * @param {boolean} [disable=false] - Whether to disable the shader addition on creation.
 * @returns {Phaser.Types.Renderer.WebGL.ShaderAdditionConfig} The shader addition configuration.
 */
var MakeShapeGradient = function (disable)
{
    return {
        name: 'ShapeGradient',
        additions: {
            vertexDefine: '#define FEATURE_GRADIENT',
            fragmentDefine: '#define FEATURE_GRADIENT'
        },
        tags: [ 'GRADIENT' ],
        disable: !!disable
    };
};

module.exports = MakeShapeGradient;

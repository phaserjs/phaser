/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

/**
 * Provides the clean alpha property of a Game Object, which fades the
 * whole object as one image, rather than fading each of the things it draws.
 * Should be applied as a mixin and not used directly.
 *
 * It is for Game Objects which draw more than one thing, and which have the
 * `AlphaSingle`, `Filters` and `RenderSteps` components.
 *
 * @namespace Phaser.GameObjects.Components.CleanAlpha
 * @since 4.3.0
 */
var CleanAlpha = {

    /**
     * Private internal value. Holds the clean alpha setting.
     *
     * @name Phaser.GameObjects.Components.CleanAlpha#_cleanAlpha
     * @type {boolean}
     * @private
     * @default false
     * @since 4.3.0
     */
    _cleanAlpha: false,

    /**
     * Should this Game Object be faded as one image, when its alpha is below 1?
     *
     * The alpha of a Game Object is normally given to each thing it draws.
     * So where two of them overlap, the one underneath shows through the one
     * on top, and the overlap is darker than the rest. You see this where a
     * line crosses a fill, such as the outline of a shape which is filled
     * and stroked, and where two shapes of a Graphics object overlap.
     *
     * With clean alpha, the object is drawn at an alpha of 1 to a texture,
     * and the texture is then drawn once, at the alpha of the object.
     * What you see is the object as it looks at an alpha of 1, faded evenly.
     *
     * This only changes how the alpha of the Game Object is applied, which
     * includes the alpha of a Container it is in. A fill or a line which has
     * an alpha of its own, such as the one given to `Graphics.fillStyle`,
     * still shows what is underneath it.
     *
     * It has a cost, so only set it on objects which need it. While the alpha
     * of the object is below 1, it is drawn to a texture the size of the
     * Camera, and that texture is then drawn to the screen. So the object
     * can't share a draw call with the objects around it, its texture takes
     * a draw call of its own, and the GPU draws an area the size of the
     * Camera for each object. An object with an alpha of 1 is drawn as
     * normal, at no cost.
     *
     * Clean alpha uses the filters of the Game Object, and calls
     * `enableFilters` when it is set. If the object has filters of its own,
     * they are drawn at an alpha of 1, and the result is faded.
     * It has no effect while `renderFilters` is `false`.
     *
     * This is a WebGL only feature. It has no effect in the Canvas Renderer.
     *
     * @name Phaser.GameObjects.Components.CleanAlpha#cleanAlpha
     * @type {boolean}
     * @default false
     * @webglOnly
     * @since 4.3.0
     */
    cleanAlpha: {

        get: function ()
        {
            return this._cleanAlpha;
        },

        set: function (value)
        {
            this._cleanAlpha = !!value;

            var renderer = (this.scene) ? this.scene.renderer : null;

            if (!value || !this.enableFilters || !renderer || !renderer.gl)
            {
                return;
            }

            this.enableFilters();

            var steps = this._renderSteps;

            if (steps.indexOf(this.renderWebGLCleanAlpha) === -1)
            {
                // This step has to run before the one which draws the filters.
                this.addRenderStep(this.renderWebGLCleanAlpha, steps.indexOf(this.renderWebGLFilters));
            }
        }

    },

    /**
     * Sets whether this Game Object is faded as one image, when its alpha
     * is below 1. See the `cleanAlpha` property for details.
     *
     * @method Phaser.GameObjects.Components.CleanAlpha#setCleanAlpha
     * @webglOnly
     * @since 4.3.0
     *
     * @param {boolean} [value=true] - Should this Game Object be faded as one image?
     *
     * @return {this} This Game Object instance.
     */
    setCleanAlpha: function (value)
    {
        if (value === undefined) { value = true; }

        this.cleanAlpha = value;

        return this;
    },

    /**
     * Renders this Game Object with clean alpha.
     *
     * It gives the alpha of the Game Object to its filter camera, which
     * draws the object to a texture, and sets the alpha of the object to 1
     * while it is drawn. Both are put back afterwards.
     *
     * This function's scope is not guaranteed, so it doesn't refer to `this`.
     *
     * @method Phaser.GameObjects.Components.CleanAlpha#renderWebGLCleanAlpha
     * @webglOnly
     * @since 4.3.0
     *
     * @param {Phaser.Renderer.WebGL.WebGLRenderer} renderer - The WebGL Renderer instance to render with.
     * @param {Phaser.GameObjects.GameObject} gameObject - The Game Object being rendered.
     * @param {Phaser.Renderer.WebGL.DrawingContext} drawingContext - The current drawing context.
     * @param {Phaser.GameObjects.Components.TransformMatrix} [parentMatrix] - The parent matrix of the Game Object, if it has one.
     * @param {number} [renderStep=0] - The index of this function in the Game Object's list of render processes.
     * @param {Phaser.GameObjects.GameObject[]} [displayList] - The display list which is currently being rendered.
     * @param {number} [displayListIndex] - The index of the Game Object within the display list.
     */
    renderWebGLCleanAlpha: function (renderer, gameObject, drawingContext, parentMatrix, renderStep, displayList, displayListIndex)
    {
        var alpha = gameObject.alpha;
        var filterCamera = gameObject.filterCamera;

        if (!gameObject._cleanAlpha || alpha >= 1 || !filterCamera || !gameObject.renderFilters)
        {
            gameObject.renderWebGLStep(renderer, gameObject, drawingContext, parentMatrix, renderStep + 1, displayList, displayListIndex);

            return;
        }

        var cameraAlpha = filterCamera.alpha;
        var forceComposite = gameObject.filtersForceComposite;
        var focusContext = gameObject.filtersFocusContext;
        var filters = filterCamera.filters;

        if (
            gameObject.filtersAutoFocus &&
            filters.internal.getActive().length === 0 &&
            filters.external.getActive().length === 0
        )
        {
            // With no filters to draw, the texture can be the size of the
            // Camera, so that nothing the object draws is cut off by it.
            // A line reaches outside the size of a Shape, for one.
            gameObject.filtersFocusContext = true;
        }

        gameObject.filtersForceComposite = true;
        gameObject.alpha = 1;
        filterCamera.alpha = cameraAlpha * alpha;

        gameObject.renderWebGLStep(renderer, gameObject, drawingContext, parentMatrix, renderStep + 1, displayList, displayListIndex);

        filterCamera.alpha = cameraAlpha;
        gameObject.alpha = alpha;
        gameObject.filtersForceComposite = forceComposite;
        gameObject.filtersFocusContext = focusContext;
    }

};

module.exports = CleanAlpha;

/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 */

var DefaultGraphicsNodes = require('../../renderer/webgl/renderNodes/defaults/DefaultGraphicsNodes');
var DefaultGraphicsSDFNodes = require('../../renderer/webgl/renderNodes/defaults/DefaultGraphicsSDFNodes');
var Class = require('../../utils/Class');
var Components = require('../components');
var GameObject = require('../GameObject');
var Line = require('../../geom/line/Line');

/**
 * @classdesc
 * The Shape Game Object is a base class for the various built-in shape types, such as the Arc, Star, Polygon,
 * Rectangle, and Triangle. It provides a common interface for managing fill color, stroke color, line width,
 * and the precomputed path data used when rendering.
 *
 * You cannot add a Shape directly to your Scene. Instead, use one of the built-in subclasses, or extend this
 * class to create your own custom Shape types with their own geometry logic.
 *
 * Shape objects share the same render batch as the Graphics Game Object when rendering in WebGL.
 * They do not support gradients, path smoothing thresholds, or other advanced Graphics features.
 * In return, they store precomputed internal geometry data which allows them to render more efficiently
 * than dynamically-constructed Graphics objects.
 *
 * @class Shape
 * @extends Phaser.GameObjects.GameObject
 * @memberof Phaser.GameObjects
 * @constructor
 * @since 3.13.0
 *
 * @extends Phaser.GameObjects.Components.AlphaSingle
 * @extends Phaser.GameObjects.Components.BlendMode
 * @extends Phaser.GameObjects.Components.CleanAlpha
 * @extends Phaser.GameObjects.Components.Depth
 * @extends Phaser.GameObjects.Components.GetBounds
 * @extends Phaser.GameObjects.Components.Mask
 * @extends Phaser.GameObjects.Components.Origin
 * @extends Phaser.GameObjects.Components.RenderNodes
 * @extends Phaser.GameObjects.Components.ScrollFactor
 * @extends Phaser.GameObjects.Components.Transform
 * @extends Phaser.GameObjects.Components.Visible
 *
 * @param {Phaser.Scene} scene - The Scene to which this Game Object belongs. A Game Object can only belong to one Scene at a time.
 * @param {string} [type] - The internal type of the Shape.
 * @param {any} [data] - The data of the source shape geometry, if any.
 */
var Shape = new Class({

    Extends: GameObject,

    Mixins: [
        Components.AlphaSingle,
        Components.BlendMode,
        Components.CleanAlpha,
        Components.Depth,
        Components.GetBounds,
        Components.Lighting,
        Components.Mask,
        Components.Origin,
        Components.RenderNodes,
        Components.ScrollFactor,
        Components.Transform,
        Components.Visible
    ],

    initialize:

    function Shape (scene, type, data)
    {
        if (type === undefined) { type = 'Shape'; }

        GameObject.call(this, scene, type);

        /**
         * The source Shape data. Typically a geometry object.
         * You should not manipulate this directly.
         *
         * @name Phaser.GameObjects.Shape#geom
         * @type {any}
         * @readonly
         * @since 3.13.0
         */
        this.geom = data;

        /**
         * Holds the polygon path data for filled rendering.
         *
         * @name Phaser.GameObjects.Shape#pathData
         * @type {number[]}
         * @readonly
         * @since 3.13.0
         */
        this.pathData = [];

        /**
         * Holds the earcut polygon path index data for filled rendering.
         *
         * @name Phaser.GameObjects.Shape#pathIndexes
         * @type {number[]}
         * @readonly
         * @since 3.13.0
         */
        this.pathIndexes = [];

        /**
         * The fill color used by this Shape, as a hex value (e.g., 0xff0000 for red).
         * Only used when `isFilled` is `true`. Set via `setFillStyle`.
         *
         * @name Phaser.GameObjects.Shape#fillColor
         * @type {number}
         * @since 3.13.0
         */
        this.fillColor = 0xffffff;

        /**
         * The alpha applied to the fill of this Shape, in the range 0 (fully transparent) to 1 (fully opaque).
         * Only used when `isFilled` is `true`. Set via `setFillStyle`.
         *
         * @name Phaser.GameObjects.Shape#fillAlpha
         * @type {number}
         * @since 3.13.0
         */
        this.fillAlpha = 1;

        /**
         * The stroke color used by this Shape, as a hex value (e.g., 0x00ff00 for green).
         * Only used when `isStroked` is `true`. Set via `setStrokeStyle`.
         *
         * @name Phaser.GameObjects.Shape#strokeColor
         * @type {number}
         * @since 3.13.0
         */
        this.strokeColor = 0xffffff;

        /**
         * The alpha applied to the stroke of this Shape, in the range 0 (fully transparent) to 1 (fully opaque).
         * Only used when `isStroked` is `true`. Set via `setStrokeStyle`.
         *
         * @name Phaser.GameObjects.Shape#strokeAlpha
         * @type {number}
         * @since 3.13.0
         */
        this.strokeAlpha = 1;

        /**
         * The width of the stroke line for this Shape, in pixels.
         * Only used when `isStroked` is `true`. Set via `setStrokeStyle`.
         *
         * @name Phaser.GameObjects.Shape#lineWidth
         * @type {number}
         * @since 3.13.0
         */
        this.lineWidth = 1;

        /**
         * Controls if this Shape is filled or not.
         * Note that some Shapes do not support being filled (such as Line shapes)
         *
         * @name Phaser.GameObjects.Shape#isFilled
         * @type {boolean}
         * @since 3.13.0
         */
        this.isFilled = false;

        /**
         * Controls if this Shape is stroked or not.
         * Note that some Shapes do not support being stroked (such as Iso Box shapes)
         *
         * @name Phaser.GameObjects.Shape#isStroked
         * @type {boolean}
         * @since 3.13.0
         */
        this.isStroked = false;

        /**
         * Controls if this Shape path is closed during rendering when stroked.
         * Note that some Shapes are always closed when stroked (such as Ellipse shapes)
         *
         * @name Phaser.GameObjects.Shape#closePath
         * @type {boolean}
         * @since 3.13.0
         */
        this.closePath = true;

        /**
         * Should this Shape have hard edges, when it is drawn as a signed
         * distance field?
         *
         * When the `render.sdfShapes` game config setting is on, which it is
         * by default, an Arc, an Ellipse, a Line, a Rectangle which is
         * rounded or stroked, and the stroke of a Curve, Polygon, Star or
         * Triangle, are drawn with an edge which is smoothed across one
         * pixel. Set this to `true` and every pixel is either inside the
         * Shape or outside it. The Shape is still perfectly round.
         *
         * Use it when this Shape is a mask which needs a sharp edge, or for
         * pixel art. A Shape which is drawn by a Stencil always has hard
         * edges, so it isn't needed there.
         *
         * It has no effect on a Shape which is drawn with triangles,
         * or in the Canvas Renderer.
         *
         * @name Phaser.GameObjects.Shape#hardEdges
         * @type {boolean}
         * @default false
         * @webglOnly
         * @since 4.3.0
         */
        this.hardEdges = false;

        /**
         * The miter limit of this Shape. It decides how the joins of its
         * stroke are drawn.
         *
         * Where two lines of the stroke meet, their outside edges carry on
         * until they meet too, which makes a point. This is a miter join.
         * The sharper the turn, the longer the point. The miter limit is how
         * long the point may be, from the inside corner of the join to its
         * tip, as a multiple of the width of the line. A join whose point
         * would be longer than that is cut off instead, straight across from
         * one edge to the other, which is a bevel join.
         *
         * The default is 10, which is the default of the Canvas API. Every
         * join has a point, unless the stroke turns back on itself at less
         * than about 11 degrees. A value of 2 cuts off the joins which are
         * sharper than 60 degrees.
         *
         * Set it to 1 and every join is cut off. This is how Phaser drew
         * the strokes of Shapes in WebGL before version 4.3, so set it if
         * you prefer that, or if your game was made to look right with it:
         *
         * ```javascript
         * const star = this.add.star(400, 300, 5, 60, 120);
         *
         * star.setStrokeStyle(8, 0xffcc00);
         * star.setMiterLimit(1);
         * ```
         *
         * It applies to the stroke of a Curve, Polygon, Star or Triangle,
         * and of an Arc or Ellipse which has straight lines in its path.
         * A Rectangle always has square corners. A value below 1 is treated
         * as 1.
         *
         * In WebGL, it has no effect when the `render.sdfShapes` game config
         * setting is off. The joins are then always cut off.
         *
         * @name Phaser.GameObjects.Shape#miterLimit
         * @type {number}
         * @default 10
         * @since 4.3.0
         */
        this.miterLimit = 10;

        /**
         * Private internal value.
         * A Line used when parsing internal path data to avoid constant object re-creation.
         *
         * @name Phaser.GameObjects.Shape#_tempLine
         * @type {Phaser.Geom.Line}
         * @private
         * @since 3.13.0
         */
        this._tempLine = new Line();

        /**
         * The native (un-scaled) width of this Game Object.
         *
         * Changing this value will not change the size that the Game Object is rendered in-game.
         * For that you need to either set the scale of the Game Object (`setScale`) or use
         * the `displayWidth` property.
         *
         * @name Phaser.GameObjects.Shape#width
         * @type {number}
         * @since 3.13.0
         */
        this.width = 0;

        /**
         * The native (un-scaled) height of this Game Object.
         *
         * Changing this value will not change the size that the Game Object is rendered in-game.
         * For that you need to either set the scale of the Game Object (`setScale`) or use
         * the `displayHeight` property.
         *
         * @name Phaser.GameObjects.Shape#height
         * @type {number}
         * @since 3.0.0
         */
        this.height = 0;

        if (this.enableFilters)
        {
            // Prevent Shape stroke from being cut off in filters.
            this.filtersFocusContext = true;
        }

        this.initRenderNodes(this._defaultRenderNodesMap);
    },

    /**
     * The default render nodes for this Game Object.
     *
     * @name Phaser.GameObjects.Shape#_defaultRenderNodesMap
     * @type {Map<string, string>}
     * @private
     * @webglOnly
     * @readonly
     * @since 4.0.0
     */
    _defaultRenderNodesMap: {
        get: function ()
        {
            var renderer = this.scene.sys.renderer;

            return (renderer && renderer.config && renderer.config.sdfShapes) ? DefaultGraphicsSDFNodes : DefaultGraphicsNodes;
        }
    },

    /**
     * Sets the fill color and alpha for this Shape.
     *
     * If you wish for the Shape to not be filled then call this method with no arguments, or just set `isFilled` to `false`.
     *
     * Note that some Shapes do not support fill colors, such as the Line shape.
     *
     * This call can be chained.
     *
     * @method Phaser.GameObjects.Shape#setFillStyle
     * @since 3.13.0
     *
     * @param {number} [color] - The color used to fill this shape. If not provided the Shape will not be filled.
     * @param {number} [alpha=1] - The alpha value used when filling this shape, if a fill color is given.
     *
     * @return {this} This Game Object instance.
     */
    setFillStyle: function (color, alpha)
    {
        if (alpha === undefined) { alpha = 1; }

        if (color === undefined)
        {
            this.isFilled = false;
        }
        else
        {
            this.fillColor = color;
            this.fillAlpha = alpha;
            this.isFilled = true;
        }

        return this;
    },

    /**
     * Sets the stroke color and alpha for this Shape.
     *
     * If you wish for the Shape to not be stroked then call this method with no arguments, or just set `isStroked` to `false`.
     *
     * Note that some Shapes do not support being stroked, such as the Iso Box shape.
     *
     * This call can be chained.
     *
     * @method Phaser.GameObjects.Shape#setStrokeStyle
     * @since 3.13.0
     *
     * @param {number} [lineWidth] - The width of line to stroke with. If not provided or undefined the Shape will not be stroked.
     * @param {number} [color] - The color used to stroke this shape. If not provided the Shape will not be stroked.
     * @param {number} [alpha=1] - The alpha value used when stroking this shape, if a stroke color is given.
     *
     * @return {this} This Game Object instance.
     */
    setStrokeStyle: function (lineWidth, color, alpha)
    {
        if (alpha === undefined) { alpha = 1; }

        if (lineWidth === undefined)
        {
            this.isStroked = false;
        }
        else
        {
            this.lineWidth = lineWidth;
            this.strokeColor = color;
            this.strokeAlpha = alpha;
            this.isStroked = true;
        }

        return this;
    },

    /**
     * Sets whether this Shape has hard edges when it is drawn as a signed
     * distance field, rather than edges which are smoothed across one pixel.
     * See the `hardEdges` property for details.
     *
     * @method Phaser.GameObjects.Shape#setHardEdges
     * @webglOnly
     * @since 4.3.0
     *
     * @param {boolean} [value=true] - `true` for hard edges, `false` for smooth edges.
     *
     * @return {this} This Game Object instance.
     */
    setHardEdges: function (value)
    {
        if (value === undefined) { value = true; }

        this.hardEdges = value;

        return this;
    },

    /**
     * Sets the miter limit of this Shape, which decides whether the joins
     * of its stroke come to a point, or are cut off. 10 gives every join a
     * point, unless it is very sharp, and is the default. 1 cuts every join
     * off, which is how Phaser drew them in WebGL before version 4.3.
     * See the `miterLimit` property for details.
     *
     * @method Phaser.GameObjects.Shape#setMiterLimit
     * @since 4.3.0
     *
     * @param {number} [value=10] - The miter limit. A value below 1 is treated as 1.
     *
     * @return {this} This Game Object instance.
     */
    setMiterLimit: function (value)
    {
        if (value === undefined) { value = 10; }

        this.miterLimit = value;

        return this;
    },

    /**
     * Sets if this Shape path is closed during rendering when stroked.
     * Note that some Shapes are always closed when stroked (such as Ellipse shapes)
     *
     * This call can be chained.
     *
     * @method Phaser.GameObjects.Shape#setClosePath
     * @since 3.13.0
     *
     * @param {boolean} value - Set to `true` if the Shape should be closed when stroked, otherwise `false`.
     *
     * @return {this} This Game Object instance.
     */
    setClosePath: function (value)
    {
        this.closePath = value;

        return this;
    },

    /**
     * Sets the internal size of this Game Object, as used for frame or physics body creation.
     *
     * This will not change the size that the Game Object is rendered in-game.
     * For that you need to either set the scale of the Game Object (`setScale`) or call the
     * `setDisplaySize` method, which is the same thing as changing the scale but allows you
     * to do so by giving pixel values.
     *
     * If you have enabled this Game Object for input, changing the size will also change the
     * size of the default hit area. If you have assigned a custom input hit area, it will _not_
     * change. To do this you should adjust the `input.hitArea` object directly.
     *
     * @method Phaser.GameObjects.Shape#setSize
     * @private
     * @since 3.13.0
     *
     * @param {number} width - The width of this Game Object.
     * @param {number} height - The height of this Game Object.
     *
     * @return {this} This Game Object instance.
     */
    setSize: function (width, height)
    {
        this.width = width;
        this.height = height;

        var input = this.input;

        if (input && !input.customHitArea)
        {
            input.hitArea.width = width;
            input.hitArea.height = height;
        }

        return this;
    },

    /**
     * Sets the displayed pixel size of this Shape by adjusting its `scaleX` and `scaleY` properties
     * relative to its native width and height. This is equivalent to calling `setScale` but lets you
     * specify the desired rendered dimensions in pixels rather than as a scale multiplier.
     *
     * This call can be chained.
     *
     * @method Phaser.GameObjects.Shape#setDisplaySize
     * @since 3.53.0
     *
     * @param {number} width - The display width of this Shape, in pixels.
     * @param {number} height - The display height of this Shape, in pixels.
     *
     * @return {this} This Shape instance.
     */
    setDisplaySize: function (width, height)
    {
        this.displayWidth = width;
        this.displayHeight = height;

        return this;
    },

    /**
     * Internal destroy handler, called as part of the destroy process.
     *
     * @method Phaser.GameObjects.Shape#preDestroy
     * @protected
     * @since 3.13.0
     */
    preDestroy: function ()
    {
        this.geom = null;
        this._tempLine = null;
        this.pathData = [];
        this.pathIndexes = [];
    },

    /**
     * The displayed width of this Game Object.
     *
     * This value takes into account the scale factor.
     *
     * Setting this value will adjust the Game Object's scale property.
     *
     * @name Phaser.GameObjects.Shape#displayWidth
     * @type {number}
     * @since 3.13.0
     */
    displayWidth: {

        get: function ()
        {
            return this.scaleX * this.width;
        },

        set: function (value)
        {
            this.scaleX = value / this.width;
        }

    },

    /**
     * The displayed height of this Game Object.
     *
     * This value takes into account the scale factor.
     *
     * Setting this value will adjust the Game Object's scale property.
     *
     * @name Phaser.GameObjects.Shape#displayHeight
     * @type {number}
     * @since 3.13.0
     */
    displayHeight: {

        get: function ()
        {
            return this.scaleY * this.height;
        },

        set: function (value)
        {
            this.scaleY = value / this.height;
        }

    }

});

module.exports = Shape;

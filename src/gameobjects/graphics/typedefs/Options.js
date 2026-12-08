/**
 * Options for the Graphics Game Object.
 *
 * @typedef {object} Phaser.Types.GameObjects.Graphics.Options
 * @extends Phaser.Types.GameObjects.Graphics.Styles
 * @since 3.0.0
 *
 * @property {number} [x] - The x coordinate of the Graphics.
 * @property {number} [y] - The y coordinate of the Graphics.
 * @property {boolean} [cleanAlpha=false] - WebGL only. Should the Graphics be faded as one image when its alpha is below 1, so the shapes it draws don't show through each other? This sets its `cleanAlpha` property.
 * @property {boolean} [hardEdges=false] - WebGL only. Should the shapes the Graphics draws as signed distance fields have hard edges, rather than smooth ones?
 * @property {string} [lineJoin='miter'] - How the joins of a stroked path are drawn, which sets the `defaultLineJoin` property of the Graphics: `miter`, `bevel` or `round`.
 * @property {number} [miterLimit=10] - The miter limit of the Graphics, which sets its `defaultMiterLimit` property. 10 gives the joins of a stroked path a point. 1 cuts every join off, which is how they were drawn in WebGL before version 4.3.
 * @property {boolean} [add=false] - Add the Graphics to the Scene's Display List after creating it? Only read by `this.make.graphics`. Unlike most Game Object configs, this defaults to `false`.
 */

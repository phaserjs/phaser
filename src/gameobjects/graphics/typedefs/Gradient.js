/**
 * A gradient which a Shape Game Object is filled or stroked with. It is
 * made by the `setFillLinearGradient`, `setFillRadialGradient`,
 * `setStrokeLinearGradient` and `setStrokeRadialGradient` methods of the
 * Shape. The properties have the names the Canvas API gives them.
 * Don't change it once it is made: call the method again instead.
 *
 * @typedef {object} Phaser.Types.GameObjects.Graphics.Gradient
 * @since 4.3.0
 *
 * @property {boolean} radial - Is this a radial gradient? If not, it is a linear one.
 * @property {number} x0 - The x coordinate of the start of a linear gradient, or of the center of a radial one.
 * @property {number} y0 - The y coordinate of the start of a linear gradient, or of the center of a radial one.
 * @property {number} r0 - The radius of the inner circle of a radial gradient. A linear gradient doesn't use it.
 * @property {number} x1 - The x coordinate of the end of a linear gradient. A radial gradient doesn't use it.
 * @property {number} y1 - The y coordinate of the end of a linear gradient. A radial gradient doesn't use it.
 * @property {number} r1 - The radius of the outer circle of a radial gradient. A linear gradient doesn't use it.
 * @property {Phaser.Types.GameObjects.Graphics.GradientStops} stops - The colors of the gradient.
 */

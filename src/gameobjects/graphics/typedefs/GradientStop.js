/**
 * One of the colors of a gradient, for the gradient methods of a Graphics
 * object, such as `fillLinearGradient`, and of a Shape, such as
 * `setFillLinearGradient`.
 *
 * @typedef {object} Phaser.Types.GameObjects.Graphics.GradientStop
 * @since 4.3.0
 *
 * @property {number} [color=0xffffff] - The color of the gradient at this stop.
 * @property {number} [alpha=1] - The alpha of the gradient at this stop.
 * @property {number} [offset] - Where the stop is along the gradient, from 0 at its start to 1 at its end. A stop without an offset is spaced evenly between the stops on either side of it which have one. The first stop is at 0 and the last is at 1, unless they say otherwise. A stop can't be before the one in front of it, so an offset which is lower is raised to match.
 */

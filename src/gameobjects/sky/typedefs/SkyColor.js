/**
 * A color of a Sky. It is one of:
 *
 * - A color, such as `0xff0000`, `'#ff0000'` or `'rgb(255, 0, 0)'`.
 * - An array of a color, how far down the Sky it is as a percentage from 0 to 100, and its alpha from 0 to 1, such as `[ 0xff0000, 25 ]`. The percentage and the alpha are both optional.
 * - A `SkyColorStop` object.
 *
 * A color without a percentage is spaced evenly between its neighbors.
 *
 * @typedef {(string|number|Phaser.Types.Display.InputColorObject|Array.<(string|number|Phaser.Types.Display.InputColorObject)>|Phaser.Types.GameObjects.Sky.SkyColorStop)} Phaser.Types.GameObjects.Sky.SkyColor
 * @since 4.3.0
 */

/**
 * @typedef {object} Phaser.Types.GameObjects.Text.TextConfig
 * @extends Phaser.Types.GameObjects.GameObjectConfig
 * @since 3.0.0
 *
 * @property {(string|string[])} [text] - The text this Text object will display. An array of strings is shown with each string on its own line.
 * @property {Phaser.Types.GameObjects.Text.TextStyle} [style] - The Text style configuration object. This object isn't changed.
 * @property {(number|Phaser.Types.GameObjects.Text.TextPadding)} [padding] - A Text Padding object, or a number to pad all four sides by. It is used in place of the `padding` of the style.
 * @property {number} [resolution] - The resolution of the Text, which is set with `Text.setResolution`, in place of the `resolution` of the style.
 * @property {boolean} [autoRound=true] - Whether to automatically round line positions.
 */

/**
 * @typedef {object} Phaser.Types.GameObjects.BitmapText.RetroFontConfig
 * @since 3.6.0
 * 
 * @property {string} image - The key of the image containing the font.
 * @property {object} [offset] - The offset of the font set in the image, as `{ x, y }`.
 * @property {number} [offset.x=0] - If the font set doesn't start at the top left of the given image, specify the X coordinate offset here.
 * @property {number} [offset.y=0] - If the font set doesn't start at the top left of the given image, specify the Y coordinate offset here.
 * @property {number} width - The width of each character in the font set.
 * @property {number} height - The height of each character in the font set.
 * @property {string} chars - The characters used in the font set, in display order. You can use the TEXT_SET consts for common font set arrangements.
 * @property {number} [charsPerRow] - The number of characters per row in the font set. If not given charsPerRow will be the image width / characterWidth.
 * @property {object} [spacing] - The spacing between the characters in the font set, as `{ x, y }`.
 * @property {number} [spacing.x=0] - If the characters in the font set have horizontal spacing between them set the required amount here.
 * @property {number} [spacing.y=0] - If the characters in the font set have vertical spacing between them set the required amount here.
 * @property {number} [lineSpacing=0] - The amount of vertical space to add to the line height of the font.
*/

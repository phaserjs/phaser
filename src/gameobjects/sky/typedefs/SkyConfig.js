/**
 * @typedef {object} Phaser.Types.GameObjects.Sky.SkyConfig
 * @since 4.3.0
 *
 * @property {(string|Phaser.Types.GameObjects.Sky.SkyColor|Phaser.Types.GameObjects.Sky.SkyColor[])} [colors='day'] - The colors of the Sky, from top to bottom: an array of colors, or the name of a preset in `Phaser.GameObjects.Sky.Presets`.
 * @property {number} [bandHeight=16] - The height of each band of color, in pixels. Use 0 for a smooth gradient.
 * @property {number} [smoothness=0] - How much each band blends towards the next, from 0 to 1.
 * @property {number} [gradientHeight=0] - How many pixels the colors cover. At 0 they cover the height of the Sky.
 * @property {number} [scrollY=0] - How far down the colors the top of the Sky is, in pixels.
 * @property {number} [scrollSpeed=0] - How fast `scrollY` changes by itself, in pixels per second.
 * @property {number} [cameraFactor=0] - How much of the Camera's vertical scroll is added to `scrollY`.
 * @property {boolean} [scrollBands=false] - When the colors scroll, do the bands move, rather than the colors move through them?
 * @property {boolean} [repeat=false] - Do the colors repeat when they are scrolled past their end?
 * @property {number} [alpha=1] - The alpha of the Sky and its stars.
 * @property {(Phaser.Types.GameObjects.Sky.SkyStarsConfig|Phaser.Types.GameObjects.Sky.SkyStarsConfig[])} [stars] - The settings of one or more fields of stars to add to the Sky.
 */

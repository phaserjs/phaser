/**
 * @typedef {object} Phaser.Types.GameObjects.SpriteGPULayer.SpriteGPULayerConfig
 * @since 4.0.0
 *
 * @property {number} [size=1] - The size of the SpriteGPULayer; the number of quads reserved in memory. This can be increased later.
 * @property {(string|Phaser.Textures.Texture)} [key] - The key, or instance of the Texture this Game Object will use to render with, as stored in the Texture Manager.
 * @property {number} [alpha=1] - The alpha (opacity) of the Game Object.
 * @property {number} [blendMode=BlendModes.DEFAULT] - The blend mode of the GameObject.
 * @property {boolean} [visible=true] - The visible state of the Game Object.
 * @property {boolean} [add=false] - Add the Game Object to the Scene's Display List after creating it? Unlike most Game Object configs, this defaults to `false`.
 */

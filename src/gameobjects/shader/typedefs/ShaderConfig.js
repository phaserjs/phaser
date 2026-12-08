/**
 * @typedef {object} Phaser.Types.GameObjects.Shader.ShaderConfig
 * @extends Phaser.Types.GameObjects.GameObjectConfig
 * @since 3.50.0
 *
 * @property {string|Phaser.Types.GameObjects.Shader.ShaderQuadConfig} [config] - The configuration object this Shader will use. It can also be a key that corresponds to a shader in the shader cache, which will be used as `fragmentKey` in a new config object. If not given, the Shader uses the default shader source.
 * @property {number} [width=128] - The width of the Game Object.
 * @property {number} [height=128] - The height of the Game Object.
 * @property {string[]|Phaser.Textures.Texture[]} [textures] - The textures that the shader uses, if any. They are bound to texture units 0 and up, in order. See `Shader.setTextures`.
 */

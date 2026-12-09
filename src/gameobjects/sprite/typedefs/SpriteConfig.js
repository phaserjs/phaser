/**
 * @typedef {object} Phaser.Types.GameObjects.Sprite.SpriteConfig
 * @extends Phaser.Types.GameObjects.GameObjectConfig
 * @since 3.0.0
 *
 * @property {(string|Phaser.Textures.Texture)} [key] - The key, or instance of the Texture this Game Object will use to render with, as stored in the Texture Manager.
 * @property {(string|number)} [frame] - An optional frame from the Texture this Game Object is rendering with.
 * @property {(string|Phaser.Animations.Animation|Phaser.Types.Animations.PlayAnimationConfig|Phaser.Types.GameObjects.Sprite.SpriteAnimationConfig)} [anims] - The string-based key of the animation to play, or an Animation instance, or a `SpriteAnimationConfig` object. A key is played as soon as the Sprite is made. An Animation or an object is only loaded, ready to play later, unless the object has `play: true` or a `delayedPlay`.
 * @property {boolean} [useSpriteSheet] - This property is used exclusively by `Tilemap.createFromTiles`. Set to `true` if this Sprite is being created by a Tilemap and is part of a spritesheet.
 */

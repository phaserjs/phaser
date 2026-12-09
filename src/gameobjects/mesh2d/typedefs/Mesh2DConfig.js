/**
 * @typedef {object} Phaser.Types.GameObjects.Mesh2D.Mesh2DConfig
 * @extends Phaser.Types.GameObjects.GameObjectConfig
 * @since 4.3.0
 *
 * @property {(string|Phaser.Textures.Texture)} [key] - The key, or instance of the Texture this Game Object will use to render with, as stored in the Texture Manager.
 * @property {number[]} [vertices] - The vertices of the mesh. Each vertex is a sequence within the array: x, y, u, v. The array has a step of 4.
 * @property {number[]} [indices] - The indices of the mesh. Each index is a sequence: a, b, c, page. The abc values index to vertices in the vertices array. The page value is the index of the texture source in the texture atlas to use for this triangle. Typically 0. The array has a step of 4.
 * @property {boolean} [flipV=false] - Whether to flip the texture coordinates vertically.
 */

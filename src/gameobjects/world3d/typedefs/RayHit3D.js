/**
 * Where a ray met a mesh of a World3D.
 *
 * @typedef {object} Phaser.Types.GameObjects.World3D.RayHit3D
 * @since 4.3.0
 *
 * @property {Phaser.GameObjects.Mesh3D} mesh - The mesh the ray met.
 * @property {number} distance - How far along the ray it met the bounds of the mesh.
 * @property {number} x - The x position at which it met them.
 * @property {number} y - The y position at which it met them.
 * @property {number} z - The z position at which it met them.
 * @property {number} normalX - The x component of the direction the face it met points in, which has a length of 1.
 * @property {number} normalY - The y component of the direction the face it met points in.
 * @property {number} normalZ - The z component of the direction the face it met points in.
 */

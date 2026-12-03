/**
 * The configuration of a Follow Control.
 *
 * @typedef {object} Phaser.Types.GameObjects.World3D.FollowControl3DConfig
 * @since 4.3.0
 *
 * @property {Phaser.GameObjects.Camera3D} [camera] - The camera to move. The default is the camera of the world.
 * @property {(Phaser.GameObjects.Mesh3D|Phaser.Types.Math.Vector3Like)} [target] - What the camera follows: a Mesh3D, or any object with `x`, `y` and `z` properties.
 * @property {number} [distance=6] - How far behind the target the camera stays, along the ground.
 * @property {number} [height=2.5] - How far above the target the camera stays.
 * @property {number} [lookHeight=1] - How far above the target the camera looks.
 * @property {number} [yaw=0] - An angle to turn the camera around the target by, in radians.
 * @property {boolean} [followRotation=true] - Does the camera stay behind the way the target faces?
 * @property {number} [lerp=0.1] - How quickly the camera catches up, from just above 0 to 1. At 1 it is always in place.
 * @property {number} [minY] - The lowest the camera can go. The default is no limit.
 * @property {boolean} [active=true] - Is the control moving the camera?
 */

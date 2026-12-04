/**
 * The configuration of an Orbit Control.
 *
 * @typedef {object} Phaser.Types.GameObjects.World3D.OrbitControl3DConfig
 * @since 4.3.0
 *
 * @property {Phaser.GameObjects.Camera3D} [camera] - The camera to move. The default is the camera of the world.
 * @property {Phaser.Types.Math.Vector3Like} [target] - The point the camera turns around, and looks at. The default is the middle of the world.
 * @property {number} [distance] - How far the camera is from the target. The default is how far it is when the control is created.
 * @property {number} [minDistance=0.5] - The nearest the camera can get to the target.
 * @property {number} [maxDistance=1000] - The furthest the camera can get from the target.
 * @property {number} [yaw] - How far around the target the camera is, in radians. The default is where it is when the control is created.
 * @property {number} [pitch] - How far above the target the camera is, in radians. The default is where it is when the control is created.
 * @property {number} [minPitch=-1.55] - The lowest the pitch can be, in radians. Set it to 0 to keep the camera above the ground.
 * @property {number} [maxPitch=1.55] - The highest the pitch can be, in radians.
 * @property {number} [rotateSpeed=0.005] - How far the camera turns, in radians, for each pixel the pointer is dragged. 0 stops it turning.
 * @property {number} [zoomSpeed=0.1] - How much of the distance each step of the mouse wheel adds or takes away. 0 stops it zooming.
 * @property {number} [panSpeed=1] - How fast the target moves when it is dragged. 0 stops it moving.
 * @property {number} [autoRotate=0] - How fast the camera turns around the target by itself, in radians a second.
 * @property {number} [lerp=1] - How quickly the camera catches up, from just above 0 to 1. At 1 it is always there. A value such as 0.15 lets it glide to a stop.
 * @property {boolean} [active=true] - Is the control moving the camera?
 */

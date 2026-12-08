/**
 * The configuration of a Free Control.
 *
 * Each key is the name of a key, such as `'W'`, a key code, a Key object, or
 * an array of those. Give `null` for an action you don't want.
 *
 * @typedef {object} Phaser.Types.GameObjects.World3D.FreeControl3DConfig
 * @since 4.3.0
 *
 * @property {Phaser.GameObjects.Camera3D} [camera] - The camera to move. The default is the camera of the world.
 * @property {?(string|number|Phaser.Input.Keyboard.Key|Array.<(string|number|Phaser.Input.Keyboard.Key)>)} [forward] - The keys which move the camera forward. The default is W and the up cursor key.
 * @property {?(string|number|Phaser.Input.Keyboard.Key|Array.<(string|number|Phaser.Input.Keyboard.Key)>)} [backward] - The keys which move the camera back. The default is S and the down cursor key.
 * @property {?(string|number|Phaser.Input.Keyboard.Key|Array.<(string|number|Phaser.Input.Keyboard.Key)>)} [left] - The keys which move the camera to its left. The default is A and the left cursor key.
 * @property {?(string|number|Phaser.Input.Keyboard.Key|Array.<(string|number|Phaser.Input.Keyboard.Key)>)} [right] - The keys which move the camera to its right. The default is D and the right cursor key.
 * @property {?(string|number|Phaser.Input.Keyboard.Key|Array.<(string|number|Phaser.Input.Keyboard.Key)>)} [up] - The keys which move the camera up. The default is E.
 * @property {?(string|number|Phaser.Input.Keyboard.Key|Array.<(string|number|Phaser.Input.Keyboard.Key)>)} [down] - The keys which move the camera down. The default is Q.
 * @property {?(string|number|Phaser.Input.Keyboard.Key|Array.<(string|number|Phaser.Input.Keyboard.Key)>)} [turnLeft] - The keys which turn the camera to its left. It has none by default.
 * @property {?(string|number|Phaser.Input.Keyboard.Key|Array.<(string|number|Phaser.Input.Keyboard.Key)>)} [turnRight] - The keys which turn the camera to its right. It has none by default.
 * @property {?(string|number|Phaser.Input.Keyboard.Key|Array.<(string|number|Phaser.Input.Keyboard.Key)>)} [fast] - The keys which move the camera faster while held. The default is shift.
 * @property {number} [speed=5] - How fast the camera moves, in units a second.
 * @property {number} [fastScale=3] - How many times faster the camera moves while a `fast` key is held.
 * @property {number} [lookSpeed=0.004] - How far the camera turns, in radians, for each pixel the pointer moves. 0 stops the pointer turning it.
 * @property {number} [turnSpeed=2] - How fast the `turnLeft` and `turnRight` keys turn the camera, in radians a second.
 * @property {number} [maxPitch=1.55] - The furthest the camera can look up or down, in radians.
 * @property {boolean} [fly=true] - Does moving forward follow where the camera looks, up and down too? If not, the camera stays level, as if walking.
 * @property {boolean} [invertY=false] - Does moving the pointer up look down?
 * @property {boolean} [pointerLock=false] - Does clicking the world lock the pointer, so that moving the mouse turns the camera? If not, you drag to look around.
 * @property {boolean} [active=true] - Is the control moving the camera?
 */

/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

/**
 * The Game Object Destroy Event.
 *
 * This event is dispatched when a Game Object instance is being destroyed.
 *
 * Listen for it on a Game Object instance using `GameObject.on('destroy', listener)`.
 *
 * A Group also dispatches it when it is destroyed. It sends itself, and no `fromScene`.
 *
 * @event Phaser.GameObjects.Events#DESTROY
 * @type {'destroy'}
 * @since 3.0.0
 *
 * @param {(Phaser.GameObjects.GameObject|Phaser.GameObjects.Group)} gameObject - The Game Object, or Group, which is being destroyed.
 * @param {boolean} fromScene - `True` if this Game Object is being destroyed by the Scene, `false` if not. A Group doesn't send this.
 */
module.exports = 'destroy';

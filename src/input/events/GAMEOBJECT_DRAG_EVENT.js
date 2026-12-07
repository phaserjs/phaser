/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

/**
 * The Game Object Drag Event.
 *
 * This event is dispatched by an interactive Game Object if a pointer moves while dragging it.
 *
 * Listen to this event from a Game Object using: `gameObject.on('drag', listener)`.
 * Note that the scope of the listener is automatically set to be the Game Object instance itself.
 *
 * To receive this event, the Game Object must have been set as interactive and enabled for drag.
 * See [GameObject.setInteractive]{@link Phaser.GameObjects.GameObject#setInteractive} for more details.
 *
 * The `dragX` and `dragY` values are the position to move the Game Object to, so that the Pointer stays over
 * the same point of it as when the drag started: `gameObject.setPosition(dragX, dragY)`. They are in the same
 * space as the position of the Game Object, which is world space, or the space of its parent Container if it has one.
 *
 * @event Phaser.Input.Events#GAMEOBJECT_DRAG
 * @type {'drag'}
 * @since 3.0.0
 *
 * @param {Phaser.Input.Pointer} pointer - The Pointer responsible for triggering this event.
 * @param {number} dragX - The x coordinate to move the Game Object to, in the same space as its position.
 * @param {number} dragY - The y coordinate to move the Game Object to, in the same space as its position.
 */
module.exports = 'drag';

/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

/**
 * The Game Object Drag End Event.
 *
 * This event is dispatched by an interactive Game Object if a pointer stops dragging it.
 *
 * Listen to this event from a Game Object using: `gameObject.on('dragend', listener)`.
 * Note that the scope of the listener is automatically set to be the Game Object instance itself.
 *
 * To receive this event, the Game Object must have been set as interactive and enabled for drag.
 * See [GameObject.setInteractive](Phaser.GameObjects.GameObject#setInteractive) for more details.
 *
 * The `dragX` and `dragY` values are the same as those of the `drag` event, worked out from where the Pointer
 * was released: the position to move the Game Object to, in the same space as its position. So you can call
 * `gameObject.setPosition(dragX, dragY)` here too, or snap them to a grid. Before Phaser 4.3 they were the
 * position of the Pointer within the Game Object.
 *
 * @event Phaser.Input.Events#GAMEOBJECT_DRAG_END
 * @type {'dragend'}
 * @since 3.0.0
 *
 * @param {Phaser.Input.Pointer} pointer - The Pointer responsible for triggering this event.
 * @param {number} dragX - The x coordinate to move the Game Object to, in the same space as its position, as in the `drag` event.
 * @param {number} dragY - The y coordinate to move the Game Object to, in the same space as its position, as in the `drag` event.
 * @param {boolean} dropped - Whether the Game Object was dropped onto a target.
 */
module.exports = 'dragend';

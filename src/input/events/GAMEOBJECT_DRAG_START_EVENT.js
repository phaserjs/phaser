/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

/**
 * The Game Object Drag Start Event.
 *
 * This event is dispatched by an interactive Game Object if a pointer starts to drag it.
 *
 * Listen to this event from a Game Object using: `gameObject.on('dragstart', listener)`.
 * Note that the scope of the listener is automatically set to be the Game Object instance itself.
 *
 * To receive this event, the Game Object must have been set as interactive and enabled for drag.
 * See [GameObject.setInteractive]{@link Phaser.GameObjects.GameObject#setInteractive} for more details.
 *
 * There are lots of useful drag related properties that are set within the Game Object when dragging occurs.
 * For example, `gameObject.input.dragStartX`, `dragStartY` and so on.
 *
 * The `dragX` and `dragY` values are not a position. They are the distance from the position of the Game Object
 * to the Pointer, when the drag starts: `pointer.worldX - gameObject.x` and `pointer.worldY - gameObject.y`.
 * The `drag` and `dragend` events give the position to move the Game Object to.
 *
 * @event Phaser.Input.Events#GAMEOBJECT_DRAG_START
 * @type {'dragstart'}
 * @since 3.0.0
 *
 * @param {Phaser.Input.Pointer} pointer - The Pointer responsible for triggering this event.
 * @param {number} dragX - The horizontal distance from the position of the Game Object to the Pointer: `pointer.worldX - gameObject.x`.
 * @param {number} dragY - The vertical distance from the position of the Game Object to the Pointer: `pointer.worldY - gameObject.y`.
 */
module.exports = 'dragstart';

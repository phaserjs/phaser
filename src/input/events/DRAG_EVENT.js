/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

/**
 * The Pointer Drag Input Event.
 *
 * This event is dispatched by the Input Plugin belonging to a Scene if a pointer moves while dragging a Game Object.
 *
 * Listen to this event from within a Scene using: `this.input.on('drag', listener)`.
 *
 * A Pointer can only drag a single Game Object at once.
 *
 * To listen for this event from a _specific_ Game Object, use the [GAMEOBJECT_DRAG]{@linkcode Phaser.Input.Events#event:GAMEOBJECT_DRAG} event instead.
 *
 * The `dragX` and `dragY` values are the position to move the Game Object to, so that the Pointer stays over
 * the same point of it as when the drag started: `gameObject.setPosition(dragX, dragY)`. They are in the same
 * space as the position of the Game Object, which is world space, or the space of its parent Container if it has one.
 *
 * @event Phaser.Input.Events#DRAG
 * @type {'drag'}
 * @since 3.0.0
 *
 * @param {Phaser.Input.Pointer} pointer - The Pointer responsible for triggering this event.
 * @param {Phaser.GameObjects.GameObject} gameObject - The interactive Game Object that this pointer is dragging.
 * @param {number} dragX - The x coordinate to move the Game Object to, in the same space as its position.
 * @param {number} dragY - The y coordinate to move the Game Object to, in the same space as its position.
 */
module.exports = 'drag';

/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

/**
 * The Input Plugin Game Over Event.
 *
 * This event is dispatched by the Input Plugin if the active pointer enters the game canvas and is now
 * over it, having previously been elsewhere on the web page.
 *
 * Listen to this event from within a Scene using: `this.input.on('gameover', listener)`.
 *
 * The Input Manager emits it first, on its own `events` emitter, with the DOM Event as its only
 * argument. Each active Input Plugin then emits it with the arguments below.
 *
 * @event Phaser.Input.Events#GAME_OVER
 * @type {'gameover'}
 * @since 3.16.1
 *
 * @param {number} time - The `timeStamp` of the DOM Event that triggered the canvas over.
 * @param {(MouseEvent|TouchEvent)} event - The DOM Event that triggered the canvas over.
 */
module.exports = 'gameover';

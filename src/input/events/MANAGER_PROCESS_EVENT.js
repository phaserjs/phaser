/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

/**
 * The Input Manager Process Event.
 *
 * This internal event is dispatched by the Keyboard Manager, on the Input Manager's `events` emitter,
 * each time it gets a native key down or key up event. It tells the Keyboard Plugins to process
 * their queue of key events.
 *
 * It has no arguments.
 *
 * @event Phaser.Input.Events#MANAGER_PROCESS
 * @type {'process'}
 * @since 3.0.0
 */
module.exports = 'process';

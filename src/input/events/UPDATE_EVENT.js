/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

/**
 * The Input Plugin Update Event.
 *
 * This internal event is dispatched by the Input Plugin at the start of its `updatePoll` method.
 * This hook is designed specifically for input plugins. It is emitted on the Input Plugin's private `pluginEvents` emitter, so `this.input.on('update')` never hears it. In your own code, use the Scene's `update` method instead.
 *
 * @event Phaser.Input.Events#UPDATE
 * @type {'update'}
 * @since 3.0.0
 *
 * @param {number} time - The current time. Either a High Resolution Timer value if it comes from Request Animation Frame, or Date.now if using SetTimeout.
 * @param {number} delta - The delta time in ms since the last frame. This is a smoothed and capped value based on the FPS rate.
 */
module.exports = 'update';

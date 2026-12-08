/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

/**
 * The Input Plugin Pre-Update Event.
 *
 * This internal event is dispatched by the Input Plugin at the start of its `preUpdate` method.
 * This hook is designed specifically for input plugins. It is emitted on the Input Plugin's private `pluginEvents` emitter, so `this.input.on('preupdate')` never hears it. In your own code, use the Scene's `PRE_UPDATE` event instead.
 *
 * @event Phaser.Input.Events#PRE_UPDATE
 * @type {'preupdate'}
 * @since 3.0.0
 */
module.exports = 'preupdate';

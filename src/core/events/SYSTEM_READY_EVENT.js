/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

/**
 * This event is dispatched when the Scene Manager has created the System Scene,
 * which other plugins and systems may use to initialize themselves.
 *
 * This event is dispatched just once by the Game instance.
 *
 * @event Phaser.Core.Events#SYSTEM_READY
 * @type {'systemready'}
 * @since 3.70.0
 *
 * @param {Phaser.Scene} scene - A reference to the System Scene.
 * @param {Phaser.Scenes.SceneManager} sceneManager - A reference to the Scene Manager that created the System Scene.
 */
module.exports = 'systemready';

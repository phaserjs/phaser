/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

/**
 * The Game Context Lost Event.
 *
 * This event is dispatched by the Game if the WebGL Renderer it is using encounters a WebGL Context Lost event from the browser.
 *
 * The renderer stops rendering until the browser restores the context, when the renderer emits
 * its own `Phaser.Renderer.Events#RESTORE_WEBGL` event, and starts rendering again.
 *
 * @event Phaser.Core.Events#CONTEXT_LOST
 * @type {'contextlost'}
 * @since 3.19.0
 *
 * @param {Phaser.Renderer.WebGL.WebGLRenderer} renderer - The WebGL Renderer which lost its context.
 */
module.exports = 'contextlost';

/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

/**
 * The Scale Manager Orientation Lock Event.
 *
 * This event is dispatched when the browser has locked the orientation of the screen,
 * after a call to `ScaleManager.lockOrientation`.
 *
 * The browser releases the lock when the page leaves fullscreen, which the
 * `LEAVE_FULLSCREEN` event tells you about.
 *
 * @event Phaser.Scale.Events#ORIENTATION_LOCK
 * @type {'orientationlock'}
 * @since 4.3.0
 *
 * @param {string} orientation - The orientation that was locked, as given to `lockOrientation`, such as 'landscape' or 'portrait-primary'.
 */
module.exports = 'orientationlock';

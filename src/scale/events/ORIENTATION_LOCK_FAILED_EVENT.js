/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

/**
 * The Scale Manager Orientation Lock Failed Event.
 *
 * This event is dispatched when the browser can't lock the orientation of the screen,
 * after a call to `ScaleManager.lockOrientation`.
 *
 * The browser rejects the request when it can't lock the orientation, such as when the
 * page isn't fullscreen, which most browsers need, or the device doesn't support it.
 * It also rejects it if another lock, or an unlock, is asked for before it has finished.
 * The `error` it gives says why, in its `name`, such as `NotSupportedError`,
 * `SecurityError` or `AbortError`.
 *
 * If the browser has no way to lock the orientation, or the old `screen.lockOrientation`
 * API it has returned `false`, `error` is `null`.
 *
 * @event Phaser.Scale.Events#ORIENTATION_LOCK_FAILED
 * @type {'orientationlockfailed'}
 * @since 4.3.0
 *
 * @param {string} orientation - The orientation that couldn't be locked, as given to `lockOrientation`.
 * @param {?Error} error - The error the browser rejected the request with, or `null` if it has no way to lock the orientation.
 */
module.exports = 'orientationlockfailed';

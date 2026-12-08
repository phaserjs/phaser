/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

/**
 * The Video Game Object Error Event.
 *
 * This event is dispatched when a Video tries to play a source that does not exist, or is the wrong file type.
 *
 * It is also dispatched when the WebGL Renderer can't copy a frame of the video to its texture, because the
 * video is from another domain and wasn't loaded with CORS. The error is then a `SecurityError`.
 *
 * Listen for it from a Video Game Object instance using `Video.on('error', listener)`.
 *
 * @event Phaser.GameObjects.Events#VIDEO_ERROR
 * @type {'error'}
 * @since 3.20.0
 *
 * @param {Phaser.GameObjects.Video} video - The Video Game Object which threw the error.
 * @param {(DOMException|Event)} event - The error. This is a `DOMException` if the video failed to play, or is the `SecurityError` if a frame couldn't be copied to the texture. If the video failed to load, it is the native DOM `error` event.
 */
module.exports = 'error';

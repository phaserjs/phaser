/**
 * @typedef {object} Phaser.Types.Core.LoaderConfig
 * @since 3.0.0
 *
 * @property {string} [baseURL] - A URL used to resolve paths given to the loader. Example: 'http://labs.phaser.io/assets/'.
 * @property {string} [path] - A URL path used to resolve relative paths given to the loader. Example: 'images/sprites/'.
 * @property {string} [prefix] - An optional prefix that is automatically prepended to the start of every file key given to the loader. If prefix was `MENU.` and you load an image with the key 'Background' the resulting key would be `MENU.Background`. A Scene can override this in its own loader config.
 * @property {number} [maxParallelDownloads] - The maximum number of resources the loader will start loading at once. Defaults to 32, or 6 on Android.
 * @property {(string|undefined)} [crossOrigin=undefined] - 'anonymous', 'use-credentials', or `undefined`. If you're not making cross-origin requests, leave this as `undefined`. See {@link https://developer.mozilla.org/en-US/docs/Web/HTML/CORS_settings_attributes}.
 * @property {string} [responseType] - The response type of the XHR request, e.g. `blob`, `text`, etc.
 * @property {boolean} [async=true] - Should the XHR request use async or not?
 * @property {string} [user] - Optional username for all XHR requests.
 * @property {string} [password] - Optional password for all XHR requests.
 * @property {number} [timeout=0] - Optional XHR timeout value, in ms.
 * @property {string[]} [localScheme] - An optional array of schemes that the Loader considers as being 'local' files. Defaults to: `[ 'file://', 'capacitor://' ]` if not specified.
 * @property {boolean} [withCredentials=false] - Optional XHR withCredentials value.
 * @property {string} [imageLoadType='XHR'] - Optional load type for image, `XHR` is default, or `HTMLImageElement` for a lightweight way.
 * @property {number} [maxRetries=5] - The number of times to retry the file load if it fails.
 */

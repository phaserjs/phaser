/**
 * @typedef {object} Phaser.Types.Loader.FileTypes.PCTAtlasFileConfig
 *
 * @property {string} key - The key of the file. Must be unique within both the Loader and the Texture Manager.
 * @property {string} [atlasURL] - The absolute or relative URL to load the PCT atlas data file from.
 * @property {string} [url] - An alias for 'atlasURL'. If given, it overrides anything set in 'atlasURL'.
 * @property {string} [atlasExtension='pct'] - Not used. The atlas data file always has the `.pct` extension.
 * @property {Phaser.Types.Loader.XHRSettingsObject} [atlasXhrSettings] - Extra XHR Settings specifically for the PCT atlas data file.
 * @property {Phaser.Types.Loader.XHRSettingsObject} [xhrSettings] - An alias for 'atlasXhrSettings'. If both are given, 'atlasXhrSettings' is used.
 * @property {string} [path] - Optional path to use when loading the textures defined in the atlas data. If not given, the Loader's `path` is used, not the folder the PCT file is in.
 * @property {string} [baseURL] - Optional Base URL to use when loading the textures defined in the atlas data.
 * @property {Phaser.Types.Loader.XHRSettingsObject} [textureXhrSettings] - Extra XHR Settings specifically for the texture files.
 */

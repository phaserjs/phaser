/**
 * @typedef {object} Phaser.Types.Core.PluginObjectItem
 * @since 3.8.0
 *
 * @property {string} [key] - A key to identify the plugin in the Plugin Manager. A scene plugin with no `mapping` is added to the systems object of each scene under this key (`this.sys.KEY`, from the scene).
 * @property {*} [plugin] - The plugin itself. Usually a class/constructor.
 * @property {boolean} [start] - Whether the plugin should be started automatically.
 * @property {string} [systemKey] - Not used. A scene plugin is added to the scene's systems object under its `mapping`.
 * @property {string} [sceneKey] - Not used. A scene plugin is added to the scene object under its `mapping`.
 * @property {string} [mapping] - If this plugin is to be injected into the Scene Systems, this is the property key map used. A scene plugin is added to each scene under this key, both to the scene object (`this.KEY`, from the scene) and to its systems object (`this.sys.KEY`), so give one for every scene plugin. A global plugin with a `mapping` is always started, and is added to each scene object under this key.
 * @property {*} [data] - Arbitrary data passed to the plugin's init() method.
 *
 * @example
 * // Global plugin
 * { key: 'BankPlugin', plugin: BankPluginV3, start: true, data: { gold: 5000 } }
 * @example
 * // Scene plugin
 * { key: 'WireFramePlugin', plugin: WireFramePlugin, mapping: 'wireframe' }
 */

/**
 * @typedef {object} Phaser.Types.Core.PluginObjectItem
 * @since 3.8.0
 *
 * @property {string} [key] - A key to identify the plugin in the Plugin Manager. A scene plugin is added to the systems object of each scene under this key (`this.sys.KEY`, from the scene).
 * @property {*} [plugin] - The plugin itself. Usually a class/constructor.
 * @property {boolean} [start] - Whether the plugin should be started automatically.
 * @property {string} [systemKey] - Not used. A scene plugin is added to the scene's systems object under its `key`.
 * @property {string} [sceneKey] - Not used. A scene plugin is added to the scene object under its `mapping`.
 * @property {string} [mapping] - The property key used to inject this plugin into the scene object. A scene plugin is added to each scene object under this key (`this.KEY`, from the scene). A global plugin with a `mapping` is always started, and is added to each scene object under this key.
 * @property {*} [data] - Arbitrary data passed to the plugin's init() method.
 *
 * @example
 * // Global plugin
 * { key: 'BankPlugin', plugin: BankPluginV3, start: true, data: { gold: 5000 } }
 * @example
 * // Scene plugin
 * { key: 'WireFramePlugin', plugin: WireFramePlugin, mapping: 'wireframe' }
 */

/**
 * @typedef {object} Phaser.Types.Scenes.SettingsConfig
 * @since 3.0.0
 *
 * @property {string} [key] - The unique key of this Scene. Must be unique within the entire Game instance.
 * @property {boolean} [active=false] - Does the Scene start as active or not? An active Scene updates each step.
 * @property {boolean} [visible=true] - Does the Scene start as visible or not? A visible Scene renders each step.
 * @property {(false|Phaser.Types.Loader.FileTypes.PackFileSection)} [pack=false] - Files to be loaded before the Scene begins.
 * @property {?(Phaser.Types.Cameras.Scene2D.CameraConfig|Phaser.Types.Cameras.Scene2D.CameraConfig[])} [cameras=null] - An optional Camera configuration object.
 * @property {Object.<string, string>} [map] - Overwrites the default injection map for a scene.
 * @property {Object.<string, string>} [mapAdd] - Extends the injection map for a scene.
 * @property {Phaser.Types.Core.PhysicsConfig} [physics={}] - The physics configuration object for the Scene.
 * @property {Phaser.Types.Core.LoaderConfig} [loader={}] - The loader configuration object for the Scene.
 * @property {(false|string[])} [plugins=false] - The keys of the Scene plugins to install in this Scene, such as `[ 'Clock', 'InputPlugin', 'TweenManager' ]`. If `false`, the default Scene plugins are installed: Phaser's own, listed in `Phaser.Plugins.DefaultPlugins.DefaultScene`, and every Scene plugin added in the game config. To install only Phaser's own plugins, use `Phaser.Plugins.DefaultPlugins.DefaultScene`. The core Scene plugins, such as the Camera Manager and Display List, are always installed.
 * @property {object} [input] - The input configuration object for the Scene. Its `keyboard` and `gamepad` are used in this Scene in place of those of the game config.
 * @property {(boolean|Phaser.Types.Core.KeyboardInputConfig)} [input.keyboard] - `false` disables keyboard input in this Scene. Give an object with a `capture` array to add those key captures. Its `target` is not used. Defaults to the `input.keyboard` of the game config.
 * @property {(boolean|Phaser.Types.Core.GamepadInputConfig)} [input.gamepad] - `true` enables gamepad input in this Scene, if the device supports it, and `false` disables it. Give an object with a `target` to set where the Gamepad Plugin listens for gamepad events. Defaults to the `input.gamepad` of the game config.
 */

/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var BuildGameObject = require('../BuildGameObject');
var GameObjectCreator = require('../GameObjectCreator');
var GetAdvancedValue = require('../../utils/object/GetAdvancedValue');
var World3D = require('./World3D');

/**
 * Creates a new World3D Game Object and returns it.
 *
 * Note: This method will only be available if the World3D Game Object and WebGL support have been built into Phaser.
 *
 * @method Phaser.GameObjects.GameObjectCreator#world3D
 * @since 4.3.0
 *
 * @param {Phaser.Types.GameObjects.World3D.World3DConfig} config - The configuration object this Game Object will use to create itself.
 * @param {boolean} [addToScene] - Add this Game Object to the Scene after creating it? If set this argument overrides the `add` property in the config object.
 *
 * @return {Phaser.GameObjects.World3D} The Game Object that was created.
 */
GameObjectCreator.register('world3D', function (config, addToScene)
{
    if (config === undefined) { config = {}; }

    var width = GetAdvancedValue(config, 'width', undefined);
    var height = GetAdvancedValue(config, 'height', undefined);

    var world = new World3D(this.scene, 0, 0, width, height);

    if (addToScene !== undefined)
    {
        config.add = addToScene;
    }

    BuildGameObject(this.scene, world, config);

    return world;
});

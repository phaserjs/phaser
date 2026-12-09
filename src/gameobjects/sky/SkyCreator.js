/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var BuildGameObject = require('../BuildGameObject');
var GameObjectCreator = require('../GameObjectCreator');
var GetAdvancedValue = require('../../utils/object/GetAdvancedValue');
var GetFastValue = require('../../utils/object/GetFastValue');
var HasValue = require('../../utils/object/HasValue');
var Sky = require('./Sky');

/**
 * Creates a new Sky Game Object and returns it.
 *
 * A Sky is a rectangle filled with a vertical gradient cut into chunky bands of color,
 * which can also draw fields of stars. By default it fills the game and stays still as the Camera moves.
 *
 * Note: This method will only be available if the Sky Game Object and WebGL support have been built into Phaser.
 *
 * @method Phaser.GameObjects.GameObjectCreator#sky
 * @webglOnly
 * @since 4.3.0
 *
 * @param {Phaser.Types.GameObjects.Sky.SkyCreatorConfig} config - The configuration object this Game Object will use to create itself.
 * @param {boolean} [addToScene] - Add this Game Object to the Scene after creating it? If set this argument overrides the `add` property in the config object.
 *
 * @return {Phaser.GameObjects.Sky} The Game Object that was created.
 */
if (typeof WEBGL_RENDERER)
{
    GameObjectCreator.register('sky', function (config, addToScene)
    {
        if (config === undefined) { config = {}; }

        var skyConfig = GetFastValue(config, 'config', null);
        var x = GetAdvancedValue(config, 'x', 0);
        var y = GetAdvancedValue(config, 'y', 0);
        var width = GetAdvancedValue(config, 'width', undefined);
        var height = GetAdvancedValue(config, 'height', undefined);

        var sky = new Sky(this.scene, skyConfig, x, y, width, height);

        if (addToScene !== undefined)
        {
            config.add = addToScene;
        }

        //  BuildGameObject sets an alpha of 1 if the config has none, which would replace the alpha of the Sky config

        var alpha = sky.alpha;

        BuildGameObject(this.scene, sky, config);

        if (!HasValue(config, 'alpha'))
        {
            sky.setAlpha(alpha);
        }

        return sky;
    });
}

//  When registering a factory function 'this' refers to the GameObjectCreator context.

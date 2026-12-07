/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var Sky = require('./Sky');
var GameObjectFactory = require('../GameObjectFactory');

/**
 * Creates a new Sky Game Object and adds it to the Scene.
 *
 * A Sky is a rectangle filled with a vertical gradient cut into chunky bands of color,
 * which can also draw fields of stars. By default it fills the game and stays still as the Camera moves.
 *
 * Note: This method will only be available if the Sky Game Object and WebGL support have been built into Phaser.
 *
 * @method Phaser.GameObjects.GameObjectFactory#sky
 * @webglOnly
 * @since 4.3.0
 *
 * @param {(string|Phaser.Types.GameObjects.Sky.SkyColor[]|Phaser.Types.GameObjects.Sky.SkyConfig)} [config='day'] - The colors of the Sky, from top to bottom: an array of colors, or the name of a preset. Or, a configuration object.
 * @param {number} [x=0] - The horizontal position of this Game Object.
 * @param {number} [y=0] - The vertical position of this Game Object.
 * @param {number} [width] - The width of the Game Object. The default is the width of the game.
 * @param {number} [height] - The height of the Game Object. The default is the height of the game.
 *
 * @return {Phaser.GameObjects.Sky} The Game Object that was created.
 */
if (typeof WEBGL_RENDERER)
{
    GameObjectFactory.register('sky', function (config, x, y, width, height)
    {
        return this.displayList.add(new Sky(this.scene, config, x, y, width, height));
    });
}

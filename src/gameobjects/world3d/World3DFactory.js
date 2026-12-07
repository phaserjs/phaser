/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var GameObjectFactory = require('../GameObjectFactory');
var World3D = require('./World3D');

/**
 * Creates a new World3D Game Object and adds it to the Scene.
 *
 * A World3D holds, and draws, a small 3D world of textured shapes, billboards
 * and lights, seen through its own 3D camera.
 *
 * Note: This method will only be available if the World3D Game Object and WebGL support have been built into Phaser.
 *
 * @method Phaser.GameObjects.GameObjectFactory#world3D
 * @webglOnly
 * @since 4.3.0
 *
 * @param {number} [x=0] - The horizontal position of this Game Object in the Scene.
 * @param {number} [y=0] - The vertical position of this Game Object in the Scene.
 * @param {number} [width] - The width of the texture the world is drawn to, in pixels. The default is the width of the game.
 * @param {number} [height] - The height of the texture the world is drawn to, in pixels. The default is the height of the game.
 *
 * @return {Phaser.GameObjects.World3D} The Game Object that was created.
 */
GameObjectFactory.register('world3D', function (x, y, width, height)
{
    return this.displayList.add(new World3D(this.scene, x, y, width, height));
});

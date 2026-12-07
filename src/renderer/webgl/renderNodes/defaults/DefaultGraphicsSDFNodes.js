/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var Map = require('../../../../structs/Map');

/**
 * The default render nodes for a Graphics object or a Shape, when the
 * `sdfShapes` property of the game render config is set.
 * They are the same as `DefaultGraphicsNodes`, except for the Submitter,
 * which can draw shapes as signed distance fields.
 *
 * @name Phaser.Renderer.WebGL.RenderNodes.Defaults.DefaultGraphicsSDFNodes
 * @type {Phaser.Structs.Map<string, string>}
 * @since 4.3.0
 */
var DefaultGraphicsSDFNodes = new Map([
    [ 'Submitter', 'BatchHandlerShape' ],
    [ 'FillPath', 'FillPath' ],
    [ 'FillRect', 'FillRect' ],
    [ 'FillTri', 'FillTri' ],
    [ 'StrokePath', 'StrokePath' ]
]);

module.exports = DefaultGraphicsSDFNodes;

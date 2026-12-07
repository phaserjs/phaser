/**
 * @author       Benjamin D. Richards <benjamindrichards@gmail.com>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var Map = require('../../../../structs/Map');

var DefaultTilemapLayerNodes = new Map([
    [ 'Submitter', 'SubmitterTile' ],
    [ 'BatchHandler', 'BatchHandlerTileSprite' ],
    [ 'Transformer', 'TransformerTile' ]
]);

module.exports = DefaultTilemapLayerNodes;

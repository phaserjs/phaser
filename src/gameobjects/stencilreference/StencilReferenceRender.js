/**
 * @author       Benjamin D. Richards <benjamindrichards@gmail.com>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var NOOP = require('../../utils/NOOP');
var renderWebGL = require('./StencilReferenceWebGLRenderer');
var renderCanvas = NOOP;

module.exports = {

    renderWebGL: renderWebGL,
    renderCanvas: renderCanvas

};

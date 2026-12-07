/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

//  The vertex shader which blurs the glow of the World3D Game Object.
//
//  It draws the quad geometry over the whole of the texture it is drawing to.

module.exports = [
    'precision highp float;',
    'attribute vec3 inPosition;',
    'attribute vec2 inTexCoord;',
    'varying vec2 outTexCoord;',
    'void main ()',
    '{',
    '    outTexCoord = vec2(inTexCoord.x, 1.0 - inTexCoord.y);',
    '    gl_Position = vec4(inPosition.xy * 2.0, 0.0, 1.0);',
    '}'
].join('\n');

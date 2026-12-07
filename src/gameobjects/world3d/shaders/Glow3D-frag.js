/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

//  The fragment shader which blurs the glow of the World3D Game Object.
//
//  It blurs along `uDirection`, which is the size of a step, as a part of
//  the texture. With a direction of 0 it copies the texture, which is how the
//  glow is added to the world.

module.exports = [
    'precision mediump float;',
    'uniform sampler2D uMainSampler;',
    'uniform vec2 uDirection;',
    'uniform float uStrength;',
    'varying vec2 outTexCoord;',
    'void main ()',
    '{',
    '    if (uDirection.x + uDirection.y == 0.0)',
    '    {',
    '        gl_FragColor = texture2D(uMainSampler, outTexCoord) * uStrength;',
    '        return;',
    '    }',
    '    vec4 color = texture2D(uMainSampler, outTexCoord) * 0.227027;',
    '    color += (texture2D(uMainSampler, outTexCoord + uDirection) + texture2D(uMainSampler, outTexCoord - uDirection)) * 0.1945946;',
    '    color += (texture2D(uMainSampler, outTexCoord + uDirection * 2.0) + texture2D(uMainSampler, outTexCoord - uDirection * 2.0)) * 0.1216216;',
    '    color += (texture2D(uMainSampler, outTexCoord + uDirection * 3.0) + texture2D(uMainSampler, outTexCoord - uDirection * 3.0)) * 0.054054;',
    '    color += (texture2D(uMainSampler, outTexCoord + uDirection * 4.0) + texture2D(uMainSampler, outTexCoord - uDirection * 4.0)) * 0.016216;',
    '    gl_FragColor = color * uStrength;',
    '}'
].join('\n');

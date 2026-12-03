/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 */

//  The fragment shader of the World3D Game Object.
//
//  `LIGHT_COUNT` is defined by the World3D, which compiles one program
//  for each number of lights it draws with.

module.exports = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH',
    'precision highp float;',
    '#else',
    'precision mediump float;',
    '#endif',
    'uniform sampler2D uMainSampler;',
    'uniform vec3 uCameraPosition;',
    'uniform vec3 uAmbientColor;',
    'uniform vec3 uSunDirection;',
    'uniform vec3 uSunColor;',
    'uniform vec3 uFogColor;',
    'uniform vec2 uFogRange;',
    'uniform float uAlphaTest;',
    '#if LIGHT_COUNT > 0',
    'uniform vec4 uLightPosition[LIGHT_COUNT];',
    'uniform vec3 uLightColor[LIGHT_COUNT];',
    '#endif',
    'varying vec3 outWorldPosition;',
    'varying vec3 outNormal;',
    'varying vec2 outTexCoord;',
    'varying vec4 outFrame;',
    'varying vec4 outTint;',
    'varying vec3 outFlags;',
    'void main ()',
    '{',
    '    vec2 texCoord = mix(clamp(outTexCoord, 0.0, 1.0), fract(outTexCoord), outFlags.y);',
    '    texCoord = mix(texCoord, outTexCoord, outFlags.z);',
    '    vec4 color = texture2D(uMainSampler, outFrame.xy + texCoord * outFrame.zw) * outTint;',
    '    if (color.a < uAlphaTest)',
    '    {',
    '        discard;',
    '    }',
    '    vec3 normal = normalize(outNormal);',
    '    if (!gl_FrontFacing)',
    '    {',
    '        normal = -normal;',
    '    }',
    '    vec3 light = uAmbientColor + uSunColor * max(dot(normal, uSunDirection), 0.0);',
    '#if LIGHT_COUNT > 0',
    '    for (int i = 0; i < LIGHT_COUNT; i++)',
    '    {',
    '        vec3 toLight = uLightPosition[i].xyz - outWorldPosition;',
    '        float range = max(length(toLight), 0.0001);',
    '        float falloff = max(1.0 - range / uLightPosition[i].w, 0.0);',
    '        light += uLightColor[i] * (falloff * falloff * max(dot(normal, toLight / range), 0.0));',
    '    }',
    '#endif',
    '    color.rgb *= mix(light, vec3(1.0), outFlags.x);',
    '    float fog = clamp((distance(outWorldPosition, uCameraPosition) - uFogRange.x) * uFogRange.y, 0.0, 1.0);',
    '    color.rgb = mix(color.rgb, uFogColor * color.a, fog);',
    '    gl_FragColor = color;',
    '}'
].join('\n');

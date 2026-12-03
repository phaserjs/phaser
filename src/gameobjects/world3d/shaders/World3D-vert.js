/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 */

//  The vertex shader of the World3D Game Object.
//
//  A mesh instance holds the top three rows of its world matrix.
//  A billboard instance holds its position and rotation in the first row,
//  its size and origin in the second, and the part of it which its frame
//  covers, once trimmed, in the third.
//
//  `uShadowMatrix` takes a position in the world to its place in the shadow
//  map. The position is moved along the normal first, by `uShadowOffset`, so a
//  surface doesn't shadow itself.

module.exports = [
    'precision highp float;',
    'uniform mat4 uViewProjection;',
    'uniform mat4 uShadowMatrix;',
    'uniform vec3 uCameraPosition;',
    'uniform vec3 uBillboardRight;',
    'uniform vec3 uBillboardUp;',
    'uniform float uBillboard;',
    'uniform float uShadowOffset;',
    'attribute vec3 inPosition;',
    'attribute vec3 inNormal;',
    'attribute vec2 inTexCoord;',
    'attribute vec4 inColor;',
    'attribute vec4 inRow0;',
    'attribute vec4 inRow1;',
    'attribute vec4 inRow2;',
    'attribute vec4 inFrame;',
    'attribute vec4 inRepeatScroll;',
    'attribute vec4 inTint;',
    'attribute vec4 inFlags;',
    'varying vec3 outWorldPosition;',
    'varying vec3 outNormal;',
    'varying vec2 outTexCoord;',
    'varying vec4 outFrame;',
    'varying vec4 outTint;',
    'varying vec4 outFlags;',
    'varying vec3 outShadowCoord;',
    'void main ()',
    '{',
    '    vec3 worldPosition;',
    '    vec3 normal;',
    '    if (uBillboard > 0.5)',
    '    {',
    '        vec2 point = inRow2.xy + inTexCoord * inRow2.zw;',
    '        vec2 corner = vec2(point.x - inRow1.z, inRow1.w - point.y) * inRow1.xy;',
    '        float c = cos(inRow0.w);',
    '        float s = sin(inRow0.w);',
    '        corner = vec2(corner.x * c - corner.y * s, corner.x * s + corner.y * c);',
    '        worldPosition = inRow0.xyz + uBillboardRight * corner.x + uBillboardUp * corner.y;',
    '        normal = uCameraPosition - inRow0.xyz;',
    '    }',
    '    else',
    '    {',
    '        vec4 position = vec4(inPosition, 1.0);',
    '        worldPosition = vec3(dot(inRow0, position), dot(inRow1, position), dot(inRow2, position));',
    '        vec3 scaleSquared = inRow0.xyz * inRow0.xyz + inRow1.xyz * inRow1.xyz + inRow2.xyz * inRow2.xyz;',
    '        vec3 scaled = inNormal / max(scaleSquared, vec3(0.0000001));',
    '        normal = vec3(dot(inRow0.xyz, scaled), dot(inRow1.xyz, scaled), dot(inRow2.xyz, scaled));',
    '    }',
    '    outWorldPosition = worldPosition;',
    '    outNormal = normal;',
    '    outTexCoord = inTexCoord * inRepeatScroll.xy + inRepeatScroll.zw;',
    '    outFrame = inFrame;',
    '    outTint = vec4(inTint.rgb * inTint.a, inTint.a) * vec4(inColor.rgb * inColor.a, inColor.a);',
    '    outFlags = inFlags;',
    '    outShadowCoord = (uShadowMatrix * vec4(worldPosition + normal * (uShadowOffset / max(length(normal), 0.0001)), 1.0)).xyz;',
    '    gl_Position = uViewProjection * vec4(worldPosition, 1.0);',
    '}'
].join('\n');

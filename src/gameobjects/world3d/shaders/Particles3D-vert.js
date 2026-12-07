/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

//  The vertex shader of the particles of the World3D Game Object. They are
//  drawn with the fragment shader of the world, with no lights.
//
//  A particle is never moved by JavaScript. Its instance holds where and when
//  it was born, how fast it was going and how long it lives, and this works
//  out where it is now. One which isn't alive is moved out of view.

module.exports = [
    'precision highp float;',
    'uniform mat4 uViewProjection;',
    'uniform vec3 uBillboardRight;',
    'uniform vec3 uBillboardUp;',
    'uniform vec3 uGravity;',
    'uniform vec4 uColorStart;',
    'uniform vec4 uColorEnd;',
    'uniform vec2 uSize;',
    'uniform float uTime;',
    'uniform float uGlow;',
    'attribute vec2 inTexCoord;',
    'attribute vec4 inStart;',
    'attribute vec4 inVelocity;',
    'attribute vec4 inFrame;',
    'attribute vec4 inSpin;',
    'varying vec3 outWorldPosition;',
    'varying vec3 outNormal;',
    'varying vec3 outTangent;',
    'varying vec4 outTexCoord;',
    'varying vec4 outFrame;',
    'varying vec4 outTint;',
    'varying vec4 outFlags;',
    'varying vec3 outShadowCoord;',
    'void main ()',
    '{',
    '    float age = uTime - inStart.w;',
    '    float life = inVelocity.w;',
    '    float t = clamp(age / max(life, 0.0001), 0.0, 1.0);',
    '    vec3 center = inStart.xyz + inVelocity.xyz * age + uGravity * (0.5 * age * age);',
    '    float size = mix(uSize.x, uSize.y, t) * inSpin.z;',
    '    float angle = inSpin.x + inSpin.y * age;',
    '    float c = cos(angle);',
    '    float s = sin(angle);',
    '    vec2 corner = vec2(inTexCoord.x - 0.5, 0.5 - inTexCoord.y) * vec2(size * inSpin.w, size);',
    '    corner = vec2(corner.x * c - corner.y * s, corner.x * s + corner.y * c);',
    '    vec3 worldPosition = center + uBillboardRight * corner.x + uBillboardUp * corner.y;',
    '    outWorldPosition = worldPosition;',
    '    outNormal = vec3(0.0, 1.0, 0.0);',
    '    outTangent = uBillboardRight;',
    '    outTexCoord = vec4(inTexCoord, uGlow, 1.0);',
    '    outFrame = inFrame;',
    '    outTint = mix(uColorStart, uColorEnd, t);',
    '    outFlags = vec4(1.0, 0.0, 0.0, 0.0);',
    '    outShadowCoord = vec3(0.0);',
    '    gl_Position = uViewProjection * vec4(worldPosition, 1.0);',
    '    if (life <= 0.0 || age < 0.0 || age >= life)',
    '    {',
    '        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);',
    '    }',
    '}'
].join('\n');

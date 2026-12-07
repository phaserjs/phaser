/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

//  The fragment shader of the World3D Game Object.
//
//  `LIGHT_COUNT` is defined by the World3D, which compiles one program
//  for each number of lights it draws with. `SPOT_LIGHTS` is defined too if
//  one of them is a spot light. `uLightSpot` then holds the direction each
//  shines in, with a length of 1 over the part of its cone which fades, and
//  the cosine of the edge of the cone, times that length. A point light has
//  no direction, and an edge of -1, which lights everything.
//
//  With `TILED_LIGHTS` defined, the lights aren't uniforms. `uLightSampler` has
//  one light to a row: its position from the camera, as two bytes for each
//  axis, as a part of `uLightRange.x`, then its radius, its color, and the
//  square root of its brightness, as a part of `uLightRange.y`. A row past
//  `uLightRange.z` is a spot light, which has its direction and cone too.
//  `uTileSampler` lists the rows of the lights which reach each tile of the
//  screen, at each slice of distance from the camera, four to a texel, and a
//  0 ends a list. `uTile` is the tiles to a pixel, and the size of a texel of
//  that texture. `uCluster` is the slices to each doubling of distance, the
//  last slice, and the rows of tiles in a slice. `TILE_TEXELS` is the texels
//  which hold the list of one tile.
//
//  The texture coordinate also holds how much the mesh glows, and the sign
//  of its tangent. With `uGlowPass` set, only the glow of a mesh is drawn,
//  which the World3D then blurs and adds to the world.
//
//  `uNormalMap` is the strength of the normal map of the texture, or 0 if it
//  has none. A normal map has red to the right and green to the top.
//
//  The flags of a mesh are: x, it isn't lit. y, its texture repeats. z, the
//  GPU does the repeating. w, how much it reflects.
//
//  The shadow map is drawn with this shader too, with `uShadowPass` set. It
//  holds the depth of each pixel, as seen from the directional light, spread
//  over the four channels of the pixel, as WebGL1 has no depth textures. It is
//  read at the middle of four texels, and blended here, to soften the edges.
//
//  `uShadow` is the strength, the size of the map in texels, and the bias.
//
//  The environment is a panorama, as the sky is. Where it wraps around, the
//  GPU would pick its smallest mipmap, and show a seam, so the mipmaps aren't
//  used close to an edge of it, nor close to straight up or down, where the GPU
//  would blend the top of it with the bottom. A width of 0 in `uEnvFrame` means
//  there is none.

module.exports = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH',
    'precision highp float;',
    '#else',
    'precision mediump float;',
    '#endif',
    'uniform sampler2D uMainSampler;',
    'uniform sampler2D uEnvSampler;',
    'uniform sampler2D uShadowSampler;',
    'uniform sampler2D uNormalSampler;',
    'uniform vec3 uCameraPosition;',
    'uniform vec3 uAmbientColor;',
    'uniform vec3 uSunDirection;',
    'uniform vec3 uSunColor;',
    'uniform vec3 uFogColor;',
    'uniform vec2 uFogRange;',
    'uniform vec4 uEnvFrame;',
    'uniform vec4 uEnvRepeat;',
    'uniform vec3 uShadow;',
    'uniform float uShadowPass;',
    'uniform float uAlphaTest;',
    'uniform float uNormalMap;',
    'uniform float uGlowPass;',
    '#if LIGHT_COUNT > 0',
    'uniform vec4 uLightPosition[LIGHT_COUNT];',
    'uniform vec3 uLightColor[LIGHT_COUNT];',
    '#ifdef SPOT_LIGHTS',
    'uniform vec4 uLightSpot[LIGHT_COUNT];',
    '#endif',
    '#endif',
    '#ifdef TILED_LIGHTS',
    'uniform sampler2D uLightSampler;',
    'uniform sampler2D uTileSampler;',
    'uniform vec4 uTile;',
    'uniform vec3 uLightRange;',
    'uniform vec3 uCluster;',
    'const vec2 UNPACK = vec2(65280.0 / 65535.0, 255.0 / 65535.0);',
    '#endif',
    'varying vec3 outWorldPosition;',
    'varying vec3 outNormal;',
    'varying vec3 outTangent;',
    'varying vec4 outTexCoord;',
    'varying vec4 outFrame;',
    'varying vec4 outTint;',
    'varying vec4 outFlags;',
    'varying vec3 outShadowCoord;',
    'float shadowTap (vec2 coord, float depth)',
    '{',
    '    return step(depth, dot(texture2D(uShadowSampler, coord), vec4(1.0, 0.00392157, 0.0000153787, 0.0000000603086)));',
    '}',
    'float highlight (vec3 normal, vec3 toLight, vec3 view)',
    '{',
    '    return pow(max(dot(normal, normalize(toLight - view)), 0.0), 48.0);',
    '}',
    'void main ()',
    '{',
    '    vec2 texCoord = mix(clamp(outTexCoord.xy, 0.0, 1.0), fract(outTexCoord.xy), outFlags.y);',
    '    texCoord = outFrame.xy + mix(texCoord, outTexCoord.xy, outFlags.z) * outFrame.zw;',
    '    vec4 color = texture2D(uMainSampler, texCoord) * outTint;',
    '    if (color.a < uAlphaTest)',
    '    {',
    '        discard;',
    '    }',
    '    if (uShadowPass > 0.5)',
    '    {',
    '        vec4 bytes = fract(gl_FragCoord.z * vec4(1.0, 255.0, 65025.0, 16581375.0));',
    '        gl_FragColor = bytes - bytes.yzww * vec4(0.00392157, 0.00392157, 0.00392157, 0.0);',
    '        return;',
    '    }',
    '    if (uGlowPass > 0.5)',
    '    {',
    '        float haze = clamp((distance(outWorldPosition, uCameraPosition) - uFogRange.x) * uFogRange.y, 0.0, 1.0);',
    '        gl_FragColor = color * (outTexCoord.z * (1.0 - haze));',
    '        return;',
    '    }',
    '    vec3 normal = normalize(outNormal);',
    '    if (!gl_FrontFacing)',
    '    {',
    '        normal = -normal;',
    '    }',
    '    if (uNormalMap > 0.0)',
    '    {',
    '        vec3 bump = texture2D(uNormalSampler, texCoord).xyz * 2.0 - 1.0;',
    '        vec3 tangent = normalize(outTangent - normal * dot(normal, outTangent));',
    '        vec3 bitangent = cross(normal, tangent) * sign(outTexCoord.w);',
    '        normal = normalize(tangent * (bump.x * uNormalMap) + bitangent * (bump.y * uNormalMap) + normal * bump.z);',
    '    }',
    '    vec3 view = normalize(outWorldPosition - uCameraPosition);',
    '    float shine = outFlags.w;',
    '    float sun = max(dot(normal, uSunDirection), 0.0);',
    '    float edge = min(min(outShadowCoord.x, 1.0 - outShadowCoord.x), min(outShadowCoord.y, 1.0 - outShadowCoord.y));',
    '    if (uShadow.x > 0.0 && sun > 0.0 && edge > 0.0 && outShadowCoord.z < 1.0)',
    '    {',
    '        vec2 point = outShadowCoord.xy * uShadow.y - 0.5;',
    '        vec2 blend = fract(point);',
    '        vec2 texel = (floor(point) + 0.5) / uShadow.y;',
    '        float size = 1.0 / uShadow.y;',
    '        float depth = outShadowCoord.z - uShadow.z;',
    '        float lit = mix(',
    '            mix(shadowTap(texel, depth), shadowTap(texel + vec2(size, 0.0), depth), blend.x),',
    '            mix(shadowTap(texel + vec2(0.0, size), depth), shadowTap(texel + vec2(size), depth), blend.x),',
    '            blend.y',
    '        );',
    '        sun *= 1.0 - uShadow.x * (1.0 - lit) * min(edge * 8.0, 1.0);',
    '    }',
    '    vec3 light = uAmbientColor + uSunColor * sun;',
    '    vec3 glint = vec3(0.0);',
    '    if (shine > 0.0)',
    '    {',
    '        glint = uSunColor * (min(sun * 4.0, 1.0) * highlight(normal, uSunDirection, view));',
    '    }',
    '#if LIGHT_COUNT > 0',
    '    for (int i = 0; i < LIGHT_COUNT; i++)',
    '    {',
    '        vec3 toLight = uLightPosition[i].xyz - outWorldPosition;',
    '        float range = max(length(toLight), 0.0001);',
    '        float falloff = max(1.0 - range / uLightPosition[i].w, 0.0);',
    '        float facing = max(dot(normal, toLight / range), 0.0);',
    '        falloff *= falloff;',
    '#ifdef SPOT_LIGHTS',
    '        float cone = clamp(dot(toLight / range, -uLightSpot[i].xyz) - uLightSpot[i].w, 0.0, 1.0);',
    '        falloff *= cone * cone * (3.0 - 2.0 * cone);',
    '#endif',
    '        light += uLightColor[i] * (falloff * facing);',
    '        if (shine > 0.0)',
    '        {',
    '            glint += uLightColor[i] * (falloff * min(facing * 4.0, 1.0) * highlight(normal, toLight / range, view));',
    '        }',
    '    }',
    '#endif',
    '#ifdef TILED_LIGHTS',
    '    vec2 tile = floor(gl_FragCoord.xy * uTile.xy);',
    '    float slice = clamp(floor(log2(max(distance(outWorldPosition, uCameraPosition), 1.0)) * uCluster.x), 0.0, uCluster.y);',
    '    vec2 tileCoord = vec2(tile.x * float(TILE_TEXELS) + 0.5, tile.y + slice * uCluster.z + 0.5) * uTile.zw;',
    '    bool done = false;',
    '    for (int j = 0; j < TILE_TEXELS; j++)',
    '    {',
    '        vec4 ids = texture2D(uTileSampler, vec2(tileCoord.x + float(j) * uTile.z, tileCoord.y)) * 255.0;',
    '        for (int k = 0; k < 4; k++)',
    '        {',
    '            float id = ids[k];',
    '            if (id < 0.5)',
    '            {',
    '                done = true;',
    '                break;',
    '            }',
    '            float row = (id - 0.5) * 0.00390625;',
    '            vec4 dataA = texture2D(uLightSampler, vec2(0.0625, row));',
    '            vec4 dataB = texture2D(uLightSampler, vec2(0.1875, row));',
    '            vec4 dataC = texture2D(uLightSampler, vec2(0.3125, row));',
    '            vec3 place = vec3(dot(dataA.rg, UNPACK), dot(dataA.ba, UNPACK), dot(dataB.rg, UNPACK));',
    '            vec3 toLight = uCameraPosition + (place * 2.0 - 1.0) * uLightRange.x - outWorldPosition;',
    '            vec3 lightColor = dataC.rgb * (dataC.a * dataC.a * uLightRange.y);',
    '            float range = max(length(toLight), 0.0001);',
    '            float falloff = max(1.0 - range / (dot(dataB.ba, UNPACK) * uLightRange.x), 0.0);',
    '            float facing = max(dot(normal, toLight / range), 0.0);',
    '            falloff *= falloff;',
    '#ifdef SPOT_LIGHTS',
    '            if (id > uLightRange.z)',
    '            {',
    '                vec4 dataD = texture2D(uLightSampler, vec2(0.4375, row));',
    '                vec4 dataE = texture2D(uLightSampler, vec2(0.5625, row));',
    '                vec4 dataF = texture2D(uLightSampler, vec2(0.6875, row));',
    '                vec3 aim = vec3(dot(dataD.rg, UNPACK), dot(dataD.ba, UNPACK), dot(dataE.rg, UNPACK)) * 2.0 - 1.0;',
    '                float outer = dot(dataE.ba, UNPACK) * 2.0 - 1.0;',
    '                float cone = clamp((dot(toLight / range, -aim) - outer) / max(dot(dataF.rg, UNPACK) * 2.0, 0.001), 0.0, 1.0);',
    '                falloff *= cone * cone * (3.0 - 2.0 * cone);',
    '            }',
    '#endif',
    '            light += lightColor * (falloff * facing);',
    '            if (shine > 0.0)',
    '            {',
    '                glint += lightColor * (falloff * min(facing * 4.0, 1.0) * highlight(normal, toLight / range, view));',
    '            }',
    '        }',
    '        if (done)',
    '        {',
    '            break;',
    '        }',
    '    }',
    '#endif',
    '    vec3 base = color.rgb;',
    '    color.rgb *= mix(light, vec3(1.0), outFlags.x);',
    '    if (shine > 0.0)',
    '    {',
    '        if (uEnvFrame.z != 0.0)',
    '        {',
    '            vec3 bounce = reflect(view, normal);',
    '            vec2 env = vec2(atan(bounce.x, -bounce.z) * 0.15915494 + 0.5, acos(clamp(bounce.y, -1.0, 1.0)) * 0.31830989);',
    '            float pole = min(env.y, 1.0 - env.y);',
    '            env = fract(env * uEnvRepeat.xy + uEnvRepeat.zw);',
    '            env.y = clamp(env.y, 0.001, 0.999);',
    '            float seam = min(min(env.x, 1.0 - env.x), pole * 0.16);',
    '            color.rgb = mix(color.rgb, base * texture2D(uEnvSampler, uEnvFrame.xy + env * uEnvFrame.zw, (seam < 0.01) ? -16.0 : 0.0).rgb, shine);',
    '        }',
    '        color.rgb += glint * (shine * color.a * (1.0 - outFlags.x));',
    '    }',
    '    float fog = clamp((distance(outWorldPosition, uCameraPosition) - uFogRange.x) * uFogRange.y, 0.0, 1.0);',
    '    color.rgb = mix(color.rgb, uFogColor * color.a, fog);',
    '    gl_FragColor = color;',
    '}'
].join('\n');

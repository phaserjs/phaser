#pragma phaserTemplate(shaderName)

precision highp float;

uniform mat4 uProjectionMatrix;

// The top-left of the Sky in the framebuffer.
uniform vec2 uOrigin;

// xy: one pixel along the width of the Sky, zw: one pixel down its height.
uniform vec4 uAxes;

// xy: the size of the Sky, zw: the point 3D stars come from.
uniform vec4 uSize;

// xy: the scroll of the nearest stars, z: how far 3D stars have travelled,
// w: the index of the first star in this draw.
uniform vec4 uScroll;

// x: the number of layers, y: the seed, z: the speed of the furthest layer,
// w: above 0 for 3D stars, when it is how far a star can be from the point they come from.
uniform vec4 uField;

// xy: the size of the nearest stars, zw: the size of the furthest.
uniform vec4 uStar;

uniform vec4 uColorNear;
uniform vec4 uColorFar;

// The frame of the star texture: u0, v0, u1, v1.
uniform vec4 uFrame;

// 0 - BL, 1 - TL, 2 - BR, 3 - TR
attribute float inVertex;

// The index of the star. Everything about it is worked out from this.
attribute float inIndex;

varying vec2 outTexCoord;
varying vec4 outTint;

vec3 hash (float n)
{
    vec3 p = fract(vec3(n) * vec3(0.1031, 0.1030, 0.0973) + uField.y);

    p += dot(p, p.yzx + 33.33);

    return fract((p.xxy + p.yzz) * p.zyx);
}

void main ()
{
    float index = inIndex + uScroll.w;
    vec3 rnd = hash(index);

    // 0 is the nearest star, 1 is the furthest.
    float depth = 0.0;
    float fade = 1.0;
    vec2 size;
    vec2 pos;

    if (uField.w > 0.0)
    {
        // A 3D star flies out from a point, getting faster as it nears.
        float phase = fract(rnd.z + uScroll.z);
        float angle = rnd.x * 6.2831853;
        float radius = uField.w * mix(0.05, 0.5, rnd.y) / mix(1.0, 0.05, phase);

        depth = 1.0 - phase;
        fade = min(1.0, phase * 8.0);
        size = floor(mix(uStar.xy, uStar.zw, depth) + 0.5);
        pos = uSize.zw + vec2(cos(angle), sin(angle)) * radius - size * 0.5;
    }
    else
    {
        if (uField.x > 1.0)
        {
            depth = floor(mod(index, uField.x)) / (uField.x - 1.0);
        }

        size = floor(mix(uStar.xy, uStar.zw, depth) + 0.5);

        // The stars wrap around an area a star larger than the Sky,
        // so they move fully out of view before they come back.
        vec2 area = uSize.xy + size;

        pos = mod(rnd.xy * area - uScroll.xy * mix(1.0, uField.z, depth), area) - size;
    }

    // Keep each star on whole pixels, so it stays sharp.
    pos = floor(pos);

    // Clip the star to the Sky.
    vec2 corner = vec2(floor(inVertex * 0.5), 1.0 - mod(inVertex, 2.0));
    vec2 point = clamp(pos + corner * size, vec2(0.0), uSize.xy);

    outTexCoord = mix(uFrame.xy, uFrame.zw, (point - pos) / size);

    vec4 color = mix(uColorNear, uColorFar, depth);
    float alpha = color.a * fade;

    outTint = vec4(color.rgb * alpha, alpha);

    gl_Position = uProjectionMatrix * vec4(uOrigin + uAxes.xy * point.x + uAxes.zw * point.y, 1.0, 1.0);
}

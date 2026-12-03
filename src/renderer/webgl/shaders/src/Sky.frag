#pragma phaserTemplate(shaderName)

#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform sampler2D uRampSampler;

// x: the height of the Sky, y: the height of a band,
// z: the smoothness, w: the alpha.
uniform vec4 uSky;

// x: how far the bands have scrolled, y: how far the colors have scrolled,
// z: the scale from pixels to the ramp for a band, w: the same for a smooth gradient.
uniform vec4 uScroll;

// 0 clamps the colors at the ends of the ramp, 1 repeats them.
uniform float uRepeat;

varying vec2 outTexCoord;

void main ()
{
    float y = (1.0 - outTexCoord.y) * uSky.x + uScroll.x;

    // Every pixel in a band takes the color from the top of that band.
    float band = floor(y / uSky.y) * uSky.y;

    float t = mix((band + uScroll.y) * uScroll.z, (y + uScroll.y) * uScroll.w, uSky.z);

    t = mix(clamp(t, 0.0, 1.0), fract(t), uRepeat);

    // The ramp is 256 texels wide. The first and last hold the end colors.
    gl_FragColor = texture2D(uRampSampler, vec2((t * 255.0 + 0.5) / 256.0, 0.5)) * uSky.w;
}

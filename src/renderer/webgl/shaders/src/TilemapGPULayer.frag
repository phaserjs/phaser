#version 100
#pragma phaserTemplate(shaderName)

#pragma phaserTemplate(extensions)

#pragma phaserTemplate(features)

#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#define DATA_PRECISION highp
#else
precision mediump float;
#define DATA_PRECISION mediump
#endif

/* Redefine MAX_ANIM_FRAMES to support animations with different frame numbers. */
#define MAX_ANIM_FRAMES 0

#pragma phaserTemplate(fragmentDefine)

uniform vec2 uResolution;
uniform sampler2D uMainSampler;
// The layer and animation samplers carry packed integer data (tile indices and
// flag bits), not colour, so they need more than the default sampler precision.
// GLSL ES 1.00 declares fragment shader samplers `lowp` by default (spec 4.5.3),
// which only guarantees 8-bit absolute precision. A driver that takes that
// literally decodes the layer texel a fraction below its true byte value, which
// is enough to break the exact comparisons that read the flag bits out of it.
// Observed on Adreno 740/750 (Galaxy S23 / S23 Ultra / Z Fold 7), where every
// empty tile failed its `flags == 16.0` test and drew tile 0 of the tileset over
// the layers beneath it.
uniform DATA_PRECISION sampler2D uLayerSampler;
uniform vec2 uMainResolution;
uniform vec2 uLayerResolution;
uniform float uTileColumns;
uniform vec4 uTileWidthHeightMarginSpacing;
uniform float uAlpha;
uniform float uTime;

#if MAX_ANIM_FRAMES > 0
uniform DATA_PRECISION sampler2D uAnimSampler;
uniform vec2 uAnimResolution;
#endif

varying vec2 outTexCoord;
varying vec2 outTileStride;

#pragma phaserTemplate(outVariables)

// Utility to support smooth pixel art.
vec2 getTexRes ()
{
    return uMainResolution;
}

// Snap a UNORM8 texel back to the exact 0-255 byte values it was uploaded with.
// The channels below are weighted by powers of 256, so a fetch that is off by a
// fraction of a byte becomes an error of hundreds in the decoded value.
vec4 texelBytes (vec4 texel)
{
    return floor(texel * 255.0 + 0.5);
}

// Convert a vec4 texel to a float.
float floatTexel (vec4 texel)
{
    vec4 bytes = texelBytes(texel);

    return bytes.r + (bytes.g * 256.0) + (bytes.b * 256.0 * 256.0) + (bytes.a * 256.0 * 256.0 * 256.0);
}

// Split an integer-valued index into (column, row) coordinates in a grid
// `width` cells wide.
// `floor(index / width)` is not safe for this: GPUs divide by multiplying with
// the reciprocal, so an exact multiple of `width` can land a hair below the
// integer quotient (15.0 / 15.0 == 0.99999994). `floor()` then returns the
// previous row and `mod()` returns `width` instead of 0, which addresses a cell
// past the end of the row. Dividing `index + 0.5` keeps the quotient half a
// cell away from any integer, and the column is derived from the row so the
// two always agree.
vec2 indexToGrid (float index, float width)
{
    float row = floor((index + 0.5) / width);

    return vec2(index - row * width, row);
}

struct Tile
{
    float index;
    vec2 uv; // In texels.
    #if MAX_ANIM_FRAMES > 0
    bool animated;
    #endif
    bool empty;
};

Tile getLayerData (vec2 coord)
{
    vec2 texelCoord = coord * uLayerResolution;
    vec2 tile = floor(texelCoord);
    vec2 uv = fract(texelCoord);

    // Invert Y, as textures are flipped in GL.
    uv.y = 1.0 - uv.y;

    vec4 texel = texelBytes(texture2D(uLayerSampler, (tile + 0.5) / uLayerResolution));

    float flags = texel.a;

    /* Check for empty tile flag in bit 28. */
    if (flags == 16.0)
    {
        return Tile(
            0.0,
            vec2(0.0),
            #if MAX_ANIM_FRAMES > 0
            false,
            #endif
            true
        );
    }

    /* Bit 31 is flipX. */
    bool flipX = flags > 127.0;

    /* Bit 30 is flipY. */
    bool flipY = mod(flags, 128.0) > 63.0;

    #if MAX_ANIM_FRAMES > 0
    /* Bit 29 is animation. */
    bool animated = mod(flags, 64.0) > 31.0;
    #endif

    #ifdef FEATURE_TILEROTATION
    /* Bit 24 swaps the axes. Combined with the flip flags, this rotates the tile by 90 or 270 degrees. */
    if (mod(flags, 2.0) > 0.5)
    {
        uv = uv.yx;
    }
    #endif

    if (flipX)
    {
        uv.x = 1.0 - uv.x;
    }

    if (flipY)
    {
        uv.y = 1.0 - uv.y;
    }

    float index = texel.r + (texel.g * 256.0) + (texel.b * 256.0 * 256.0);

    return Tile(
        index,
        uv * uTileWidthHeightMarginSpacing.xy,
        #if MAX_ANIM_FRAMES > 0
        animated,
        #endif
        false
    );
}

// Returns the texel coordinates of the tile in the main texture.
vec2 getFrameCorner (float index)
{
    vec2 xy = indexToGrid(index, uTileColumns);

    return xy * outTileStride + uTileWidthHeightMarginSpacing.zz;
}

#if MAX_ANIM_FRAMES > 0
// Given an animation index, returns the current frame index.
float animationIndex (float index)
{
    // Get initial animation data.
    float animTextureWidth = uAnimResolution.x;
    vec2 index2D = indexToGrid(index, animTextureWidth);
    vec4 animDurationTexel = texture2D(uAnimSampler, (index2D + 0.5) / uAnimResolution);
    index2D = indexToGrid(index + 1.0, animTextureWidth);
    vec4 animIndexTexel = texture2D(uAnimSampler, (index2D + 0.5) / uAnimResolution);

    float animDuration = floatTexel(animDurationTexel);
    float animIndex = floatTexel(animIndexTexel);

    // Seek the correct frame.
    float animTime = mod(uTime, animDuration);
    float animTimeAccum = 0.0;
    for (int i = 0; i < MAX_ANIM_FRAMES; i++)
    {
        index2D = indexToGrid(animIndex, animTextureWidth);
        animDurationTexel = texture2D(uAnimSampler, (index2D + 0.5) / uAnimResolution);
        float frameDuration = floatTexel(animDurationTexel);
        animTimeAccum += frameDuration;
        if (animTime <= animTimeAccum)
        {
            // Found the frame.
            break;
        }

        // Proceed to the next frame, in 2-texel strides.
        animIndex += 2.0;
    }
    // The index is 1 texel over from the duration.
    animIndex += 1.0;

    // Derive the animation frame index.
    index2D = indexToGrid(animIndex, animTextureWidth);
    animIndexTexel = texture2D(uAnimSampler, (index2D + 0.5) / uAnimResolution);
    float animFrameIndex = floatTexel(animIndexTexel);

    return animFrameIndex;
}
#endif

vec2 getTileTexelCoord (Tile tile)
{
    if (tile.empty)
    {
        return vec2(0.0);
    }
    float index = tile.index;

    #if MAX_ANIM_FRAMES > 0
    // Animated tile seek.
    if (tile.animated)
    {
        index = animationIndex(index);
    }
    #endif

    vec2 frameCorner = getFrameCorner(index);

    #ifdef FEATURE_BORDERFILTER
    return frameCorner + tile.uv;
    #else
    // Keep the sample inside its own frame.
    //
    // `tile.uv` comes from fract(), so it spans [0, 1) - the far edge is never reached. But the
    // flip flags mirror it into (0, 1]. A fragment landing exactly on a tile boundary, where
    // fract() is 0, therefore gets uv 1.0 on a flipped axis, and `frameCorner + uv * tileSize`
    // addresses the first texel of the next frame in the tileset. Under NEAREST that is a whole
    // row or column of an unrelated tile drawn along the tile edge.
    //
    // Half a texel of inset is a no-op for every other fragment under NEAREST, since it cannot
    // move the sample out of the texel it already lands in.
    //
    // The BORDERFILTER path deliberately keeps the raw coordinate: it measures the overshoot
    // itself in order to blend with the neighbouring tile, and clamps separately.
    return clamp(
        frameCorner + tile.uv,
        frameCorner + 0.5,
        frameCorner + uTileWidthHeightMarginSpacing.xy - 0.5
    );
    #endif
}

#pragma phaserTemplate(fragmentHeader)

struct Samples {
    vec4 color;
    #pragma phaserTemplate(defineSamples)
};

// Get all samples that directly contribute to a given texel color.
Samples getColorSamples (vec2 texCoord)
{
    Samples samples;

    // // Debug: show the texture coordinates.
    // samples.color = vec4(texCoord, 0.0, 1.0);
    // return samples;

    // The large negative bias makes the GPU always sample the base level of the texture.
    // The texture coordinate jumps across the tileset at the edges of each tile, so the GPU
    // would otherwise choose a tiny mipmap there, drawing lines between the tiles if mipmaps are enabled.
    samples.color = texture2D(
        uMainSampler,
        // Flip Y to convert from texel space to GL texture space.
        vec2(texCoord.x, 1.0 - texCoord.y),
        -16.0
    );

    #pragma phaserTemplate(getSamples)

    return samples;
}

Samples mixSamples (Samples samples1, Samples samples2, float alpha)
{
    Samples samples;

    samples.color = mix(samples1.color, samples2.color, alpha);

    #pragma phaserTemplate(mixSamples)

    return samples;
}

// Get the set of samples that will be used to calculate the final color of a fragment.
Samples getFinalSamples (Tile tile, vec2 layerTexCoord)
{
    vec2 texelCoord = getTileTexelCoord(tile);
    vec2 texCoord = texelCoord / uMainResolution;
    #pragma phaserTemplate(texCoord)
    #ifndef FEATURE_BORDERFILTER
    return getColorSamples(texCoord);
    #else
    #pragma phaserTemplate(finalSamples)
    vec2 wh = uTileWidthHeightMarginSpacing.xy;
    vec2 frameCorner = getFrameCorner(tile.index);
    vec2 frameCornerOpposite = frameCorner + wh;
    vec2 texCoordClamped = clamp(texCoord, (frameCorner + 0.5) / uMainResolution, (frameCornerOpposite - 0.5) / uMainResolution);
    vec2 dTexelCoord = (texCoord - texCoordClamped) * uMainResolution;
    dTexelCoord.y = -dTexelCoord.y;
    vec2 offsets = sign(dTexelCoord);
    Samples samples0 = getColorSamples(texCoordClamped);
    if (offsets.x == 0.0)
    {
        if (offsets.y == 0.0)
        {
            // No border conditions.
            return samples0;
        }
        // Vertical border condition.
        Tile tileY = getLayerData(layerTexCoord + (offsets - dTexelCoord) / wh / uLayerResolution);
        vec2 texelCoordY = getTileTexelCoord(tileY);
        vec2 texCoordY = texelCoordY / uMainResolution;
        Samples samplesY = getColorSamples(texCoordY);
        return mixSamples(samples0, samplesY, abs(dTexelCoord.y));
    }
    else
    {
        if (offsets.y == 0.0)
        {
            // Horizontal border condition.
            Tile tileX = getLayerData(layerTexCoord + (offsets - dTexelCoord) / wh / uLayerResolution);
            vec2 texelCoordX = getTileTexelCoord(tileX);
            vec2 texCoordX = texelCoordX / uMainResolution;
            Samples samplesX = getColorSamples(texCoordX);
            return mixSamples(samples0, samplesX, abs(dTexelCoord.x));
        }
        // Corner border condition.
        Tile tileX = getLayerData(layerTexCoord + (offsets * vec2(1.0, 0.0) - dTexelCoord) / wh / uLayerResolution);
        vec2 texelCoordX = getTileTexelCoord(tileX);
        vec2 texCoordX = texelCoordX / uMainResolution;
        Samples samplesX = getColorSamples(texCoordX);

        Tile tileY = getLayerData(layerTexCoord + (offsets * vec2(0.0, 1.0) - dTexelCoord) / wh / uLayerResolution);
        vec2 texelCoordY = getTileTexelCoord(tileY);
        vec2 texCoordY = texelCoordY / uMainResolution;
        Samples samplesY = getColorSamples(texCoordY);

        Tile tileXY = getLayerData(layerTexCoord + (offsets - dTexelCoord) / wh / uLayerResolution);
        vec2 texelCoordXY = getTileTexelCoord(tileXY);
        vec2 texCoordXY = texelCoordXY / uMainResolution;
        Samples samplesXY = getColorSamples(texCoordXY);

        // Mix the samples.
        Samples samples1 = mixSamples(samples0, samplesX, abs(dTexelCoord.x));
        Samples samples2 = mixSamples(samplesY, samplesXY, abs(dTexelCoord.x));
        return mixSamples(samples1, samples2, abs(dTexelCoord.y));
    }
    #endif
}

void main ()
{
    vec2 layerTexCoord = outTexCoord;
    Tile tile = getLayerData(layerTexCoord);

    // Empty cells must not draw anything. Without this, empty tiles sample the
    // tileset at (0, 0) - the top-left texel of tile 0 - which is opaque for
    // most tilesets, painting tile 0 over everything drawn beneath the layer
    // (and causing stacked GPU layers to hide one another).
    if (tile.empty)
    {
        discard;
    }

    Samples samples = getFinalSamples(tile, layerTexCoord);

    vec4 fragColor = samples.color;
    #pragma phaserTemplate(declareSamples)

    #pragma phaserTemplate(fragmentProcess)

    fragColor *= uAlpha;

    gl_FragColor = fragColor;
}

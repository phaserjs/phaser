#pragma phaserTemplate(shaderName)

#pragma phaserTemplate(extensions)

#pragma phaserTemplate(features)

#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

#pragma phaserTemplate(vertexDefine)

uniform mat4 uProjectionMatrix;
uniform vec2 uResolution;

attribute vec4 inPosition;
attribute vec4 inLocal;
attribute vec4 inShape;
attribute vec4 inRadii;
attribute vec4 inTint;
attribute vec4 inLineA;
attribute vec4 inLineB;
attribute vec4 inMetric;

varying vec4 outTint;
varying vec4 outLocal;
varying vec4 outShape;
varying vec4 outRadii;
varying vec4 outLineA;
varying vec4 outLineB;
varying vec4 outMetric;

#ifdef FEATURE_GRADIENT
varying vec2 outGradient;
#endif

#pragma phaserTemplate(outVariables)

#pragma phaserTemplate(vertexHeader)

void main ()
{
    gl_Position = uProjectionMatrix * vec4(inPosition.xy, 1.0, 1.0);

    outTint = vec4(inTint.bgr * inTint.a, inTint.a);

    // xy: where this vertex is in the shape, from its center.
    // zw: how far one pixel reaches across the shape, on each axis.
    outLocal = inLocal;

    // xy: half the size of the shape. z: half the width of the stroke,
    // or zero to fill. w: the kind of shape.
    outShape = inShape;

    // The corner radii: top-left, top-right, bottom-right, bottom-left.
    outRadii = inRadii;

    // Only a line of a stroked path uses these. They are where the line
    // before it started, where it starts and ends, and where the line after
    // it ends, and they are the same at all four of its corners. The two
    // lines at a join are given the same points, so they agree on which
    // pixels belong to which.
    outLineA = inLineA;
    outLineB = inLineB;

    // xyz: how distance on the screen becomes distance along the path.
    // w: the radius of the inner circle of a radial gradient,
    // or a negative value for a linear one.
    outMetric = inMetric;

#ifdef FEATURE_GRADIENT
    // Where this vertex is in the gradient the shape is drawn with.
    outGradient = inPosition.zw;
#endif

    #pragma phaserTemplate(vertexProcess)
}

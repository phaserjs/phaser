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

attribute vec2 inPosition;
attribute vec4 inLocal;
attribute vec4 inShape;
attribute vec4 inRadii;
attribute vec4 inTint;

varying vec4 outTint;
varying vec4 outLocal;
varying vec4 outShape;
varying vec4 outRadii;

#pragma phaserTemplate(outVariables)

#pragma phaserTemplate(vertexHeader)

void main ()
{
    gl_Position = uProjectionMatrix * vec4(inPosition, 1.0, 1.0);

    outTint = vec4(inTint.bgr * inTint.a, inTint.a);

    // xy: where this vertex is in the shape, from its center.
    // zw: how far one pixel reaches across the shape, on each axis.
    outLocal = inLocal;

    // xy: half the size of the shape. z: half the width of the stroke,
    // or zero to fill. w: the kind of shape.
    outShape = inShape;

    // The corner radii: top-left, top-right, bottom-right, bottom-left.
    outRadii = inRadii;

    #pragma phaserTemplate(vertexProcess)
}

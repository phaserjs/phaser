#pragma phaserTemplate(shaderName)

#pragma phaserTemplate(extensions)

#pragma phaserTemplate(features)

#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

#pragma phaserTemplate(fragmentDefine)

uniform vec2 uResolution;
uniform float uEdgeSoftness;

varying vec4 outTint;
varying vec4 outLocal;
varying vec4 outShape;
varying vec4 outRadii;

#pragma phaserTemplate(outVariables)

#pragma phaserTemplate(fragmentHeader)

// How much of a pixel is inside an edge,
// when the middle of the pixel is `dist` outside it.
float coverage (float dist, float pixel)
{
    return clamp(0.5 - dist / pixel, 0.0, 1.0);
}

// The distance to the edge of a box with rounded corners.
// A corner with no radius is square, and stays square when it is stroked.
float boxDistance (vec2 p, vec2 halfSize, vec4 radii, out vec2 normal)
{
    vec2 side = (p.x > 0.0) ? radii.yz : radii.xw;
    float radius = (p.y > 0.0) ? side.y : side.x;
    vec2 q = abs(p) - halfSize + radius;

    if (radius > 0.0 && q.x > 0.0 && q.y > 0.0)
    {
        float len = length(q);
        normal = q / len;
        return len - radius;
    }

    if (q.x > q.y)
    {
        normal = vec2(1.0, 0.0);
        return q.x - radius;
    }

    normal = vec2(0.0, 1.0);
    return q.y - radius;
}

// The distance to the edge of an ellipse.
// It finds the nearest point on the ellipse by stepping towards it.
// `reach` is how far from the edge the exact distance stops mattering.
float ellipseDistance (vec2 p, vec2 radii, float reach, out vec2 normal)
{
    // The edge is never nearer than this. Most pixels of a big ellipse
    // are a long way from the edge, and need nothing more.
    float least = (length(p / radii) - 1.0) * min(radii.x, radii.y);

    if (abs(least) > reach)
    {
        normal = vec2(1.0, 0.0);
        return least;
    }

    vec2 pa = abs(p);
    vec2 radii2 = radii * radii;
    vec2 k = vec2(radii2.x - radii2.y, radii2.y - radii2.x) / radii;
    vec2 t = vec2(0.70710678);

    for (int i = 0; i < 3; i++)
    {
        vec2 e = k * t * t * t;
        vec2 r = radii * t - e;
        vec2 q = pa - e;
        vec2 next = clamp((q * (length(r) / max(length(q), 0.000001)) + e) / radii, 0.0, 1.0);
        float len = length(next);
        t = (len > 0.0) ? next / len : t;
    }

    vec2 nearest = radii * t;
    vec2 gradient = nearest / radii2;
    normal = gradient / length(gradient);

    float dist = length(pa - nearest);

    return (dot(pa * pa, 1.0 / radii2) < 1.0) ? -dist : dist;
}

void main ()
{
    float inside = 1.0;

    // Kind 0 is a plain triangle, which is filled all the way across.
    if (outShape.w > 0.5)
    {
        vec2 p = outLocal.xy;
        vec2 pixel = outLocal.zw * uEdgeSoftness;
        vec2 halfSize = outShape.xy;
        float halfStroke = outShape.z;
        vec2 normal;
        float dist;

        if (outShape.w < 1.5)
        {
            dist = boxDistance(p, halfSize, outRadii, normal);
        }
        else
        {
            dist = ellipseDistance(p, halfSize, halfStroke + 2.0 * max(pixel.x, pixel.y), normal);
        }

        // How far a pixel reaches across the shape, in the direction of the nearest edge.
        float pixelAcross = length(normal * pixel);

        if (halfStroke > 0.0)
        {
            inside = coverage(dist - halfStroke, pixelAcross) - coverage(dist + halfStroke, pixelAcross);
        }
        else
        {
            inside = coverage(dist, pixelAcross);
        }

        // A shape smaller than a pixel only covers part of it.
        // Without this, it is drawn as if the edge went on for ever.
        vec2 pa = abs(p);
        vec2 outer = halfSize + halfStroke;
        vec2 span = clamp(0.5 - (pa - outer) / pixel, 0.0, 1.0) - clamp(0.5 - (pa + outer) / pixel, 0.0, 1.0);

        inside = min(inside, span.x * span.y);

        // None of the shape is in this pixel. Leave it alone, or the corners
        // of the quad would be written to a stencil along with the shape.
        if (inside <= 0.0)
        {
            discard;
        }
    }

    vec4 fragColor = outTint * inside;

    #pragma phaserTemplate(fragmentProcess)

    gl_FragColor = fragColor;
}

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
uniform vec4 uFragToContext;

#ifdef FEATURE_GRADIENT
// The colors of every gradient in the batch. Each one is a row.
uniform sampler2D uRampSampler;

// The number of rows it has.
uniform float uRampRows;
#endif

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
// It finds the nearest point on the ellipse by stepping towards it, and
// measures to the line which touches the ellipse there. That stays accurate
// on a long, flat ellipse, where the point itself is hard to find exactly.
// `reach` is how far from the edge the exact distance stops mattering.
// `far.x` is set to the distance to the edge on the other side of the long
// axis of the ellipse, and `far.y` to how the two edges face each other,
// as `corner` takes it. A thin ellipse has both edges in the same pixel.
float ellipseDistance (vec2 p, vec2 radii, float reach, out vec2 normal, out vec2 far)
{
    // The edge is never nearer than this. Most pixels of a big ellipse
    // are a long way from the edge, and need nothing more.
    float least = (length(p / radii) - 1.0) * min(radii.x, radii.y);

    if (abs(least) > reach)
    {
        normal = vec2(1.0, 0.0);
        far = vec2(least, 1.0);
        return least;
    }

    vec2 pa = abs(p);
    vec2 radii2 = radii * radii;
    vec2 k = vec2(radii2.x - radii2.y, radii2.y - radii2.x) / radii;

    // Start from the point of the ellipse above the pixel if the ellipse
    // is wide, or beside it if the ellipse is tall. It is close already.
    bool wide = (radii.x > radii.y);
    vec2 s = min(pa / radii, 1.0);
    vec2 t = (wide) ? vec2(s.x, sqrt(1.0 - s.x * s.x)) : vec2(sqrt(1.0 - s.y * s.y), s.y);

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
    vec2 gradient = t / radii;
    normal = gradient / length(gradient);

    vec2 flip = (wide) ? vec2(1.0, -1.0) : vec2(-1.0, 1.0);
    vec2 farNormal = normal * flip;

    far = vec2(dot(pa - nearest * flip, farNormal), dot(normal, farNormal));

    return dot(pa - nearest, normal);
}

// How much of a pixel is inside both of two edges which meet at a corner,
// given how much of it is inside each of them. `facing` says how the two
// edges face: -1 if they face each other, as the sides of a thin sliver do,
// 0 if they are square to each other, and 1 if they face the same way,
// which makes them one edge.
float corner (float a, float b, float facing)
{
    float both = a * b;

    return (facing < 0.0) ? mix(both, max(a + b - 1.0, 0.0), -facing) : mix(both, min(a, b), facing);
}

// How much of a pixel is inside a wedge, which has its point at the origin.
// `wedge.xy` is the direction of the middle of the wedge.
// `wedge.zw` is the cosine and the sine of half the angle of the wedge.
float wedgeCoverage (vec2 p, vec4 wedge, vec2 pixel)
{
    vec2 mid = wedge.xy;
    vec2 edge = wedge.zw;

    // A wedge of more than half a turn is everything but the wedge opposite it.
    bool reflex = (edge.x < 0.0);

    if (reflex)
    {
        mid = -mid;
        edge.x = -edge.x;
    }

    // The two sides of the wedge are lines through the origin.
    // These are the directions which face out of them.
    vec2 across = vec2(-mid.y, mid.x) * edge.x;
    vec2 along = mid * -edge.y;
    vec2 normal1 = along + across;
    vec2 normal2 = along - across;

    float both = corner(
        coverage(dot(p, normal1), length(normal1 * pixel)),
        coverage(dot(p, normal2), length(normal2 * pixel)),
        edge.y * edge.y - edge.x * edge.x
    );

    return (reflex) ? 1.0 - both : both;
}

// How much of a pixel is inside one line of a stroked path, and the join
// at the nearer end of it. `p` is measured from the middle of the line,
// along it and across it. `turn` is the cosine and sine of half the angle
// the path turns through at the join. `join` is 0 where the path ends,
// 1 for a join which comes to a point, 2 for one which is cut off,
// and 3 for one which is round.
float lineCoverage (vec2 p, vec2 pixel, float halfLength, float halfWidth, vec2 turn, float join)
{
    // How far past the end of the line this is.
    float past = abs(p.x) - halfLength;

    if (join < 0.5)
    {
        // The path ends here, and is cut off square.
        float across = abs(p.y);

        return (coverage(across - halfWidth, pixel.y) - coverage(across + halfWidth, pixel.y)) * coverage(past, pixel.x);
    }

    if (join > 2.5 && past > 0.0)
    {
        // A round join is a circle around the end of the line,
        // which is as wide as the line is.
        vec2 fromEnd = vec2(past, p.y);
        float distance = length(fromEnd);

        return coverage(distance - halfWidth, length(fromEnd * pixel) / max(distance, 0.0001));
    }

    float cosTurn = turn.x * turn.x - turn.y * turn.y;
    float sinTurn = 2.0 * turn.x * turn.y;

    // The path turns towards one side, and the join is on the other.
    // Both lines are measured from their middles, towards the join.
    float side = (turn.y > 0.0) ? -1.0 : 1.0;
    float own = side * p.y;
    float other = side * (p.y * cosTurn - past * sinTurn);
    float pixelOther = length(vec2(sinTurn, cosTurn) * pixel);

    // On the outside of the turn, the edges of the two lines meet at a point.
    float outer = corner(
        coverage(own - halfWidth, pixel.y),
        coverage(other - halfWidth, pixelOther),
        cosTurn
    );

    if (join > 1.5 && join < 2.5)
    {
        // The point is cut off, straight across from one edge to the other.
        float bevel = past * abs(turn.y) + own * turn.x - halfWidth * turn.x;

        outer = corner(outer, coverage(bevel, length(turn.yx * pixel)), turn.x);
    }

    // On the inside of the turn, a pixel is out of the path when it is
    // past the edges of both lines. The other line only matters right at
    // the corner, so it is only asked about there.
    float out1 = coverage(own + halfWidth, pixel.y);
    float inner = (out1 < 1.0) ? corner(out1, coverage(other + halfWidth, pixelOther), cosTurn) : 1.0;

    return max(outer - inner, 0.0);
}

// Does this pixel belong to the line which ends at `joint`, having come
// from `from`, and not to the line which goes on from there to `to`?
// It belongs to whichever is nearer. Past the ends of both, on the outside
// of the turn, the two lines share the join down the middle, and each has
// the half which is beside it.
// Both lines ask this with the same numbers, so they get the same answer,
// and every pixel of a join is drawn exactly once.
bool lineBefore (vec2 pos, vec2 from, vec2 joint, vec2 to, vec3 metric)
{
    vec2 p = pos - joint;
    vec2 a = from - joint;
    vec2 b = to - joint;
    vec2 mp = vec2(metric.x * p.x + metric.y * p.y, metric.y * p.x + metric.z * p.y);
    float alongA = dot(a, mp);
    float alongB = dot(b, mp);
    float lengthA = dot(a, vec2(metric.x * a.x + metric.y * a.y, metric.y * a.x + metric.z * a.y));
    float lengthB = dot(b, vec2(metric.x * b.x + metric.y * b.y, metric.y * b.x + metric.z * b.y));

    if (alongA <= 0.0 && alongB <= 0.0)
    {
        // The half beside a line is the half which is less far past its end.
        return (alongA * alongA * lengthB <= alongB * alongB * lengthA);
    }

    float ha = clamp(alongA / lengthA, 0.0, 1.0);
    float hb = clamp(alongB / lengthB, 0.0, 1.0);

    return (ha * (ha * lengthA - 2.0 * alongA) <= hb * (hb * lengthB - 2.0 * alongB));
}

void main ()
{
    float inside = 1.0;
    float kind = outShape.w;

#ifdef FEATURE_GRADIENT
    // A shape which is drawn with a gradient has 8 added to its kind,
    // and 16 times the row its colors are in.
    float row = floor((kind + 0.5) / 16.0);

    kind -= row * 16.0;

    bool gradient = (kind > 7.5);

    if (gradient)
    {
        kind -= 8.0;
    }
#endif

    // Kind 0 is a plain triangle, which is filled all the way across.
    if (kind > 4.5)
    {
        // Kind 5 is one line of a stroked path. Its vertex is laid out differently.
        // xy is half the length of the line, and half its width.
        // z holds the joins at its two ends: the start, plus four times the end.
        vec2 p = outLocal.xy;
        float endJoin = floor((outShape.z + 0.5) / 4.0);
        float startJoin = outShape.z - endJoin * 4.0;
        bool atEnd = (p.x > 0.0);

        inside = lineCoverage(
            p,
            outLocal.zw * uEdgeSoftness,
            outShape.x,
            outShape.y,
            (atEnd) ? outRadii.zw : outRadii.xy,
            (atEnd) ? endJoin : startJoin
        );

        if (inside > 0.0)
        {
            // Where this pixel is, measured the same way for every line.
            vec2 pos = gl_FragCoord.xy * uFragToContext.xy + uFragToContext.zw;

            if (endJoin > 0.5 && !lineBefore(pos, outLineA.zw, outLineB.xy, outLineB.zw, outMetric.xyz))
            {
                inside = 0.0;
            }
            else if (startJoin > 0.5 && lineBefore(pos, outLineA.xy, outLineA.zw, outLineB.xy, outMetric.xyz))
            {
                inside = 0.0;
            }
        }

        if (inside <= 0.0)
        {
            discard;
        }
    }
    else if (kind > 0.5)
    {
        vec2 p = outLocal.xy;
        vec2 pixel = outLocal.zw * uEdgeSoftness;
        vec2 halfSize = outShape.xy;
        float halfStroke = outShape.z;
        vec2 normal;
        vec2 far;
        float dist;

        if (kind < 1.5)
        {
            dist = boxDistance(p, halfSize, outRadii, normal);
        }
        else if (kind < 2.5)
        {
            dist = ellipseDistance(p, halfSize, halfStroke + 2.0 * max(pixel.x, pixel.y), normal, far);
        }
        else
        {
            // Kinds 3 and 4 are parts of a circle.
            float len = length(p);

            normal = (len > 0.0) ? p / len : vec2(1.0, 0.0);
            dist = len - halfSize.x;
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

        if (kind > 3.5)
        {
            // Kind 4 is the part of a circle on one side of a straight line,
            // which joins the two ends of an arc.
            inside = corner(
                inside,
                coverage(halfSize.x * outRadii.z - dot(p, outRadii.xy), length(outRadii.xy * pixel)),
                -outRadii.z
            );
        }
        else if (kind > 2.5)
        {
            // Kind 3 is the part of a circle inside a wedge. It is a slice
            // of pie when it is filled, and an arc when it is stroked.
            // The sides of the wedge meet the circle square on.
            inside *= wedgeCoverage(p, outRadii, pixel);
        }
        else if (kind > 1.5 && halfStroke <= 0.0)
        {
            // An ellipse which is thinner than a pixel has both of its
            // edges in it, so the pixel is only covered between them.
            inside = corner(inside, coverage(far.x, pixelAcross), far.y);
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

    vec4 fill = outTint;

#ifdef FEATURE_GRADIENT
    if (gradient)
    {
        // How far along the gradient this pixel is. A linear gradient is
        // given that as x, and has a negative inner radius. A radial one is
        // given the way from its center as xy, in which its two circles are
        // 1 apart, and the radius of the inner one.
        float inner = outMetric.w;
        float along = (inner < 0.0) ? outGradient.x : length(outGradient) - inner;

        // The row is 256 colors, and the first and last are its two ends.
        vec4 ramp = texture2D(uRampSampler, vec2((clamp(along, 0.0, 1.0) * 255.0 + 0.5) / 256.0, (row + 0.5) / uRampRows));

        fill = vec4(ramp.rgb * ramp.a, ramp.a) * outTint;
    }
#endif

    vec4 fragColor = fill * inside;

    #pragma phaserTemplate(fragmentProcess)

    gl_FragColor = fragColor;
}

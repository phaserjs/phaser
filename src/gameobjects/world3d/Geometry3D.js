/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var Class = require('../../utils/Class');
var Earcut = require('../../geom/polygon/Earcut');
var WebGLVertexBufferLayoutWrapper = require('../../renderer/webgl/wrappers/WebGLVertexBufferLayoutWrapper');

//  The number of bytes in a vertex: a position, a normal, a texture coordinate, a color and a tangent.
var VERTEX_SIZE = 40;

//  The same, in floats.
var VERTEX_FLOATS = 10;

//  Where two faces of a lathe or an extrusion meet at less than this, the
//  corner is smoothed. It is the cosine of the angle between them: about 45 degrees.
var CREASE = 0.7;

/**
 * Reads a list of 2D points, which can be objects with `x` and `y`
 * properties, arrays of two numbers, or the numbers themselves, in turn.
 *
 * @ignore
 *
 * @param {Array} points - The points.
 *
 * @return {number[]} The points, as `x, y` values, without a last point which repeats the first.
 */
var ReadPoints = function (points)
{
    var out = [];

    for (var i = 0; i < points.length; i++)
    {
        var point = points[i];

        if (typeof point === 'number')
        {
            out.push(point);
        }
        else if (Array.isArray(point))
        {
            out.push(point[0], point[1]);
        }
        else
        {
            out.push(point.x, point.y);
        }
    }

    return out;
};

/**
 * Turns a closed outline to run counter-clockwise, or clockwise.
 *
 * @ignore
 *
 * @param {number[]} points - The outline, as `x, y` values. It is changed.
 * @param {boolean} counterClockwise - The way it should run, seen with the y axis pointing up.
 *
 * @return {number[]} The outline.
 */
var Orient = function (points, counterClockwise)
{
    var count = points.length / 2;

    //  A last point which repeats the first isn't needed.
    if (count > 1 && points[0] === points[count * 2 - 2] && points[1] === points[count * 2 - 1])
    {
        points.length -= 2;

        count--;
    }

    var area = 0;
    var i;

    for (i = 0; i < count; i++)
    {
        var next = (i + 1) % count;

        area += points[i * 2] * points[next * 2 + 1] - points[next * 2] * points[i * 2 + 1];
    }

    if ((area > 0) !== counterClockwise)
    {
        var reversed = [];

        for (i = count - 1; i >= 0; i--)
        {
            reversed.push(points[i * 2], points[i * 2 + 1]);
        }

        return reversed;
    }

    return points;
};

var nextID = 0;

/**
 * @classdesc
 * A Geometry3D holds the vertices of a 3D shape, for the Mesh3D objects of a World3D to draw.
 *
 * Many meshes can share one geometry, and those which also share a texture
 * are drawn together, in a single draw call. The World3D methods `addBox`,
 * `addSphere` and so on all share geometries in this way, so you only need to
 * create a Geometry3D for your own shapes. Do that with `World3D.createGeometry`.
 *
 * A geometry is a list of triangles. The front of a triangle is the side
 * from which its vertices run counter-clockwise. The y axis points up,
 * and texture coordinates start at the top-left of the texture.
 *
 * You rarely need to list the triangles yourself. `Geometry3D.Lathe` turns
 * an outline around an axis, for a vase, a wheel or a tower.
 * `Geometry3D.Extrude` gives a flat shape a depth, for a star, a letter or
 * an arch. `Geometry3D.Flat` gives any geometry flat faces. The World3D has
 * a `create` method for each.
 *
 * @class Geometry3D
 * @memberof Phaser.GameObjects
 * @constructor
 * @since 4.3.0
 *
 * @param {(number[]|Float32Array)} vertices - The positions of the vertices, as `x, y, z` values.
 * @param {(number[]|Float32Array)} [uvs] - The texture coordinates of the vertices, as `u, v` values, from 0 to 1. If not given, they are all 0.
 * @param {(number[]|Uint16Array)} [indices] - The index of the vertex at each corner of each triangle. If not given, each three vertices are a triangle.
 * @param {(number[]|Float32Array)} [normals] - The normals of the vertices, as `x, y, z` values. If not given, they are worked out from the triangles.
 * @param {number[]} [colors] - The color of each vertex, as a `0xRRGGBB` value, which tints the texture. If not given, they are all white.
 */
var Geometry3D = new Class({

    initialize:

    function Geometry3D (vertices, uvs, indices, normals, colors)
    {
        var vertexCount = Math.floor(vertices.length / 3);
        var i;

        if (vertexCount > 65535)
        {
            throw new Error('Geometry3D: more than 65535 vertices');
        }

        if (!indices)
        {
            indices = [];

            for (i = 0; i < vertexCount; i++)
            {
                indices.push(i);
            }
        }

        if (!normals)
        {
            normals = Geometry3D.ComputeNormals(vertices, indices);
        }

        /**
         * The unique ID of this Geometry3D.
         *
         * @name Phaser.GameObjects.Geometry3D#id
         * @type {number}
         * @readonly
         * @since 4.3.0
         */
        this.id = nextID++;

        /**
         * The number of vertices in this geometry.
         *
         * @name Phaser.GameObjects.Geometry3D#vertexCount
         * @type {number}
         * @readonly
         * @since 4.3.0
         */
        this.vertexCount = vertexCount;

        /**
         * The number of indices in this geometry, which is three for each triangle.
         *
         * @name Phaser.GameObjects.Geometry3D#indexCount
         * @type {number}
         * @readonly
         * @since 4.3.0
         */
        this.indexCount = indices.length;

        /**
         * The positions of the vertices, as `x, y, z` values.
         *
         * This, and `indices`, are what a physics library needs to build a
         * collision shape. Changing them has no effect on what is drawn.
         *
         * @name Phaser.GameObjects.Geometry3D#vertices
         * @type {Float32Array}
         * @readonly
         * @since 4.3.0
         */
        this.vertices = new Float32Array(vertices);

        /**
         * The index of the vertex at each corner of each triangle.
         *
         * @name Phaser.GameObjects.Geometry3D#indices
         * @type {Uint16Array}
         * @readonly
         * @since 4.3.0
         */
        this.indices = new Uint16Array(indices);

        /**
         * The lowest position of any vertex, as `x, y, z` values.
         *
         * @name Phaser.GameObjects.Geometry3D#min
         * @type {number[]}
         * @readonly
         * @since 4.3.0
         */
        this.min = [ Infinity, Infinity, Infinity ];

        /**
         * The highest position of any vertex, as `x, y, z` values.
         *
         * @name Phaser.GameObjects.Geometry3D#max
         * @type {number[]}
         * @readonly
         * @since 4.3.0
         */
        this.max = [ -Infinity, -Infinity, -Infinity ];

        /**
         * The vertex data which is sent to the GPU.
         *
         * @name Phaser.GameObjects.Geometry3D#vertexData
         * @type {ArrayBuffer}
         * @private
         * @since 4.3.0
         */
        this.vertexData = new ArrayBuffer(vertexCount * VERTEX_SIZE);

        /**
         * The vertex buffer of this geometry, and its layout. Created when the geometry is first drawn.
         *
         * @name Phaser.GameObjects.Geometry3D#vertexBufferLayout
         * @type {?Phaser.Renderer.WebGL.Wrappers.WebGLVertexBufferLayoutWrapper}
         * @private
         * @since 4.3.0
         */
        this.vertexBufferLayout = null;

        /**
         * The index buffer of this geometry. Created when the geometry is first drawn.
         *
         * @name Phaser.GameObjects.Geometry3D#indexBuffer
         * @type {?Phaser.Renderer.WebGL.Wrappers.WebGLBufferWrapper}
         * @private
         * @since 4.3.0
         */
        this.indexBuffer = null;

        //  The tangent of each vertex: the way its texture runs across it, which a normal map needs.
        var tangents = Geometry3D.ComputeTangents(vertices, uvs, indices, normals);

        var f32 = new Float32Array(this.vertexData);
        var u32 = new Uint32Array(this.vertexData);
        var i8 = new Int8Array(this.vertexData);
        var min = this.min;
        var max = this.max;
        var offset = 0;

        for (i = 0; i < vertexCount; i++)
        {
            var x = vertices[i * 3];
            var y = vertices[i * 3 + 1];
            var z = vertices[i * 3 + 2];

            f32[offset] = x;
            f32[offset + 1] = y;
            f32[offset + 2] = z;
            f32[offset + 3] = normals[i * 3];
            f32[offset + 4] = normals[i * 3 + 1];
            f32[offset + 5] = normals[i * 3 + 2];
            f32[offset + 6] = (uvs) ? uvs[i * 2] : 0;
            f32[offset + 7] = (uvs) ? uvs[i * 2 + 1] : 0;

            var color = (colors) ? colors[i] : 0xffffff;

            //  The bytes are read as red, green, blue and alpha.
            u32[offset + 8] = (0xff000000 | ((color & 0xff) << 16) | (color & 0xff00) | ((color >> 16) & 0xff)) >>> 0;

            //  The tangent is four signed bytes.
            var tangent = (offset + 9) * 4;

            i8[tangent] = Math.round(tangents[i * 4] * 127);
            i8[tangent + 1] = Math.round(tangents[i * 4 + 1] * 127);
            i8[tangent + 2] = Math.round(tangents[i * 4 + 2] * 127);
            i8[tangent + 3] = tangents[i * 4 + 3] * 127;

            offset += VERTEX_FLOATS;

            if (x < min[0]) { min[0] = x; }
            if (y < min[1]) { min[1] = y; }
            if (z < min[2]) { min[2] = z; }
            if (x > max[0]) { max[0] = x; }
            if (y > max[1]) { max[1] = y; }
            if (z > max[2]) { max[2] = z; }
        }
    },

    /**
     * Creates the vertex and index buffers of this geometry, if it has none.
     *
     * @method Phaser.GameObjects.Geometry3D#createBuffers
     * @private
     * @since 4.3.0
     *
     * @param {Phaser.Renderer.WebGL.WebGLRenderer} renderer - The renderer to create the buffers with.
     */
    createBuffers: function (renderer)
    {
        if (this.vertexBufferLayout)
        {
            return;
        }

        var gl = renderer.gl;

        //  Creating an index buffer binds it, then unbinds it. That binding belongs
        //  to the Vertex Array Object which is bound, and would leave it with no
        //  index buffer, so make sure none is bound.
        renderer.glWrapper.updateVAO({ vao: null });

        this.vertexBufferLayout = new WebGLVertexBufferLayoutWrapper(
            renderer,
            {
                usage: gl.STATIC_DRAW,
                count: this.vertexCount,
                layout: [
                    { name: 'inPosition', size: 3, type: gl.FLOAT, normalized: false },
                    { name: 'inNormal', size: 3, type: gl.FLOAT, normalized: false },
                    { name: 'inTexCoord', size: 2, type: gl.FLOAT, normalized: false },
                    { name: 'inColor', size: 4, type: gl.UNSIGNED_BYTE, normalized: true },
                    { name: 'inTangent', size: 4, type: gl.BYTE, normalized: true }
                ]
            },
            renderer.createVertexBuffer(this.vertexData, gl.STATIC_DRAW)
        );

        this.indexBuffer = renderer.createIndexBuffer(this.indices.buffer, gl.STATIC_DRAW);
    },

    /**
     * Destroys this geometry, and its buffers.
     *
     * Do not destroy a geometry which a Mesh3D is still using.
     *
     * @method Phaser.GameObjects.Geometry3D#destroy
     * @since 4.3.0
     */
    destroy: function ()
    {
        if (this.vertexBufferLayout)
        {
            var renderer = this.vertexBufferLayout.renderer;

            renderer.deleteBuffer(this.vertexBufferLayout.buffer);
            renderer.deleteBuffer(this.indexBuffer);
        }

        this.vertexBufferLayout = null;
        this.indexBuffer = null;
        this.vertexData = null;
        this.vertices = null;
        this.indices = null;
    }

});

/**
 * Works out a normal for each vertex, from the triangles which use it.
 *
 * Where triangles share a vertex its normal is their average, which shades
 * the surface smoothly. Give each triangle its own vertices for flat shading.
 *
 * @function Phaser.GameObjects.Geometry3D.ComputeNormals
 * @static
 * @since 4.3.0
 *
 * @param {(number[]|Float32Array)} vertices - The positions of the vertices, as `x, y, z` values.
 * @param {(number[]|Uint16Array)} indices - The index of the vertex at each corner of each triangle.
 *
 * @return {number[]} The normals of the vertices, as `x, y, z` values.
 */
Geometry3D.ComputeNormals = function (vertices, indices)
{
    var normals = [];
    var i;

    for (i = 0; i < vertices.length; i++)
    {
        normals[i] = 0;
    }

    for (i = 0; i < indices.length; i += 3)
    {
        var a = indices[i] * 3;
        var b = indices[i + 1] * 3;
        var c = indices[i + 2] * 3;

        var abx = vertices[b] - vertices[a];
        var aby = vertices[b + 1] - vertices[a + 1];
        var abz = vertices[b + 2] - vertices[a + 2];
        var acx = vertices[c] - vertices[a];
        var acy = vertices[c + 1] - vertices[a + 1];
        var acz = vertices[c + 2] - vertices[a + 2];

        //  The cross product is longer for a larger triangle, so it counts for more.
        var nx = aby * acz - abz * acy;
        var ny = abz * acx - abx * acz;
        var nz = abx * acy - aby * acx;

        normals[a] += nx;
        normals[a + 1] += ny;
        normals[a + 2] += nz;
        normals[b] += nx;
        normals[b + 1] += ny;
        normals[b + 2] += nz;
        normals[c] += nx;
        normals[c + 1] += ny;
        normals[c + 2] += nz;
    }

    for (i = 0; i < normals.length; i += 3)
    {
        var length = Math.sqrt(normals[i] * normals[i] + normals[i + 1] * normals[i + 1] + normals[i + 2] * normals[i + 2]);

        if (length > 0)
        {
            normals[i] /= length;
            normals[i + 1] /= length;
            normals[i + 2] /= length;
        }
        else
        {
            normals[i + 1] = 1;
        }
    }

    return normals;
};

/**
 * Works out a tangent for each vertex: the direction its texture runs across
 * the surface, at right angles to its normal. A normal map needs them.
 *
 * @function Phaser.GameObjects.Geometry3D.ComputeTangents
 * @static
 * @since 4.3.0
 *
 * @param {(number[]|Float32Array)} vertices - The positions of the vertices, as `x, y, z` values.
 * @param {(number[]|Float32Array)} uvs - The texture coordinates of the vertices, as `u, v` values. With none, each tangent is any direction at right angles to its normal.
 * @param {(number[]|Uint16Array)} indices - The index of the vertex at each corner of each triangle.
 * @param {(number[]|Float32Array)} normals - The normals of the vertices, as `x, y, z` values.
 *
 * @return {number[]} The tangents of the vertices, as `x, y, z, w` values, where `w` is -1 if the texture is mirrored there, or else 1.
 */
Geometry3D.ComputeTangents = function (vertices, uvs, indices, normals)
{
    var count = Math.floor(vertices.length / 3);
    var across = [];
    var down = [];
    var out = [];
    var i;

    for (i = 0; i < count * 3; i++)
    {
        across[i] = 0;
        down[i] = 0;
    }

    if (uvs)
    {
        for (i = 0; i < indices.length; i += 3)
        {
            var a = indices[i];
            var b = indices[i + 1];
            var c = indices[i + 2];

            var x1 = vertices[b * 3] - vertices[a * 3];
            var y1 = vertices[b * 3 + 1] - vertices[a * 3 + 1];
            var z1 = vertices[b * 3 + 2] - vertices[a * 3 + 2];
            var x2 = vertices[c * 3] - vertices[a * 3];
            var y2 = vertices[c * 3 + 1] - vertices[a * 3 + 1];
            var z2 = vertices[c * 3 + 2] - vertices[a * 3 + 2];

            var u1 = uvs[b * 2] - uvs[a * 2];
            var v1 = uvs[b * 2 + 1] - uvs[a * 2 + 1];
            var u2 = uvs[c * 2] - uvs[a * 2];
            var v2 = uvs[c * 2 + 1] - uvs[a * 2 + 1];

            var det = u1 * v2 - u2 * v1;

            if (det === 0)
            {
                continue;
            }

            det = 1 / det;

            var corners = [ a, b, c ];

            for (var corner = 0; corner < 3; corner++)
            {
                var index = corners[corner] * 3;

                across[index] += (x1 * v2 - x2 * v1) * det;
                across[index + 1] += (y1 * v2 - y2 * v1) * det;
                across[index + 2] += (z1 * v2 - z2 * v1) * det;

                down[index] += (x2 * u1 - x1 * u2) * det;
                down[index + 1] += (y2 * u1 - y1 * u2) * det;
                down[index + 2] += (z2 * u1 - z1 * u2) * det;
            }
        }
    }

    for (i = 0; i < count; i++)
    {
        var nx = normals[i * 3];
        var ny = normals[i * 3 + 1];
        var nz = normals[i * 3 + 2];

        var tx = across[i * 3];
        var ty = across[i * 3 + 1];
        var tz = across[i * 3 + 2];

        //  Take out the part of it which runs along the normal.
        var dot = nx * tx + ny * ty + nz * tz;

        tx -= nx * dot;
        ty -= ny * dot;
        tz -= nz * dot;

        var length = Math.sqrt(tx * tx + ty * ty + tz * tz);

        if (length < 0.000001)
        {
            //  There is no texture to follow, so any direction at right angles to the normal will do.
            if (Math.abs(ny) < 0.9)
            {
                tx = nz;
                ty = 0;
                tz = -nx;
            }
            else
            {
                tx = 0;
                ty = -nz;
                tz = ny;
            }

            length = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
        }

        tx /= length;
        ty /= length;
        tz /= length;

        //  The texture runs down the surface along the cross product of the
        //  normal and the tangent, reversed, unless it is mirrored.
        var cx = ny * tz - nz * ty;
        var cy = nz * tx - nx * tz;
        var cz = nx * ty - ny * tx;

        out.push(tx, ty, tz, (cx * down[i * 3] + cy * down[i * 3 + 1] + cz * down[i * 3 + 2] > 0) ? -1 : 1);
    }

    return out;
};

/**
 * Creates a flat rectangle, 1 by 1, centered on the origin and facing along the positive z axis.
 *
 * @function Phaser.GameObjects.Geometry3D.Quad
 * @static
 * @since 4.3.0
 *
 * @return {Phaser.GameObjects.Geometry3D} The new geometry.
 */
Geometry3D.Quad = function ()
{
    return new Geometry3D(
        [ -0.5, 0.5, 0, -0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0 ],
        [ 0, 0, 0, 1, 1, 1, 1, 0 ],
        [ 0, 1, 2, 0, 2, 3 ],
        [ 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1 ]
    );
};

/**
 * Creates a flat, level rectangle, 1 by 1, centered on the origin and facing up.
 *
 * The top of the texture is at the far edge, along the negative z axis.
 *
 * @function Phaser.GameObjects.Geometry3D.Plane
 * @static
 * @since 4.3.0
 *
 * @param {number} [segments=1] - The number of squares along each side. More give lights, which are worked out per pixel, nothing extra. Use them for a surface you will deform yourself.
 *
 * @return {Phaser.GameObjects.Geometry3D} The new geometry.
 */
Geometry3D.Plane = function (segments)
{
    if (segments === undefined) { segments = 1; }

    var vertices = [];
    var uvs = [];
    var normals = [];
    var indices = [];
    var row = segments + 1;

    for (var z = 0; z <= segments; z++)
    {
        for (var x = 0; x <= segments; x++)
        {
            vertices.push(x / segments - 0.5, 0, z / segments - 0.5);
            uvs.push(x / segments, z / segments);
            normals.push(0, 1, 0);

            if (x < segments && z < segments)
            {
                var a = z * row + x;

                indices.push(a, a + row, a + row + 1, a, a + row + 1, a + 1);
            }
        }
    }

    return new Geometry3D(vertices, uvs, indices, normals);
};

/**
 * Creates a box, 1 by 1 by 1, centered on the origin.
 *
 * Each face shows the whole texture, or the part of it you give for that face.
 *
 * @function Phaser.GameObjects.Geometry3D.Box
 * @static
 * @since 4.3.0
 *
 * @param {Array.<number[]>} [frames] - The part of the texture each face shows, as `u, v, width, height` values, from 0 to 1. The faces are in the order front, back, right, left, top and bottom, where the front faces along the z axis.
 *
 * @return {Phaser.GameObjects.Geometry3D} The new geometry.
 */
Geometry3D.Box = function (frames)
{
    //  For each face: its normal, then the directions its texture runs across and down.
    var faces = [
        [ 0, 0, 1, 1, 0, 0, 0, -1, 0 ],
        [ 0, 0, -1, -1, 0, 0, 0, -1, 0 ],
        [ 1, 0, 0, 0, 0, -1, 0, -1, 0 ],
        [ -1, 0, 0, 0, 0, 1, 0, -1, 0 ],
        [ 0, 1, 0, 1, 0, 0, 0, 0, 1 ],
        [ 0, -1, 0, 1, 0, 0, 0, 0, -1 ]
    ];

    var vertices = [];
    var uvs = [];
    var normals = [];
    var indices = [];

    for (var i = 0; i < 6; i++)
    {
        var face = faces[i];

        for (var corner = 0; corner < 4; corner++)
        {
            //  Top-left, bottom-left, bottom-right, top-right.
            var u = (corner > 1) ? 1 : 0;
            var v = (corner === 1 || corner === 2) ? 1 : 0;

            vertices.push(
                face[0] * 0.5 + face[3] * (u - 0.5) + face[6] * (v - 0.5),
                face[1] * 0.5 + face[4] * (u - 0.5) + face[7] * (v - 0.5),
                face[2] * 0.5 + face[5] * (u - 0.5) + face[8] * (v - 0.5)
            );

            if (frames)
            {
                uvs.push(frames[i][0] + u * frames[i][2], frames[i][1] + v * frames[i][3]);
            }
            else
            {
                uvs.push(u, v);
            }

            normals.push(face[0], face[1], face[2]);
        }

        var a = i * 4;

        indices.push(a, a + 1, a + 2, a, a + 2, a + 3);
    }

    return new Geometry3D(vertices, uvs, indices, normals);
};

/**
 * Creates a sphere, 1 across, centered on the origin.
 *
 * The texture wraps once around the sphere, with its top at the top.
 *
 * @function Phaser.GameObjects.Geometry3D.Sphere
 * @static
 * @since 4.3.0
 *
 * @param {number} [segments=16] - The number of faces around the sphere. There are half as many from top to bottom.
 *
 * @return {Phaser.GameObjects.Geometry3D} The new geometry.
 */
Geometry3D.Sphere = function (segments)
{
    if (segments === undefined) { segments = 16; }

    var rings = Math.max(2, Math.round(segments / 2));
    var vertices = [];
    var uvs = [];
    var normals = [];
    var indices = [];
    var row = segments + 1;

    for (var ring = 0; ring <= rings; ring++)
    {
        var polar = ring / rings * Math.PI;
        var y = Math.cos(polar);
        var radius = Math.sin(polar);

        for (var segment = 0; segment <= segments; segment++)
        {
            var angle = segment / segments * Math.PI * 2;
            var x = -Math.sin(angle) * radius;
            var z = -Math.cos(angle) * radius;

            vertices.push(x * 0.5, y * 0.5, z * 0.5);
            uvs.push(segment / segments, ring / rings);
            normals.push(x, y, z);

            if (ring < rings && segment < segments)
            {
                var a = ring * row + segment;

                if (ring > 0)
                {
                    indices.push(a, a + row, a + 1);
                }

                if (ring < rings - 1)
                {
                    indices.push(a + 1, a + row, a + row + 1);
                }
            }
        }
    }

    return new Geometry3D(vertices, uvs, indices, normals);
};

/**
 * Creates a cylinder, 1 across and 1 high, centered on the origin, with its ends closed.
 *
 * Give it a different radius at each end to make a cone, or a cone with its top cut off.
 *
 * The texture wraps once around the side. Each end shows a circle cut from the middle of it.
 *
 * @function Phaser.GameObjects.Geometry3D.Cylinder
 * @static
 * @since 4.3.0
 *
 * @param {number} [segments=16] - The number of faces around the side.
 * @param {number} [radiusTop=0.5] - The radius of the top end. 0 makes a cone.
 * @param {number} [radiusBottom=0.5] - The radius of the bottom end.
 *
 * @return {Phaser.GameObjects.Geometry3D} The new geometry.
 */
Geometry3D.Cylinder = function (segments, radiusTop, radiusBottom)
{
    if (segments === undefined) { segments = 16; }
    if (radiusTop === undefined) { radiusTop = 0.5; }
    if (radiusBottom === undefined) { radiusBottom = 0.5; }

    var vertices = [];
    var uvs = [];
    var normals = [];
    var indices = [];
    var segment;
    var angle;
    var x;
    var z;

    //  The side slopes when the ends differ, which tilts its normals.
    var slope = radiusBottom - radiusTop;
    var length = Math.sqrt(1 + slope * slope);

    for (segment = 0; segment <= segments; segment++)
    {
        angle = segment / segments * Math.PI * 2;
        x = -Math.sin(angle);
        z = -Math.cos(angle);

        vertices.push(x * radiusTop, 0.5, z * radiusTop, x * radiusBottom, -0.5, z * radiusBottom);
        uvs.push(segment / segments, 0, segment / segments, 1);
        normals.push(x / length, slope / length, z / length, x / length, slope / length, z / length);

        if (segment < segments)
        {
            var a = segment * 2;

            indices.push(a, a + 1, a + 3, a, a + 3, a + 2);
        }
    }

    for (var end = 0; end < 2; end++)
    {
        var radius = (end === 0) ? radiusTop : radiusBottom;
        var y = (end === 0) ? 0.5 : -0.5;
        var normalY = (end === 0) ? 1 : -1;

        if (radius <= 0)
        {
            continue;
        }

        var center = vertices.length / 3;

        vertices.push(0, y, 0);
        uvs.push(0.5, 0.5);
        normals.push(0, normalY, 0);

        for (segment = 0; segment <= segments; segment++)
        {
            angle = segment / segments * Math.PI * 2;
            x = -Math.sin(angle);
            z = -Math.cos(angle);

            vertices.push(x * radius, y, z * radius);
            uvs.push(0.5 + x * 0.5, 0.5 + z * 0.5 * normalY);
            normals.push(0, normalY, 0);

            if (segment < segments)
            {
                var b = center + 1 + segment;

                if (end === 0)
                {
                    indices.push(center, b, b + 1);
                }
                else
                {
                    indices.push(center, b + 1, b);
                }
            }
        }
    }

    return new Geometry3D(vertices, uvs, indices, normals);
};

/**
 * Creates a geometry by turning an outline around the y axis, as a potter's
 * wheel or a lathe does. It makes a vase, a bottle, a wheel, a column, a
 * tower, a dome, a bell or a chess piece from a handful of points.
 *
 * Each point is a distance from the axis, as its `x`, and a height, as its
 * `y`. List them from the top of the shape to the bottom, or from the
 * bottom to the top. Start or end the outline at an `x` of 0 to close that
 * end of the shape: it is left open if not.
 *
 * The geometry is the size you draw it. The texture wraps once around it,
 * and runs from its top to its bottom, along the outline.
 *
 * @function Phaser.GameObjects.Geometry3D.Lathe
 * @static
 * @since 4.3.0
 *
 * @param {(Phaser.Types.Math.Vector2Like[]|number[])} points - The outline: objects with `x` and `y` properties, arrays of two numbers, or the numbers themselves, as `x, y` values.
 * @param {number} [segments=16] - The number of faces around the axis.
 * @param {boolean} [smooth=true] - Is the surface shaded smoothly? Corners of the outline which turn by more than about 45 degrees stay sharp. If `false`, every face is flat.
 *
 * @return {Phaser.GameObjects.Geometry3D} The new geometry.
 */
Geometry3D.Lathe = function (points, segments, smooth)
{
    if (segments === undefined) { segments = 16; }
    if (smooth === undefined) { smooth = true; }

    var outline = ReadPoints(points);
    var count = outline.length / 2;
    var i;

    //  It is built from the top to the bottom.
    if (count > 1 && outline[1] < outline[count * 2 - 1])
    {
        var reversed = [];

        for (i = count - 1; i >= 0; i--)
        {
            reversed.push(outline[i * 2], outline[i * 2 + 1]);
        }

        outline = reversed;
    }

    //  Each span of the outline, between two points, has a normal and a length.
    var spans = Math.max(0, count - 1);
    var spanNormals = [];
    var lengths = [];
    var total = 0;
    var length;

    for (i = 0; i < spans; i++)
    {
        var dx = outline[i * 2 + 2] - outline[i * 2];
        var dy = outline[i * 2 + 3] - outline[i * 2 + 1];

        length = Math.sqrt(dx * dx + dy * dy) || 1;

        spanNormals.push(-dy / length, dx / length);
        lengths.push(length);

        total += length;
    }

    var vertices = [];
    var uvs = [];
    var normals = [];
    var indices = [];
    var row = segments + 1;
    var along = 0;
    var segment;

    for (i = 0; i < spans; i++)
    {
        //  A span has a ring of vertices at each end, so a sharp corner can have two normals.
        for (var end = 0; end < 2; end++)
        {
            var point = i + end;
            var normalOut = spanNormals[i * 2];
            var normalUp = spanNormals[i * 2 + 1];
            var other = (end === 0) ? i - 1 : i + 1;

            if (smooth && other >= 0 && other < spans)
            {
                var otherOut = spanNormals[other * 2];
                var otherUp = spanNormals[other * 2 + 1];

                if (normalOut * otherOut + normalUp * otherUp > CREASE)
                {
                    normalOut += otherOut;
                    normalUp += otherUp;

                    length = Math.sqrt(normalOut * normalOut + normalUp * normalUp) || 1;

                    normalOut /= length;
                    normalUp /= length;
                }
            }

            var radius = outline[point * 2];
            var y = outline[point * 2 + 1];
            var v = (along + ((end === 1) ? lengths[i] : 0)) / total;

            for (segment = 0; segment <= segments; segment++)
            {
                var angle = segment / segments * Math.PI * 2;
                var x = -Math.sin(angle);
                var z = -Math.cos(angle);

                vertices.push(x * radius, y, z * radius);
                uvs.push(segment / segments, v);
                normals.push(x * normalOut, normalUp, z * normalOut);
            }
        }

        var top = i * 2 * row;
        var bottom = top + row;

        for (segment = 0; segment < segments; segment++)
        {
            var a = top + segment;
            var b = bottom + segment;

            //  A point on the axis makes a triangle with no area, which is left out.
            if (outline[i * 2 + 2] !== 0)
            {
                indices.push(a, b, b + 1);
            }

            if (outline[i * 2] !== 0)
            {
                indices.push(a, b + 1, a + 1);
            }
        }

        along += lengths[i];
    }

    var geometry = new Geometry3D(vertices, uvs, indices, normals);

    return (smooth) ? geometry : Geometry3D.Flat(geometry);
};

/**
 * Creates a geometry by giving a flat shape a depth, as a cookie cutter
 * does. It makes a star, an arrow, a gear, a letter, an arch, a ramp or the
 * walls of a room from the outline of it.
 *
 * Draw the shape with the x axis to the right and the y axis up, in either
 * direction. It is closed for you. It can have holes, each an outline of
 * its own, inside the shape. The outline must not cross itself.
 *
 * The geometry is the size you draw it, and its depth runs along the z
 * axis, half to each side. The whole texture covers the front and the back,
 * and wraps once around the sides.
 *
 * @function Phaser.GameObjects.Geometry3D.Extrude
 * @static
 * @since 4.3.0
 *
 * @param {(Phaser.Types.Math.Vector2Like[]|number[])} points - The outline of the shape: objects with `x` and `y` properties, arrays of two numbers, or the numbers themselves, as `x, y` values.
 * @param {number} [depth=1] - The depth of the shape, along the z axis.
 * @param {Array.<(Phaser.Types.Math.Vector2Like[]|number[])>} [holes] - The outline of each hole in the shape, as the points are given.
 * @param {boolean} [smooth=true] - Are the sides shaded smoothly, where the outline turns by less than about 45 degrees? If `false`, every side is flat.
 *
 * @return {Phaser.GameObjects.Geometry3D} The new geometry.
 */
Geometry3D.Extrude = function (points, depth, holes, smooth)
{
    if (depth === undefined) { depth = 1; }
    if (smooth === undefined) { smooth = true; }

    //  The shape runs counter-clockwise, and its holes clockwise, so the
    //  outside of each is to the right of the way it runs.
    var outlines = [ Orient(ReadPoints(points), true) ];
    var i;

    if (holes)
    {
        for (i = 0; i < holes.length; i++)
        {
            outlines.push(Orient(ReadPoints(holes[i]), false));
        }
    }

    var data = [];
    var holeIndices = [];
    var outline;
    var o;

    for (o = 0; o < outlines.length; o++)
    {
        outline = outlines[o];

        if (o > 0)
        {
            holeIndices.push(data.length / 2);
        }

        for (i = 0; i < outline.length; i++)
        {
            data.push(outline[i]);
        }
    }

    var total = data.length / 2;
    var minX = Infinity;
    var minY = Infinity;
    var maxX = -Infinity;
    var maxY = -Infinity;

    for (i = 0; i < total; i++)
    {
        minX = Math.min(minX, data[i * 2]);
        maxX = Math.max(maxX, data[i * 2]);
        minY = Math.min(minY, data[i * 2 + 1]);
        maxY = Math.max(maxY, data[i * 2 + 1]);
    }

    var width = (maxX - minX) || 1;
    var height = (maxY - minY) || 1;
    var half = depth / 2;

    var vertices = [];
    var uvs = [];
    var normals = [];
    var indices = [];

    //  The front, then the back.
    for (var end = 0; end < 2; end++)
    {
        for (i = 0; i < total; i++)
        {
            var u = (data[i * 2] - minX) / width;

            vertices.push(data[i * 2], data[i * 2 + 1], (end === 0) ? half : -half);
            uvs.push((end === 0) ? u : 1 - u, 1 - (data[i * 2 + 1] - minY) / height);
            normals.push(0, 0, (end === 0) ? 1 : -1);
        }
    }

    var triangles = Earcut(data, holeIndices, 2);

    for (i = 0; i < triangles.length; i += 3)
    {
        var a = triangles[i];
        var b = triangles[i + 1];
        var c = triangles[i + 2];

        //  The front runs counter-clockwise, and the back the other way.
        var area = (data[b * 2] - data[a * 2]) * (data[c * 2 + 1] - data[a * 2 + 1]) - (data[c * 2] - data[a * 2]) * (data[b * 2 + 1] - data[a * 2 + 1]);

        if (area < 0)
        {
            var swap = b;

            b = c;
            c = swap;
        }

        indices.push(a, b, c, total + a, total + c, total + b);
    }

    //  The sides. Each edge has four vertices of its own, so a sharp corner can have two normals.
    for (o = 0; o < outlines.length; o++)
    {
        outline = outlines[o];

        var count = outline.length / 2;
        var edgeNormals = [];
        var lengths = [];
        var perimeter = 0;
        var next;
        var length;

        for (i = 0; i < count; i++)
        {
            next = (i + 1) % count;

            var dx = outline[next * 2] - outline[i * 2];
            var dy = outline[next * 2 + 1] - outline[i * 2 + 1];

            length = Math.sqrt(dx * dx + dy * dy);

            edgeNormals.push((length > 0) ? dy / length : 0, (length > 0) ? -dx / length : 0);
            lengths.push(length);

            perimeter += length;
        }

        var along = 0;

        for (i = 0; i < count; i++)
        {
            next = (i + 1) % count;

            var corner = [];

            //  The normal at the start of the edge, then at its end.
            for (var side = 0; side < 2; side++)
            {
                var nx = edgeNormals[i * 2];
                var ny = edgeNormals[i * 2 + 1];
                var other = (side === 0) ? (i + count - 1) % count : next;
                var ox = edgeNormals[other * 2];
                var oy = edgeNormals[other * 2 + 1];

                if (smooth && nx * ox + ny * oy > CREASE)
                {
                    nx += ox;
                    ny += oy;

                    length = Math.sqrt(nx * nx + ny * ny) || 1;

                    nx /= length;
                    ny /= length;
                }

                corner.push(nx, ny);
            }

            var base = vertices.length / 3;
            var x1 = outline[i * 2];
            var y1 = outline[i * 2 + 1];
            var x2 = outline[next * 2];
            var y2 = outline[next * 2 + 1];
            var u1 = along / (perimeter || 1);
            var u2 = (along + lengths[i]) / (perimeter || 1);

            vertices.push(x1, y1, half, x1, y1, -half, x2, y2, -half, x2, y2, half);
            uvs.push(u1, 0, u1, 1, u2, 1, u2, 0);
            normals.push(corner[0], corner[1], 0, corner[0], corner[1], 0, corner[2], corner[3], 0, corner[2], corner[3], 0);
            indices.push(base, base + 1, base + 2, base, base + 2, base + 3);

            along += lengths[i];
        }
    }

    return new Geometry3D(vertices, uvs, indices, normals);
};

/**
 * Creates a copy of a geometry in which every face is flat: each triangle
 * has vertices of its own, and its own normal, so the light picks out each
 * face, as it does on a low polygon model.
 *
 * The copy has three vertices for each triangle of the geometry, which must be no more than 65,535.
 *
 * @function Phaser.GameObjects.Geometry3D.Flat
 * @static
 * @since 4.3.0
 *
 * @param {Phaser.GameObjects.Geometry3D} geometry - The geometry to copy.
 *
 * @return {Phaser.GameObjects.Geometry3D} The new geometry.
 */
Geometry3D.Flat = function (geometry)
{
    var floats = new Float32Array(geometry.vertexData);
    var bytes = new Uint8Array(geometry.vertexData);
    var indices = geometry.indices;

    var vertices = [];
    var uvs = [];
    var colors = [];

    for (var i = 0; i < indices.length; i++)
    {
        var from = indices[i] * VERTEX_FLOATS;
        var color = (from + 8) * 4;

        vertices.push(floats[from], floats[from + 1], floats[from + 2]);
        uvs.push(floats[from + 6], floats[from + 7]);
        colors.push((bytes[color] << 16) | (bytes[color + 1] << 8) | bytes[color + 2]);
    }

    return new Geometry3D(vertices, uvs, null, null, colors);
};

/**
 * Creates the ground of a terrain: a grid, 1 by 1, centered on the origin,
 * with a vertex for each height you give, at that height.
 *
 * @function Phaser.GameObjects.Geometry3D.Terrain
 * @static
 * @since 4.3.0
 *
 * @param {(number[]|Float32Array)} heights - The height of each vertex, a row at a time, from the far side of the terrain to the near side, where a row runs along the x axis.
 * @param {number} columns - The number of heights in a row, which is 2 or more.
 * @param {number} rows - The number of rows, which is 2 or more.
 *
 * @return {Phaser.GameObjects.Geometry3D} The new geometry.
 */
Geometry3D.Terrain = function (heights, columns, rows)
{
    var vertices = [];
    var uvs = [];
    var indices = [];

    for (var z = 0; z < rows; z++)
    {
        for (var x = 0; x < columns; x++)
        {
            vertices.push(x / (columns - 1) - 0.5, heights[z * columns + x], z / (rows - 1) - 0.5);
            uvs.push(x / (columns - 1), z / (rows - 1));

            if (x < columns - 1 && z < rows - 1)
            {
                var a = z * columns + x;

                indices.push(a, a + columns, a + columns + 1, a, a + columns + 1, a + 1);
            }
        }
    }

    return new Geometry3D(vertices, uvs, indices);
};

module.exports = Geometry3D;

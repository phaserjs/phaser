/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 */

var Class = require('../../utils/Class');
var WebGLVertexBufferLayoutWrapper = require('../../renderer/webgl/wrappers/WebGLVertexBufferLayoutWrapper');

//  The number of bytes in a vertex: a position, a normal, a texture coordinate and a color.
var VERTEX_SIZE = 36;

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

        var f32 = new Float32Array(this.vertexData);
        var u32 = new Uint32Array(this.vertexData);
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

            offset += 9;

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
                    { name: 'inColor', size: 4, type: gl.UNSIGNED_BYTE, normalized: true }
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
 * Each face shows the whole texture.
 *
 * @function Phaser.GameObjects.Geometry3D.Box
 * @static
 * @since 4.3.0
 *
 * @return {Phaser.GameObjects.Geometry3D} The new geometry.
 */
Geometry3D.Box = function ()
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

            uvs.push(u, v);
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

module.exports = Geometry3D;

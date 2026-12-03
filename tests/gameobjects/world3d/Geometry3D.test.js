var Geometry3D = require('../../../src/gameobjects/world3d/Geometry3D');

//  Checks that every triangle of a geometry faces away from a point inside it,
//  with its vertices running counter-clockwise when seen from outside.
function facesOutward (geometry, cx, cy, cz)
{
    var v = geometry.vertices;
    var indices = geometry.indices;

    for (var i = 0; i < indices.length; i += 3)
    {
        var a = indices[i] * 3;
        var b = indices[i + 1] * 3;
        var c = indices[i + 2] * 3;

        var abx = v[b] - v[a];
        var aby = v[b + 1] - v[a + 1];
        var abz = v[b + 2] - v[a + 2];
        var acx = v[c] - v[a];
        var acy = v[c + 1] - v[a + 1];
        var acz = v[c + 2] - v[a + 2];

        var nx = aby * acz - abz * acy;
        var ny = abz * acx - abx * acz;
        var nz = abx * acy - aby * acx;

        //  From the point inside to the middle of the triangle.
        var mx = (v[a] + v[b] + v[c]) / 3 - cx;
        var my = (v[a + 1] + v[b + 1] + v[c + 1]) / 3 - cy;
        var mz = (v[a + 2] + v[b + 2] + v[c + 2]) / 3 - cz;

        var length = Math.sqrt(nx * nx + ny * ny + nz * nz);

        //  A triangle with no area, such as at the pole of a sphere, faces nowhere.
        if (length > 0.000001 && nx * mx + ny * my + nz * mz <= 0)
        {
            return false;
        }
    }

    return true;
}

describe('Phaser.GameObjects.Geometry3D', function ()
{
    describe('constructor', function ()
    {
        it('should make a triangle from each three vertices when no indices are given', function ()
        {
            var geometry = new Geometry3D([ 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1 ]);

            expect(geometry.vertexCount).toBe(6);
            expect(geometry.indexCount).toBe(6);
            expect(Array.from(geometry.indices)).toEqual([ 0, 1, 2, 3, 4, 5 ]);
        });

        it('should keep the vertices and indices it is given as typed arrays', function ()
        {
            var geometry = new Geometry3D([ 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0 ], null, [ 0, 1, 2, 2, 1, 3 ]);

            expect(geometry.vertices).toBeInstanceOf(Float32Array);
            expect(geometry.indices).toBeInstanceOf(Uint16Array);
            expect(geometry.vertexCount).toBe(4);
            expect(geometry.indexCount).toBe(6);
        });

        it('should work out the lowest and highest positions', function ()
        {
            var geometry = new Geometry3D([ -2, 0, 5, 1, -3, 0, 0, 4, -1 ]);

            expect(geometry.min).toEqual([ -2, -3, -1 ]);
            expect(geometry.max).toEqual([ 1, 4, 5 ]);
        });

        it('should give each geometry its own id', function ()
        {
            var a = new Geometry3D([ 0, 0, 0, 1, 0, 0, 0, 1, 0 ]);
            var b = new Geometry3D([ 0, 0, 0, 1, 0, 0, 0, 1, 0 ]);

            expect(a.id).not.toBe(b.id);
        });

        it('should not create its buffers until it is drawn', function ()
        {
            var geometry = Geometry3D.Box();

            expect(geometry.vertexBufferLayout).toBeNull();
            expect(geometry.indexBuffer).toBeNull();
        });

        it('should pack each vertex into 36 bytes', function ()
        {
            var geometry = new Geometry3D([ 1, 2, 3, 4, 5, 6, 7, 8, 9 ], [ 0.25, 0.5, 0, 0, 1, 1 ], null, [ 0, 0, 1, 0, 0, 1, 0, 0, 1 ], [ 0xff8040, 0xffffff, 0x000000 ]);

            var f32 = new Float32Array(geometry.vertexData);
            var u8 = new Uint8Array(geometry.vertexData);

            expect(geometry.vertexData.byteLength).toBe(108);

            //  The position, normal and texture coordinates of the first vertex.
            expect(Array.from(f32.subarray(0, 8))).toEqual([ 1, 2, 3, 0, 0, 1, 0.25, 0.5 ]);

            //  Its color, as red, green, blue and alpha bytes.
            expect(Array.from(u8.subarray(32, 36))).toEqual([ 0xff, 0x80, 0x40, 0xff ]);

            //  The position of the second vertex.
            expect(Array.from(f32.subarray(9, 12))).toEqual([ 4, 5, 6 ]);
        });

        it('should make every vertex white when no colors are given', function ()
        {
            var geometry = new Geometry3D([ 0, 0, 0, 1, 0, 0, 0, 1, 0 ]);

            var u8 = new Uint8Array(geometry.vertexData);

            expect(Array.from(u8.subarray(32, 36))).toEqual([ 255, 255, 255, 255 ]);
        });
    });

    describe('ComputeNormals', function ()
    {
        it('should face a counter-clockwise triangle towards the viewer', function ()
        {
            var normals = Geometry3D.ComputeNormals([ 0, 0, 0, 1, 0, 0, 0, 1, 0 ], [ 0, 1, 2 ]);

            expect(normals).toEqual([ 0, 0, 1, 0, 0, 1, 0, 0, 1 ]);
        });

        it('should face a clockwise triangle away from the viewer', function ()
        {
            var normals = Geometry3D.ComputeNormals([ 0, 0, 0, 1, 0, 0, 0, 1, 0 ], [ 0, 2, 1 ]);

            expect(normals[2]).toBe(-1);
        });

        it('should average the normals of the triangles which share a vertex', function ()
        {
            //  A floor and a wall, of the same size, which meet along the x axis.
            var vertices = [ 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 1, 0 ];
            var normals = Geometry3D.ComputeNormals(vertices, [ 0, 1, 2, 0, 3, 1 ]);

            //  The first vertex is shared, so its normal is half way between up and back.
            expect(normals[0]).toBeCloseTo(0);
            expect(normals[1]).toBeCloseTo(Math.SQRT1_2);
            expect(normals[2]).toBeCloseTo(-Math.SQRT1_2);

            //  The third is only in the floor.
            expect(normals[6]).toBeCloseTo(0);
            expect(normals[7]).toBeCloseTo(1);
            expect(normals[8]).toBeCloseTo(0);
        });

        it('should give a vertex which is in no triangle a normal which points up', function ()
        {
            var normals = Geometry3D.ComputeNormals([ 0, 0, 0, 1, 0, 0, 0, 1, 0, 5, 5, 5 ], [ 0, 1, 2 ]);

            expect(normals.slice(9)).toEqual([ 0, 1, 0 ]);
        });
    });

    describe('Quad', function ()
    {
        it('should be 1 by 1, flat, and centered on the origin', function ()
        {
            var quad = Geometry3D.Quad();

            expect(quad.vertexCount).toBe(4);
            expect(quad.indexCount).toBe(6);
            expect(quad.min).toEqual([ -0.5, -0.5, 0 ]);
            expect(quad.max).toEqual([ 0.5, 0.5, 0 ]);
        });

        it('should face along the positive z axis', function ()
        {
            expect(facesOutward(Geometry3D.Quad(), 0, 0, -1)).toBe(true);
        });

        it('should have the top of the texture at the top', function ()
        {
            var quad = Geometry3D.Quad();
            var f32 = new Float32Array(quad.vertexData);

            for (var i = 0; i < 4; i++)
            {
                var y = f32[i * 9 + 1];
                var v = f32[i * 9 + 7];

                expect(v).toBe((y > 0) ? 0 : 1);
            }
        });
    });

    describe('Plane', function ()
    {
        it('should be 1 by 1, level, and centered on the origin', function ()
        {
            var plane = Geometry3D.Plane();

            expect(plane.vertexCount).toBe(4);
            expect(plane.min).toEqual([ -0.5, 0, -0.5 ]);
            expect(plane.max).toEqual([ 0.5, 0, 0.5 ]);
        });

        it('should face up', function ()
        {
            expect(facesOutward(Geometry3D.Plane(), 0, -1, 0)).toBe(true);
        });

        it('should be split into segments', function ()
        {
            var plane = Geometry3D.Plane(4);

            expect(plane.vertexCount).toBe(25);
            expect(plane.indexCount).toBe(96);
        });
    });

    describe('Box', function ()
    {
        it('should have four vertices and two triangles for each face', function ()
        {
            var box = Geometry3D.Box();

            expect(box.vertexCount).toBe(24);
            expect(box.indexCount).toBe(36);
        });

        it('should be 1 unit across, and centered on the origin', function ()
        {
            var box = Geometry3D.Box();

            expect(box.min).toEqual([ -0.5, -0.5, -0.5 ]);
            expect(box.max).toEqual([ 0.5, 0.5, 0.5 ]);
        });

        it('should face outwards', function ()
        {
            expect(facesOutward(Geometry3D.Box(), 0, 0, 0)).toBe(true);
        });

        it('should have normals which point straight out of each face', function ()
        {
            var box = Geometry3D.Box();
            var f32 = new Float32Array(box.vertexData);

            for (var i = 0; i < box.vertexCount; i++)
            {
                var o = i * 9;

                //  The normal is 1 along one axis, the one on which the vertex is on the face.
                var dot = f32[o] * f32[o + 3] + f32[o + 1] * f32[o + 4] + f32[o + 2] * f32[o + 5];

                expect(dot).toBeCloseTo(0.5);
            }
        });
    });

    describe('Sphere', function ()
    {
        it('should have a radius of 0.5', function ()
        {
            var sphere = Geometry3D.Sphere(12);
            var v = sphere.vertices;

            for (var i = 0; i < v.length; i += 3)
            {
                expect(Math.sqrt(v[i] * v[i] + v[i + 1] * v[i + 1] + v[i + 2] * v[i + 2])).toBeCloseTo(0.5);
            }
        });

        it('should face outwards', function ()
        {
            expect(facesOutward(Geometry3D.Sphere(8), 0, 0, 0)).toBe(true);
        });

        it('should have more vertices with more segments', function ()
        {
            expect(Geometry3D.Sphere(16).vertexCount).toBeGreaterThan(Geometry3D.Sphere(8).vertexCount);
        });
    });

    describe('Cylinder', function ()
    {
        it('should be 1 unit across and 1 high, and centered on the origin', function ()
        {
            var cylinder = Geometry3D.Cylinder(16);

            expect(cylinder.min[0]).toBeCloseTo(-0.5);
            expect(cylinder.max[0]).toBeCloseTo(0.5);
            expect(cylinder.min[1]).toBe(-0.5);
            expect(cylinder.max[1]).toBe(0.5);
        });

        it('should face outwards', function ()
        {
            expect(facesOutward(Geometry3D.Cylinder(8), 0, 0, 0)).toBe(true);
        });

        it('should make a cone with a top radius of 0', function ()
        {
            var cone = Geometry3D.Cylinder(8, 0);
            var v = cone.vertices;

            for (var i = 0; i < v.length; i += 3)
            {
                if (v[i + 1] === 0.5)
                {
                    expect(v[i]).toBeCloseTo(0);
                    expect(v[i + 2]).toBeCloseTo(0);
                }
            }

            expect(facesOutward(cone, 0, 0, 0)).toBe(true);
        });
    });

    describe('destroy', function ()
    {
        it('should not throw when the geometry was never drawn', function ()
        {
            var geometry = Geometry3D.Box();

            expect(function () { geometry.destroy(); }).not.toThrow();
        });
    });
});

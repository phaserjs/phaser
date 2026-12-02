var FillPath = require('../../../../src/renderer/webgl/renderNodes/FillPath');
var Earcut = require('../../../../src/geom/polygon/Earcut');

describe('FillPath', function ()
{
    var instance;
    var submitter;

    function makeMatrix (scale, tx, ty, rotation)
    {
        if (scale === undefined) { scale = 1; }
        if (tx === undefined) { tx = 0; }
        if (ty === undefined) { ty = 0; }
        if (rotation === undefined) { rotation = 0; }

        var cos = Math.cos(rotation) * scale;
        var sin = Math.sin(rotation) * scale;

        return {
            getX: function (x, y) { return x * cos - y * sin + tx; },
            getY: function (x, y) { return x * sin + y * cos + ty; }
        };
    }

    //  Keeps a copy of what each call was given, because the node
    //  fills the same arrays again the next time it runs.
    function makeSubmitter ()
    {
        var calls = [];

        return {
            calls: calls,
            batch: function (drawingContext, indexes, vertices, colors, lighting)
            {
                var count = 0;

                for (var i = 0; i < indexes.length; i++)
                {
                    count = Math.max(count, indexes[i] + 1);
                }

                calls.push({
                    indexes: indexes,
                    vertices: vertices.slice(0, count * 2),
                    colors: colors.slice(0, count),
                    colorArray: colors,
                    lighting: lighting
                });
            }
        };
    }

    function makePath (coords)
    {
        var path = [];

        for (var i = 0; i < coords.length; i += 2)
        {
            path.push({ x: coords[i], y: coords[i + 1], width: 1 });
        }

        return path;
    }

    //  The area the triangles cover, which is the area of the path
    //  if the path was cut up properly.
    function areaOf (call)
    {
        var area = 0;
        var v = call.vertices;

        for (var i = 0; i < call.indexes.length; i += 3)
        {
            var a = call.indexes[i] * 2;
            var b = call.indexes[i + 1] * 2;
            var c = call.indexes[i + 2] * 2;

            area += Math.abs((v[b] - v[a]) * (v[c + 1] - v[a + 1]) - (v[c] - v[a]) * (v[b + 1] - v[a + 1])) / 2;
        }

        return area;
    }

    var square = [ 0, 0, 10, 0, 10, 10, 0, 10 ];

    //  An L shape, which has an area of 300.
    var concave = [ 0, 0, 20, 0, 20, 10, 10, 10, 10, 20, 0, 20 ];

    beforeEach(function ()
    {
        instance = new FillPath({});
        submitter = makeSubmitter();
    });

    describe('constructor', function ()
    {
        it('should set name to FillPath', function ()
        {
            expect(instance.name).toBe('FillPath');
        });

        it('should have arrays to fill with vertices and colors', function ()
        {
            expect(instance._vertices).toEqual([]);
            expect(instance._colors).toEqual([]);
        });
    });

    describe('run without a cache', function ()
    {
        it('should batch the triangles of a square', function ()
        {
            instance.run({}, makeMatrix(), submitter, makePath(square), 0xff0000ff, 0xff0000ff, 0xff0000ff, 0, false);

            expect(submitter.calls.length).toBe(1);
            expect(submitter.calls[0].indexes.length).toBe(6);
            expect(areaOf(submitter.calls[0])).toBeCloseTo(100);
        });

        it('should transform the points', function ()
        {
            instance.run({}, makeMatrix(2, 100, 50), submitter, makePath(square), 1, 1, 1, 0, false);

            expect(submitter.calls[0].vertices).toEqual([ 100, 50, 120, 50, 120, 70, 100, 70 ]);
        });

        it('should give every point the tint when the tints are the same', function ()
        {
            instance.run({}, makeMatrix(), submitter, makePath(square), 7, 7, 7, 0, false);

            expect(submitter.calls[0].colors).toEqual([ 7, 7, 7, 7 ]);
        });

        it('should pass lighting to the Submitter', function ()
        {
            instance.run({}, makeMatrix(), submitter, makePath(square), 7, 7, 7, 0, true);

            expect(submitter.calls[0].lighting).toBe(true);
        });

        it('should work out the triangles every time', function ()
        {
            var path = makePath(concave);

            instance.run({}, makeMatrix(), submitter, path, 1, 1, 1, 0, false);
            instance.run({}, makeMatrix(), submitter, path, 1, 1, 1, 0, false);

            expect(submitter.calls[1].indexes).not.toBe(submitter.calls[0].indexes);
            expect(submitter.calls[1].indexes).toEqual(submitter.calls[0].indexes);
        });

        it('should fill a short path correctly after a long one', function ()
        {
            instance.run({}, makeMatrix(), submitter, makePath(concave), 1, 1, 1, 0, false);
            instance.run({}, makeMatrix(), submitter, makePath(square), 1, 1, 1, 0, false);

            expect(submitter.calls[1].indexes.length).toBe(6);
            expect(areaOf(submitter.calls[1])).toBeCloseTo(100);
        });

        it('should skip points which are within the detail threshold', function ()
        {
            var path = makePath([ 0, 0, 0.5, 0, 10, 0, 10, 10, 0, 10 ]);

            instance.run({}, makeMatrix(), submitter, path, 1, 1, 1, 1, false);

            expect(submitter.calls[0].vertices).toEqual([ 0, 0, 10, 0, 10, 10, 0, 10 ]);
        });

        it('should give each triangle the three tints when they differ and there is no fourth', function ()
        {
            instance.run({}, makeMatrix(), submitter, makePath(square), 1, 2, 3, 0, false);

            expect(submitter.calls[0].indexes).toEqual([ 0, 1, 2, 3, 4, 5 ]);
            expect(submitter.calls[0].colors).toEqual([ 1, 2, 3, 1, 2, 3 ]);
        });

        it('should blend four tints across the bounds of the path', function ()
        {
            var path = makePath([ 0, 0, 10, 0, 10, 10, 5, 5, 0, 10 ]);

            instance.run({}, makeMatrix(), submitter, path, 0xff000000, 0xff0000ff, 0xff00ff00, 0, false, 0xffff0000);

            var colors = submitter.calls[0].colors;

            expect(colors[0]).toBe(0xff000000);
            expect(colors[1]).toBe(0xff0000ff);
            expect(colors[2]).toBe(0xffff0000);
            expect(colors[4]).toBe(0xff00ff00);

            // The point in the middle is a quarter of each of the last three.
            expect(colors[3]).toBe(0xff404040);
        });
    });

    describe('run with a cache', function ()
    {
        it('should fill an empty object', function ()
        {
            var cache = {};

            instance.run({}, makeMatrix(), submitter, makePath(concave), 1, 1, 1, 0, false, undefined, cache);

            expect(cache.points).toEqual(concave);
            expect(cache.indexes.length).toBe(12);
            expect(submitter.calls[0].indexes).toBe(cache.indexes);
        });

        it('should make the same triangles as it does without a cache', function ()
        {
            var path = makePath(concave);

            instance.run({}, makeMatrix(), submitter, path, 1, 1, 1, 0, false);
            instance.run({}, makeMatrix(), submitter, path, 1, 1, 1, 0, false, undefined, {});

            expect(submitter.calls[1].indexes).toEqual(submitter.calls[0].indexes);
            expect(submitter.calls[1].vertices).toEqual(submitter.calls[0].vertices);
            expect(submitter.calls[1].colors).toEqual(submitter.calls[0].colors);
        });

        it('should use the same triangles again when the path is the same', function ()
        {
            var cache = {};

            instance.run({}, makeMatrix(), submitter, makePath(concave), 1, 1, 1, 0, false, undefined, cache);
            instance.run({}, makeMatrix(), submitter, makePath(concave), 1, 1, 1, 0, false, undefined, cache);

            expect(submitter.calls[1].indexes).toBe(submitter.calls[0].indexes);
            expect(areaOf(submitter.calls[1])).toBeCloseTo(300);
        });

        it('should use the same triangles again when the transform changes', function ()
        {
            var cache = {};
            var path = makePath(concave);

            instance.run({}, makeMatrix(), submitter, path, 1, 1, 1, 0, false, undefined, cache);
            instance.run({}, makeMatrix(3, 40, 70), submitter, path, 1, 1, 1, 0, false, undefined, cache);

            expect(submitter.calls[1].indexes).toBe(submitter.calls[0].indexes);
            expect(submitter.calls[1].vertices.slice(0, 4)).toEqual([ 40, 70, 100, 70 ]);
            expect(areaOf(submitter.calls[1])).toBeCloseTo(2700);
        });

        it('should make the triangles from the points as they were given', function ()
        {
            var cache = {};

            instance.run({}, makeMatrix(3, 40, 70), submitter, makePath(concave), 1, 1, 1, 0, false, undefined, cache);

            expect(cache.points).toEqual(concave);
            expect(cache.indexes).toEqual(Earcut(concave));
        });

        it('should use the same triangles again when the color changes', function ()
        {
            var cache = {};
            var path = makePath(concave);

            instance.run({}, makeMatrix(), submitter, path, 1, 1, 1, 0, false, undefined, cache);
            instance.run({}, makeMatrix(), submitter, path, 2, 2, 2, 0, false, undefined, cache);

            expect(submitter.calls[1].indexes).toBe(submitter.calls[0].indexes);
            expect(submitter.calls[1].colors).toEqual([ 2, 2, 2, 2, 2, 2 ]);
        });

        it('should work out the triangles again when a point moves', function ()
        {
            var cache = {};
            var moved = concave.slice();

            moved[6] = 4;

            instance.run({}, makeMatrix(), submitter, makePath(concave), 1, 1, 1, 0, false, undefined, cache);
            instance.run({}, makeMatrix(), submitter, makePath(moved), 1, 1, 1, 0, false, undefined, cache);

            expect(submitter.calls[1].indexes).not.toBe(submitter.calls[0].indexes);
            expect(cache.points).toEqual(moved);
            expect(cache.indexes).toEqual(Earcut(moved));
        });

        it('should work out the triangles again when the last point moves', function ()
        {
            var cache = {};
            var moved = concave.slice();

            moved[11] = 30;

            instance.run({}, makeMatrix(), submitter, makePath(concave), 1, 1, 1, 0, false, undefined, cache);
            instance.run({}, makeMatrix(), submitter, makePath(moved), 1, 1, 1, 0, false, undefined, cache);

            expect(submitter.calls[1].indexes).not.toBe(submitter.calls[0].indexes);
            expect(areaOf(submitter.calls[1])).toBeCloseTo(350);
        });

        it('should work out the triangles again when the path has fewer points', function ()
        {
            var cache = {};

            instance.run({}, makeMatrix(), submitter, makePath(concave), 1, 1, 1, 0, false, undefined, cache);

            // The square is not the first four points of the L shape,
            // but a path which is the first few points of the last one
            // has to be noticed as well.
            instance.run({}, makeMatrix(), submitter, makePath(concave.slice(0, 8)), 1, 1, 1, 0, false, undefined, cache);

            expect(cache.points).toEqual(concave.slice(0, 8));
            expect(cache.indexes.length).toBe(6);
            expect(submitter.calls[1].indexes).toBe(cache.indexes);
        });

        it('should work out the triangles again when the path has more points', function ()
        {
            var cache = {};

            instance.run({}, makeMatrix(), submitter, makePath(concave.slice(0, 8)), 1, 1, 1, 0, false, undefined, cache);
            instance.run({}, makeMatrix(), submitter, makePath(concave), 1, 1, 1, 0, false, undefined, cache);

            expect(cache.points).toEqual(concave);
            expect(cache.indexes.length).toBe(12);
            expect(areaOf(submitter.calls[1])).toBeCloseTo(300);
        });

        it('should keep the points which the detail threshold leaves', function ()
        {
            var cache = {};
            var path = makePath([ 0, 0, 0.5, 0, 10, 0, 10, 10, 0, 10 ]);

            instance.run({}, makeMatrix(), submitter, path, 1, 1, 1, 1, false, undefined, cache);

            expect(cache.points).toEqual([ 0, 0, 10, 0, 10, 10, 0, 10 ]);
            expect(cache.indexes.length).toBe(6);
        });

        it('should work out the triangles again when the detail threshold skips different points', function ()
        {
            var cache = {};
            var path = makePath([ 0, 0, 0.5, 0, 10, 0, 10, 10, 0, 10 ]);

            instance.run({}, makeMatrix(), submitter, path, 1, 1, 1, 1, false, undefined, cache);

            // Four times the size, the second point is two pixels from the first.
            instance.run({}, makeMatrix(4), submitter, path, 1, 1, 1, 1, false, undefined, cache);

            expect(submitter.calls[1].indexes).not.toBe(submitter.calls[0].indexes);
            expect(cache.points.length).toBe(10);
            expect(cache.indexes.length).toBe(9);

            // And the same again is the same again.
            instance.run({}, makeMatrix(4), submitter, path, 1, 1, 1, 1, false, undefined, cache);

            expect(submitter.calls[2].indexes).toBe(submitter.calls[1].indexes);
        });

        it('should keep every point the path was given, to check it against', function ()
        {
            var cache = {};
            var coords = [ 0, 0, 0.5, 0, 10, 0, 10, 10, 0, 10 ];

            instance.run({}, makeMatrix(), submitter, makePath(coords), 1, 1, 1, 1, false, undefined, cache);

            expect(cache.source).toEqual(coords);
            expect(cache.points.length).toBe(8);
        });

        it('should work out the triangles again when a point which was skipped moves', function ()
        {
            var cache = {};

            instance.run({}, makeMatrix(), submitter, makePath([ 0, 0, 0.5, 0, 10, 0, 10, 10, 0, 10 ]), 1, 1, 1, 1, false, undefined, cache);
            instance.run({}, makeMatrix(), submitter, makePath([ 0, 0, 5, -5, 10, 0, 10, 10, 0, 10 ]), 1, 1, 1, 1, false, undefined, cache);

            expect(submitter.calls[1].indexes).not.toBe(submitter.calls[0].indexes);
            expect(cache.points.length).toBe(10);
            expect(areaOf(submitter.calls[1])).toBeCloseTo(125);
        });

        it('should skip a point which is within the detail threshold of the last one kept', function ()
        {
            var cache = {};
            var path = makePath([ 0, 0, 0.5, 0, 1.1, 0, 10, 0, 10, 10, 0, 10 ]);

            instance.run({}, makeMatrix(), submitter, path, 1, 1, 1, 1, false, undefined, cache);

            expect(cache.points).toEqual([ 0, 0, 1.1, 0, 10, 0, 10, 10, 0, 10 ]);
        });

        it('should skip the same points as it does without a cache, when it is first drawn', function ()
        {
            var coords = [];

            for (var i = 0; i < 100; i++)
            {
                coords.push(Math.cos(i / 100 * Math.PI * 2) * 12, Math.sin(i / 100 * Math.PI * 2) * 12);
            }

            var cache = {};
            var path = makePath(coords);

            instance.run({}, makeMatrix(1.5, 30, 40), submitter, path, 1, 1, 1, 1, false);
            instance.run({}, makeMatrix(1.5, 30, 40), submitter, path, 1, 1, 1, 1, false, undefined, cache);

            expect(submitter.calls[0].vertices.length).toBeLessThan(200);
            expect(submitter.calls[1].vertices).toEqual(submitter.calls[0].vertices);
        });

        it('should use the same points at any smaller size', function ()
        {
            var cache = {};
            var path = makePath([ 0, 0, 0.5, 0, 10, 0, 10, 10, 0, 10 ]);

            instance.run({}, makeMatrix(), submitter, path, 1, 1, 1, 1, false, undefined, cache);
            instance.run({}, makeMatrix(0.5), submitter, path, 1, 1, 1, 1, false, undefined, cache);
            instance.run({}, makeMatrix(0.01), submitter, path, 1, 1, 1, 1, false, undefined, cache);
            instance.run({}, makeMatrix(1), submitter, path, 1, 1, 1, 1, false, undefined, cache);

            expect(submitter.calls[1].indexes).toBe(submitter.calls[0].indexes);
            expect(submitter.calls[2].indexes).toBe(submitter.calls[0].indexes);
            expect(submitter.calls[3].indexes).toBe(submitter.calls[0].indexes);
            expect(cache.points.length).toBe(8);
        });

        it('should choose the points for twice the size when the path grows', function ()
        {
            var cache = {};
            var path = makePath([ 0, 0, 0.3, 0, 0.8, 0, 10, 0, 10, 10, 0, 10 ]);

            instance.run({}, makeMatrix(), submitter, path, 1, 1, 1, 1, false, undefined, cache);

            expect(cache.points.length).toBe(8);

            // Half a pixel is the limit now, so the third point is kept.
            instance.run({}, makeMatrix(1.2), submitter, path, 1, 1, 1, 1, false, undefined, cache);

            expect(submitter.calls[1].indexes).not.toBe(submitter.calls[0].indexes);
            expect(cache.points.length).toBe(10);
            expect(cache.scale).toBeCloseTo(2.4);

            instance.run({}, makeMatrix(2), submitter, path, 1, 1, 1, 1, false, undefined, cache);
            instance.run({}, makeMatrix(2.4), submitter, path, 1, 1, 1, 1, false, undefined, cache);
            instance.run({}, makeMatrix(0.2), submitter, path, 1, 1, 1, 1, false, undefined, cache);

            expect(submitter.calls[2].indexes).toBe(submitter.calls[1].indexes);
            expect(submitter.calls[3].indexes).toBe(submitter.calls[1].indexes);
            expect(submitter.calls[4].indexes).toBe(submitter.calls[1].indexes);

            instance.run({}, makeMatrix(2.5), submitter, path, 1, 1, 1, 1, false, undefined, cache);

            expect(submitter.calls[5].indexes).not.toBe(submitter.calls[1].indexes);
            expect(cache.points.length).toBe(12);
            expect(cache.scale).toBeCloseTo(5);
        });

        it('should choose the points for the size it is drawn at when the path changes', function ()
        {
            var cache = {};

            instance.run({}, makeMatrix(), submitter, makePath([ 0, 0, 0.8, 0, 10, 0, 10, 10, 0, 10 ]), 1, 1, 1, 1, false, undefined, cache);
            instance.run({}, makeMatrix(1.5), submitter, makePath([ 0, 0, 0.6, 0, 10, 0, 10, 10, 0, 10 ]), 1, 1, 1, 1, false, undefined, cache);

            // The second point is 0.9 of a pixel from the first at this size,
            // and it would have been kept if the path had only grown.
            expect(cache.points.length).toBe(8);
            expect(cache.scale).toBeCloseTo(1.5);
        });

        it('should use the same points when the path turns', function ()
        {
            var cache = {};
            var path = makePath([ 0, 0, 0.5, 0, 0.9, 0.3, 10, 0, 10, 10, 0, 10 ]);

            instance.run({}, makeMatrix(), submitter, path, 1, 1, 1, 1, false, undefined, cache);

            for (var turn = 0.1; turn < 6.3; turn += 0.1)
            {
                instance.run({}, makeMatrix(1, 30, 40, turn), submitter, path, 1, 1, 1, 1, false, undefined, cache);
            }

            for (var i = 1; i < submitter.calls.length; i++)
            {
                expect(submitter.calls[i].indexes).toBe(submitter.calls[0].indexes);
            }
        });

        it('should keep the points it chose for the largest size', function ()
        {
            var cache = {};
            var path = makePath([ 0, 0, 0.5, 0, 10, 0, 10, 10, 0, 10 ]);

            instance.run({}, makeMatrix(1), submitter, path, 1, 1, 1, 1, false, undefined, cache);
            instance.run({}, makeMatrix(8), submitter, path, 1, 1, 1, 1, false, undefined, cache);
            instance.run({}, makeMatrix(1), submitter, path, 1, 1, 1, 1, false, undefined, cache);
            instance.run({}, makeMatrix(8), submitter, path, 1, 1, 1, 1, false, undefined, cache);

            expect(submitter.calls[1].indexes).not.toBe(submitter.calls[0].indexes);
            expect(submitter.calls[2].indexes).toBe(submitter.calls[1].indexes);
            expect(submitter.calls[3].indexes).toBe(submitter.calls[1].indexes);
            expect(cache.points.length).toBe(10);
        });

        it('should choose the points again when the detail threshold changes', function ()
        {
            var cache = {};
            var path = makePath([ 0, 0, 0.5, 0, 10, 0, 10, 10, 0, 10 ]);

            instance.run({}, makeMatrix(), submitter, path, 1, 1, 1, 1, false, undefined, cache);
            instance.run({}, makeMatrix(), submitter, path, 1, 1, 1, 0, false, undefined, cache);

            expect(submitter.calls[1].indexes).not.toBe(submitter.calls[0].indexes);
            expect(cache.points.length).toBe(10);
        });

        it('should keep every point at any size when the detail threshold is 0', function ()
        {
            var cache = {};
            var path = makePath([ 0, 0, 0.5, 0, 10, 0, 10, 10, 0, 10 ]);

            instance.run({}, makeMatrix(0.001), submitter, path, 1, 1, 1, 0, false, undefined, cache);
            instance.run({}, makeMatrix(1000), submitter, path, 1, 1, 1, 0, false, undefined, cache);

            expect(cache.points.length).toBe(10);
            expect(submitter.calls[1].indexes).toBe(submitter.calls[0].indexes);
        });

        it('should fill the path after it was drawn with a scale of zero', function ()
        {
            var cache = {};
            var path = makePath(concave);

            instance.run({}, makeMatrix(0), submitter, path, 1, 1, 1, 1, false, undefined, cache);
            instance.run({}, makeMatrix(1), submitter, path, 1, 1, 1, 1, false, undefined, cache);

            expect(areaOf(submitter.calls[0])).toBe(0);
            expect(areaOf(submitter.calls[1])).toBeCloseTo(300);

            var plain = {};

            instance.run({}, makeMatrix(0), submitter, path, 1, 1, 1, 0, false, undefined, plain);
            instance.run({}, makeMatrix(1), submitter, path, 1, 1, 1, 0, false, undefined, plain);

            expect(areaOf(submitter.calls[3])).toBeCloseTo(300);
        });

        it('should give each triangle the three tints when they differ and there is no fourth', function ()
        {
            var cache = {};
            var path = makePath(concave);

            instance.run({}, makeMatrix(), submitter, path, 1, 2, 3, 0, false);
            instance.run({}, makeMatrix(), submitter, path, 1, 2, 3, 0, false, undefined, cache);
            instance.run({}, makeMatrix(), submitter, path, 1, 2, 3, 0, false, undefined, cache);

            expect(submitter.calls[1].indexes).toEqual(submitter.calls[0].indexes);
            expect(submitter.calls[1].vertices).toEqual(submitter.calls[0].vertices);
            expect(submitter.calls[1].colors).toEqual(submitter.calls[0].colors);
            expect(submitter.calls[2].vertices).toEqual(submitter.calls[0].vertices);
            expect(cache.indexes.length).toBe(12);
        });

        it('should not fill a path of two points', function ()
        {
            var cache = {};

            instance.run({}, makeMatrix(), submitter, makePath([ 0, 0, 10, 10 ]), 1, 1, 1, 0, false, undefined, cache);

            expect(submitter.calls[0].indexes.length).toBe(0);
        });

        it('should keep the triangles of two paths apart', function ()
        {
            var cacheA = {};
            var cacheB = {};

            instance.run({}, makeMatrix(), submitter, makePath(concave), 1, 1, 1, 0, false, undefined, cacheA);
            instance.run({}, makeMatrix(), submitter, makePath(square), 1, 1, 1, 0, false, undefined, cacheB);
            instance.run({}, makeMatrix(), submitter, makePath(concave), 1, 1, 1, 0, false, undefined, cacheA);
            instance.run({}, makeMatrix(), submitter, makePath(square), 1, 1, 1, 0, false, undefined, cacheB);

            expect(submitter.calls[2].indexes).toBe(submitter.calls[0].indexes);
            expect(submitter.calls[3].indexes).toBe(submitter.calls[1].indexes);
            expect(areaOf(submitter.calls[2])).toBeCloseTo(300);
            expect(areaOf(submitter.calls[3])).toBeCloseTo(100);
        });
    });

    describe('run with a cache and four tints', function ()
    {
        var TL = 0xff000000;
        var TR = 0xff0000ff;
        var BL = 0xff00ff00;
        var BR = 0xffff0000;

        it('should blend the tints as it does without a cache', function ()
        {
            var path = makePath(concave);

            instance.run({}, makeMatrix(), submitter, path, TL, TR, BL, 0, false, BR);
            instance.run({}, makeMatrix(), submitter, path, TL, TR, BL, 0, false, BR, {});

            expect(submitter.calls[1].colors).toEqual(submitter.calls[0].colors);
        });

        it('should use the same colors again while the tints are the same', function ()
        {
            var cache = {};
            var path = makePath(concave);

            instance.run({}, makeMatrix(), submitter, path, TL, TR, BL, 0, false, BR, cache);
            instance.run({}, makeMatrix(5), submitter, path, TL, TR, BL, 0, false, BR, cache);

            expect(submitter.calls[1].colorArray).toBe(cache.colors);
            expect(submitter.calls[1].colors).toEqual(submitter.calls[0].colors);
            expect(submitter.calls[1].colors[0]).toBe(TL);
        });

        it('should blend the tints again when one of them changes', function ()
        {
            var cache = {};
            var path = makePath(concave);

            instance.run({}, makeMatrix(), submitter, path, TL, TR, BL, 0, false, BR, cache);
            instance.run({}, makeMatrix(), submitter, path, 0xff808080, TR, BL, 0, false, BR, cache);

            expect(submitter.calls[1].indexes).toBe(submitter.calls[0].indexes);
            expect(submitter.calls[1].colors[0]).toBe(0xff808080);
            expect(submitter.calls[1].colors[1]).toBe(TR);
        });

        it('should blend the tints again when a point moves', function ()
        {
            var cache = {};
            var moved = concave.slice();

            // The path is now twice as wide, so the second point
            // is half way along the top of it.
            moved[4] = 40;

            instance.run({}, makeMatrix(), submitter, makePath(concave), TL, TR, BL, 0, false, BR, cache);
            instance.run({}, makeMatrix(), submitter, makePath(moved), TL, TR, BL, 0, false, BR, cache);

            expect(submitter.calls[0].colors[1]).toBe(TR);
            expect(submitter.calls[1].colors[1]).toBe(0xff000080);
        });

        it('should not use the colors of a gradient for a flat color', function ()
        {
            var cache = {};
            var path = makePath(concave);

            instance.run({}, makeMatrix(), submitter, path, TL, TR, BL, 0, false, BR, cache);
            instance.run({}, makeMatrix(), submitter, path, 9, 9, 9, 0, false, 9, cache);
            instance.run({}, makeMatrix(), submitter, path, TL, TR, BL, 0, false, BR, cache);

            expect(submitter.calls[1].colors).toEqual([ 9, 9, 9, 9, 9, 9 ]);
            expect(submitter.calls[2].colors).toEqual(submitter.calls[0].colors);
        });
    });

    describe('run with a gradient', function ()
    {
        var gradientCalls;

        //  One unit of the gradient is 100 across, starting from 50.
        var gradient = [ 0.01, 0, 0, 0.01, -0.5, 0, -1, 0.125 ];

        beforeEach(function ()
        {
            gradientCalls = [];

            submitter.batchGradient = function (drawingContext, indexes, vertices, coords, inner, row, tint, lighting)
            {
                var count = 0;

                for (var i = 0; i < indexes.length; i++)
                {
                    count = Math.max(count, indexes[i] + 1);
                }

                gradientCalls.push({
                    indexes: indexes,
                    vertices: vertices.slice(0, count * 2),
                    coords: coords.slice(0, count * 2),
                    inner: inner,
                    row: row,
                    tint: tint,
                    lighting: lighting
                });
            };
        });

        it('should give the triangles to batchGradient, and not to batch', function ()
        {
            var path = makePath([ 0, 0, 100, 0, 100, 100, 0, 100 ]);

            instance.run({}, makeMatrix(), submitter, path, 7, 7, 7, 0, false, 7, undefined, gradient);

            expect(submitter.calls.length).toBe(0);
            expect(gradientCalls.length).toBe(1);
            expect(gradientCalls[0].indexes.length).toBe(6);
        });

        it('should pass on the inner radius, the row, the first tint and the lighting', function ()
        {
            var path = makePath([ 0, 0, 100, 0, 100, 100, 0, 100 ]);
            var lighting = {};

            instance.run({}, makeMatrix(), submitter, path, 0x80ffffff, 1, 2, 0, lighting, 3, undefined, [ 0.01, 0, 0, 0.01, 0, 0, 0.75, 0.375 ]);

            expect(gradientCalls[0].inner).toBe(0.75);
            expect(gradientCalls[0].row).toBe(0.375);
            expect(gradientCalls[0].tint).toBe(0x80ffffff);
            expect(gradientCalls[0].lighting).toBe(lighting);
        });

        it('should give each point where it is in the gradient', function ()
        {
            var path = makePath([ 0, 0, 100, 0, 100, 100, 0, 100 ]);

            instance.run({}, makeMatrix(), submitter, path, 7, 7, 7, 0, false, 7, undefined, gradient);

            var coords = gradientCalls[0].coords;

            expect(coords.length).toBe(8);
            expect(coords[0]).toBeCloseTo(-0.5);
            expect(coords[1]).toBeCloseTo(0);
            expect(coords[2]).toBeCloseTo(0.5);
            expect(coords[5]).toBeCloseTo(1);
            expect(coords[6]).toBeCloseTo(-0.5);
            expect(coords[7]).toBeCloseTo(1);
        });

        it('should measure the gradient before the matrix', function ()
        {
            var path = makePath([ 0, 0, 100, 0, 100, 100, 0, 100 ]);

            instance.run({}, makeMatrix(), submitter, path, 7, 7, 7, 0, false, 7, undefined, gradient);
            instance.run({}, makeMatrix(3, 400, 200, 1), submitter, path, 7, 7, 7, 0, false, 7, undefined, gradient);

            expect(gradientCalls[1].coords).toEqual(gradientCalls[0].coords);
            expect(gradientCalls[1].vertices).not.toEqual(gradientCalls[0].vertices);
            expect(gradientCalls[1].vertices[0]).toBeCloseTo(400);
            expect(gradientCalls[1].vertices[1]).toBeCloseTo(200);
        });

        it('should use the triangles it kept when it has a cache', function ()
        {
            var path = makePath([ 0, 0, 100, 0, 100, 100, 0, 100 ]);
            var cache = {};

            instance.run({}, makeMatrix(), submitter, path, 7, 7, 7, 0, false, 7, cache, gradient);

            var indexes = cache.indexes;

            instance.run({}, makeMatrix(2), submitter, path, 7, 7, 7, 0, false, 7, cache, gradient);

            expect(cache.indexes).toBe(indexes);
            expect(gradientCalls[1].indexes).toBe(indexes);
            expect(gradientCalls[1].coords).toEqual(gradientCalls[0].coords);
        });

        it('should fill with the tints again when the gradient is taken away', function ()
        {
            var path = makePath([ 0, 0, 100, 0, 100, 100, 0, 100 ]);
            var cache = {};

            instance.run({}, makeMatrix(), submitter, path, 7, 7, 7, 0, false, 7, cache, gradient);
            instance.run({}, makeMatrix(), submitter, path, 7, 7, 7, 0, false, 7, cache);

            expect(gradientCalls.length).toBe(1);
            expect(submitter.calls.length).toBe(1);
            expect(submitter.calls[0].colors).toEqual([ 7, 7, 7, 7 ]);
        });

        it('should not fill a path of two points', function ()
        {
            instance.run({}, makeMatrix(), submitter, makePath([ 0, 0, 100, 0 ]), 7, 7, 7, 0, false, 7, undefined, gradient);

            expect(gradientCalls[0].indexes.length).toBe(0);
            expect(submitter.calls.length).toBe(0);
        });
    });
});

var BatchGradientWebGL = require('../../../src/gameobjects/graphics/BatchGradientWebGL');

describe('BatchGradientWebGL', function ()
{
    var node;
    var matrix;

    beforeEach(function ()
    {
        node = {
            calls: [],
            batchGradient: function (drawingContext, indexes, vertices, coords, inner, row, tint, lighting)
            {
                var count = (indexes.length === 6) ? 4 : 3;

                this.calls.push({
                    drawingContext: drawingContext,
                    indexes: indexes.slice(),
                    vertices: vertices.slice(0, count * 2),
                    coords: coords.slice(0, count * 2),
                    inner: inner,
                    row: row,
                    tint: tint,
                    lighting: lighting
                });
            }
        };

        // Twice the size, and moved.
        matrix = {
            getX: function (x) { return x * 2 + 100; },
            getY: function (x, y) { return y * 2 + 50; }
        };
    });

    it('should fill a rectangle with two triangles', function ()
    {
        var context = {};
        var lighting = {};

        BatchGradientWebGL(node, context, matrix, [ 0, 0, 0, 50, 100, 50, 100, 0 ], 4, [ 0.01, 0, 0, 0, 0, 0, -1, 7 ], 0x80ffffff, lighting);

        expect(node.calls.length).toBe(1);

        var call = node.calls[0];

        expect(call.drawingContext).toBe(context);
        expect(call.indexes).toEqual([ 0, 1, 2, 2, 3, 0 ]);
        expect(call.inner).toBe(-1);
        expect(call.row).toBe(7);
        expect(call.tint).toBe(0x80ffffff);
        expect(call.lighting).toBe(lighting);
    });

    it('should take each corner to the screen with the matrix', function ()
    {
        BatchGradientWebGL(node, {}, matrix, [ 0, 0, 0, 50, 100, 50, 100, 0 ], 4, [ 0.01, 0, 0, 0, 0, 0, -1, 7 ], 0xffffffff, false);

        expect(node.calls[0].vertices).toEqual([ 100, 50, 100, 150, 300, 150, 300, 50 ]);
    });

    it('should give each corner where it is in the gradient, before the matrix', function ()
    {
        BatchGradientWebGL(node, {}, matrix, [ 0, 0, 0, 50, 100, 50, 100, 0 ], 4, [ 0.01, 0, 0, 0, 0.5, 0, -1, 7 ], 0xffffffff, false);

        expect(node.calls[0].coords).toEqual([ 0.5, 0, 0.5, 0, 1.5, 0, 1.5, 0 ]);
    });

    it('should give each corner both of its coordinates in a radial gradient', function ()
    {
        BatchGradientWebGL(node, {}, matrix, [ 0, 0, 0, 50, 100, 50, 100, 0 ], 4, [ 0.02, 0, 0, 0.02, -1, -0.5, 0.25, 7 ], 0xffffffff, false);

        var call = node.calls[0];

        expect(call.coords).toEqual([ -1, -0.5, -1, 0.5, 1, 0.5, 1, -0.5 ]);
        expect(call.inner).toBe(0.25);
    });

    it('should fill a triangle with one', function ()
    {
        BatchGradientWebGL(node, {}, matrix, [ 0, 0, 100, 0, 50, 80 ], 3, [ 0.01, 0, 0, 0, 0, 0, -1, 7 ], 0xffffffff, false);

        var call = node.calls[0];

        expect(call.indexes).toEqual([ 0, 1, 2 ]);
        expect(call.vertices).toEqual([ 100, 50, 300, 50, 200, 210 ]);
        expect(call.coords).toEqual([ 0, 0, 1, 0, 0.5, 0 ]);
    });
});

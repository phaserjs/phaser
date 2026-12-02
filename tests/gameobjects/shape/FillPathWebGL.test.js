var CreateGradient = require('../../../src/gameobjects/graphics/CreateGradient');
var FillPathWebGL = require('../../../src/gameobjects/shape/FillPathWebGL');

describe('FillPathWebGL', function ()
{
    var src;
    var submitter;
    var matrix;

    beforeEach(function ()
    {
        submitter = {
            plain: [],
            gradients: [],
            asked: 0,
            batch: function (drawingContext, indexes, vertices, colors, lighting)
            {
                this.plain.push({ indexes: indexes, vertices: vertices.slice(0, 8), colors: colors.slice(0, 4), lighting: lighting });
            },
            batchGradient: function (drawingContext, indexes, vertices, coords, inner, row, tint, lighting)
            {
                this.gradients.push({ indexes: indexes, vertices: vertices.slice(0, 8), coords: coords.slice(0, 8), inner: inner, row: row, tint: tint, lighting: lighting });
            },
            getGradientRow: function ()
            {
                this.asked++;

                return 4;
            }
        };

        // Twice the size, and moved.
        matrix = {
            getX: function (x) { return x * 2 + 100; },
            getY: function (x, y) { return y * 2 + 50; }
        };

        // A square, 20 across.
        src = {
            pathData: [ 0, 0, 20, 0, 20, 20, 0, 20 ],
            pathIndexes: [ 0, 1, 2, 2, 3, 0 ],
            fillColor: 0x112233,
            fillAlpha: 1,
            fillGradient: null,
            lighting: false
        };
    });

    it('should fill the path with the color of the Shape', function ()
    {
        FillPathWebGL({}, submitter, matrix, src, 1, 10, 10);

        expect(submitter.gradients.length).toBe(0);
        expect(submitter.plain.length).toBe(1);

        var call = submitter.plain[0];

        expect(call.indexes).toBe(src.pathIndexes);
        expect(call.vertices).toEqual([ 80, 30, 120, 30, 120, 70, 80, 70 ]);
        expect(call.colors[0]).toBe(call.colors[3]);
        expect(call.colors[0] & 0xffffff).toBe(0x112233);
    });

    it('should fill the path with the gradient of the Shape', function ()
    {
        src.fillGradient = CreateGradient(false, 0, 0, 20, 0, [ 0xff0000, 0x0000ff ]);
        src.lighting = {};

        FillPathWebGL({}, submitter, matrix, src, 1, 10, 10);

        expect(submitter.plain.length).toBe(0);
        expect(submitter.gradients.length).toBe(1);
        expect(submitter.asked).toBe(1);

        var call = submitter.gradients[0];

        expect(call.indexes).toBe(src.pathIndexes);
        expect(call.vertices).toEqual([ 80, 30, 120, 30, 120, 70, 80, 70 ]);
        expect(call.inner).toBe(-1);
        expect(call.row).toBe(4);
        expect(call.lighting).toBe(src.lighting);
    });

    it('should give each point where it is in the gradient, in the coordinates of the Shape', function ()
    {
        src.fillGradient = CreateGradient(false, 0, 0, 20, 0, [ 0xff0000, 0x0000ff ]);

        FillPathWebGL({}, submitter, matrix, src, 1, 10, 10);

        var coords = submitter.gradients[0].coords;

        expect(coords[0]).toBeCloseTo(0, 10);
        expect(coords[2]).toBeCloseTo(1, 10);
        expect(coords[4]).toBeCloseTo(1, 10);
        expect(coords[6]).toBeCloseTo(0, 10);
    });

    it('should multiply the gradient by white, with the alpha given, and not the fill alpha', function ()
    {
        src.fillAlpha = 0.1;
        src.fillGradient = CreateGradient(false, 0, 0, 20, 0, [ 0xff0000, 0x0000ff ]);

        FillPathWebGL({}, submitter, matrix, src, 0.5, 10, 10);

        var tint = submitter.gradients[0].tint;

        expect(tint & 0xffffff).toBe(0xffffff);
        expect(tint >>> 24).toBeGreaterThan(126);
        expect(tint >>> 24).toBeLessThan(129);
    });

    it('should draw nothing when the gradient has no length', function ()
    {
        src.fillGradient = CreateGradient(true, 10, 10, 5, 5, [ 0xff0000, 0x0000ff ]);

        FillPathWebGL({}, submitter, matrix, src, 1, 10, 10);

        expect(submitter.plain.length).toBe(0);
        expect(submitter.gradients.length).toBe(0);
        expect(submitter.asked).toBe(0);
    });
});

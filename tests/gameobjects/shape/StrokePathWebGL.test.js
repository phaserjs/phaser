var StrokePathWebGL = require('../../../src/gameobjects/shape/StrokePathWebGL');

describe('StrokePathWebGL', function ()
{
    var src;
    var strokePath;

    beforeEach(function ()
    {
        strokePath = { run: vi.fn() };

        src = {
            pathData: [ 3, 0, 6, 3, 3, 6, 0, 3, 3, 0 ],
            closePath: true,
            lineWidth: 2,
            strokeColor: 0x000000,
            strokeAlpha: 1,
            customRenderNodes: {},
            defaultRenderNodes: { StrokePath: strokePath }
        };
    });

    it('preserves every corner and the closing point of a centered diamond', function ()
    {
        StrokePathWebGL({}, {}, {}, src, 1, 3, 3);

        expect(strokePath.run.mock.calls[0][2]).toEqual([
            { x: 0, y: -3, width: 2 },
            { x: 3, y: 0, width: 2 },
            { x: 0, y: 3, width: 2 },
            { x: -3, y: 0, width: 2 },
            { x: 0, y: -3, width: 2 }
        ]);
    });

    it('removes consecutive duplicate vertices with a non-zero display origin', function ()
    {
        src.pathData = [ 3, 0, 3, 0, 3, 0, 6, 3, 3, 6, 0, 3, 3, 0 ];

        StrokePathWebGL({}, {}, {}, src, 1, 3, 3);

        expect(strokePath.run.mock.calls[0][2]).toEqual([
            { x: 0, y: -3, width: 2 },
            { x: 3, y: 0, width: 2 },
            { x: 0, y: 3, width: 2 },
            { x: -3, y: 0, width: 2 },
            { x: 0, y: -3, width: 2 }
        ]);
    });

    it('still removes consecutive duplicate vertices with a zero display origin', function ()
    {
        src.pathData = [ 3, 0, 3, 0, 3, 0, 6, 3, 3, 6, 0, 3, 3, 0 ];

        StrokePathWebGL({}, {}, {}, src, 1, 0, 0);

        expect(strokePath.run.mock.calls[0][2]).toEqual([
            { x: 3, y: 0, width: 2 },
            { x: 6, y: 3, width: 2 },
            { x: 3, y: 6, width: 2 },
            { x: 0, y: 3, width: 2 },
            { x: 3, y: 0, width: 2 }
        ]);
    });

    it('preserves distinct vertices while omitting the closing point of an open path', function ()
    {
        src.closePath = false;

        StrokePathWebGL({}, {}, {}, src, 1, 3, 3);

        expect(strokePath.run.mock.calls[0][2]).toEqual([
            { x: 0, y: -3, width: 2 },
            { x: 3, y: 0, width: 2 },
            { x: 0, y: 3, width: 2 },
            { x: -3, y: 0, width: 2 }
        ]);
        expect(strokePath.run.mock.calls[0][4]).toBe(true);
    });

    it('gives the hard edges and the miter limit of the Shape to the node, after the lighting', function ()
    {
        src.lighting = false;
        src.hardEdges = true;
        src.miterLimit = 1;

        StrokePathWebGL({}, {}, {}, src, 1, 3, 3);

        var args = strokePath.run.mock.calls[0];

        expect(args.length).toBe(15);
        expect(args[11]).toBe(false);
        expect(args[12]).toBe(true);
        expect(args[13]).toBe(1);

        // The last is the gradient, which this Shape doesn't have.
        expect(args[14]).toBe(undefined);
    });

    describe('with a gradient', function ()
    {
        var CreateGradient = require('../../../src/gameobjects/graphics/CreateGradient');
        var submitter;

        beforeEach(function ()
        {
            submitter = {
                asked: 0,
                batchGradient: function () {},
                getGradientRow: function ()
                {
                    this.asked++;

                    return 4;
                }
            };
        });

        it('gives the gradient of the Shape to the node last, moved by the display origin', function ()
        {
            src.strokeGradient = CreateGradient(false, 0, 0, 6, 0, [ 0xff0000, 0x0000ff ]);

            StrokePathWebGL({}, submitter, {}, src, 1, 3, 3);

            var args = strokePath.run.mock.calls[0];

            expect(args.length).toBe(15);
            expect(args[14][0]).toBeCloseTo(1 / 6, 10);
            expect(args[14][4]).toBeCloseTo(0.5, 10);
            expect(args[14][6]).toBe(-1);
            expect(args[14][7]).toBe(4);
            expect(submitter.asked).toBe(1);
        });

        it('gives the node white, with the alpha of the Shape, and not the stroke color or alpha', function ()
        {
            src.strokeColor = 0x112233;
            src.strokeAlpha = 0.1;
            src.strokeGradient = CreateGradient(false, 0, 0, 6, 0, [ 0xff0000, 0x0000ff ]);

            StrokePathWebGL({}, submitter, {}, src, 0.5, 3, 3);

            var args = strokePath.run.mock.calls[0];

            for (var i = 6; i < 10; i++)
            {
                expect(args[i] & 0xffffff).toBe(0xffffff);
                expect(args[i] >>> 24).toBeGreaterThan(126);
                expect(args[i] >>> 24).toBeLessThan(129);
            }
        });

        it('draws nothing when the gradient has no length', function ()
        {
            src.strokeGradient = CreateGradient(false, 3, 3, 3, 3, [ 0xff0000, 0x0000ff ]);

            StrokePathWebGL({}, submitter, {}, src, 1, 3, 3);

            expect(strokePath.run).not.toHaveBeenCalled();
            expect(submitter.asked).toBe(0);
        });
    });

    describe('the line join', function ()
    {
        it('gives the node a limit of 0 for round joins, whatever the miter limit is', function ()
        {
            src.miterLimit = 10;
            src.lineJoin = 'round';

            StrokePathWebGL({}, {}, {}, src, 1, 3, 3);

            expect(strokePath.run.mock.calls[0][13]).toBe(0);
        });

        it('gives the node a limit of 1 for bevel joins, whatever the miter limit is', function ()
        {
            src.miterLimit = 10;
            src.lineJoin = 'bevel';

            StrokePathWebGL({}, {}, {}, src, 1, 3, 3);

            expect(strokePath.run.mock.calls[0][13]).toBe(1);
        });

        it('gives the node the miter limit for miter joins, and never less than 1', function ()
        {
            src.miterLimit = 4;
            src.lineJoin = 'miter';

            StrokePathWebGL({}, {}, {}, src, 1, 3, 3);

            src.miterLimit = 0;

            StrokePathWebGL({}, {}, {}, src, 1, 3, 3);

            expect(strokePath.run.mock.calls[0][13]).toBe(4);
            expect(strokePath.run.mock.calls[1][13]).toBe(1);
        });
    });
});

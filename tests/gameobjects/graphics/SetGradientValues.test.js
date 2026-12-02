var SetGradientValues = require('../../../src/gameobjects/graphics/SetGradientValues');

describe('SetGradientValues', function ()
{
    //  Where a position is in a gradient.
    function along (values, x, y)
    {
        var u = values[0] * x + values[2] * y + values[4];
        var v = values[1] * x + values[3] * y + values[5];

        return (values[6] < 0) ? u : Math.sqrt(u * u + v * v) - values[6];
    }

    describe('a linear gradient', function ()
    {
        it('should write the first seven values, and leave the eighth', function ()
        {
            var out = [ 9, 9, 9, 9, 9, 9, 9, 42 ];

            expect(SetGradientValues(out, false, 100, 0, 300, 0)).toBe(true);
            expect(out).toEqual([ 0.005, 0, 0, 0, -0.5, 0, -1, 42 ]);
        });

        it('should be 0 at the start of the line and 1 at the end of it', function ()
        {
            var out = [];

            SetGradientValues(out, false, 10, 20, 110, 220);

            expect(along(out, 10, 20)).toBeCloseTo(0, 10);
            expect(along(out, 110, 220)).toBeCloseTo(1, 10);
            expect(along(out, 60, 120)).toBeCloseTo(0.5, 10);
        });

        it('should be the same all the way along a line which crosses it', function ()
        {
            var out = [];

            SetGradientValues(out, false, 0, 0, 100, 100);

            expect(along(out, 100, 0)).toBeCloseTo(0.5, 10);
            expect(along(out, 0, 100)).toBeCloseTo(0.5, 10);
            expect(along(out, -50, 50)).toBeCloseTo(0, 10);
        });

        it('should take the offset from the positions', function ()
        {
            var out = [];

            // The gradient runs from 0 to 200, and what is drawn is 100 to the left of that.
            SetGradientValues(out, false, 0, 0, 200, 0, 100, 50);

            expect(along(out, -100, -50)).toBeCloseTo(0, 10);
            expect(along(out, 100, 999)).toBeCloseTo(1, 10);
        });

        it('should say that a gradient with no length is not drawn', function ()
        {
            expect(SetGradientValues([], false, 50, 50, 50, 50)).toBe(false);
        });

        it('should say that a gradient with a bad value is not drawn', function ()
        {
            expect(SetGradientValues([], false, 0, 0, NaN, 0)).toBe(false);
            expect(SetGradientValues([], false, 0, 0, Infinity, 0)).toBe(false);
        });
    });

    describe('a radial gradient', function ()
    {
        it('should write the first seven values, and leave the eighth', function ()
        {
            var out = [ 9, 9, 9, 9, 9, 9, 9, 42 ];

            expect(SetGradientValues(out, true, 100, 100, 10, 60)).toBe(true);
            expect(out).toEqual([ 0.02, 0, 0, 0.02, -2, -2, 0.2, 42 ]);
        });

        it('should be 0 on the inner circle and 1 on the outer one', function ()
        {
            var out = [];

            SetGradientValues(out, true, 100, 200, 20, 120);

            expect(along(out, 120, 200)).toBeCloseTo(0, 10);
            expect(along(out, 100, 80)).toBeCloseTo(1, 10);
            expect(along(out, 100, 270)).toBeCloseTo(0.5, 10);
        });

        it('should take the offset from the positions', function ()
        {
            var out = [];

            SetGradientValues(out, true, 50, 50, 0, 50, 50, 50);

            expect(along(out, 0, 0)).toBeCloseTo(0, 10);
            expect(along(out, 50, 0)).toBeCloseTo(1, 10);
            expect(along(out, 0, -25)).toBeCloseTo(0.5, 10);
        });

        it('should say that a gradient whose radii are the same is not drawn', function ()
        {
            expect(SetGradientValues([], true, 50, 50, 30, 30)).toBe(false);
        });

        it('should say that a gradient whose outer radius is the smaller is not drawn', function ()
        {
            expect(SetGradientValues([], true, 50, 50, 30, 10)).toBe(false);
        });
    });
});

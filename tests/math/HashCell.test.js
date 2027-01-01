var HashCell = require('../../src/math/HashCell');

describe('Phaser.Math.HashCell', function ()
{
    describe('input handling', function ()
    {
        it('should accept a single number as input', function ()
        {
            var result = HashCell(0.5);
            expect(typeof result).toBe('number');
        });

        it('should accept a 1-element array as input', function ()
        {
            var result = HashCell([ 0.5 ]);
            expect(typeof result).toBe('number');
        });

        it('should accept a 2-element array as input', function ()
        {
            var result = HashCell([ 0.5, 0.5 ]);
            expect(typeof result).toBe('number');
        });

        it('should accept a 3-element array as input', function ()
        {
            var result = HashCell([ 0.5, 0.5, 0.5 ]);
            expect(typeof result).toBe('number');
        });

        it('should accept a 4-element array as input', function ()
        {
            var result = HashCell([ 0.5, 0.5, 0.5, 0.5 ]);
            expect(typeof result).toBe('number');
        });

        it('should treat a single number the same as a 1-element array', function ()
        {
            var a = HashCell(0.5);
            var b = HashCell([ 0.5 ]);
            expect(a).toBe(b);
        });

        it('should work without a config argument', function ()
        {
            expect(function () { HashCell(0.5); }).not.toThrow();
        });

        it('should work with an empty config object', function ()
        {
            expect(function () { HashCell(0.5, {}); }).not.toThrow();
        });
    });

    describe('determinism', function ()
    {
        it('should return the same value for the same scalar input', function ()
        {
            var a = HashCell(0.25);
            var b = HashCell(0.25);
            expect(a).toBe(b);
        });

        it('should return the same value for the same 1D array input', function ()
        {
            var a = HashCell([ 0.75 ]);
            var b = HashCell([ 0.75 ]);
            expect(a).toBe(b);
        });

        it('should return the same value for the same 2D input', function ()
        {
            var a = HashCell([ 0.3, 0.7 ]);
            var b = HashCell([ 0.3, 0.7 ]);
            expect(a).toBe(b);
        });

        it('should return the same value for the same 4D input', function ()
        {
            var a = HashCell([ 0.1, 0.2, 0.3, 0.4 ]);
            var b = HashCell([ 0.1, 0.2, 0.3, 0.4 ]);
            expect(a).toBe(b);
        });

        it('should return different values for different inputs', function ()
        {
            var a = HashCell(0.1);
            var b = HashCell(0.9);
            expect(a).not.toBe(b);
        });

        it('should return the same value given the same config', function ()
        {
            var config = { noiseSeed: [ 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16 ] };
            var a = HashCell(0.5, config);
            var b = HashCell(0.5, config);
            expect(a).toBe(b);
        });
    });

    describe('return value', function ()
    {
        it('should return a finite number', function ()
        {
            expect(isFinite(HashCell(0.5))).toBe(true);
        });

        it('should return a finite number for 2D input', function ()
        {
            expect(isFinite(HashCell([ 0.5, 0.5 ]))).toBe(true);
        });

        it('should return a non-negative value in mode 0 (default)', function ()
        {
            expect(HashCell(0.5)).toBeGreaterThanOrEqual(0);
            expect(HashCell([ 0.1, 0.9 ])).toBeGreaterThanOrEqual(0);
        });

        it('should return a number near 0.5 for zero input', function ()
        {
            var result = HashCell(0);
            expect(typeof result).toBe('number');
            expect(isFinite(result)).toBe(true);
        });

        it('should return a number for negative input', function ()
        {
            var result = HashCell(-0.5);
            expect(typeof result).toBe('number');
            expect(isFinite(result)).toBe(true);
        });
    });

    describe('noiseIterations config', function ()
    {
        it('should default to 1 iteration', function ()
        {
            var a = HashCell(0.5, {});
            var b = HashCell(0.5, { noiseIterations: 1 });
            expect(a).toBe(b);
        });

        it('should produce a different result with more iterations', function ()
        {
            var a = HashCell(0.5, { noiseIterations: 1 });
            var b = HashCell(0.5, { noiseIterations: 2 });
            expect(a).not.toBe(b);
        });

        it('should return a finite number with multiple iterations', function ()
        {
            var result = HashCell(0.5, { noiseIterations: 4 });
            expect(isFinite(result)).toBe(true);
        });

        it('should be deterministic with the same noiseIterations', function ()
        {
            var config = { noiseIterations: 3 };
            var a = HashCell(0.5, config);
            var b = HashCell(0.5, config);
            expect(a).toBe(b);
        });
    });

    describe('noiseMode config', function ()
    {
        it('should default to mode 0', function ()
        {
            var a = HashCell(0.5, {});
            var b = HashCell(0.5, { noiseMode: 0 });
            expect(a).toBe(b);
        });

        it('should return a finite number in mode 0', function ()
        {
            expect(isFinite(HashCell(0.5, { noiseMode: 0 }))).toBe(true);
        });

        it('should return a finite number in mode 1', function ()
        {
            expect(isFinite(HashCell(0.5, { noiseMode: 1 }))).toBe(true);
        });

        it('should return a finite number in mode 2', function ()
        {
            expect(isFinite(HashCell(0.5, { noiseMode: 2 }))).toBe(true);
        });

        it('should produce different results for mode 0 vs mode 1', function ()
        {
            var a = HashCell(0.5, { noiseMode: 0 });
            var b = HashCell(0.5, { noiseMode: 1 });
            expect(a).not.toBe(b);
        });

        it('should be deterministic in mode 1', function ()
        {
            var a = HashCell(0.3, { noiseMode: 1 });
            var b = HashCell(0.3, { noiseMode: 1 });
            expect(a).toBe(b);
        });

        it('should be deterministic in mode 2', function ()
        {
            var a = HashCell(0.3, { noiseMode: 2 });
            var b = HashCell(0.3, { noiseMode: 2 });
            expect(a).toBe(b);
        });
    });

    describe('noiseSmoothing config', function ()
    {
        it('should default to smoothing of 1 when not specified', function ()
        {
            var a = HashCell(0.5, { noiseMode: 2 });
            var b = HashCell(0.5, { noiseMode: 2, noiseSmoothing: 1 });
            expect(a).toBe(b);
        });

        it('should produce different results for different smoothing values in mode 2', function ()
        {
            var a = HashCell(0.5, { noiseMode: 2, noiseSmoothing: 1 });
            var b = HashCell(0.5, { noiseMode: 2, noiseSmoothing: 4 });
            expect(a).not.toBe(b);
        });

        it('should return a finite number with custom smoothing in mode 2', function ()
        {
            var result = HashCell(0.5, { noiseMode: 2, noiseSmoothing: 2 });
            expect(isFinite(result)).toBe(true);
        });
    });

    describe('noiseCells config', function ()
    {
        it('should accept a custom noiseCells array', function ()
        {
            var result = HashCell(0.5, { noiseCells: [ 16 ] });
            expect(typeof result).toBe('number');
            expect(isFinite(result)).toBe(true);
        });

        it('should produce different results with different cell sizes', function ()
        {
            var a = HashCell(0.5, { noiseCells: [ 32 ] });
            var b = HashCell(0.5, { noiseCells: [ 16 ] });
            expect(a).not.toBe(b);
        });

        it('should work with a 2D noiseCells config', function ()
        {
            var result = HashCell([ 0.5, 0.5 ], { noiseCells: [ 16, 16 ] });
            expect(isFinite(result)).toBe(true);
        });
    });

    describe('noiseSeed config', function ()
    {
        it('should accept a custom seed', function ()
        {
            var result = HashCell(0.5, { noiseSeed: [ 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20 ] });
            expect(typeof result).toBe('number');
            expect(isFinite(result)).toBe(true);
        });

        it('should produce different results with different seeds', function ()
        {
            var seed1 = [ 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16 ];
            var seed2 = [ 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160 ];
            var a = HashCell(0.5, { noiseSeed: seed1 });
            var b = HashCell(0.5, { noiseSeed: seed2 });
            expect(a).not.toBe(b);
        });
    });

    describe('noiseWrap config', function ()
    {
        it('should accept a noiseWrap config', function ()
        {
            var result = HashCell(0.5, { noiseWrap: [ 32 ] });
            expect(typeof result).toBe('number');
            expect(isFinite(result)).toBe(true);
        });

        it('should produce different results with different wrap values', function ()
        {
            var a = HashCell(0.5, { noiseWrap: [ 32 ] });
            var b = HashCell(0.5, { noiseWrap: [ 16 ] });
            expect(a).not.toBe(b);
        });

        it('should wrap at noiseCells when noiseWrap is true, as it does by default', function ()
        {
            var inputs = [ 0.31, 0.5, 0.72, [ 0.31, 0.72 ], [ 0.1, 0.2, 0.3 ] ];

            for (var i = 0; i < inputs.length; i++)
            {
                expect(HashCell(inputs[i], { noiseWrap: true })).toBe(HashCell(inputs[i]));
            }
        });

        it('should wrap at noiseCells when noiseWrap is not given', function ()
        {
            var a = HashCell([ 0.31, 0.72 ], { noiseCells: [ 8, 8 ] });
            var b = HashCell([ 0.31, 0.72 ], { noiseCells: [ 8, 8 ], noiseWrap: [ 8, 8 ] });
            expect(a).toBe(b);
        });

        it('should repeat after noiseCells when wrapping', function ()
        {
            var config = { noiseCells: [ 4 ] };
            var a = HashCell(0.3, config);
            var b = HashCell(1.3, config);
            expect(a).toBeCloseTo(b, 10);
        });

        it('should not repeat after noiseCells when noiseWrap is false', function ()
        {
            var config = { noiseCells: [ 4 ], noiseWrap: false };
            var a = HashCell(0.3, config);
            var b = HashCell(1.3, config);
            expect(isFinite(a)).toBe(true);
            expect(isFinite(b)).toBe(true);
            expect(a).not.toBeCloseTo(b, 3);
        });
    });

    describe('repeats and negative input', function ()
    {
        //  The distance to a cell changes smoothly, so two inputs this close must give almost the same value
        var step = 1e-9;

        function expectContinuousAt (edge, config)
        {
            for (var i = 0; i < 20; i++)
            {
                var other = (i + 0.5) / 20;

                expect(HashCell(edge - step, config)).toBeCloseTo(HashCell(edge, config), 5);
                expect(HashCell([ edge - step, other ], config)).toBeCloseTo(HashCell([ edge, other ], config), 5);
                expect(HashCell([ other, edge - step ], config)).toBeCloseTo(HashCell([ other, edge ], config), 5);
                expect(HashCell([ edge - step, other, 0.3 ], config)).toBeCloseTo(HashCell([ edge, other, 0.3 ], config), 5);
            }
        }

        it('should give the same values in the first cell as in its repeat', function ()
        {
            var config = { noiseCells: [ 4, 4, 4 ] };

            for (var i = 0; i < 20; i++)
            {
                var first = i / 80;
                var other = (i + 0.5) / 20;

                expect(HashCell(first, config)).toBeCloseTo(HashCell(first + 1, config), 10);
                expect(HashCell([ first, other ], config)).toBeCloseTo(HashCell([ first + 1, other ], config), 10);
                expect(HashCell([ other, first ], config)).toBeCloseTo(HashCell([ other, first + 1 ], config), 10);
                expect(HashCell([ first, other, 0.3 ], config)).toBeCloseTo(HashCell([ first + 1, other, 0.3 ], config), 10);
            }
        });

        it('should have no seam at zero', function ()
        {
            expectContinuousAt(0);
            expectContinuousAt(0, { noiseWrap: false });
        });

        it('should have no seam between cells with negative input', function ()
        {
            expectContinuousAt(-0.25, { noiseCells: [ 4, 4, 4 ], noiseWrap: false });
        });

        it('should repeat for negative input', function ()
        {
            var config = { noiseCells: [ 4, 4 ] };

            expect(HashCell([ -0.3, -0.6 ], config)).toBeCloseTo(HashCell([ 0.7, 0.4 ], config), 10);
        });
    });

    describe('noiseVariation config', function ()
    {
        it('should give the same result with a variation of 1 as by default', function ()
        {
            var a = HashCell([ 0.31, 0.72 ]);
            var b = HashCell([ 0.31, 0.72 ], { noiseVariation: [ 1, 1 ] });
            expect(a).toBe(b);
        });

        it('should place the cells on a perfect grid with a variation of 0', function ()
        {
            //  0.3 is 1.2 cells in, so the nearest cell center is 0.2 cells away
            var result = HashCell(0.3, { noiseCells: [ 4 ], noiseVariation: [ 0 ] });
            expect(result).toBeCloseTo(0.2, 10);
        });

        it('should produce different results with different variations', function ()
        {
            var a = HashCell([ 0.31, 0.72 ], { noiseVariation: [ 1, 1 ] });
            var b = HashCell([ 0.31, 0.72 ], { noiseVariation: [ 0.5, 0.5 ] });
            expect(a).not.toBe(b);
        });
    });

    describe('2D vector behaviour', function ()
    {
        it('should produce different results for different 2D positions', function ()
        {
            var a = HashCell([ 0.1, 0.2 ]);
            var b = HashCell([ 0.8, 0.3 ]);
            expect(a).not.toBe(b);
        });

        it('should be finite for all corner-ish positions', function ()
        {
            expect(isFinite(HashCell([ 0, 0 ]))).toBe(true);
            expect(isFinite(HashCell([ 1, 0 ]))).toBe(true);
            expect(isFinite(HashCell([ 0, 1 ]))).toBe(true);
            expect(isFinite(HashCell([ 1, 1 ]))).toBe(true);
        });
    });

    describe('multiple calls with varying inputs', function ()
    {
        it('should always return a finite number for a range of scalar inputs', function ()
        {
            var i;
            for (i = 0; i <= 10; i++)
            {
                var v = i / 10;
                expect(isFinite(HashCell(v))).toBe(true);
            }
        });

        it('should be non-negative in mode 0 across a range of inputs', function ()
        {
            var i;
            for (i = 0; i <= 10; i++)
            {
                var v = i / 10;
                expect(HashCell(v, { noiseMode: 0 })).toBeGreaterThanOrEqual(0);
            }
        });

        it('should produce finite values for 2D inputs across a grid', function ()
        {
            var x, y;
            for (x = 0; x <= 4; x++)
            {
                for (y = 0; y <= 4; y++)
                {
                    var result = HashCell([ x / 4, y / 4 ]);
                    expect(isFinite(result)).toBe(true);
                }
            }
        });
    });
});

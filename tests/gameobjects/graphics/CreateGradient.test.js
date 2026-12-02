var CreateGradient = require('../../../src/gameobjects/graphics/CreateGradient');

describe('CreateGradient', function ()
{
    it('should make a linear gradient from the two ends of its line', function ()
    {
        var gradient = CreateGradient(false, 10, 20, 30, 40, [ 0xff0000, 0x0000ff ]);

        expect(gradient.radial).toBe(false);
        expect(gradient.x0).toBe(10);
        expect(gradient.y0).toBe(20);
        expect(gradient.x1).toBe(30);
        expect(gradient.y1).toBe(40);
        expect(gradient.r0).toBe(0);
        expect(gradient.r1).toBe(0);
    });

    it('should make a radial gradient from two circles with one center', function ()
    {
        var gradient = CreateGradient(true, 10, 20, 5, 50, [ 0xff0000, 0x0000ff ]);

        expect(gradient.radial).toBe(true);
        expect(gradient.x0).toBe(10);
        expect(gradient.y0).toBe(20);
        expect(gradient.x1).toBe(10);
        expect(gradient.y1).toBe(20);
        expect(gradient.r0).toBe(5);
        expect(gradient.r1).toBe(50);
    });

    it('should work the stops out once, as GetGradientStops does', function ()
    {
        var gradient = CreateGradient(false, 0, 0, 100, 0, [ 0xff0000, { color: 0x00ff00, alpha: 0.5 }, 0x0000ff ]);

        expect(gradient.stops.offsets).toEqual([ 0, 0.5, 1 ]);
        expect(gradient.stops.colors).toEqual([ 0xff0000, 0x00ff00, 0x0000ff ]);
        expect(gradient.stops.alphas).toEqual([ 1, 0.5, 1 ]);
        expect(typeof gradient.stops.key).toBe('string');
    });

    it('should swap the radii and turn the colors round when the inner radius is the larger', function ()
    {
        var gradient = CreateGradient(true, 0, 0, 80, 20, [ 0xff0000, { color: 0x00ff00, offset: 0.25 }, 0x0000ff ]);

        expect(gradient.r0).toBe(20);
        expect(gradient.r1).toBe(80);
        expect(gradient.stops.colors).toEqual([ 0x0000ff, 0x00ff00, 0xff0000 ]);
        expect(gradient.stops.offsets).toEqual([ 0, 0.75, 1 ]);
    });

    it('should not turn the colors of a linear gradient round', function ()
    {
        var gradient = CreateGradient(false, 100, 0, 0, 0, [ 0xff0000, 0x0000ff ]);

        expect(gradient.x0).toBe(100);
        expect(gradient.x1).toBe(0);
        expect(gradient.stops.colors).toEqual([ 0xff0000, 0x0000ff ]);
    });

    it('should not let a radius be negative', function ()
    {
        var gradient = CreateGradient(true, 0, 0, -10, 20, [ 1, 2 ]);

        expect(gradient.r0).toBe(0);
        expect(gradient.r1).toBe(20);

        gradient = CreateGradient(true, 0, 0, -10, -20, [ 1, 2 ]);

        expect(gradient.r0).toBe(0);
        expect(gradient.r1).toBe(0);
    });

    it('should make a new object each time', function ()
    {
        var stops = [ 1, 2 ];

        expect(CreateGradient(false, 0, 0, 1, 1, stops)).not.toBe(CreateGradient(false, 0, 0, 1, 1, stops));
    });
});

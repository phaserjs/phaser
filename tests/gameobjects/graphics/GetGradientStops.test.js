var GetGradientStops = require('../../../src/gameobjects/graphics/GetGradientStops');

describe('GetGradientStops', function ()
{
    it('should space colors evenly', function ()
    {
        var stops = GetGradientStops([ 0xff0000, 0x00ff00, 0x0000ff ]);

        expect(stops.offsets).toEqual([ 0, 0.5, 1 ]);
        expect(stops.colors).toEqual([ 0xff0000, 0x00ff00, 0x0000ff ]);
        expect(stops.alphas).toEqual([ 1, 1, 1 ]);
    });

    it('should put two colors at the ends', function ()
    {
        expect(GetGradientStops([ 1, 2 ]).offsets).toEqual([ 0, 1 ]);
    });

    it('should space five colors a quarter apart', function ()
    {
        expect(GetGradientStops([ 1, 2, 3, 4, 5 ]).offsets).toEqual([ 0, 0.25, 0.5, 0.75, 1 ]);
    });

    it('should read the color, alpha and offset of an object', function ()
    {
        var stops = GetGradientStops([ { color: 0x112233, alpha: 0.5, offset: 0.1 }, { color: 0x445566, alpha: 0.25, offset: 0.9 } ]);

        expect(stops.offsets).toEqual([ 0.1, 0.9 ]);
        expect(stops.colors).toEqual([ 0x112233, 0x445566 ]);
        expect(stops.alphas).toEqual([ 0.5, 0.25 ]);
    });

    it('should default an object to white, with an alpha of 1', function ()
    {
        var stops = GetGradientStops([ {}, { alpha: 0 } ]);

        expect(stops.colors).toEqual([ 0xffffff, 0xffffff ]);
        expect(stops.alphas).toEqual([ 1, 0 ]);
        expect(stops.offsets).toEqual([ 0, 1 ]);
    });

    it('should mix colors and objects', function ()
    {
        var stops = GetGradientStops([ 0xff0000, { color: 0x00ff00, offset: 0.2 }, 0x0000ff ]);

        expect(stops.offsets).toEqual([ 0, 0.2, 1 ]);
        expect(stops.colors).toEqual([ 0xff0000, 0x00ff00, 0x0000ff ]);
    });

    it('should space the stops without an offset between the ones which have one', function ()
    {
        var stops = GetGradientStops([ 1, 2, 3, { color: 4, offset: 0.6 }, 5, 6 ]);

        expect(stops.offsets[0]).toBe(0);
        expect(stops.offsets[1]).toBeCloseTo(0.2);
        expect(stops.offsets[2]).toBeCloseTo(0.4);
        expect(stops.offsets[3]).toBe(0.6);
        expect(stops.offsets[4]).toBeCloseTo(0.8);
        expect(stops.offsets[5]).toBe(1);
    });

    it('should let the first and last stops be away from the ends', function ()
    {
        var stops = GetGradientStops([ { color: 1, offset: 0.25 }, 2, { color: 3, offset: 0.75 } ]);

        expect(stops.offsets).toEqual([ 0.25, 0.5, 0.75 ]);
    });

    it('should keep two stops in the same place, for a hard edge', function ()
    {
        var stops = GetGradientStops([ 1, { color: 2, offset: 0.5 }, { color: 3, offset: 0.5 }, 4 ]);

        expect(stops.offsets).toEqual([ 0, 0.5, 0.5, 1 ]);
    });

    it('should raise an offset which is lower than the one before it', function ()
    {
        var stops = GetGradientStops([ { color: 1, offset: 0.8 }, { color: 2, offset: 0.2 }, { color: 3, offset: 0.5 }, 4 ]);

        expect(stops.offsets).toEqual([ 0.8, 0.8, 0.8, 1 ]);
        expect(stops.colors).toEqual([ 1, 2, 3, 4 ]);
    });

    it('should keep offsets between 0 and 1', function ()
    {
        var stops = GetGradientStops([ { color: 1, offset: -3 }, { color: 2, offset: 7 } ]);

        expect(stops.offsets).toEqual([ 0, 1 ]);
    });

    it('should keep alphas between 0 and 1', function ()
    {
        var stops = GetGradientStops([ { alpha: -1 }, { alpha: 4 } ]);

        expect(stops.alphas).toEqual([ 0, 1 ]);
    });

    it('should drop anything above the red of a color', function ()
    {
        expect(GetGradientStops([ 0xff123456 ]).colors).toEqual([ 0x123456 ]);
    });

    it('should make a gradient of one color from one stop', function ()
    {
        var stops = GetGradientStops([ 0x00ff00 ]);

        expect(stops.offsets).toEqual([ 0 ]);
        expect(stops.colors).toEqual([ 0x00ff00 ]);
    });

    it('should take a single color which is not in a list', function ()
    {
        expect(GetGradientStops(0x00ff00).colors).toEqual([ 0x00ff00 ]);
    });

    it('should be white when it is given nothing', function ()
    {
        var none = GetGradientStops();
        var empty = GetGradientStops([]);

        expect(none.colors).toEqual([ 0xffffff ]);
        expect(none.alphas).toEqual([ 1 ]);
        expect(none.offsets).toEqual([ 0 ]);
        expect(empty.key).toBe(none.key);
    });

    it('should treat a stop which is not a color or an object as white', function ()
    {
        var stops = GetGradientStops([ null, 'red', undefined ]);

        expect(stops.colors).toEqual([ 0xffffff, 0xffffff, 0xffffff ]);
        expect(stops.offsets).toEqual([ 0, 0.5, 1 ]);
    });

    it('should turn the gradient round when asked to', function ()
    {
        var stops = GetGradientStops([ { color: 1, alpha: 0.1 }, { color: 2, alpha: 0.2, offset: 0.25 }, { color: 3, alpha: 0.3 } ], true);

        expect(stops.offsets).toEqual([ 0, 0.75, 1 ]);
        expect(stops.colors).toEqual([ 3, 2, 1 ]);
        expect(stops.alphas).toEqual([ 0.3, 0.2, 0.1 ]);
    });

    it('should give the same key to the same gradient', function ()
    {
        var a = GetGradientStops([ 0xff0000, { color: 0x00ff00, alpha: 0.5 } ]);
        var b = GetGradientStops([ { color: 0xff0000, offset: 0 }, { color: 0x00ff00, alpha: 0.5, offset: 1 } ]);

        expect(a.key).toBe(b.key);
    });

    it('should give a different key when a color, an alpha or an offset differs', function ()
    {
        var key = GetGradientStops([ 0xff0000, 0x00ff00, 0x0000ff ]).key;

        expect(GetGradientStops([ 0xff0001, 0x00ff00, 0x0000ff ]).key).not.toBe(key);
        expect(GetGradientStops([ 0xff0000, { color: 0x00ff00, alpha: 0.9 }, 0x0000ff ]).key).not.toBe(key);
        expect(GetGradientStops([ 0xff0000, { color: 0x00ff00, offset: 0.4 }, 0x0000ff ]).key).not.toBe(key);
        expect(GetGradientStops([ 0xff0000, 0x00ff00 ]).key).not.toBe(key);
    });

    it('should not change the list it was given', function ()
    {
        var given = [ 0xff0000, { color: 0x00ff00 } ];

        GetGradientStops(given, true);

        expect(given).toEqual([ 0xff0000, { color: 0x00ff00 } ]);
    });
});

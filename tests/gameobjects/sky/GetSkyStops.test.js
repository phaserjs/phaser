var GetSkyStops = require('../../../src/gameobjects/sky/GetSkyStops');
var SkyPresets = require('../../../src/gameobjects/sky/SkyPresets');

describe('Phaser.GameObjects.GetSkyStops', function ()
{
    it('should read two colors as the top and the bottom', function ()
    {
        var stops = GetSkyStops([ 0xff0000, 0x0000ff ]);

        expect(stops.length).toBe(2);
        expect(stops[0]).toEqual({ position: 0, r: 255, g: 0, b: 0, a: 1 });
        expect(stops[1]).toEqual({ position: 1, r: 0, g: 0, b: 255, a: 1 });
    });

    it('should space colors without a percent evenly', function ()
    {
        var stops = GetSkyStops([ 0x000000, 0x111111, 0x222222, 0x333333, 0x444444 ]);

        expect(stops.map(function (stop) { return stop.position; })).toEqual([ 0, 0.25, 0.5, 0.75, 1 ]);
    });

    it('should read hex strings and rgb strings', function ()
    {
        var stops = GetSkyStops([ '#ff8000', '#08f', 'rgb(1, 2, 3)' ]);

        expect(stops[0].r).toBe(255);
        expect(stops[0].g).toBe(128);
        expect(stops[0].b).toBe(0);
        expect(stops[1].r).toBe(0);
        expect(stops[1].g).toBe(136);
        expect(stops[1].b).toBe(255);
        expect(stops[2].r).toBe(1);
        expect(stops[2].g).toBe(2);
        expect(stops[2].b).toBe(3);
    });

    it('should read a percent from an array', function ()
    {
        var stops = GetSkyStops([ [ 0xff0000, 0 ], [ 0x00ff00, 70 ], [ 0x0000ff, 100 ] ]);

        expect(stops[0].position).toBe(0);
        expect(stops[1].position).toBeCloseTo(0.7);
        expect(stops[1].g).toBe(255);
        expect(stops[2].position).toBe(1);
    });

    it('should read an alpha from an array', function ()
    {
        var stops = GetSkyStops([ [ 0xff0000, 0, 0.5 ], [ 0x0000ff, 100, 0 ] ]);

        expect(stops[0].a).toBe(0.5);
        expect(stops[1].a).toBe(0);
    });

    it('should read a stop object', function ()
    {
        var stops = GetSkyStops([ { color: '#ff0000', percent: 10, alpha: 0.25 }, { color: 0x00ff00 } ]);

        expect(stops[0]).toEqual({ position: 0.1, r: 255, g: 0, b: 0, a: 0.25 });
        expect(stops[1]).toEqual({ position: 1, r: 0, g: 255, b: 0, a: 1 });
    });

    it('should read a color object as a color', function ()
    {
        var stops = GetSkyStops([ { r: 10, g: 20, b: 30 }, 0xffffff ]);

        expect(stops[0].r).toBe(10);
        expect(stops[0].g).toBe(20);
        expect(stops[0].b).toBe(30);
    });

    it('should space colors without a percent between those with one', function ()
    {
        var stops = GetSkyStops([ 0x000000, [ 0x111111, 20 ], 0x222222, 0x333333, [ 0x444444, 80 ], 0x555555 ]);

        expect(stops[0].position).toBe(0);
        expect(stops[1].position).toBeCloseTo(0.2);
        expect(stops[2].position).toBeCloseTo(0.4);
        expect(stops[3].position).toBeCloseTo(0.6);
        expect(stops[4].position).toBeCloseTo(0.8);
        expect(stops[5].position).toBe(1);
    });

    it('should sort the stops by their percent', function ()
    {
        var stops = GetSkyStops([ [ 0x0000ff, 100 ], [ 0xff0000, 0 ], [ 0x00ff00, 50 ] ]);

        expect(stops[0].r).toBe(255);
        expect(stops[1].g).toBe(255);
        expect(stops[2].b).toBe(255);
    });

    it('should keep the order of two stops at the same percent', function ()
    {
        var stops = GetSkyStops([ [ 0xff0000, 0 ], [ 0x00ff00, 50 ], [ 0x0000ff, 50 ], [ 0xffffff, 100 ] ]);

        expect(stops[1].g).toBe(255);
        expect(stops[2].b).toBe(255);
        expect(stops[1].position).toBe(stops[2].position);
    });

    it('should read the name of a preset', function ()
    {
        var stops = GetSkyStops('sunset');

        expect(stops.length).toBe(SkyPresets.sunset.length);
        expect(stops[0].position).toBe(0);
        expect(stops[stops.length - 1].position).toBe(1);
    });

    it('should use the day preset when given no colors', function ()
    {
        expect(GetSkyStops()).toEqual(GetSkyStops('day'));
        expect(GetSkyStops(null)).toEqual(GetSkyStops('day'));
    });

    it('should read a single color', function ()
    {
        var number = GetSkyStops(0x102030);
        var string = GetSkyStops('#102030');

        expect(number).toEqual([ { position: 0, r: 16, g: 32, b: 48, a: 1 } ]);
        expect(string).toEqual(number);
    });

    it('should return no stops for an empty array', function ()
    {
        expect(GetSkyStops([])).toEqual([]);
    });

    it('should have presets which all read as colors', function ()
    {
        var names = Object.keys(SkyPresets);

        expect(names).toEqual([ 'day', 'dawn', 'sunset', 'dusk', 'night', 'rainbow' ]);

        names.forEach(function (name)
        {
            expect(GetSkyStops(name).length).toBeGreaterThan(1);
        });
    });

    it('should have a rainbow preset which ends where it starts', function ()
    {
        var stops = GetSkyStops('rainbow');
        var first = stops[0];
        var last = stops[stops.length - 1];

        expect([ last.r, last.g, last.b ]).toEqual([ first.r, first.g, first.b ]);
    });
});

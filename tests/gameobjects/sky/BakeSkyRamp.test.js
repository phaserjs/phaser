var BakeSkyRamp = require('../../../src/gameobjects/sky/BakeSkyRamp');
var GetSkyStops = require('../../../src/gameobjects/sky/GetSkyStops');

describe('Phaser.GameObjects.BakeSkyRamp', function ()
{
    function pixel (data, index)
    {
        return [ data[index * 4], data[index * 4 + 1], data[index * 4 + 2], data[index * 4 + 3] ];
    }

    it('should create 256 pixels when given no data', function ()
    {
        var data = BakeSkyRamp(GetSkyStops([ 0x000000, 0xffffff ]));

        expect(data).toBeInstanceOf(Uint8Array);
        expect(data.length).toBe(1024);
    });

    it('should write to the data it is given and return it', function ()
    {
        var data = new Uint8Array(16);

        expect(BakeSkyRamp(GetSkyStops([ 0x000000, 0xffffff ]), data)).toBe(data);
    });

    it('should put the first color in the first pixel and the last color in the last', function ()
    {
        var data = BakeSkyRamp(GetSkyStops([ 0x1b1446, 0x6a2c70, 0xffd166 ]));

        expect(pixel(data, 0)).toEqual([ 0x1b, 0x14, 0x46, 255 ]);
        expect(pixel(data, 255)).toEqual([ 0xff, 0xd1, 0x66, 255 ]);
    });

    it('should blend evenly between two colors', function ()
    {
        var data = BakeSkyRamp(GetSkyStops([ 0x000000, 0xffffff ]));

        for (var i = 0; i < 256; i++)
        {
            expect(pixel(data, i)).toEqual([ i, i, i, 255 ]);
        }
    });

    it('should reach a middle color at its percent', function ()
    {
        //  With 5 pixels, they are at 0, 25, 50, 75 and 100 percent
        var data = BakeSkyRamp(GetSkyStops([ [ 0x000000, 0 ], [ 0xff0000, 25 ], [ 0x0000ff, 100 ] ]), new Uint8Array(20));

        expect(pixel(data, 0)).toEqual([ 0, 0, 0, 255 ]);
        expect(pixel(data, 1)).toEqual([ 255, 0, 0, 255 ]);
        expect(pixel(data, 2)).toEqual([ 170, 0, 85, 255 ]);
        expect(pixel(data, 3)).toEqual([ 85, 0, 170, 255 ]);
        expect(pixel(data, 4)).toEqual([ 0, 0, 255, 255 ]);
    });

    it('should hold the first color before the first stop and the last color after the last', function ()
    {
        var data = BakeSkyRamp(GetSkyStops([ [ 0xff0000, 50 ], [ 0x0000ff, 75 ] ]), new Uint8Array(20));

        expect(pixel(data, 0)).toEqual([ 255, 0, 0, 255 ]);
        expect(pixel(data, 1)).toEqual([ 255, 0, 0, 255 ]);
        expect(pixel(data, 2)).toEqual([ 255, 0, 0, 255 ]);
        expect(pixel(data, 3)).toEqual([ 0, 0, 255, 255 ]);
        expect(pixel(data, 4)).toEqual([ 0, 0, 255, 255 ]);
    });

    it('should make a hard edge from two stops at the same percent', function ()
    {
        var data = BakeSkyRamp(GetSkyStops([ [ 0xff0000, 0 ], [ 0xff0000, 50 ], [ 0x0000ff, 50 ], [ 0x0000ff, 100 ] ]), new Uint8Array(16));

        //  The pixels are at 0, 33, 67 and 100 percent
        expect(pixel(data, 0)).toEqual([ 255, 0, 0, 255 ]);
        expect(pixel(data, 1)).toEqual([ 255, 0, 0, 255 ]);
        expect(pixel(data, 2)).toEqual([ 0, 0, 255, 255 ]);
        expect(pixel(data, 3)).toEqual([ 0, 0, 255, 255 ]);
    });

    it('should fill every pixel with a single color', function ()
    {
        var data = BakeSkyRamp(GetSkyStops(0x102030), new Uint8Array(12));

        expect(pixel(data, 0)).toEqual([ 16, 32, 48, 255 ]);
        expect(pixel(data, 1)).toEqual([ 16, 32, 48, 255 ]);
        expect(pixel(data, 2)).toEqual([ 16, 32, 48, 255 ]);
    });

    it('should multiply the colors by their alpha', function ()
    {
        var data = BakeSkyRamp(GetSkyStops([ [ 0xffffff, 0, 1 ], [ 0xffffff, 100, 0 ] ]), new Uint8Array(12));

        expect(pixel(data, 0)).toEqual([ 255, 255, 255, 255 ]);
        expect(pixel(data, 1)).toEqual([ 128, 128, 128, 128 ]);
        expect(pixel(data, 2)).toEqual([ 0, 0, 0, 0 ]);
    });

    it('should bake clear pixels when there are no stops', function ()
    {
        var data = new Uint8Array(8).fill(99);

        BakeSkyRamp([], data);

        expect(Array.from(data)).toEqual([ 0, 0, 0, 0, 0, 0, 0, 0 ]);
    });

    it('should bake a single pixel as the first color', function ()
    {
        var data = BakeSkyRamp(GetSkyStops([ 0xff0000, 0x0000ff ]), new Uint8Array(4));

        expect(pixel(data, 0)).toEqual([ 255, 0, 0, 255 ]);
    });
});

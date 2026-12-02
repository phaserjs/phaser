var GetCanvasGradient = require('../../../src/gameobjects/graphics/GetCanvasGradient');
var GetGradientStops = require('../../../src/gameobjects/graphics/GetGradientStops');

describe('GetCanvasGradient', function ()
{
    var ctx;

    function makeGradient (type, args)
    {
        var gradient = { type: type, args: args, stops: [] };

        gradient.addColorStop = function (offset, color)
        {
            gradient.stops.push([ offset, color ]);
        };

        return gradient;
    }

    beforeEach(function ()
    {
        ctx = {
            createLinearGradient: function () { return makeGradient('linear', Array.prototype.slice.call(arguments)); },
            createRadialGradient: function () { return makeGradient('radial', Array.prototype.slice.call(arguments)); }
        };
    });

    it('should make a linear gradient along the line', function ()
    {
        var gradient = GetCanvasGradient(ctx, false, 10, 20, 30, 40, GetGradientStops([ 1, 2 ]));

        expect(gradient.type).toBe('linear');
        expect(gradient.args).toEqual([ 10, 20, 30, 40 ]);
    });

    it('should make a radial gradient between two circles with one center', function ()
    {
        var gradient = GetCanvasGradient(ctx, true, 10, 20, 5, 50, GetGradientStops([ 1, 2 ]));

        expect(gradient.type).toBe('radial');
        expect(gradient.args).toEqual([ 10, 20, 5, 10, 20, 50 ]);
    });

    it('should add every stop, with its color and its alpha', function ()
    {
        var stops = GetGradientStops([ 0xff0000, { color: 0x00ff80, alpha: 0.5, offset: 0.25 }, { color: 0x0000ff, alpha: 0 } ]);
        var gradient = GetCanvasGradient(ctx, false, 0, 0, 100, 0, stops);

        expect(gradient.stops).toEqual([
            [ 0, 'rgba(255,0,0,1)' ],
            [ 0.25, 'rgba(0,255,128,0.5)' ],
            [ 1, 'rgba(0,0,255,0)' ]
        ]);
    });

    it('should make a new gradient each time', function ()
    {
        var stops = GetGradientStops([ 1, 2 ]);

        expect(GetCanvasGradient(ctx, false, 0, 0, 1, 1, stops)).not.toBe(GetCanvasGradient(ctx, false, 0, 0, 1, 1, stops));
    });
});

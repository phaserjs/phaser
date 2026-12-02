var FillStyleCanvas = require('../../../src/gameobjects/shape/FillStyleCanvas');

describe('FillStyleCanvas', function ()
{
    var ctx;
    var src;

    beforeEach(function ()
    {
        ctx = { fillStyle: '' };
        src = { fillColor: 0x000000, fillAlpha: 1 };
    });

    it('should be importable', function ()
    {
        expect(FillStyleCanvas).toBeDefined();
    });

    it('should set fillStyle on the context', function ()
    {
        src.fillColor = 0xFF0000;
        src.fillAlpha = 1;

        FillStyleCanvas(ctx, src);

        expect(ctx.fillStyle).toBe('rgba(255,0,0,1)');
    });

    it('should correctly extract red channel from fillColor', function ()
    {
        src.fillColor = 0xFF0000;
        src.fillAlpha = 1;

        FillStyleCanvas(ctx, src);

        expect(ctx.fillStyle).toBe('rgba(255,0,0,1)');
    });

    it('should correctly extract green channel from fillColor', function ()
    {
        src.fillColor = 0x00FF00;
        src.fillAlpha = 1;

        FillStyleCanvas(ctx, src);

        expect(ctx.fillStyle).toBe('rgba(0,255,0,1)');
    });

    it('should correctly extract blue channel from fillColor', function ()
    {
        src.fillColor = 0x0000FF;
        src.fillAlpha = 1;

        FillStyleCanvas(ctx, src);

        expect(ctx.fillStyle).toBe('rgba(0,0,255,1)');
    });

    it('should correctly handle white color', function ()
    {
        src.fillColor = 0xFFFFFF;
        src.fillAlpha = 1;

        FillStyleCanvas(ctx, src);

        expect(ctx.fillStyle).toBe('rgba(255,255,255,1)');
    });

    it('should correctly handle black color', function ()
    {
        src.fillColor = 0x000000;
        src.fillAlpha = 1;

        FillStyleCanvas(ctx, src);

        expect(ctx.fillStyle).toBe('rgba(0,0,0,1)');
    });

    it('should use fillAlpha from src', function ()
    {
        src.fillColor = 0xFF0000;
        src.fillAlpha = 0.5;

        FillStyleCanvas(ctx, src);

        expect(ctx.fillStyle).toBe('rgba(255,0,0,0.5)');
    });

    it('should use altColor when provided', function ()
    {
        src.fillColor = 0x000000;
        src.fillAlpha = 1;

        FillStyleCanvas(ctx, src, 0x00FF00);

        expect(ctx.fillStyle).toBe('rgba(0,255,0,1)');
    });

    it('should use altAlpha when provided', function ()
    {
        src.fillColor = 0xFF0000;
        src.fillAlpha = 1;

        FillStyleCanvas(ctx, src, 0, 0.25);

        expect(ctx.fillStyle).toBe('rgba(255,0,0,0.25)');
    });

    it('should use altColor and altAlpha together', function ()
    {
        src.fillColor = 0x000000;
        src.fillAlpha = 1;

        FillStyleCanvas(ctx, src, 0x0000FF, 0.75);

        expect(ctx.fillStyle).toBe('rgba(0,0,255,0.75)');
    });

    it('should fall back to src.fillColor when altColor is zero', function ()
    {
        src.fillColor = 0xFF0000;
        src.fillAlpha = 1;

        FillStyleCanvas(ctx, src, 0);

        expect(ctx.fillStyle).toBe('rgba(255,0,0,1)');
    });

    it('should fall back to src.fillAlpha when altAlpha is zero', function ()
    {
        src.fillColor = 0xFF0000;
        src.fillAlpha = 0.8;

        FillStyleCanvas(ctx, src, 0, 0);

        expect(ctx.fillStyle).toBe('rgba(255,0,0,0.8)');
    });

    it('should handle a mixed color correctly', function ()
    {
        src.fillColor = 0x336699;
        src.fillAlpha = 1;

        FillStyleCanvas(ctx, src);

        expect(ctx.fillStyle).toBe('rgba(51,102,153,1)');
    });

    it('should handle zero alpha from src', function ()
    {
        src.fillColor = 0xFF0000;
        src.fillAlpha = 0;

        FillStyleCanvas(ctx, src);

        expect(ctx.fillStyle).toBe('rgba(255,0,0,0)');
    });

    it('should handle full white with full alpha via altColor and altAlpha', function ()
    {
        src.fillColor = 0x000000;
        src.fillAlpha = 0;

        FillStyleCanvas(ctx, src, 0xFFFFFF, 1);

        expect(ctx.fillStyle).toBe('rgba(255,255,255,1)');
    });

    function makeGradientContext ()
    {
        function makeGradient (type, args)
        {
            var gradient = { type: type, args: args, stops: [] };

            gradient.addColorStop = function (offset, color)
            {
                gradient.stops.push([ offset, color ]);
            };

            return gradient;
        }

        return {
            createLinearGradient: function () { return makeGradient('linear', Array.prototype.slice.call(arguments)); },
            createRadialGradient: function () { return makeGradient('radial', Array.prototype.slice.call(arguments)); }
        };
    }

    describe('with a gradient', function ()
    {
        var CreateGradient = require('../../../src/gameobjects/graphics/CreateGradient');

        beforeEach(function ()
        {
            ctx = makeGradientContext();
            src = { fillColor: 0x112233, fillAlpha: 1, _displayOriginX: 100, _displayOriginY: 50 };
        });

        it('should fill with a linear gradient, moved by the display origin', function ()
        {
            src.fillGradient = CreateGradient(false, 0, 10, 200, 20, [ 0xff0000, { color: 0x0000ff, alpha: 0.5 } ]);

            FillStyleCanvas(ctx, src);

            expect(ctx.fillStyle.type).toBe('linear');
            expect(ctx.fillStyle.args).toEqual([ -100, -40, 100, -30 ]);
            expect(ctx.fillStyle.stops).toEqual([ [ 0, 'rgba(255,0,0,1)' ], [ 1, 'rgba(0,0,255,0.5)' ] ]);
        });

        it('should fill with a radial gradient, whose radii are not moved', function ()
        {
            src.fillGradient = CreateGradient(true, 100, 50, 10, 120, [ 0xff0000, 0x0000ff ]);

            FillStyleCanvas(ctx, src);

            expect(ctx.fillStyle.type).toBe('radial');
            expect(ctx.fillStyle.args).toEqual([ 0, 0, 10, 0, 0, 120 ]);
        });

        it('should move the gradient by the offset it is given, in place of the display origin', function ()
        {
            src.fillGradient = CreateGradient(false, 0, 0, 200, 0, [ 0xff0000, 0x0000ff ]);

            FillStyleCanvas(ctx, src, undefined, undefined, 30, 40);

            expect(ctx.fillStyle.args).toEqual([ -30, -40, 170, -40 ]);
        });

        it('should fill with the alternate color when it is given one', function ()
        {
            src.fillGradient = CreateGradient(false, 0, 0, 200, 0, [ 0xff0000, 0x0000ff ]);

            FillStyleCanvas(ctx, src, 0x00ff00, 0.5);

            expect(ctx.fillStyle).toBe('rgba(0,255,0,0.5)');
        });

        it('should fill with the color of the Shape when the gradient is null', function ()
        {
            src.fillGradient = null;

            FillStyleCanvas(ctx, src);

            expect(ctx.fillStyle).toBe('rgba(17,34,51,1)');
        });
    });
});

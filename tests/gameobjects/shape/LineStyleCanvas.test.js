var LineStyleCanvas = require('../../../src/gameobjects/shape/LineStyleCanvas');

describe('LineStyleCanvas', function ()
{
    var ctx;
    var src;

    beforeEach(function ()
    {
        ctx = {
            strokeStyle: '',
            lineWidth: 0
        };

        src = {
            strokeColor: 0x000000,
            strokeAlpha: 1,
            lineWidth: 1
        };
    });

    it('should set strokeStyle from src.strokeColor when no altColor provided', function ()
    {
        src.strokeColor = 0xFF0000;
        src.strokeAlpha = 1;

        LineStyleCanvas(ctx, src);

        expect(ctx.strokeStyle).toBe('rgba(255,0,0,1)');
    });

    it('should set strokeStyle using altColor when provided', function ()
    {
        src.strokeColor = 0xFF0000;
        src.strokeAlpha = 1;

        LineStyleCanvas(ctx, src, 0x00FF00, 1);

        expect(ctx.strokeStyle).toBe('rgba(0,255,0,1)');
    });

    it('should set strokeStyle using altAlpha when provided', function ()
    {
        src.strokeColor = 0xFFFFFF;
        src.strokeAlpha = 1;

        LineStyleCanvas(ctx, src, 0xFFFFFF, 0.5);

        expect(ctx.strokeStyle).toBe('rgba(255,255,255,0.5)');
    });

    it('should use src.strokeAlpha when no altAlpha provided', function ()
    {
        src.strokeColor = 0xFFFFFF;
        src.strokeAlpha = 0.75;

        LineStyleCanvas(ctx, src);

        expect(ctx.strokeStyle).toBe('rgba(255,255,255,0.75)');
    });

    it('should set lineWidth from src.lineWidth', function ()
    {
        src.lineWidth = 4;

        LineStyleCanvas(ctx, src);

        expect(ctx.lineWidth).toBe(4);
    });

    it('should correctly extract red channel from color', function ()
    {
        src.strokeColor = 0xAB0000;

        LineStyleCanvas(ctx, src);

        expect(ctx.strokeStyle).toBe('rgba(171,0,0,1)');
    });

    it('should correctly extract green channel from color', function ()
    {
        src.strokeColor = 0x00CD00;

        LineStyleCanvas(ctx, src);

        expect(ctx.strokeStyle).toBe('rgba(0,205,0,1)');
    });

    it('should correctly extract blue channel from color', function ()
    {
        src.strokeColor = 0x0000EF;

        LineStyleCanvas(ctx, src);

        expect(ctx.strokeStyle).toBe('rgba(0,0,239,1)');
    });

    it('should handle black color', function ()
    {
        src.strokeColor = 0x000000;
        src.strokeAlpha = 1;

        LineStyleCanvas(ctx, src);

        expect(ctx.strokeStyle).toBe('rgba(0,0,0,1)');
    });

    it('should handle white color', function ()
    {
        src.strokeColor = 0xFFFFFF;
        src.strokeAlpha = 1;

        LineStyleCanvas(ctx, src);

        expect(ctx.strokeStyle).toBe('rgba(255,255,255,1)');
    });

    it('should handle zero alpha', function ()
    {
        src.strokeColor = 0xFF0000;
        src.strokeAlpha = 0;

        LineStyleCanvas(ctx, src);

        expect(ctx.strokeStyle).toBe('rgba(255,0,0,0)');
    });

    it('should use altColor and altAlpha together when both provided', function ()
    {
        src.strokeColor = 0x000000;
        src.strokeAlpha = 0;

        LineStyleCanvas(ctx, src, 0x1020FF, 0.3);

        expect(ctx.strokeStyle).toBe('rgba(16,32,255,0.3)');
    });

    it('should use src values when altColor is 0 (falsy)', function ()
    {
        src.strokeColor = 0xFF0000;
        src.strokeAlpha = 1;

        LineStyleCanvas(ctx, src, 0, 1);

        expect(ctx.strokeStyle).toBe('rgba(255,0,0,1)');
    });

    it('should use src.strokeAlpha when altAlpha is 0 (falsy)', function ()
    {
        src.strokeColor = 0xFFFFFF;
        src.strokeAlpha = 0.9;

        LineStyleCanvas(ctx, src, 0xFFFFFF, 0);

        expect(ctx.strokeStyle).toBe('rgba(255,255,255,0.9)');
    });

    it('should set lineWidth to zero when src.lineWidth is 0', function ()
    {
        src.lineWidth = 0;

        LineStyleCanvas(ctx, src);

        expect(ctx.lineWidth).toBe(0);
    });

    it('should set lineWidth to fractional values', function ()
    {
        src.lineWidth = 1.5;

        LineStyleCanvas(ctx, src);

        expect(ctx.lineWidth).toBe(1.5);
    });

    it('should set miterLimit from src.miterLimit', function ()
    {
        src.miterLimit = 4;

        LineStyleCanvas(ctx, src);

        expect(ctx.miterLimit).toBe(4);
    });

    it('should treat a miterLimit below 1 as 1', function ()
    {
        src.miterLimit = 0;

        LineStyleCanvas(ctx, src);

        expect(ctx.miterLimit).toBe(1);

        src.miterLimit = -5;

        LineStyleCanvas(ctx, src);

        expect(ctx.miterLimit).toBe(1);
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
        var gradientCtx;
        var shape;

        beforeEach(function ()
        {
            gradientCtx = makeGradientContext();
            shape = { strokeColor: 0x112233, strokeAlpha: 1, lineWidth: 6, miterLimit: 4, _displayOriginX: 100, _displayOriginY: 50 };
        });

        it('should stroke with a linear gradient, moved by the display origin', function ()
        {
            shape.strokeGradient = CreateGradient(false, 0, 10, 200, 20, [ 0xff0000, { color: 0x0000ff, alpha: 0.5 } ]);

            LineStyleCanvas(gradientCtx, shape);

            expect(gradientCtx.strokeStyle.type).toBe('linear');
            expect(gradientCtx.strokeStyle.args).toEqual([ -100, -40, 100, -30 ]);
            expect(gradientCtx.strokeStyle.stops).toEqual([ [ 0, 'rgba(255,0,0,1)' ], [ 1, 'rgba(0,0,255,0.5)' ] ]);
        });

        it('should stroke with a radial gradient, whose radii are not moved', function ()
        {
            shape.strokeGradient = CreateGradient(true, 100, 50, 10, 120, [ 0xff0000, 0x0000ff ]);

            LineStyleCanvas(gradientCtx, shape);

            expect(gradientCtx.strokeStyle.type).toBe('radial');
            expect(gradientCtx.strokeStyle.args).toEqual([ 0, 0, 10, 0, 0, 120 ]);
        });

        it('should still set the width and the miter limit', function ()
        {
            shape.strokeGradient = CreateGradient(false, 0, 0, 200, 0, [ 0xff0000, 0x0000ff ]);

            LineStyleCanvas(gradientCtx, shape);

            expect(gradientCtx.lineWidth).toBe(6);
            expect(gradientCtx.miterLimit).toBe(4);
        });

        it('should move the gradient by the offset it is given, in place of the display origin', function ()
        {
            shape.strokeGradient = CreateGradient(false, 0, 0, 200, 0, [ 0xff0000, 0x0000ff ]);

            LineStyleCanvas(gradientCtx, shape, undefined, undefined, 30, 40);

            expect(gradientCtx.strokeStyle.args).toEqual([ -30, -40, 170, -40 ]);
        });

        it('should stroke with the alternate color when it is given one', function ()
        {
            shape.strokeGradient = CreateGradient(false, 0, 0, 200, 0, [ 0xff0000, 0x0000ff ]);

            LineStyleCanvas(gradientCtx, shape, 0x00ff00, 0.5);

            expect(gradientCtx.strokeStyle).toBe('rgba(0,255,0,0.5)');
        });

        it('should stroke with the color of the Shape when the gradient is null', function ()
        {
            shape.strokeGradient = null;

            LineStyleCanvas(gradientCtx, shape);

            expect(gradientCtx.strokeStyle).toBe('rgba(17,34,51,1)');
        });
    });

    describe('the line join', function ()
    {
        it('should set the line join of the Shape on the context', function ()
        {
            var joinCtx = {};

            LineStyleCanvas(joinCtx, { strokeColor: 0xffffff, strokeAlpha: 1, lineWidth: 4, miterLimit: 10, lineJoin: 'round' });

            expect(joinCtx.lineJoin).toBe('round');

            LineStyleCanvas(joinCtx, { strokeColor: 0xffffff, strokeAlpha: 1, lineWidth: 4, miterLimit: 10, lineJoin: 'bevel' });

            expect(joinCtx.lineJoin).toBe('bevel');
        });

        it('should set a miter join when the Shape has none', function ()
        {
            var joinCtx = { lineJoin: 'round' };

            LineStyleCanvas(joinCtx, { strokeColor: 0xffffff, strokeAlpha: 1, lineWidth: 4, miterLimit: 10 });

            expect(joinCtx.lineJoin).toBe('miter');
        });
    });
});

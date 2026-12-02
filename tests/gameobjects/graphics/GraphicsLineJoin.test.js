var helper = require('../../helper');
var Commands = require('../../../src/gameobjects/graphics/Commands');
var GetJoinLimit = require('../../../src/gameobjects/graphics/GetJoinLimit');

describe('Graphics line join', function ()
{
    var scene;

    beforeEach(async function ()
    {
        scene = await helper.createGame();
    });

    afterEach(function ()
    {
        helper.destroyGame();
    });

    //  The values which follow each LINE_JOIN command in the buffer.
    function joinsIn (graphics)
    {
        var buffer = graphics.commandBuffer;
        var found = [];

        for (var i = 0; i < buffer.length - 1; i++)
        {
            if (buffer[i] === Commands.LINE_JOIN)
            {
                found.push(buffer[i + 1]);
            }
        }

        return found;
    }

    function drawPath (graphics)
    {
        graphics.beginPath();
        graphics.moveTo(0, 0);
        graphics.lineTo(50, 50);
        graphics.lineTo(100, 0);
        graphics.strokePath();
    }

    describe('GetJoinLimit', function ()
    {
        it('should return 0 for round joins', function ()
        {
            expect(GetJoinLimit('round', 10)).toBe(0);
        });

        it('should return 1 for bevel joins', function ()
        {
            expect(GetJoinLimit('bevel', 10)).toBe(1);
        });

        it('should return the miter limit for miter joins', function ()
        {
            expect(GetJoinLimit('miter', 10)).toBe(10);
            expect(GetJoinLimit('miter', 1.5)).toBe(1.5);
        });

        it('should treat a miter limit below 1 as 1, so it is never read as round', function ()
        {
            expect(GetJoinLimit('miter', 0.5)).toBe(1);
            expect(GetJoinLimit('miter', 0)).toBe(1);
            expect(GetJoinLimit('miter', -4)).toBe(1);
        });

        it('should treat anything else as miter', function ()
        {
            expect(GetJoinLimit(undefined, 10)).toBe(10);
            expect(GetJoinLimit('', 4)).toBe(4);
            expect(GetJoinLimit('pointy', 4)).toBe(4);
        });
    });

    describe('defaultLineJoin', function ()
    {
        it('should be miter by default', function ()
        {
            expect(scene.make.graphics().defaultLineJoin).toBe('miter');
            expect(scene.make.graphics({ x: 10, miterLimit: 4 }).defaultLineJoin).toBe('miter');
        });

        it('should be set by the lineJoin option', function ()
        {
            expect(scene.make.graphics({ lineJoin: 'round' }).defaultLineJoin).toBe('round');
        });

        it('should not add a command to the buffer', function ()
        {
            var plain = scene.make.graphics();
            var graphics = scene.make.graphics({ lineJoin: 'round' });

            expect(graphics.commandBuffer).toEqual(plain.commandBuffer);
        });

        it('should be kept when the Graphics object is cleared', function ()
        {
            var graphics = scene.make.graphics({ lineJoin: 'round' });

            graphics.clear();

            expect(graphics.defaultLineJoin).toBe('round');
        });
    });

    describe('lineJoin', function ()
    {
        it('should add a LINE_JOIN command and the join to the buffer', function ()
        {
            var graphics = scene.make.graphics();
            var before = graphics.commandBuffer.length;

            graphics.lineJoin('round');

            expect(graphics.commandBuffer.slice(before)).toEqual([ Commands.LINE_JOIN, 'round' ]);
        });

        it('should return the Graphics object', function ()
        {
            var graphics = scene.make.graphics();

            expect(graphics.lineJoin('bevel')).toBe(graphics);
        });

        it('should not change the defaultLineJoin', function ()
        {
            var graphics = scene.make.graphics();

            graphics.lineJoin('round');

            expect(graphics.defaultLineJoin).toBe('miter');
        });

        it('should add an empty string, which stands for the default, when it is given no join', function ()
        {
            var graphics = scene.make.graphics();

            graphics.lineJoin();
            graphics.lineJoin(null);

            expect(joinsIn(graphics)).toEqual([ '', '' ]);
        });

        it('should be removed when the Graphics object is cleared', function ()
        {
            var graphics = scene.make.graphics();

            graphics.lineJoin('round');
            graphics.clear();

            expect(joinsIn(graphics)).toEqual([]);
        });
    });

    describe('the WebGL Renderer', function ()
    {
        var strokes;

        function makeGraphics (options)
        {
            var graphics = scene.make.graphics(options);

            strokes = [];

            graphics.customRenderNodes = {};
            graphics.defaultRenderNodes = {
                Submitter: { batch: function () {} },
                StrokePath: {
                    run: function ()
                    {
                        strokes.push(Array.prototype.slice.call(arguments));
                    }
                }
            };

            return graphics;
        }

        function render (graphics)
        {
            graphics.renderWebGL({ config: { pathDetailThreshold: 0 } }, graphics, { camera: scene.cameras.main, useCanvas: false });
        }

        function limits ()
        {
            return strokes.map(function (args) { return args[13]; });
        }

        it('should stroke with the miter limit by default', function ()
        {
            var graphics = makeGraphics();

            drawPath(graphics);
            graphics.strokeTriangle(0, 0, 100, 0, 50, 80);

            render(graphics);

            expect(limits()).toEqual([ 10, 10 ]);
        });

        it('should stroke with a limit of 0 when the default join is round', function ()
        {
            var graphics = makeGraphics({ lineJoin: 'round' });

            drawPath(graphics);
            graphics.strokeTriangle(0, 0, 100, 0, 50, 80);

            render(graphics);

            expect(limits()).toEqual([ 0, 0 ]);
        });

        it('should stroke with a limit of 1 when the default join is bevel, whatever the miter limit is', function ()
        {
            var graphics = makeGraphics({ lineJoin: 'bevel', miterLimit: 10 });

            drawPath(graphics);

            render(graphics);

            expect(limits()).toEqual([ 1 ]);
        });

        it('should give each path the join in force when it is stroked', function ()
        {
            var graphics = makeGraphics({ miterLimit: 4 });

            drawPath(graphics);
            graphics.lineJoin('round');
            drawPath(graphics);
            graphics.lineJoin('bevel');
            drawPath(graphics);
            graphics.lineJoin('miter');
            drawPath(graphics);

            render(graphics);

            expect(limits()).toEqual([ 4, 0, 1, 4 ]);
        });

        it('should go back to the default join when lineJoin is given none', function ()
        {
            var graphics = makeGraphics({ lineJoin: 'round' });

            graphics.lineJoin('miter');
            drawPath(graphics);
            graphics.lineJoin();
            drawPath(graphics);

            render(graphics);

            expect(limits()).toEqual([ 10, 0 ]);
        });

        it('should read the default join at render, so it changes what is already drawn', function ()
        {
            var graphics = makeGraphics();

            drawPath(graphics);

            graphics.defaultLineJoin = 'round';

            render(graphics);

            expect(limits()).toEqual([ 0 ]);
        });

        it('should keep the miter limit of a path apart from its join', function ()
        {
            var graphics = makeGraphics();

            graphics.miterLimit(2);
            graphics.lineJoin('round');
            drawPath(graphics);
            graphics.lineJoin('miter');
            drawPath(graphics);

            render(graphics);

            expect(limits()).toEqual([ 0, 2 ]);
        });

        it('should never give a miter limit below 1, which would be read as round', function ()
        {
            var graphics = makeGraphics({ miterLimit: 0 });

            drawPath(graphics);
            graphics.miterLimit(0.5);
            drawPath(graphics);

            render(graphics);

            expect(limits()).toEqual([ 1, 1 ]);
        });
    });

    describe('the Canvas Renderer', function ()
    {
        var joins;
        var ctx;

        beforeEach(function ()
        {
            joins = [];

            var nothing = function () {};

            ctx = {
                lineJoin: 'miter',
                save: nothing,
                restore: nothing,
                setTransform: nothing,
                transform: nothing,
                beginPath: nothing,
                closePath: nothing,
                moveTo: nothing,
                lineTo: nothing,
                fill: nothing,
                stroke: function () { joins.push(ctx.lineJoin); }
            };
        });

        function render (graphics)
        {
            graphics.renderCanvas({ blendModes: [ 'source-over' ], antialias: true }, graphics, scene.cameras.main, null, ctx, false);
        }

        it('should set the default join of the Graphics object on the context', function ()
        {
            var graphics = scene.make.graphics({ lineJoin: 'round' });

            drawPath(graphics);

            render(graphics);

            expect(joins).toEqual([ 'round' ]);
        });

        it('should set a miter join by default, whatever the context had', function ()
        {
            var graphics = scene.make.graphics();

            ctx.lineJoin = 'round';

            drawPath(graphics);

            render(graphics);

            expect(joins).toEqual([ 'miter' ]);
        });

        it('should give each path the join in force when it is stroked, and go back to the default', function ()
        {
            var graphics = scene.make.graphics({ lineJoin: 'bevel' });

            drawPath(graphics);
            graphics.lineJoin('round');
            drawPath(graphics);
            graphics.lineJoin();
            drawPath(graphics);

            render(graphics);

            expect(joins).toEqual([ 'bevel', 'round', 'bevel' ]);
        });

        it('should carry on with the commands after the join', function ()
        {
            var graphics = scene.make.graphics();

            graphics.lineJoin('round');
            graphics.lineStyle(4, 0xff0000);
            drawPath(graphics);

            render(graphics);

            expect(joins).toEqual([ 'round' ]);
            expect(ctx.lineWidth).toBe(4);
        });
    });

    describe('Shape', function ()
    {
        it('should have a lineJoin of miter by default', function ()
        {
            expect(scene.add.star(0, 0, 5, 10, 20).lineJoin).toBe('miter');
        });

        it('should set the lineJoin with setLineJoin, and return the Shape', function ()
        {
            var star = scene.add.star(0, 0, 5, 10, 20);

            expect(star.setLineJoin('round')).toBe(star);
            expect(star.lineJoin).toBe('round');
        });

        it('should go back to miter when setLineJoin is given no value', function ()
        {
            var star = scene.add.star(0, 0, 5, 10, 20).setLineJoin('round');

            star.setLineJoin();

            expect(star.lineJoin).toBe('miter');
        });

        it('should stroke a Shape in WebGL with a limit of 0 for round joins', function ()
        {
            var star = scene.add.star(400, 300, 5, 10, 20).setStrokeStyle(4, 0xffffff).setLineJoin('round');
            var limits = [];

            star.customRenderNodes = {};
            star.defaultRenderNodes = {
                Submitter: { sdf: true, batch: function () {}, batchShape: function () {} },
                StrokePath: { run: function () { limits.push(arguments[13]); } }
            };

            star.renderWebGL({}, star, { camera: scene.cameras.main, useCanvas: false });

            star.setLineJoin('miter');

            star.renderWebGL({}, star, { camera: scene.cameras.main, useCanvas: false });

            expect(limits).toEqual([ 0, 10 ]);
        });

        it('should stroke a Shape in Canvas with its join, and a Rectangle with a miter join', function ()
        {
            var joins = [];
            var nothing = function () {};

            var ctx = {
                save: nothing,
                restore: nothing,
                setTransform: nothing,
                transform: nothing,
                beginPath: nothing,
                closePath: nothing,
                moveTo: nothing,
                lineTo: nothing,
                rect: nothing,
                fill: nothing,
                stroke: function () { joins.push(ctx.lineJoin); }
            };

            var renderer = { currentContext: ctx, blendModes: [ 'source-over' ], antialias: true };

            var star = scene.add.star(400, 300, 5, 10, 20).setStrokeStyle(4, 0xffffff).setLineJoin('round');
            var rectangle = scene.add.rectangle(400, 300, 100, 50).setStrokeStyle(4, 0xffffff).setLineJoin('round');

            star.renderCanvas(renderer, star, scene.cameras.main, null);
            rectangle.renderCanvas(renderer, rectangle, scene.cameras.main, null);

            expect(joins).toEqual([ 'round', 'miter' ]);
        });
    });
});

var helper = require('../../helper');
var Commands = require('../../../src/gameobjects/graphics/Commands');

describe('Graphics miter limit', function ()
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

    //  The values which follow each MITER_LIMIT command in the buffer.
    function limitsIn (graphics)
    {
        var buffer = graphics.commandBuffer;
        var found = [];

        for (var i = 0; i < buffer.length - 1; i++)
        {
            if (buffer[i] === Commands.MITER_LIMIT)
            {
                found.push(buffer[i + 1]);
            }
        }

        return found;
    }

    describe('defaultMiterLimit', function ()
    {
        it('should be 10 by default', function ()
        {
            var graphics = scene.make.graphics();

            expect(graphics.defaultMiterLimit).toBe(10);
        });

        it('should be 10 when the options have no miterLimit', function ()
        {
            var graphics = scene.make.graphics({ x: 10, lineStyle: { width: 4, color: 0xff0000 } });

            expect(graphics.defaultMiterLimit).toBe(10);
        });

        it('should be set by the miterLimit option', function ()
        {
            var graphics = scene.make.graphics({ miterLimit: 1 });

            expect(graphics.defaultMiterLimit).toBe(1);
        });

        it('should not add a command to the buffer', function ()
        {
            var plain = scene.make.graphics();
            var graphics = scene.make.graphics({ miterLimit: 1 });

            expect(graphics.commandBuffer).toEqual(plain.commandBuffer);

            graphics.defaultMiterLimit = 4;

            expect(graphics.commandBuffer).toEqual(plain.commandBuffer);
        });

        it('should be kept when the Graphics object is cleared', function ()
        {
            var graphics = scene.make.graphics({ miterLimit: 1 });

            graphics.clear();

            expect(graphics.defaultMiterLimit).toBe(1);
        });
    });

    describe('miterLimit', function ()
    {
        it('should add a MITER_LIMIT command and the limit to the buffer', function ()
        {
            var graphics = scene.make.graphics();
            var length = graphics.commandBuffer.length;

            graphics.miterLimit(1);

            expect(graphics.commandBuffer.length).toBe(length + 2);
            expect(graphics.commandBuffer[length]).toBe(Commands.MITER_LIMIT);
            expect(graphics.commandBuffer[length + 1]).toBe(1);
        });

        it('should return the Graphics object', function ()
        {
            var graphics = scene.make.graphics();

            expect(graphics.miterLimit(2)).toBe(graphics);
        });

        it('should not change the defaultMiterLimit', function ()
        {
            var graphics = scene.make.graphics();

            graphics.miterLimit(1);

            expect(graphics.defaultMiterLimit).toBe(10);
        });

        it('should add zero, which stands for the default, when it is given no limit', function ()
        {
            var graphics = scene.make.graphics();

            graphics.miterLimit();

            expect(limitsIn(graphics)).toEqual([ 0 ]);
        });

        it('should add zero when the limit is not a number above zero', function ()
        {
            var graphics = scene.make.graphics();

            graphics.miterLimit(0);
            graphics.miterLimit(-3);
            graphics.miterLimit(NaN);
            graphics.miterLimit(null);

            expect(limitsIn(graphics)).toEqual([ 0, 0, 0, 0 ]);
        });

        it('should keep a limit between zero and 1, which the renderers treat as 1', function ()
        {
            var graphics = scene.make.graphics();

            graphics.miterLimit(0.5);

            expect(limitsIn(graphics)).toEqual([ 0.5 ]);
        });

        it('should keep each limit in the order the paths are stroked', function ()
        {
            var graphics = scene.make.graphics();

            graphics.lineStyle(8, 0xffffff);
            graphics.miterLimit(1);
            graphics.strokeTriangle(0, 0, 100, 0, 50, 80);
            graphics.miterLimit(4);
            graphics.strokeTriangle(0, 0, 100, 0, 50, 80);
            graphics.miterLimit();
            graphics.strokeTriangle(0, 0, 100, 0, 50, 80);

            expect(limitsIn(graphics)).toEqual([ 1, 4, 0 ]);
        });

        it('should be removed when the Graphics object is cleared', function ()
        {
            var graphics = scene.make.graphics();

            graphics.miterLimit(1);
            graphics.clear();

            expect(limitsIn(graphics)).toEqual([]);
        });
    });

    describe('Shape', function ()
    {
        it('should have a miterLimit of 10 by default', function ()
        {
            var star = scene.add.star(0, 0, 5, 10, 20);

            expect(star.miterLimit).toBe(10);
        });

        it('should set the miterLimit with setMiterLimit, and return the Shape', function ()
        {
            var star = scene.add.star(0, 0, 5, 10, 20);

            expect(star.setMiterLimit(1)).toBe(star);
            expect(star.miterLimit).toBe(1);
        });

        it('should go back to 10 when setMiterLimit is given no value', function ()
        {
            var star = scene.add.star(0, 0, 5, 10, 20);

            star.setMiterLimit(1);
            star.setMiterLimit();

            expect(star.miterLimit).toBe(10);
        });
    });
});

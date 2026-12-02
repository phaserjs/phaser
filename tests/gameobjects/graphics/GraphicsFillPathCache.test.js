var helper = require('../../helper');
var FillPath = require('../../../src/renderer/webgl/renderNodes/FillPath');

describe('Graphics fill path cache', function ()
{
    var scene;
    var submitter;

    beforeEach(async function ()
    {
        scene = await helper.createGame();
    });

    afterEach(function ()
    {
        helper.destroyGame();
    });

    //  A Graphics object which renders to a Submitter that keeps what it is given.
    //  With `sdf` set, the Submitter draws shapes as well as triangles.
    function makeGraphics (sdf)
    {
        var graphics = scene.make.graphics();

        submitter = {
            sdf: !!sdf,
            indexes: [],
            shapes: 0,
            batch: function (drawingContext, indexes)
            {
                this.indexes.push(indexes);
            },
            batchShape: function ()
            {
                this.shapes++;
            }
        };

        graphics.customRenderNodes = {};
        graphics.defaultRenderNodes = {
            Submitter: submitter,
            FillPath: new FillPath({})
        };

        return graphics;
    }

    function render (graphics)
    {
        submitter.indexes.length = 0;

        graphics.renderWebGL({ config: { pathDetailThreshold: 0 } }, graphics, { camera: scene.cameras.main, useCanvas: false });
    }

    function star (graphics, x, y)
    {
        graphics.fillPoints([
            { x: x, y: y - 20 }, { x: x + 6, y: y - 6 }, { x: x + 20, y: y }, { x: x + 6, y: y + 6 },
            { x: x, y: y + 20 }, { x: x - 6, y: y + 6 }, { x: x - 20, y: y }, { x: x - 6, y: y - 6 }
        ], true);
    }

    it('should start out empty', function ()
    {
        var graphics = scene.make.graphics();

        expect(graphics.fillPathCache).toEqual([]);
    });

    it('should not be filled by drawing', function ()
    {
        var graphics = makeGraphics();

        star(graphics, 100, 100);

        expect(graphics.fillPathCache.length).toBe(0);
    });

    it('should keep the triangles of every path which is filled', function ()
    {
        var graphics = makeGraphics();

        star(graphics, 100, 100);
        star(graphics, 200, 100);
        star(graphics, 300, 100);

        render(graphics);

        expect(graphics.fillPathCache.length).toBe(3);
        expect(graphics.fillPathCache[0].indexes).toBe(submitter.indexes[0]);
        expect(graphics.fillPathCache[1].indexes).toBe(submitter.indexes[1]);
        expect(graphics.fillPathCache[2].indexes).toBe(submitter.indexes[2]);
        expect(graphics.fillPathCache[1].points[0]).toBe(200);
    });

    it('should use the same triangles the next time it renders', function ()
    {
        var graphics = makeGraphics();

        star(graphics, 100, 100);
        star(graphics, 200, 100);

        render(graphics);

        var first = submitter.indexes.slice();

        graphics.setPosition(50, 60).setScale(2).setRotation(1);

        render(graphics);

        expect(submitter.indexes[0]).toBe(first[0]);
        expect(submitter.indexes[1]).toBe(first[1]);
    });

    it('should use the same triangles when it is cleared and drawn the same again', function ()
    {
        var graphics = makeGraphics();

        star(graphics, 100, 100);

        render(graphics);

        var first = submitter.indexes[0];

        graphics.clear();

        star(graphics, 100, 100);

        render(graphics);

        expect(submitter.indexes[0]).toBe(first);
    });

    it('should cut a path up again when it is cleared and drawn somewhere else', function ()
    {
        var graphics = makeGraphics();

        star(graphics, 100, 100);

        render(graphics);

        var first = submitter.indexes[0];

        graphics.clear();

        star(graphics, 130, 100);

        render(graphics);

        expect(submitter.indexes[0]).not.toBe(first);
        expect(submitter.indexes[0]).toEqual(first);
        expect(graphics.fillPathCache[0].points[0]).toBe(130);
    });

    it('should only cut up the path which changed', function ()
    {
        var graphics = makeGraphics();

        star(graphics, 100, 100);
        star(graphics, 200, 100);

        render(graphics);

        var first = submitter.indexes.slice();

        graphics.clear();

        star(graphics, 100, 100);
        star(graphics, 200, 140);

        render(graphics);

        expect(submitter.indexes[0]).toBe(first[0]);
        expect(submitter.indexes[1]).not.toBe(first[1]);
    });

    it('should drop the triangles of the paths which are no longer filled', function ()
    {
        var graphics = makeGraphics();

        star(graphics, 100, 100);
        star(graphics, 200, 100);
        star(graphics, 300, 100);

        render(graphics);

        graphics.clear();

        star(graphics, 100, 100);

        render(graphics);

        expect(graphics.fillPathCache.length).toBe(1);
    });

    it('should drop everything when it renders with nothing drawn', function ()
    {
        var graphics = makeGraphics();

        star(graphics, 100, 100);

        render(graphics);

        graphics.commandBuffer.length = 0;

        render(graphics);

        expect(graphics.fillPathCache.length).toBe(0);
    });

    it('should keep the triangles of a path with an arc in it', function ()
    {
        var graphics = makeGraphics();

        graphics.fillStyle(0xff0000);
        graphics.beginPath();
        graphics.moveTo(0, 0);
        graphics.lineTo(50, 0);
        graphics.arc(50, 20, 20, -Math.PI / 2, Math.PI / 2);
        graphics.lineTo(0, 40);
        graphics.closePath();
        graphics.fillPath();

        render(graphics);

        var first = submitter.indexes[0];

        render(graphics);

        expect(first.length).toBeGreaterThan(100);
        expect(submitter.indexes[0]).toBe(first);
    });

    it('should put every point of an arc on its circle, and the last one on its end', function ()
    {
        var graphics = makeGraphics();

        graphics.fillStyle(0xff0000);
        graphics.beginPath();
        graphics.moveTo(300, 200);
        graphics.arc(300, 200, 150, 0.3, 5.1);
        graphics.closePath();
        graphics.fillPath();

        render(graphics);

        var source = graphics.fillPathCache[0].source;
        var count = source.length / 2;

        // The center, a hundred points and the end of the arc, then the center again.
        expect(count).toBe(103);

        for (var i = 1; i < count - 1; i++)
        {
            var x = source[i * 2] - 300;
            var y = source[i * 2 + 1] - 200;
            var angle = 0.3 + (i - 1) * 0.048;

            expect(Math.sqrt(x * x + y * y)).toBeCloseTo(150, 9);

            if (i < count - 2)
            {
                expect(x).toBeCloseTo(Math.cos(angle) * 150, 9);
                expect(y).toBeCloseTo(Math.sin(angle) * 150, 9);
            }
        }

        expect(source[(count - 2) * 2]).toBe(300 + Math.cos(5.1) * 150);
        expect(source[(count - 2) * 2 + 1]).toBe(200 + Math.sin(5.1) * 150);
    });

    it('should draw a path with as many points as it had before, after one with more', function ()
    {
        var graphics = makeGraphics();

        graphics.fillStyle(0xff0000);
        graphics.fillPoints([ { x: 0, y: 0 }, { x: 50, y: 0 }, { x: 60, y: 30 }, { x: 50, y: 50 }, { x: 0, y: 50 } ], true);

        render(graphics);

        expect(graphics.fillPathCache[0].source.length).toBe(12);

        graphics.clear();
        graphics.fillStyle(0xff0000);
        graphics.fillPoints([ { x: 0, y: 0 }, { x: 50, y: 0 }, { x: 0, y: 50 } ], true);

        render(graphics);

        expect(graphics.fillPathCache[0].source).toEqual([ 0, 0, 50, 0, 0, 50, 0, 0 ]);
        expect(submitter.indexes[0].length).toBe(3);

        graphics.clear();
        graphics.fillStyle(0xff0000);
        graphics.fillPoints([ { x: 0, y: 0 }, { x: 50, y: 0 }, { x: 60, y: 30 }, { x: 50, y: 50 }, { x: 0, y: 50 } ], true);

        render(graphics);

        expect(graphics.fillPathCache[0].source.length).toBe(12);
        expect(submitter.indexes[0].length).toBe(9);
    });

    it('should give each part of a path its own triangles', function ()
    {
        var graphics = makeGraphics();

        graphics.fillStyle(0xff0000);
        graphics.beginPath();
        graphics.moveTo(0, 0);
        graphics.lineTo(50, 0);
        graphics.lineTo(50, 50);
        graphics.moveTo(100, 0);
        graphics.lineTo(150, 0);
        graphics.lineTo(150, 50);
        graphics.lineTo(100, 50);
        graphics.fillPath();

        render(graphics);

        expect(graphics.fillPathCache.length).toBe(2);
        expect(graphics.fillPathCache[0].indexes.length).toBe(3);
        expect(graphics.fillPathCache[1].indexes.length).toBe(6);
    });

    it('should not be used by the shapes which are drawn without triangles', function ()
    {
        var graphics = makeGraphics(true);

        graphics.fillStyle(0xff0000);
        graphics.fillCircle(100, 100, 40);
        graphics.fillRoundedRect(200, 100, 80, 60, 12);
        graphics.fillEllipse(400, 100, 80, 40);
        graphics.slice(500, 100, 40, 0, 2);
        graphics.fillPath();

        star(graphics, 100, 300);

        render(graphics);

        expect(submitter.shapes).toBe(4);
        expect(graphics.fillPathCache.length).toBe(1);
    });

    it('should not be used by a stroked path', function ()
    {
        var graphics = makeGraphics();

        graphics.defaultRenderNodes.StrokePath = { run: function () {} };

        graphics.lineStyle(4, 0xffffff);
        graphics.strokePoints([ { x: 0, y: 0 }, { x: 50, y: 0 }, { x: 50, y: 50 } ], true);

        render(graphics);

        expect(graphics.fillPathCache.length).toBe(0);
    });

    it('should give the cache to a FillPath node which was set on the object', function ()
    {
        var graphics = makeGraphics();
        var given = [];

        graphics.customRenderNodes.FillPath = {
            run: function ()
            {
                given.push(arguments[10]);
            }
        };

        star(graphics, 100, 100);

        render(graphics);
        render(graphics);

        expect(given.length).toBe(2);
        expect(given[0]).toBe(graphics.fillPathCache[0]);
        expect(given[1]).toBe(given[0]);
    });

    it('should be emptied when the Graphics object is destroyed', function ()
    {
        var graphics = makeGraphics();

        star(graphics, 100, 100);

        render(graphics);

        graphics.destroy();

        expect(graphics.fillPathCache.length).toBe(0);
    });
});

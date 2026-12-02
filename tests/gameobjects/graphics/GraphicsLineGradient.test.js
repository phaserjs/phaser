var helper = require('../../helper');
var Commands = require('../../../src/gameobjects/graphics/Commands');

describe('Graphics gradient lines', function ()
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

    describe('lineLinearGradient', function ()
    {
        it('should add the width, the line and the stops to the command buffer', function ()
        {
            var graphics = scene.make.graphics();
            var before = graphics.commandBuffer.length;

            graphics.lineLinearGradient(6, 10, 20, 30, 40, [ 0xff0000, 0x0000ff ]);

            var added = graphics.commandBuffer.slice(before);

            expect(added.length).toBe(7);
            expect(added[0]).toBe(Commands.LINEAR_GRADIENT_LINE_STYLE);
            expect(added.slice(1, 6)).toEqual([ 6, 10, 20, 30, 40 ]);
            expect(added[6].offsets).toEqual([ 0, 1 ]);
            expect(added[6].colors).toEqual([ 0xff0000, 0x0000ff ]);
            expect(added[6].alphas).toEqual([ 1, 1 ]);
        });

        it('should set the width of the lines drawn after it', function ()
        {
            var graphics = scene.make.graphics();

            graphics.lineLinearGradient(6, 0, 0, 100, 0, [ 1, 2 ]);

            expect(graphics._lineWidth).toBe(6);
        });

        it('should return the Graphics object', function ()
        {
            var graphics = scene.make.graphics();

            expect(graphics.lineLinearGradient(1, 0, 0, 100, 0, [ 1, 2 ])).toBe(graphics);
        });

        it('should leave the fill style as it is', function ()
        {
            var graphics = scene.make.graphics();
            var before = graphics.commandBuffer.length;

            graphics.lineLinearGradient(1, 0, 0, 100, 0, [ 1, 2 ]);

            var added = graphics.commandBuffer.slice(before);

            expect(added.indexOf(Commands.LINEAR_GRADIENT_FILL_STYLE)).toBe(-1);
            expect(added.indexOf(Commands.FILL_STYLE)).toBe(-1);
        });
    });

    describe('lineRadialGradient', function ()
    {
        it('should add the width, the circles and the stops to the command buffer', function ()
        {
            var graphics = scene.make.graphics();
            var before = graphics.commandBuffer.length;

            graphics.lineRadialGradient(3, 100, 200, 5, 50, [ 0xff0000, 0x0000ff ]);

            var added = graphics.commandBuffer.slice(before);

            expect(added.length).toBe(7);
            expect(added[0]).toBe(Commands.RADIAL_GRADIENT_LINE_STYLE);
            expect(added.slice(1, 6)).toEqual([ 3, 100, 200, 5, 50 ]);
            expect(added[6].colors).toEqual([ 0xff0000, 0x0000ff ]);
            expect(graphics._lineWidth).toBe(3);
        });

        it('should swap the radii and turn the colors round when the inner radius is the larger', function ()
        {
            var graphics = scene.make.graphics();

            graphics.lineRadialGradient(3, 0, 0, 80, 20, [ 0xff0000, { color: 0x00ff00, offset: 0.25 }, 0x0000ff ]);

            var added = graphics.commandBuffer.slice(-7);

            expect(added.slice(4, 6)).toEqual([ 20, 80 ]);
            expect(added[6].colors).toEqual([ 0x0000ff, 0x00ff00, 0xff0000 ]);
            expect(added[6].offsets).toEqual([ 0, 0.75, 1 ]);
        });

        it('should not let a radius be negative', function ()
        {
            var graphics = scene.make.graphics();

            graphics.lineRadialGradient(3, 0, 0, -10, 20, [ 1, 2 ]);

            expect(graphics.commandBuffer.slice(-7).slice(4, 6)).toEqual([ 0, 20 ]);
        });

        it('should return the Graphics object', function ()
        {
            var graphics = scene.make.graphics();

            expect(graphics.lineRadialGradient(1, 0, 0, 0, 10, [ 1, 2 ])).toBe(graphics);
        });
    });

    describe('the Canvas Renderer', function ()
    {
        var calls;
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
            calls = [];

            ctx = {
                save: function () {},
                restore: function () {},
                setTransform: function () {},
                transform: function () {},
                beginPath: function () {},
                closePath: function () {},
                moveTo: function () {},
                lineTo: function () {},
                arc: function () {},
                fill: function () { calls.push([ 'fill', ctx.fillStyle ]); },
                stroke: function () { calls.push([ 'stroke', ctx.strokeStyle, ctx.lineWidth ]); },
                fillRect: function () { calls.push([ 'fillRect', ctx.fillStyle ]); },
                strokeRect: function () { calls.push([ 'strokeRect', ctx.strokeStyle, ctx.lineWidth ]); },
                createLinearGradient: function () { return makeGradient('linear', Array.prototype.slice.call(arguments)); },
                createRadialGradient: function () { return makeGradient('radial', Array.prototype.slice.call(arguments)); }
            };
        });

        function render (graphics)
        {
            graphics.renderCanvas({ blendModes: [ 'source-over' ], antialias: true }, graphics, scene.cameras.main, null, ctx, false);
        }

        it('should stroke with a linear gradient along the line, at the width given', function ()
        {
            var graphics = scene.make.graphics();

            graphics.lineLinearGradient(6, 10, 20, 30, 40, [ 0xff0000, { color: 0x00ff80, alpha: 0.5 } ]);
            graphics.strokeCircle(100, 100, 50);

            render(graphics);

            var call = calls[calls.length - 1];

            expect(call[0]).toBe('stroke');
            expect(call[1].type).toBe('linear');
            expect(call[1].args).toEqual([ 10, 20, 30, 40 ]);
            expect(call[1].stops).toEqual([ [ 0, 'rgba(255,0,0,1)' ], [ 1, 'rgba(0,255,128,0.5)' ] ]);
            expect(call[2]).toBe(6);
        });

        it('should stroke with a radial gradient between two circles with one center', function ()
        {
            var graphics = scene.make.graphics();

            graphics.lineRadialGradient(2, 100, 200, 5, 50, [ 0xffffff, 0x000000 ]);
            graphics.strokeCircle(100, 200, 50);

            render(graphics);

            var call = calls[calls.length - 1];

            expect(call[1].type).toBe('radial');
            expect(call[1].args).toEqual([ 100, 200, 5, 100, 200, 50 ]);
            expect(call[2]).toBe(2);
        });

        it('should go back to one color after lineStyle', function ()
        {
            var graphics = scene.make.graphics();

            graphics.lineLinearGradient(6, 0, 0, 10, 0, [ 1, 2 ]);
            graphics.lineStyle(3, 0x112233, 1);
            graphics.strokeCircle(100, 100, 50);

            render(graphics);

            var call = calls[calls.length - 1];

            expect(call[1]).toBe('rgba(17,34,51,1)');
            expect(call[2]).toBe(3);
        });

        it('should keep the fill gradient and the line gradient apart', function ()
        {
            var graphics = scene.make.graphics();

            graphics.fillLinearGradient(0, 0, 10, 0, [ 1, 2 ]);
            graphics.lineRadialGradient(4, 0, 0, 0, 10, [ 3, 4 ]);
            graphics.fillCircle(100, 100, 50);
            graphics.strokeCircle(100, 100, 50);

            render(graphics);

            expect(calls[0][0]).toBe('fill');
            expect(calls[0][1].type).toBe('linear');
            expect(calls[1][0]).toBe('stroke');
            expect(calls[1][1].type).toBe('radial');
        });

        it('should carry on with the commands after the gradient', function ()
        {
            var graphics = scene.make.graphics();

            graphics.lineLinearGradient(6, 0, 0, 10, 0, [ 1, 2 ]);
            graphics.fillStyle(0x112233, 1);
            graphics.fillRect(0, 0, 100, 100);

            render(graphics);

            expect(calls).toEqual([ [ 'fillRect', 'rgba(17,34,51,1)' ] ]);
        });
    });

    describe('the WebGL Renderer', function ()
    {
        var node;
        var strokes;

        //  A Submitter which keeps what it is given, and a StrokePath node
        //  which does the same. With `sdf` set, the Submitter draws shapes
        //  as well as triangles.
        function makeGraphics (sdf)
        {
            var graphics = scene.make.graphics();

            strokes = [];

            node = {
                sdf: !!sdf,
                rows: [],
                keys: [],
                gradients: [],
                shapes: [],
                plain: 0,
                getGradientRow: function (drawingContext, stops)
                {
                    this.rows.push(stops);

                    var row = this.keys.indexOf(stops.key);

                    if (row === -1)
                    {
                        row = this.keys.push(stops.key) - 1;
                    }

                    return row + 3;
                },
                batchGradient: function ()
                {
                    this.gradients.push(Array.prototype.slice.call(arguments));
                },
                batchShape: function ()
                {
                    var gradient = arguments[20];

                    this.shapes.push({
                        kind: arguments[2],
                        x: arguments[3],
                        y: arguments[4],
                        halfStroke: arguments[7],
                        tint: arguments[12],
                        gradient: (gradient) ? gradient.slice() : gradient
                    });
                },
                batch: function ()
                {
                    this.plain++;
                }
            };

            graphics.customRenderNodes = {};
            graphics.defaultRenderNodes = {
                Submitter: node,
                FillRect: { run: function () { node.plain++; } },
                FillTri: { run: function () { node.plain++; } },
                StrokePath: {
                    run: function ()
                    {
                        var args = Array.prototype.slice.call(arguments);

                        if (args[14])
                        {
                            args[14] = args[14].slice();
                        }

                        strokes.push(args);
                    }
                }
            };

            return graphics;
        }

        function render (graphics)
        {
            graphics.renderWebGL({ config: { pathDetailThreshold: 0 } }, graphics, { camera: scene.cameras.main, useCanvas: false });
        }

        function drawPath (graphics)
        {
            graphics.beginPath();
            graphics.moveTo(0, 0);
            graphics.lineTo(50, 50);
            graphics.lineTo(100, 0);
            graphics.strokePath();
        }

        it('should ask for the row of the gradient when the style is set', function ()
        {
            var graphics = makeGraphics();

            graphics.lineLinearGradient(4, 0, 0, 100, 0, [ 0xff0000, 0x0000ff ]);

            render(graphics);

            expect(node.rows.length).toBe(1);
            expect(node.rows[0]).toBe(graphics.commandBuffer[graphics.commandBuffer.length - 1]);
        });

        it('should give a stroked path the gradient, last, and the width', function ()
        {
            var graphics = makeGraphics();

            graphics.lineLinearGradient(4, 100, 0, 300, 0, [ 0xff0000, 0x0000ff ]);
            drawPath(graphics);

            render(graphics);

            expect(strokes.length).toBe(1);
            expect(strokes[0].length).toBe(15);
            expect(strokes[0][3]).toBe(4);
            expect(strokes[0][14]).toEqual([ 0.005, 0, 0, 0, -0.5, 0, -1, 3 ]);
        });

        it('should give a stroked path the values of a radial gradient', function ()
        {
            var graphics = makeGraphics();

            graphics.lineRadialGradient(4, 100, 100, 10, 60, [ 0xff0000, 0x0000ff ]);
            drawPath(graphics);

            render(graphics);

            expect(strokes[0][14]).toEqual([ 0.02, 0, 0, 0.02, -2, -2, 0.2, 3 ]);
        });

        it('should multiply the gradient by white, with the alpha of the object', function ()
        {
            var graphics = makeGraphics();

            graphics.lineStyle(2, 0x112233, 0.25);
            graphics.lineLinearGradient(4, 0, 0, 100, 0, [ 0xff0000, 0x0000ff ]);
            drawPath(graphics);
            graphics.setAlpha(0.5);

            render(graphics);

            for (var i = 6; i < 10; i++)
            {
                var tint = strokes[0][i];

                expect(tint & 0xffffff).toBe(0xffffff);
                expect(tint >>> 24).toBeGreaterThan(126);
                expect(tint >>> 24).toBeLessThan(129);
            }
        });

        it('should give a stroked triangle the gradient', function ()
        {
            var graphics = makeGraphics();

            graphics.lineLinearGradient(4, 0, 0, 100, 0, [ 0xff0000, 0x0000ff ]);
            graphics.strokeTriangle(0, 0, 100, 0, 50, 80);

            render(graphics);

            expect(strokes.length).toBe(1);
            expect(strokes[0][14]).toEqual([ 0.01, 0, 0, 0, -0, 0, -1, 3 ]);
        });

        it('should give the shapes it strokes the gradient', function ()
        {
            var graphics = makeGraphics(true);

            graphics.lineRadialGradient(6, 100, 100, 0, 50, [ 0xff0000, 0x0000ff ]);
            graphics.strokeCircle(100, 100, 50);
            graphics.strokeRoundedRect(200, 100, 80, 60, 12);
            graphics.strokeEllipse(400, 100, 80, 40);
            graphics.strokeRect(500, 100, 80, 60);
            graphics.lineBetween(0, 0, 100, 100);
            graphics.beginPath();
            graphics.arc(600, 100, 40, 0, 2);
            graphics.strokePath();

            render(graphics);

            expect(strokes.length).toBe(0);
            expect(node.shapes.length).toBe(6);

            node.shapes.forEach(function (shape)
            {
                expect(shape.gradient).toEqual([ 0.02, 0, 0, 0.02, -2, -2, 0, 3 ]);
                expect(shape.tint & 0xffffff).toBe(0xffffff);
            });

            expect(node.shapes[0].halfStroke).toBe(3);
        });

        it('should not give a shape a gradient when there is none', function ()
        {
            var graphics = makeGraphics(true);

            graphics.lineStyle(4, 0xff0000);
            graphics.strokeCircle(100, 100, 50);

            render(graphics);

            expect(node.shapes[0].gradient).toBe(null);
        });

        it('should go back to one color after lineStyle, and after lineGradientStyle', function ()
        {
            var graphics = makeGraphics(true);

            graphics.lineLinearGradient(4, 0, 0, 100, 0, [ 0xff0000, 0x0000ff ]);
            graphics.lineStyle(2, 0xff0000);
            drawPath(graphics);
            graphics.strokeCircle(100, 100, 50);
            graphics.lineLinearGradient(4, 0, 0, 100, 0, [ 0xff0000, 0x0000ff ]);
            graphics.lineGradientStyle(2, 1, 2, 3, 4);
            drawPath(graphics);

            render(graphics);

            expect(strokes.length).toBe(2);
            expect(strokes[0][14]).toBe(undefined);
            expect(strokes[0][6]).not.toBe(strokes[1][6]);
            expect(strokes[1][14]).toBe(undefined);
            expect(node.shapes[0].gradient).toBe(null);
        });

        it('should keep the gradient through a change of fill style', function ()
        {
            var graphics = makeGraphics();

            graphics.lineLinearGradient(4, 0, 0, 100, 0, [ 0xff0000, 0x0000ff ]);
            graphics.fillStyle(0x00ff00);
            graphics.fillRect(0, 0, 10, 10);
            drawPath(graphics);

            render(graphics);

            expect(node.plain).toBe(1);
            expect(node.gradients.length).toBe(0);
            expect(strokes[0][14]).toEqual([ 0.01, 0, 0, 0, -0, 0, -1, 3 ]);
        });

        it('should fill with one gradient and stroke with another', function ()
        {
            var graphics = makeGraphics(true);

            graphics.fillLinearGradient(0, 0, 200, 0, [ 0xff0000, 0x0000ff ]);
            graphics.lineLinearGradient(4, 0, 0, 0, 100, [ 0xffffff, 0x000000 ]);
            graphics.fillCircle(100, 100, 50);
            graphics.strokeCircle(100, 100, 50);

            render(graphics);

            expect(node.shapes[0].gradient).toEqual([ 0.005, 0, 0, 0, -0, 0, -1, 3 ]);
            expect(node.shapes[0].halfStroke).toBe(0);
            expect(node.shapes[1].gradient).toEqual([ 0, 0, 0.01, 0, -0, 0, -1, 4 ]);
            expect(node.shapes[1].halfStroke).toBe(2);
        });

        it('should ask for the rows of both gradients whenever either is set, so neither loses its row', function ()
        {
            var graphics = makeGraphics();

            graphics.fillLinearGradient(0, 0, 200, 0, [ 1, 2 ]);
            graphics.lineLinearGradient(4, 0, 0, 0, 100, [ 3, 4 ]);
            graphics.fillLinearGradient(0, 0, 200, 0, [ 5, 6 ]);

            render(graphics);

            var colors = node.rows.map(function (stops) { return stops.colors[0]; });

            expect(colors).toEqual([ 1, 1, 3, 5, 3 ]);
        });

        it('should stroke nothing with a linear gradient which has no length', function ()
        {
            var graphics = makeGraphics(true);

            graphics.lineLinearGradient(4, 50, 50, 50, 50, [ 0xff0000, 0x0000ff ]);
            drawPath(graphics);
            graphics.strokeTriangle(0, 0, 100, 0, 50, 80);
            graphics.strokeCircle(100, 100, 50);
            graphics.strokeRect(0, 0, 50, 50);
            graphics.lineBetween(0, 0, 100, 100);

            render(graphics);

            expect(node.rows.length).toBe(0);
            expect(strokes.length).toBe(0);
            expect(node.shapes.length).toBe(0);
            expect(node.plain).toBe(0);
        });

        it('should stroke nothing with a radial gradient whose radii are the same', function ()
        {
            var graphics = makeGraphics();

            graphics.lineRadialGradient(4, 50, 50, 30, 30, [ 0xff0000, 0x0000ff ]);
            drawPath(graphics);

            render(graphics);

            expect(strokes.length).toBe(0);
        });

        it('should carry on with the commands after a stroke which drew nothing', function ()
        {
            var graphics = makeGraphics();

            graphics.lineLinearGradient(4, 50, 50, 50, 50, [ 0xff0000, 0x0000ff ]);
            drawPath(graphics);
            graphics.lineStyle(2, 0xff0000);
            drawPath(graphics);
            graphics.fillStyle(0x00ff00);
            graphics.fillRect(0, 0, 10, 10);

            render(graphics);

            expect(strokes.length).toBe(1);
            expect(strokes[0][3]).toBe(2);
            expect(node.plain).toBe(1);
        });

        it('should still fill while the line gradient draws nothing', function ()
        {
            var graphics = makeGraphics(true);

            graphics.fillStyle(0x00ff00);
            graphics.lineLinearGradient(4, 50, 50, 50, 50, [ 0xff0000, 0x0000ff ]);
            graphics.fillCircle(100, 100, 50);
            graphics.strokeCircle(100, 100, 50);

            render(graphics);

            expect(node.shapes.length).toBe(1);
            expect(node.shapes[0].halfStroke).toBe(0);
        });

        it('should use the node which draws shapes when the Submitter has no gradients', function ()
        {
            var graphics = makeGraphics();
            var flat = { batch: function () {} };
            var asked = [];

            graphics.defaultRenderNodes.Submitter = flat;

            graphics.lineLinearGradient(4, 0, 0, 100, 0, [ 0xff0000, 0x0000ff ]);
            drawPath(graphics);

            graphics.renderWebGL(
                {
                    config: { pathDetailThreshold: 0 },
                    renderNodes: {
                        getNode: function (name)
                        {
                            asked.push(name);

                            return node;
                        }
                    }
                },
                graphics,
                { camera: scene.cameras.main, useCanvas: false }
            );

            expect(asked).toEqual([ 'BatchHandlerShape' ]);
            expect(node.rows.length).toBe(1);
            expect(strokes[0][1]).toBe(flat);
            expect(strokes[0][14][7]).toBe(3);
        });
    });
});

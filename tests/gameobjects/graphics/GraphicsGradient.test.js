var helper = require('../../helper');
var Commands = require('../../../src/gameobjects/graphics/Commands');
var FillPath = require('../../../src/renderer/webgl/renderNodes/FillPath');

describe('Graphics gradient fills', function ()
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

    describe('fillLinearGradientStyle', function ()
    {
        it('should add the line and the stops to the command buffer', function ()
        {
            var graphics = scene.make.graphics();
            var before = graphics.commandBuffer.length;

            graphics.fillLinearGradientStyle(10, 20, 30, 40, [ 0xff0000, 0x0000ff ]);

            var buffer = graphics.commandBuffer.slice(-6);

            expect(graphics.commandBuffer.length).toBe(before + 6);
            expect(buffer[0]).toBe(Commands.LINEAR_GRADIENT_FILL_STYLE);
            expect(buffer.slice(1, 5)).toEqual([ 10, 20, 30, 40 ]);
            expect(buffer[5].colors).toEqual([ 0xff0000, 0x0000ff ]);
            expect(buffer[5].offsets).toEqual([ 0, 1 ]);
            expect(buffer[5].alphas).toEqual([ 1, 1 ]);
        });

        it('should return the Graphics object', function ()
        {
            var graphics = scene.make.graphics();

            expect(graphics.fillLinearGradientStyle(0, 0, 1, 1, [ 1, 2 ])).toBe(graphics);
        });

        it('should be removed by clear', function ()
        {
            var graphics = scene.make.graphics();

            graphics.fillLinearGradientStyle(0, 0, 1, 1, [ 1, 2 ]);
            graphics.clear();

            expect(graphics.commandBuffer.length).toBe(0);
        });
    });

    describe('fillRadialGradientStyle', function ()
    {
        it('should add the circles and the stops to the command buffer', function ()
        {
            var graphics = scene.make.graphics();
            var before = graphics.commandBuffer.length;

            graphics.fillRadialGradientStyle(100, 200, 5, 50, [ 0xff0000, 0x0000ff ]);

            var buffer = graphics.commandBuffer.slice(-6);

            expect(graphics.commandBuffer.length).toBe(before + 6);
            expect(buffer[0]).toBe(Commands.RADIAL_GRADIENT_FILL_STYLE);
            expect(buffer.slice(1, 5)).toEqual([ 100, 200, 5, 50 ]);
            expect(buffer[5].colors).toEqual([ 0xff0000, 0x0000ff ]);
        });

        it('should swap the radii and turn the colors round when the inner radius is the larger', function ()
        {
            var graphics = scene.make.graphics();

            graphics.fillRadialGradientStyle(0, 0, 50, 5, [ 0xff0000, { color: 0x00ff00, offset: 0.25 }, 0x0000ff ]);

            var buffer = graphics.commandBuffer.slice(-6);

            expect(buffer.slice(1, 5)).toEqual([ 0, 0, 5, 50 ]);
            expect(buffer[5].colors).toEqual([ 0x0000ff, 0x00ff00, 0xff0000 ]);
            expect(buffer[5].offsets).toEqual([ 0, 0.75, 1 ]);
        });

        it('should not let a radius be negative', function ()
        {
            var graphics = scene.make.graphics();

            graphics.fillRadialGradientStyle(0, 0, -5, 50, [ 1, 2 ]);

            expect(graphics.commandBuffer.slice(-5, -1)).toEqual([ 0, 0, 0, 50 ]);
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
                fillStyles: [],
                save: function () {},
                restore: function () {},
                setTransform: function () {},
                transform: function () {},
                beginPath: function () { calls.push('beginPath'); },
                closePath: function () {},
                moveTo: function () {},
                lineTo: function () {},
                arc: function () { calls.push('arc'); },
                fill: function () { calls.push([ 'fill', ctx.fillStyle ]); },
                stroke: function () {},
                fillRect: function () { calls.push([ 'fillRect', ctx.fillStyle ]); },
                createLinearGradient: function () { return makeGradient('linear', Array.prototype.slice.call(arguments)); },
                createRadialGradient: function () { return makeGradient('radial', Array.prototype.slice.call(arguments)); }
            };
        });

        function render (graphics)
        {
            graphics.renderCanvas({ blendModes: [ 'source-over' ], antialias: true }, graphics, scene.cameras.main, null, ctx, false);
        }

        it('should fill with a linear gradient along the line', function ()
        {
            var graphics = scene.make.graphics();

            graphics.fillLinearGradientStyle(10, 20, 30, 40, [ 0xff0000, { color: 0x00ff80, alpha: 0.5 } ]);
            graphics.fillRect(0, 0, 100, 100);

            render(graphics);

            var style = calls[calls.length - 1][1];

            expect(style.type).toBe('linear');
            expect(style.args).toEqual([ 10, 20, 30, 40 ]);
            expect(style.stops).toEqual([ [ 0, 'rgba(255,0,0,1)' ], [ 1, 'rgba(0,255,128,0.5)' ] ]);
        });

        it('should fill with a radial gradient between two circles with one center', function ()
        {
            var graphics = scene.make.graphics();

            graphics.fillRadialGradientStyle(100, 200, 5, 50, [ 0xffffff, 0x000000 ]);
            graphics.fillCircle(100, 200, 50);

            render(graphics);

            var style = calls[calls.length - 1][1];

            expect(style.type).toBe('radial');
            expect(style.args).toEqual([ 100, 200, 5, 100, 200, 50 ]);
            expect(style.stops).toEqual([ [ 0, 'rgba(255,255,255,1)' ], [ 1, 'rgba(0,0,0,1)' ] ]);
        });

        it('should go back to one color after fillStyle', function ()
        {
            var graphics = scene.make.graphics();

            graphics.fillLinearGradientStyle(0, 0, 10, 0, [ 1, 2 ]);
            graphics.fillStyle(0x112233, 1);
            graphics.fillRect(0, 0, 100, 100);

            render(graphics);

            expect(calls[calls.length - 1][1]).toBe('rgba(17,34,51,1)');
        });

        it('should step over every value of a four-corner gradient, which it does not draw', function ()
        {
            var graphics = scene.make.graphics();

            // Black is zero, which is also the ARC command.
            graphics.fillStyle(0x112233, 1);
            graphics.fillGradientStyle(0xff0000, 0x000000, 0x000000, 0x000000, 1);
            graphics.fillRect(0, 0, 100, 100);

            render(graphics);

            expect(calls.indexOf('arc')).toBe(-1);
            expect(calls[calls.length - 1][0]).toBe('fillRect');
        });
    });

    describe('the WebGL Renderer', function ()
    {
        var node;

        //  A Submitter which keeps what it is given.
        //  With `sdf` set, it draws shapes as well as triangles.
        function makeGraphics (sdf)
        {
            var graphics = scene.make.graphics();

            node = {
                sdf: !!sdf,
                rows: [],
                gradients: [],
                shapes: [],
                plain: 0,
                getGradientRow: function (drawingContext, stops)
                {
                    this.rows.push(stops);

                    return 0.25;
                },
                batchGradient: function (drawingContext, indexes, vertices, coords, inner, row, tint)
                {
                    var count = 0;

                    for (var i = 0; i < indexes.length; i++)
                    {
                        count = Math.max(count, indexes[i] + 1);
                    }

                    this.gradients.push({
                        indexes: indexes.slice(),
                        vertices: vertices.slice(0, count * 2),
                        coords: coords.slice(0, count * 2),
                        inner: inner,
                        row: row,
                        tint: tint
                    });
                },
                batchShape: function ()
                {
                    var gradient = arguments[20];

                    this.shapes.push({ kind: arguments[2], x: arguments[3], y: arguments[4], gradient: (gradient) ? gradient.slice() : gradient });
                },
                batch: function ()
                {
                    this.plain++;
                }
            };

            graphics.customRenderNodes = {};
            graphics.defaultRenderNodes = {
                Submitter: node,
                FillPath: new FillPath({}),
                FillRect: { run: function () { node.plain++; } },
                FillTri: { run: function () { node.plain++; } }
            };

            return graphics;
        }

        function render (graphics)
        {
            graphics.renderWebGL({ config: { pathDetailThreshold: 0 } }, graphics, { camera: scene.cameras.main, useCanvas: false });
        }

        it('should ask for the row of the gradient when the style is set', function ()
        {
            var graphics = makeGraphics();

            graphics.fillLinearGradientStyle(0, 0, 100, 0, [ 0xff0000, 0x0000ff ]);

            render(graphics);

            expect(node.rows.length).toBe(1);
            expect(node.rows[0]).toBe(graphics.commandBuffer[graphics.commandBuffer.length - 1]);
        });

        it('should give each corner of a rectangle how far along a linear gradient it is', function ()
        {
            var graphics = makeGraphics();

            graphics.fillLinearGradientStyle(100, 0, 300, 0, [ 0xff0000, 0x0000ff ]);
            graphics.fillRect(100, 50, 400, 80);

            render(graphics);

            var call = node.gradients[0];

            expect(node.plain).toBe(0);
            expect(call.indexes).toEqual([ 0, 1, 2, 2, 3, 0 ]);
            expect(call.vertices).toEqual([ 100, 50, 100, 130, 500, 130, 500, 50 ]);
            expect(call.coords).toEqual([ 0, 0, 0, 0, 2, 0, 2, 0 ]);
            expect(call.inner).toBe(-1);
            expect(call.row).toBe(0.25);
        });

        it('should measure a linear gradient along its line, whatever way it points', function ()
        {
            var graphics = makeGraphics();

            graphics.fillLinearGradientStyle(0, 0, 0, 200, [ 0xff0000, 0x0000ff ]);
            graphics.fillTriangle(0, 0, 50, 100, 0, 200);
            graphics.fillLinearGradientStyle(0, 0, 100, 100, [ 0xff0000, 0x0000ff ]);
            graphics.fillTriangle(0, 0, 100, 100, 100, 0);

            render(graphics);

            expect(node.gradients[0].indexes).toEqual([ 0, 1, 2 ]);
            expect(node.gradients[0].coords).toEqual([ 0, 0, 0.5, 0, 1, 0 ]);
            expect(node.gradients[1].coords).toEqual([ 0, 0, 1, 0, 0.5, 0 ]);
        });

        it('should give each corner the way from the center of a radial gradient', function ()
        {
            var graphics = makeGraphics();

            graphics.fillRadialGradientStyle(100, 100, 20, 60, [ 0xff0000, 0x0000ff ]);
            graphics.fillRect(100, 100, 40, 80);

            render(graphics);

            var call = node.gradients[0];

            expect(call.coords).toEqual([ 0, 0, 0, 2, 1, 2, 1, 0 ]);
            expect(call.inner).toBe(0.5);
        });

        it('should multiply the gradient by white, with the alpha of the object', function ()
        {
            var graphics = makeGraphics();

            graphics.fillLinearGradientStyle(0, 0, 100, 0, [ 0xff0000, 0x0000ff ]);
            graphics.fillRect(0, 0, 10, 10);
            graphics.setAlpha(0.5);

            render(graphics);

            var tint = node.gradients[0].tint;

            expect(tint & 0xffffff).toBe(0xffffff);
            expect(tint >>> 24).toBeGreaterThan(126);
            expect(tint >>> 24).toBeLessThan(129);
        });

        it('should fill a path with the gradient, from where its points are in the Graphics object', function ()
        {
            var graphics = makeGraphics();

            graphics.setPosition(500, 300).setScale(2);
            graphics.fillLinearGradientStyle(0, 0, 100, 0, [ 0xff0000, 0x0000ff ]);
            graphics.fillPoints([ { x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 80 } ], true);

            render(graphics);

            var call = node.gradients[0];

            expect(node.plain).toBe(0);
            expect(call.vertices.slice(0, 6)).toEqual([ 500, 300, 700, 300, 600, 460 ]);
            expect(call.coords.slice(0, 6)).toEqual([ 0, 0, 1, 0, 0.5, 0 ]);
        });

        it('should follow the transforms in the command list', function ()
        {
            var graphics = makeGraphics();

            graphics.translateCanvas(1000, 0);
            graphics.fillLinearGradientStyle(0, 0, 100, 0, [ 0xff0000, 0x0000ff ]);
            graphics.fillRect(0, 0, 50, 10);

            render(graphics);

            expect(node.gradients[0].vertices).toEqual([ 1000, 0, 1000, 10, 1050, 10, 1050, 0 ]);
            expect(node.gradients[0].coords).toEqual([ 0, 0, 0, 0, 0.5, 0, 0.5, 0 ]);
        });

        it('should give a shape its gradient', function ()
        {
            var graphics = makeGraphics(true);

            graphics.fillRadialGradientStyle(100, 100, 0, 50, [ 0xff0000, 0x0000ff ]);
            graphics.fillCircle(100, 100, 50);
            graphics.fillRoundedRect(200, 100, 80, 60, 12);
            graphics.fillEllipse(400, 100, 80, 40);
            graphics.slice(500, 100, 40, 0, 2);
            graphics.fillPath();
            graphics.beginPath();
            graphics.arc(600, 100, 40, 0, 2);
            graphics.fillPath();

            render(graphics);

            expect(node.shapes.length).toBe(5);

            node.shapes.forEach(function (shape)
            {
                expect(shape.gradient).toEqual([ 0.02, 0, 0, 0.02, -2, -2, 0, 0.25 ]);
            });
        });

        it('should not give a shape a gradient when there is none', function ()
        {
            var graphics = makeGraphics(true);

            graphics.fillStyle(0xff0000);
            graphics.fillCircle(100, 100, 50);

            render(graphics);

            expect(node.shapes[0].gradient).toBe(null);
        });

        it('should go back to one color after fillStyle, and after fillGradientStyle', function ()
        {
            var graphics = makeGraphics();

            graphics.fillLinearGradientStyle(0, 0, 100, 0, [ 0xff0000, 0x0000ff ]);
            graphics.fillStyle(0xff0000);
            graphics.fillRect(0, 0, 10, 10);
            graphics.fillLinearGradientStyle(0, 0, 100, 0, [ 0xff0000, 0x0000ff ]);
            graphics.fillGradientStyle(1, 2, 3, 4);
            graphics.fillTriangle(0, 0, 10, 0, 0, 10);
            graphics.fillPoints([ { x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 80 } ], true);

            render(graphics);

            expect(node.gradients.length).toBe(0);
            expect(node.plain).toBe(3);
        });

        it('should draw nothing with a linear gradient which has no length', function ()
        {
            var graphics = makeGraphics(true);

            graphics.fillLinearGradientStyle(50, 50, 50, 50, [ 0xff0000, 0x0000ff ]);
            graphics.fillRect(0, 0, 10, 10);
            graphics.fillTriangle(0, 0, 10, 0, 0, 10);
            graphics.fillCircle(100, 100, 50);
            graphics.fillPoints([ { x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 80 } ], true);

            render(graphics);

            expect(node.rows.length).toBe(0);
            expect(node.gradients.length).toBe(0);
            expect(node.shapes.length).toBe(0);
            expect(node.plain).toBe(0);
        });

        it('should draw nothing with a radial gradient whose radii are the same', function ()
        {
            var graphics = makeGraphics();

            graphics.fillRadialGradientStyle(50, 50, 30, 30, [ 0xff0000, 0x0000ff ]);
            graphics.fillRect(0, 0, 10, 10);

            render(graphics);

            expect(node.gradients.length).toBe(0);
            expect(node.plain).toBe(0);
        });

        it('should carry on with the commands after a fill which drew nothing', function ()
        {
            var graphics = makeGraphics();

            graphics.fillLinearGradientStyle(50, 50, 50, 50, [ 0xff0000, 0x0000ff ]);
            graphics.fillRect(0, 0, 10, 10);
            graphics.fillTriangle(0, 0, 10, 0, 0, 10);
            graphics.fillStyle(0xff0000);
            graphics.fillRect(0, 0, 10, 10);

            render(graphics);

            expect(node.plain).toBe(1);
        });

        it('should use the node which draws shapes when the Submitter has no gradients', function ()
        {
            var graphics = makeGraphics();
            var flat = { batch: function () {} };
            var asked = [];

            graphics.defaultRenderNodes.Submitter = flat;

            graphics.fillLinearGradientStyle(0, 0, 100, 0, [ 0xff0000, 0x0000ff ]);
            graphics.fillRect(0, 0, 10, 10);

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
            expect(node.gradients.length).toBe(1);
        });
    });
});

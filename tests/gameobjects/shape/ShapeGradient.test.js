var helper = require('../../helper');

describe('Shape gradients', function ()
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

    function expectValues (actual, expected)
    {
        expect(actual.length).toBe(expected.length);

        for (var i = 0; i < expected.length; i++)
        {
            expect(actual[i]).toBeCloseTo(expected[i], 6);
        }
    }

    describe('the properties', function ()
    {
        it('should have no gradients by default', function ()
        {
            var shapes = [
                scene.add.rectangle(0, 0, 10, 10, 0xff0000),
                scene.add.circle(0, 0, 10, 0xff0000),
                scene.add.ellipse(0, 0, 10, 10, 0xff0000),
                scene.add.line(0, 0, 0, 0, 10, 10, 0xff0000),
                scene.add.triangle(0, 0, 0, 10, 10, 10, 5, 0, 0xff0000),
                scene.add.star(0, 0, 5, 5, 10, 0xff0000),
                scene.add.polygon(0, 0, [ 0, 0, 10, 0, 10, 10 ], 0xff0000),
                scene.add.grid(0, 0, 64, 64, 32, 32, 0xff0000)
            ];

            shapes.forEach(function (shape)
            {
                expect(shape.fillGradient).toBe(null);
                expect(shape.strokeGradient).toBe(null);
            });
        });
    });

    describe('setFillLinearGradient', function ()
    {
        it('should keep the line and the stops, and fill the Shape', function ()
        {
            var shape = scene.add.rectangle(0, 0, 100, 50);

            expect(shape.isFilled).toBe(false);

            shape.setFillLinearGradient(10, 20, 30, 40, [ 0xff0000, { color: 0x0000ff, alpha: 0.5 } ]);

            var gradient = shape.fillGradient;

            expect(gradient.radial).toBe(false);
            expect([ gradient.x0, gradient.y0, gradient.x1, gradient.y1 ]).toEqual([ 10, 20, 30, 40 ]);
            expect(gradient.stops.offsets).toEqual([ 0, 1 ]);
            expect(gradient.stops.colors).toEqual([ 0xff0000, 0x0000ff ]);
            expect(gradient.stops.alphas).toEqual([ 1, 0.5 ]);
            expect(shape.isFilled).toBe(true);
            expect(shape.strokeGradient).toBe(null);
        });

        it('should return the Shape', function ()
        {
            var shape = scene.add.rectangle(0, 0, 100, 50);

            expect(shape.setFillLinearGradient(0, 0, 100, 0, [ 1, 2 ])).toBe(shape);
        });

        it('should leave the fill color and alpha as they were', function ()
        {
            var shape = scene.add.rectangle(0, 0, 100, 50, 0x112233, 0.5);

            shape.setFillLinearGradient(0, 0, 100, 0, [ 1, 2 ]);

            expect(shape.fillColor).toBe(0x112233);
            expect(shape.fillAlpha).toBe(0.5);
        });
    });

    describe('setFillRadialGradient', function ()
    {
        it('should keep the circles and the stops, and fill the Shape', function ()
        {
            var shape = scene.add.circle(0, 0, 50);

            shape.setFillRadialGradient(50, 40, 5, 50, [ 0xffffff, 0x000000 ]);

            var gradient = shape.fillGradient;

            expect(gradient.radial).toBe(true);
            expect([ gradient.x0, gradient.y0, gradient.r0, gradient.r1 ]).toEqual([ 50, 40, 5, 50 ]);
            expect(gradient.stops.colors).toEqual([ 0xffffff, 0x000000 ]);
            expect(shape.isFilled).toBe(true);
        });

        it('should swap the radii and turn the colors round when the inner radius is the larger', function ()
        {
            var shape = scene.add.circle(0, 0, 50);

            shape.setFillRadialGradient(50, 50, 80, 20, [ 0xff0000, { color: 0x00ff00, offset: 0.25 }, 0x0000ff ]);

            var gradient = shape.fillGradient;

            expect([ gradient.r0, gradient.r1 ]).toEqual([ 20, 80 ]);
            expect(gradient.stops.colors).toEqual([ 0x0000ff, 0x00ff00, 0xff0000 ]);
            expect(gradient.stops.offsets).toEqual([ 0, 0.75, 1 ]);
        });

        it('should return the Shape', function ()
        {
            var shape = scene.add.circle(0, 0, 50);

            expect(shape.setFillRadialGradient(50, 50, 0, 50, [ 1, 2 ])).toBe(shape);
        });
    });

    describe('setStrokeLinearGradient', function ()
    {
        it('should keep the width, the line and the stops, and stroke the Shape', function ()
        {
            var shape = scene.add.rectangle(0, 0, 100, 50);

            expect(shape.isStroked).toBe(false);

            shape.setStrokeLinearGradient(6, 10, 20, 30, 40, [ 0xff0000, 0x0000ff ]);

            var gradient = shape.strokeGradient;

            expect(gradient.radial).toBe(false);
            expect([ gradient.x0, gradient.y0, gradient.x1, gradient.y1 ]).toEqual([ 10, 20, 30, 40 ]);
            expect(gradient.stops.colors).toEqual([ 0xff0000, 0x0000ff ]);
            expect(shape.lineWidth).toBe(6);
            expect(shape.isStroked).toBe(true);
            expect(shape.isFilled).toBe(false);
            expect(shape.fillGradient).toBe(null);
        });

        it('should return the Shape', function ()
        {
            var shape = scene.add.rectangle(0, 0, 100, 50);

            expect(shape.setStrokeLinearGradient(1, 0, 0, 100, 0, [ 1, 2 ])).toBe(shape);
        });
    });

    describe('setStrokeRadialGradient', function ()
    {
        it('should keep the width, the circles and the stops, and stroke the Shape', function ()
        {
            var shape = scene.add.circle(0, 0, 50);

            shape.setStrokeRadialGradient(4, 50, 40, 5, 50, [ 0xffffff, 0x000000 ]);

            var gradient = shape.strokeGradient;

            expect(gradient.radial).toBe(true);
            expect([ gradient.x0, gradient.y0, gradient.r0, gradient.r1 ]).toEqual([ 50, 40, 5, 50 ]);
            expect(shape.lineWidth).toBe(4);
            expect(shape.isStroked).toBe(true);
        });

        it('should not let a radius be negative', function ()
        {
            var shape = scene.add.circle(0, 0, 50);

            shape.setStrokeRadialGradient(4, 50, 40, -5, 50, [ 1, 2 ]);

            expect(shape.strokeGradient.r0).toBe(0);
        });

        it('should return the Shape', function ()
        {
            var shape = scene.add.circle(0, 0, 50);

            expect(shape.setStrokeRadialGradient(1, 0, 0, 0, 10, [ 1, 2 ])).toBe(shape);
        });
    });

    describe('setFillStyle and setStrokeStyle', function ()
    {
        it('should take the fill gradient away with setFillStyle, and leave the other', function ()
        {
            var shape = scene.add.rectangle(0, 0, 100, 50);

            shape.setFillLinearGradient(0, 0, 100, 0, [ 1, 2 ]);
            shape.setStrokeLinearGradient(2, 0, 0, 100, 0, [ 3, 4 ]);

            var stroke = shape.strokeGradient;

            shape.setFillStyle(0x112233);

            expect(shape.fillGradient).toBe(null);
            expect(shape.fillColor).toBe(0x112233);
            expect(shape.isFilled).toBe(true);
            expect(shape.strokeGradient).toBe(stroke);
        });

        it('should take the fill gradient away with setFillStyle and no color, and stop filling', function ()
        {
            var shape = scene.add.rectangle(0, 0, 100, 50);

            shape.setFillLinearGradient(0, 0, 100, 0, [ 1, 2 ]);
            shape.setFillStyle();

            expect(shape.fillGradient).toBe(null);
            expect(shape.isFilled).toBe(false);
        });

        it('should take the stroke gradient away with setStrokeStyle, and leave the other', function ()
        {
            var shape = scene.add.rectangle(0, 0, 100, 50);

            shape.setFillLinearGradient(0, 0, 100, 0, [ 1, 2 ]);
            shape.setStrokeLinearGradient(2, 0, 0, 100, 0, [ 3, 4 ]);

            var fill = shape.fillGradient;

            shape.setStrokeStyle(5, 0x112233);

            expect(shape.strokeGradient).toBe(null);
            expect(shape.lineWidth).toBe(5);
            expect(shape.isStroked).toBe(true);
            expect(shape.fillGradient).toBe(fill);

            shape.setStrokeLinearGradient(2, 0, 0, 100, 0, [ 3, 4 ]);
            shape.setStrokeStyle();

            expect(shape.strokeGradient).toBe(null);
            expect(shape.isStroked).toBe(false);
        });
    });

    describe('the WebGL Renderer', function ()
    {
        var node;
        var strokes;

        //  Gives the Shape a Submitter which keeps what it is given, and a
        //  StrokePath node which does the same. With `sdf` set, the Submitter
        //  draws shapes as well as triangles.
        function prepare (shape, sdf)
        {
            strokes = [];

            node = {
                sdf: !!sdf,
                rows: [],
                gradients: [],
                shapes: [],
                plain: 0,
                getGradientRow: function (drawingContext, stops)
                {
                    this.rows.push(stops);

                    return 5;
                },
                batchGradient: function (drawingContext, indexes, vertices, coords, inner, row, tint)
                {
                    var count = 0;

                    for (var i = 0; i < indexes.length; i++)
                    {
                        count = Math.max(count, indexes[i] + 1);
                    }

                    this.gradients.push({
                        indexes: Array.prototype.slice.call(indexes),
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

            shape.customRenderNodes = {};
            shape.defaultRenderNodes = {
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

            return shape;
        }

        function render (shape, renderer)
        {
            shape.renderWebGL(renderer || {}, shape, { camera: scene.cameras.main, useCanvas: false, renderer: renderer });
        }

        describe('Rectangle', function ()
        {
            it('should fill with a gradient which starts at the top left of the Shape, wherever its origin is', function ()
            {
                var shape = prepare(scene.add.rectangle(400, 300, 200, 100));

                shape.setFillLinearGradient(0, 0, 200, 0, [ 0xff0000, 0x0000ff ]);

                render(shape);

                expect(node.plain).toBe(0);
                expect(node.gradients.length).toBe(1);

                var call = node.gradients[0];

                expect(call.indexes).toEqual([ 0, 1, 2, 2, 3, 0 ]);
                expectValues(call.vertices, [ 300, 250, 300, 350, 500, 350, 500, 250 ]);
                expectValues(call.coords, [ 0, 0, 0, 0, 1, 0, 1, 0 ]);
                expect(call.inner).toBe(-1);
                expect(call.row).toBe(5);

                shape.setOrigin(0, 0);
                node.gradients.length = 0;

                render(shape);

                expectValues(node.gradients[0].vertices, [ 400, 300, 400, 400, 600, 400, 600, 300 ]);
                expectValues(node.gradients[0].coords, [ 0, 0, 0, 0, 1, 0, 1, 0 ]);
            });

            it('should still fill with triangles when the Submitter draws shapes', function ()
            {
                var shape = prepare(scene.add.rectangle(400, 300, 200, 100), true);

                shape.setFillLinearGradient(0, 0, 200, 0, [ 0xff0000, 0x0000ff ]);

                render(shape);

                expect(node.gradients.length).toBe(1);
                expect(node.shapes.length).toBe(0);
            });

            it('should ask for the row of the gradient every time it is drawn', function ()
            {
                var shape = prepare(scene.add.rectangle(400, 300, 200, 100));

                shape.setFillLinearGradient(0, 0, 200, 0, [ 0xff0000, 0x0000ff ]);

                render(shape);
                render(shape);

                expect(node.rows.length).toBe(2);
                expect(node.rows[0]).toBe(shape.fillGradient.stops);
            });

            it('should multiply the gradient by white, with the alpha of the Shape, and not its fill alpha', function ()
            {
                var shape = prepare(scene.add.rectangle(400, 300, 200, 100, 0x112233, 0.1));

                shape.setFillLinearGradient(0, 0, 200, 0, [ 0xff0000, 0x0000ff ]);
                shape.setAlpha(0.5);

                render(shape);

                var tint = node.gradients[0].tint;

                expect(tint & 0xffffff).toBe(0xffffff);
                expect(tint >>> 24).toBeGreaterThan(126);
                expect(tint >>> 24).toBeLessThan(129);
            });

            it('should give a rounded rectangle its gradients, as a shape', function ()
            {
                var shape = prepare(scene.add.rectangle(400, 300, 200, 100), true);

                shape.setRounded(16);
                shape.setFillLinearGradient(0, 0, 200, 0, [ 0xff0000, 0x0000ff ]);
                shape.setStrokeRadialGradient(4, 100, 50, 0, 100, [ 0xffffff, 0x000000 ]);

                render(shape);

                expect(node.gradients.length).toBe(0);
                expect(node.shapes.length).toBe(2);
                expect(node.shapes[0].halfStroke).toBe(0);
                expectValues(node.shapes[0].gradient, [ 0.005, 0, 0, 0, 0.5, 0, -1, 5 ]);
                expect(node.shapes[1].halfStroke).toBe(2);
                expectValues(node.shapes[1].gradient, [ 0.01, 0, 0, 0.01, 0, 0, 0, 5 ]);
            });

            it('should stroke with a gradient, as a shape', function ()
            {
                var shape = prepare(scene.add.rectangle(400, 300, 200, 100, 0x00ff00), true);

                shape.setStrokeLinearGradient(6, 0, 0, 0, 100, [ 0xff0000, 0x0000ff ]);

                render(shape);

                expect(node.plain).toBe(1);
                expect(node.shapes.length).toBe(1);
                expect(node.shapes[0].halfStroke).toBe(3);
                expect(node.shapes[0].tint & 0xffffff).toBe(0xffffff);
                expectValues(node.shapes[0].gradient, [ 0, 0, 0.01, 0, 0.5, 0, -1, 5 ]);
            });

            it('should stroke with a gradient, as a path, when the Submitter only draws triangles', function ()
            {
                var shape = prepare(scene.add.rectangle(400, 300, 200, 100));

                shape.setStrokeLinearGradient(6, 0, 0, 0, 100, [ 0xff0000, 0x0000ff ]);

                render(shape);

                expect(strokes.length).toBe(1);
                expect(strokes[0][3]).toBe(6);
                expect(strokes[0][6] & 0xffffff).toBe(0xffffff);
                expectValues(strokes[0][14], [ 0, 0, 0.01, 0, 0.5, 0, -1, 5 ]);
            });

            it('should draw nothing with a gradient which has no length', function ()
            {
                var shape = prepare(scene.add.rectangle(400, 300, 200, 100), true);

                shape.setFillLinearGradient(50, 50, 50, 50, [ 0xff0000, 0x0000ff ]);
                shape.setStrokeRadialGradient(4, 50, 50, 20, 20, [ 0xff0000, 0x0000ff ]);

                render(shape);

                shape.setRounded(16);

                render(shape);

                prepare(shape, false);

                render(shape);

                expect(node.rows.length).toBe(0);
                expect(node.gradients.length).toBe(0);
                expect(node.shapes.length).toBe(0);
                expect(node.plain).toBe(0);
                expect(strokes.length).toBe(0);
            });

            it('should still draw the fill when the stroke gradient has no length', function ()
            {
                var shape = prepare(scene.add.rectangle(400, 300, 200, 100, 0x00ff00), true);

                shape.setStrokeLinearGradient(4, 50, 50, 50, 50, [ 0xff0000, 0x0000ff ]);

                render(shape);

                expect(node.plain).toBe(1);
                expect(node.shapes.length).toBe(0);
            });

            it('should go back to its color after setFillStyle', function ()
            {
                var shape = prepare(scene.add.rectangle(400, 300, 200, 100));

                shape.setFillLinearGradient(0, 0, 200, 0, [ 0xff0000, 0x0000ff ]);
                shape.setFillStyle(0x00ff00);

                render(shape);

                expect(node.gradients.length).toBe(0);
                expect(node.plain).toBe(1);
            });

            it('should use the node which draws shapes when the Submitter has no gradients', function ()
            {
                var shape = prepare(scene.add.rectangle(400, 300, 200, 100));
                var shapeNode = node;
                var asked = [];

                shape.defaultRenderNodes.Submitter = { batch: function () {} };
                shape.setFillLinearGradient(0, 0, 200, 0, [ 0xff0000, 0x0000ff ]);

                render(shape, {
                    renderNodes: {
                        getNode: function (name)
                        {
                            asked.push(name);

                            return shapeNode;
                        }
                    }
                });

                expect(asked).toEqual([ 'BatchHandlerShape' ]);
                expect(shapeNode.rows.length).toBe(1);
                expect(shapeNode.gradients.length).toBe(1);
            });
        });

        describe('Arc', function ()
        {
            it('should give a circle its gradients, as a shape', function ()
            {
                var shape = prepare(scene.add.circle(400, 300, 50), true);

                shape.setFillRadialGradient(50, 50, 0, 50, [ 0xffffff, 0x000000 ]);
                shape.setStrokeLinearGradient(4, 0, 0, 100, 0, [ 0xff0000, 0x0000ff ]);

                render(shape);

                expect(node.shapes.length).toBe(2);
                expect(node.shapes[0].halfStroke).toBe(0);
                expectValues(node.shapes[0].gradient, [ 0.02, 0, 0, 0.02, 0, 0, 0, 5 ]);
                expect(node.shapes[1].halfStroke).toBe(2);
                expectValues(node.shapes[1].gradient, [ 0.01, 0, 0, 0, 0.5, 0, -1, 5 ]);
            });

            it('should not give a circle a gradient when it has none', function ()
            {
                var shape = prepare(scene.add.circle(400, 300, 50, 0xff0000), true);

                render(shape);

                expect(node.shapes.length).toBe(1);
                expect(node.shapes[0].gradient).toBe(undefined);
            });

            it('should fill a circle with a gradient, as a path, when the Submitter only draws triangles', function ()
            {
                var shape = prepare(scene.add.circle(400, 300, 50));

                shape.setFillRadialGradient(50, 50, 0, 50, [ 0xffffff, 0x000000 ]);
                shape.setStrokeLinearGradient(4, 0, 0, 100, 0, [ 0xff0000, 0x0000ff ]);

                render(shape);

                expect(node.plain).toBe(0);
                expect(node.gradients.length).toBe(1);

                var call = node.gradients[0];

                expect(call.inner).toBe(0);
                expect(call.indexes).toEqual(Array.prototype.slice.call(shape.pathIndexes));

                // The first point of the path is at the right of the circle,
                // which is the outer circle of the gradient.
                expect(call.vertices[0]).toBeCloseTo(450, 4);
                expect(call.vertices[1]).toBeCloseTo(300, 4);
                expect(call.coords[0]).toBeCloseTo(1, 6);
                expect(call.coords[1]).toBeCloseTo(0, 6);

                expect(strokes.length).toBe(1);
                expectValues(strokes[0][14], [ 0.01, 0, 0, 0, 0.5, 0, -1, 5 ]);
            });
        });

        describe('Ellipse', function ()
        {
            it('should give an ellipse its gradients, as a shape', function ()
            {
                var shape = prepare(scene.add.ellipse(400, 300, 200, 100), true);

                shape.setFillLinearGradient(0, 0, 200, 0, [ 0xff0000, 0x0000ff ]);
                shape.setStrokeLinearGradient(4, 0, 0, 0, 100, [ 0xff0000, 0x0000ff ]);

                render(shape);

                expect(node.shapes.length).toBe(2);
                expectValues(node.shapes[0].gradient, [ 0.005, 0, 0, 0, 0.5, 0, -1, 5 ]);
                expectValues(node.shapes[1].gradient, [ 0, 0, 0.01, 0, 0.5, 0, -1, 5 ]);
            });
        });

        describe('Line', function ()
        {
            it('should stroke with a gradient, as a shape', function ()
            {
                var shape = prepare(scene.add.line(400, 300, 0, 0, 200, 0, 0xff0000), true);

                shape.setLineWidth(8);
                shape.setStrokeLinearGradient(8, 0, 0, 200, 0, [ 0xff0000, 0x0000ff ]);

                render(shape);

                expect(node.shapes.length).toBe(1);
                expect(node.shapes[0].kind).toBe(1);
                expect(node.shapes[0].tint & 0xffffff).toBe(0xffffff);
                expectValues(node.shapes[0].gradient, [ 0.005, 0, 0, 0, 0.5, 0, -1, 5 ]);
            });

            it('should stroke with a gradient, as a path, when the Submitter only draws triangles', function ()
            {
                var shape = prepare(scene.add.line(400, 300, 0, 0, 200, 0, 0xff0000));

                shape.setStrokeLinearGradient(8, 0, 0, 200, 0, [ 0xff0000, 0x0000ff ]);

                render(shape);

                expect(strokes.length).toBe(1);
                expectValues(strokes[0][strokes[0].length - 1], [ 0.005, 0, 0, 0, 0.5, 0, -1, 5 ]);
            });

            it('should draw nothing with a gradient which has no length', function ()
            {
                var shape = prepare(scene.add.line(400, 300, 0, 0, 200, 0, 0xff0000), true);

                shape.setStrokeLinearGradient(8, 10, 10, 10, 10, [ 0xff0000, 0x0000ff ]);

                render(shape);

                expect(node.shapes.length).toBe(0);
                expect(strokes.length).toBe(0);
            });
        });

        describe('Triangle', function ()
        {
            it('should fill with a gradient, from where its corners are in the Shape', function ()
            {
                var shape = prepare(scene.add.triangle(400, 300, 0, 100, 100, 100, 50, 0));

                shape.setFillLinearGradient(0, 0, 0, 100, [ 0xff0000, 0x0000ff ]);
                shape.setStrokeLinearGradient(4, 0, 0, 100, 0, [ 0xff0000, 0x0000ff ]);

                render(shape);

                expect(node.plain).toBe(0);
                expect(node.gradients.length).toBe(1);

                var call = node.gradients[0];

                expect(call.indexes).toEqual([ 0, 1, 2 ]);
                expectValues(call.vertices, [ 350, 350, 450, 350, 400, 250 ]);
                expectValues(call.coords, [ 1, 0, 1, 0, 0, 0 ]);

                expect(strokes.length).toBe(1);
                expectValues(strokes[0][14], [ 0.01, 0, 0, 0, 0.5, 0, -1, 5 ]);
            });

            it('should draw no fill with a gradient which has no length', function ()
            {
                var shape = prepare(scene.add.triangle(400, 300, 0, 100, 100, 100, 50, 0));

                shape.setFillLinearGradient(10, 10, 10, 10, [ 0xff0000, 0x0000ff ]);

                render(shape);

                expect(node.gradients.length).toBe(0);
                expect(node.plain).toBe(0);
            });
        });

        describe('Star, Polygon and Curve', function ()
        {
            function check (shape)
            {
                prepare(shape, true);

                shape.setFillLinearGradient(0, 0, 100, 0, [ 0xff0000, 0x0000ff ]);
                shape.setStrokeRadialGradient(3, 0, 0, 0, 50, [ 0xff0000, 0x0000ff ]);

                render(shape);

                var dx = shape._displayOriginX;
                var dy = shape._displayOriginY;

                expect(node.plain).toBe(0);
                expect(node.gradients.length).toBe(1);

                var call = node.gradients[0];

                expect(call.indexes).toEqual(Array.prototype.slice.call(shape.pathIndexes));
                expect(call.inner).toBe(-1);

                // Each point is as far along the gradient as it is across the Shape.
                for (var i = 0; i < call.coords.length; i += 2)
                {
                    expect(call.coords[i]).toBeCloseTo(shape.pathData[i] / 100, 5);
                    expect(call.vertices[i]).toBeCloseTo(shape.x + shape.pathData[i] - dx, 3);
                }

                expect(strokes.length).toBe(1);
                expect(strokes[0][3]).toBe(3);
                expectValues(strokes[0][14], [ 0.02, 0, 0, 0.02, dx / 50, dy / 50, 0, 5 ]);
            }

            it('should give a Star its gradients', function ()
            {
                check(scene.add.star(400, 300, 5, 20, 50));
            });

            it('should give a Polygon its gradients', function ()
            {
                check(scene.add.polygon(400, 300, [ 0, 0, 100, 0, 100, 80, 50, 40, 0, 80 ]));
            });

            it('should give a Curve its gradients', function ()
            {
                var curve = new helper.Phaser.Curves.Spline([ 0, 0, 50, 80, 100, 0 ]);

                var shape = prepare(scene.add.curve(400, 300, curve), true);

                shape.setFillLinearGradient(0, 0, 100, 0, [ 0xff0000, 0x0000ff ]);
                shape.setStrokeLinearGradient(3, 0, 0, 100, 0, [ 0xff0000, 0x0000ff ]);

                render(shape);

                expect(node.plain).toBe(0);
                expect(node.gradients.length).toBe(1);
                expect(strokes.length).toBe(1);

                // Both gradients are measured from the same place.
                var call = node.gradients[0];
                var values = strokes[0][14];

                expect(values[0]).toBeCloseTo(0.01, 6);
                expect(values[6]).toBe(-1);

                for (var i = 0; i < call.coords.length; i += 2)
                {
                    expect(call.coords[i]).toBeCloseTo(shape.pathData[i] / 100, 5);
                }
            });
        });

        describe('Grid', function ()
        {
            it('should give every cell its part of one gradient across the Grid', function ()
            {
                var shape = prepare(scene.add.grid(400, 300, 200, 100, 100, 50));

                shape.cellPadding = 0;
                shape.setFillLinearGradient(0, 0, 200, 0, [ 0xff0000, 0x0000ff ]);

                render(shape);

                expect(node.plain).toBe(0);
                expect(node.gradients.length).toBe(4);
                expectValues(node.gradients[0].vertices, [ 300, 250, 300, 300, 400, 300, 400, 250 ]);
                expectValues(node.gradients[0].coords, [ 0, 0, 0, 0, 0.5, 0, 0.5, 0 ]);
                expectValues(node.gradients[1].coords, [ 0.5, 0, 0.5, 0, 1, 0, 1, 0 ]);
                expectValues(node.gradients[3].vertices, [ 400, 300, 400, 350, 500, 350, 500, 300 ]);

                // With the padding it has by default, each cell is half a pixel smaller all round.
                shape.cellPadding = 0.5;
                node.gradients.length = 0;

                render(shape);

                expectValues(node.gradients[0].vertices, [ 300.5, 250.5, 300.5, 299.5, 399.5, 299.5, 399.5, 250.5 ]);
                expectValues(node.gradients[0].coords, [ 0.0025, 0, 0.0025, 0, 0.4975, 0, 0.4975, 0 ]);
            });

            it('should not give the alternate cells the gradient', function ()
            {
                var shape = prepare(scene.add.grid(400, 300, 200, 100, 100, 50, 0xff0000, 1));

                shape.setAltFillStyle(0x00ff00, 1);
                shape.setFillLinearGradient(0, 0, 200, 0, [ 0xff0000, 0x0000ff ]);

                render(shape);

                expect(node.gradients.length).toBe(2);
                expect(node.plain).toBe(2);
            });

            it('should draw its lines with the stroke gradient', function ()
            {
                var shape = prepare(scene.add.grid(400, 300, 200, 100, 100, 50, 0xff0000, 1));

                shape.setStrokeLinearGradient(2, 0, 0, 0, 100, [ 0xff0000, 0x0000ff ]);

                render(shape);

                // The four cells, with their color.
                expect(node.plain).toBe(4);

                // And a line down the middle, and one across.
                expect(node.gradients.length).toBe(2);
                expectValues(node.gradients[0].vertices, [ 399, 250, 399, 350, 401, 350, 401, 250 ]);
                expectValues(node.gradients[0].coords, [ 0, 0, 1, 0, 1, 0, 0, 0 ]);
                expectValues(node.gradients[1].coords, [ 0.49, 0, 0.51, 0, 0.51, 0, 0.49, 0 ]);
            });

            it('should draw no cells with a gradient which has no length', function ()
            {
                var shape = prepare(scene.add.grid(400, 300, 200, 100, 100, 50, 0xff0000, 1));

                shape.setFillLinearGradient(10, 10, 10, 10, [ 0xff0000, 0x0000ff ]);
                shape.setStrokeRadialGradient(2, 10, 10, 5, 5, [ 0xff0000, 0x0000ff ]);

                render(shape);

                expect(node.gradients.length).toBe(0);
                expect(node.plain).toBe(0);
            });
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

            var nothing = function () {};

            ctx = {
                save: nothing,
                restore: nothing,
                setTransform: nothing,
                transform: nothing,
                translate: nothing,
                beginPath: nothing,
                closePath: nothing,
                moveTo: nothing,
                lineTo: nothing,
                arc: nothing,
                arcTo: nothing,
                rect: nothing,
                ellipse: nothing,
                fill: function () { calls.push([ 'fill', ctx.fillStyle ]); },
                stroke: function () { calls.push([ 'stroke', ctx.strokeStyle, ctx.lineWidth ]); },
                fillRect: function () { calls.push([ 'fillRect', ctx.fillStyle ]); },
                strokeRect: function () { calls.push([ 'strokeRect', ctx.strokeStyle, ctx.lineWidth ]); },
                createLinearGradient: function () { return makeGradient('linear', Array.prototype.slice.call(arguments)); },
                createRadialGradient: function () { return makeGradient('radial', Array.prototype.slice.call(arguments)); }
            };
        });

        function render (shape)
        {
            shape.renderCanvas({ currentContext: ctx, blendModes: [ 'source-over' ], antialias: true }, shape, scene.cameras.main, null);
        }

        function styleOf (name)
        {
            for (var i = 0; i < calls.length; i++)
            {
                if (calls[i][0].indexOf(name) === 0)
                {
                    return calls[i][1];
                }
            }

            return null;
        }

        it('should fill a Rectangle with a gradient which starts at its top left', function ()
        {
            var shape = scene.add.rectangle(400, 300, 200, 100);

            shape.setFillLinearGradient(0, 0, 200, 0, [ 0xff0000, { color: 0x00ff80, alpha: 0.5 } ]);

            render(shape);

            var style = styleOf('fill');

            expect(style.type).toBe('linear');
            expect(style.args).toEqual([ -100, -50, 100, -50 ]);
            expect(style.stops).toEqual([ [ 0, 'rgba(255,0,0,1)' ], [ 1, 'rgba(0,255,128,0.5)' ] ]);
        });

        it('should stroke a Rectangle with a gradient, at the width given', function ()
        {
            var shape = scene.add.rectangle(400, 300, 200, 100);

            shape.setStrokeRadialGradient(6, 100, 50, 10, 120, [ 0xffffff, 0x000000 ]);

            render(shape);

            expect(calls.length).toBe(1);
            expect(calls[0][0].indexOf('stroke')).toBe(0);
            expect(calls[0][1].type).toBe('radial');
            expect(calls[0][1].args).toEqual([ 0, 0, 10, 0, 0, 120 ]);
            expect(calls[0][2]).toBe(6);
        });

        it('should go back to the color of the Shape after setFillStyle', function ()
        {
            var shape = scene.add.rectangle(400, 300, 200, 100);

            shape.setFillLinearGradient(0, 0, 200, 0, [ 1, 2 ]);
            shape.setFillStyle(0x112233);

            render(shape);

            expect(styleOf('fill')).toBe('rgba(17,34,51,1)');
        });

        it('should give the other Shapes their gradients', function ()
        {
            var shapes = [
                scene.add.circle(400, 300, 50),
                scene.add.ellipse(400, 300, 100, 100),
                scene.add.triangle(400, 300, 0, 100, 100, 100, 50, 0),
                scene.add.star(400, 300, 5, 20, 50),
                scene.add.polygon(400, 300, [ 0, 0, 100, 0, 100, 100, 0, 100 ])
            ];

            shapes.forEach(function (shape)
            {
                calls.length = 0;

                shape.setFillLinearGradient(0, 0, 100, 0, [ 1, 2 ]);
                shape.setStrokeLinearGradient(3, 0, 0, 0, 100, [ 3, 4 ]);

                render(shape);

                var dx = shape._displayOriginX;
                var dy = shape._displayOriginY;

                expect(styleOf('fill').args).toEqual([ -dx, -dy, 100 - dx, -dy ]);
                expect(styleOf('stroke').args).toEqual([ -dx, -dy, -dx, 100 - dy ]);
            });
        });

        it('should stroke a Line with a gradient', function ()
        {
            var shape = scene.add.line(400, 300, 0, 0, 200, 0, 0xff0000);

            shape.setStrokeLinearGradient(4, 0, 0, 200, 0, [ 1, 2 ]);

            render(shape);

            expect(styleOf('stroke').type).toBe('linear');
        });

        it('should fill the cells of a Grid with the gradient, but not the alternate cells', function ()
        {
            var shape = scene.add.grid(400, 300, 200, 100, 100, 50, 0xff0000, 1);

            shape.setAltFillStyle(0x00ff00, 1);
            shape.setFillLinearGradient(0, 0, 200, 0, [ 1, 2 ]);

            render(shape);

            var fills = calls.filter(function (call) { return call[0] === 'fillRect'; });

            expect(fills.length).toBe(4);
            expect(fills[0][1].type).toBe('linear');
            expect(fills[0][1].args).toEqual([ -100, -50, 100, -50 ]);
            expect(fills[1][1]).toBe(fills[0][1]);
            expect(fills[2][1]).toBe('rgba(0,255,0,1)');
            expect(fills[3][1]).toBe('rgba(0,255,0,1)');
        });

        it('should draw the lines of a Grid with the stroke gradient', function ()
        {
            var shape = scene.add.grid(400, 300, 200, 100, 100, 50, 0xff0000, 1);

            shape.setStrokeLinearGradient(2, 0, 0, 0, 100, [ 1, 2 ]);

            render(shape);

            var style = styleOf('stroke');

            expect(style.type).toBe('linear');
            expect(style.args).toEqual([ -100, -50, -100, 50 ]);
        });
    });
});

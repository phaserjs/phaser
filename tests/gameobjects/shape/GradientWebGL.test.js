var CreateGradient = require('../../../src/gameobjects/graphics/CreateGradient');
var GradientWebGL = require('../../../src/gameobjects/shape/GradientWebGL');

describe('GradientWebGL', function ()
{
    var submitter;

    beforeEach(function ()
    {
        submitter = {
            asked: [],
            batchGradient: function () {},
            getGradientRow: function (drawingContext, stops)
            {
                this.asked.push([ drawingContext, stops ]);

                return 9;
            }
        };
    });

    it('should return the values of the gradient, with the row its colors are in', function ()
    {
        var gradient = CreateGradient(false, 0, 0, 200, 0, [ 0xff0000, 0x0000ff ]);
        var context = {};

        var result = GradientWebGL(context, submitter, gradient, 1, 0, 0);

        expect(result.values).toEqual([ 0.005, 0, 0, 0, -0, 0, -1, 9 ]);
        expect(submitter.asked.length).toBe(1);
        expect(submitter.asked[0][0]).toBe(context);
        expect(submitter.asked[0][1]).toBe(gradient.stops);
    });

    it('should take the offset from where the gradient is', function ()
    {
        var gradient = CreateGradient(false, 0, 0, 200, 0, [ 0xff0000, 0x0000ff ]);

        var result = GradientWebGL({}, submitter, gradient, 1, 100, 50);

        expect(result.values).toEqual([ 0.005, 0, 0, 0, 0.5, 0, -1, 9 ]);
    });

    it('should return the values of a radial gradient', function ()
    {
        var gradient = CreateGradient(true, 100, 100, 10, 60, [ 0xff0000, 0x0000ff ]);

        var result = GradientWebGL({}, submitter, gradient, 1, 0, 0);

        expect(result.values).toEqual([ 0.02, 0, 0, 0.02, -2, -2, 0.2, 9 ]);
    });

    it('should return white, with the alpha given, as the tint', function ()
    {
        var gradient = CreateGradient(false, 0, 0, 200, 0, [ 0xff0000, 0x0000ff ]);

        var result = GradientWebGL({}, submitter, gradient, 0.5, 0, 0);

        expect(result.tint & 0xffffff).toBe(0xffffff);
        expect(result.tint >>> 24).toBeGreaterThan(126);
        expect(result.tint >>> 24).toBeLessThan(129);
    });

    it('should return the Submitter as the node, when it draws gradients', function ()
    {
        var gradient = CreateGradient(false, 0, 0, 200, 0, [ 0xff0000, 0x0000ff ]);

        expect(GradientWebGL({}, submitter, gradient, 1, 0, 0).node).toBe(submitter);
    });

    it('should return the node which draws shapes, when the Submitter has no gradients', function ()
    {
        var gradient = CreateGradient(false, 0, 0, 200, 0, [ 0xff0000, 0x0000ff ]);
        var asked = [];

        var context = {
            renderer: {
                renderNodes: {
                    getNode: function (name)
                    {
                        asked.push(name);

                        return submitter;
                    }
                }
            }
        };

        var flat = { batch: function () {} };
        var result = GradientWebGL(context, flat, gradient, 1, 0, 0);

        expect(asked).toEqual([ 'BatchHandlerShape' ]);
        expect(result.node).toBe(submitter);
        expect(result.values[7]).toBe(9);
    });

    it('should return null for a gradient which has no length, and not ask for a row', function ()
    {
        expect(GradientWebGL({}, submitter, CreateGradient(false, 50, 50, 50, 50, [ 1, 2 ]), 1, 0, 0)).toBe(null);
        expect(GradientWebGL({}, submitter, CreateGradient(true, 50, 50, 30, 30, [ 1, 2 ]), 1, 0, 0)).toBe(null);
        expect(submitter.asked.length).toBe(0);
    });

    it('should keep the gradient of the fill and of the stroke apart', function ()
    {
        var fillGradient = CreateGradient(false, 0, 0, 200, 0, [ 0xff0000, 0x0000ff ]);
        var strokeGradient = CreateGradient(false, 0, 0, 0, 100, [ 0xffffff, 0x000000 ]);

        var fill = GradientWebGL({}, submitter, fillGradient, 1, 0, 0);
        var stroke = GradientWebGL({}, submitter, strokeGradient, 1, 0, 0, true);

        expect(stroke).not.toBe(fill);
        expect(stroke.values).not.toBe(fill.values);
        expect(fill.values[0]).toBe(0.005);
        expect(stroke.values[2]).toBe(0.01);
    });
});

var ExternRender = require('../../../src/gameobjects/extern/ExternRender');

describe('ExternRender', function ()
{
    it('should be importable', function ()
    {
        expect(ExternRender).toBeDefined();
    });

    it('should export a renderWebGL property', function ()
    {
        expect(ExternRender).toHaveProperty('renderWebGL');
        expect(typeof ExternRender.renderWebGL).toBe('function');
    });

    it('should export a renderCanvas property', function ()
    {
        expect(ExternRender).toHaveProperty('renderCanvas');
        expect(typeof ExternRender.renderCanvas).toBe('function');
    });

    it('should draw nothing, and not throw, under the Canvas Renderer', function ()
    {
        var src = { render: vi.fn() };
        var camera = { addToRenderList: vi.fn() };

        expect(function ()
        {
            ExternRender.renderCanvas({}, src, camera);
        }).not.toThrow();

        expect(src.render).not.toHaveBeenCalled();
    });
});

var helper = require('../../helper');

describe('Graphics and Shape clean alpha', function ()
{
    var scene;

    beforeEach(async function ()
    {
        scene = await helper.createGame();
    });

    afterEach(function ()
    {
        scene.renderer = null;

        helper.destroyGame();
    });

    //  Enough of the WebGL Renderer to enable filters.
    function useWebGL ()
    {
        scene.renderer = {
            gl: {},
            getMaxTextureSize: function () { return 4096; }
        };
    }

    it('should be off by default', function ()
    {
        expect(scene.make.graphics().cleanAlpha).toBe(false);
        expect(scene.add.rectangle(0, 0, 10, 10).cleanAlpha).toBe(false);
    });

    it('should be set by the Graphics options', function ()
    {
        expect(scene.make.graphics({ cleanAlpha: true }).cleanAlpha).toBe(true);
        expect(scene.make.graphics({ cleanAlpha: false }).cleanAlpha).toBe(false);
    });

    it('should not need the WebGL Renderer to be set', function ()
    {
        var graphics = scene.make.graphics({ cleanAlpha: true });
        var star = scene.add.star(0, 0, 5, 10, 20).setCleanAlpha();

        expect(graphics.filterCamera).toBe(null);
        expect(star.cleanAlpha).toBe(true);
        expect(star.filterCamera).toBe(null);
    });

    it('should enable filters on a Graphics object in WebGL, and render before them', function ()
    {
        useWebGL();

        var graphics = scene.make.graphics({ cleanAlpha: true });

        expect(graphics.filterCamera).not.toBe(null);
        expect(graphics._renderSteps).toEqual([ graphics.renderWebGLCleanAlpha, graphics.renderWebGLFilters, graphics.renderWebGL ]);
    });

    it('should enable filters on a Shape in WebGL, and render before them', function ()
    {
        useWebGL();

        var rectangle = scene.add.rectangle(0, 0, 10, 10);

        expect(rectangle.setCleanAlpha()).toBe(rectangle);
        expect(rectangle.filterCamera).not.toBe(null);
        expect(rectangle._renderSteps).toEqual([ rectangle.renderWebGLCleanAlpha, rectangle.renderWebGLFilters, rectangle.renderWebGL ]);
    });

    it('should not draw a filter for an object with an alpha of 1', function ()
    {
        useWebGL();

        var graphics = scene.make.graphics({ cleanAlpha: true });

        expect(graphics.willRenderFilters()).toBe(false);
    });

    it('should give the alpha to the filter camera while the object is drawn', function ()
    {
        useWebGL();

        var graphics = scene.make.graphics({ cleanAlpha: true });
        var seen = null;

        graphics.setAlpha(0.4);

        // Stand in for the step which draws the filters.
        graphics._renderSteps[1] = function (renderer, gameObject)
        {
            seen = {
                alpha: gameObject.alpha,
                cameraAlpha: gameObject.filterCamera.alpha,
                willRender: gameObject.willRenderFilters()
            };
        };

        graphics.renderWebGLStep(scene.renderer, graphics, { camera: scene.cameras.main }, null, 0);

        expect(seen.alpha).toBe(1);
        expect(seen.cameraAlpha).toBeCloseTo(0.4, 6);
        expect(seen.willRender).toBe(true);
        expect(graphics.alpha).toBeCloseTo(0.4, 6);
        expect(graphics.filterCamera.alpha).toBe(1);
        expect(graphics.willRenderFilters()).toBe(false);
    });
});

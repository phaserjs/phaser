var helper = require('../../helper');

describe('Filters.renderWebGLFilters', function ()
{
    var scene;
    var camera;
    var renderer;
    var runs;

    var TransformMatrix = helper.Phaser.GameObjects.Components.TransformMatrix;

    beforeEach(async function ()
    {
        scene = await helper.createGame();

        camera = scene.cameras.main;

        runs = [];

        //  Enough of the WebGL Renderer to enable filters, and to keep
        //  what the filter camera was given when it was asked to draw.
        renderer = {
            gl: {},
            getMaxTextureSize: function () { return 4096; },
            cameraRenderNode: {
                run: function (drawingContext, children, filterCamera, transformMatrix, forceFramebuffer, renderStep)
                {
                    runs.push({
                        child: children[0],
                        filterCamera: filterCamera,
                        filterMatrix: filterCamera.matrix.matrix.slice(0, 6),
                        transform: transformMatrix.matrix.slice(0, 6),
                        forceFramebuffer: forceFramebuffer,
                        renderStep: renderStep,
                        scrollFactorX: children[0].scrollFactorX,
                        scrollFactorY: children[0].scrollFactorY
                    });
                }
            }
        };

        scene.renderer = renderer;
    });

    afterEach(function ()
    {
        scene.renderer = null;

        helper.destroyGame();
    });

    function makeGraphics (x, y)
    {
        var graphics = scene.make.graphics({ x: x, y: y }, false);

        graphics.enableFilters();
        graphics.filtersForceComposite = true;

        return graphics;
    }

    function render (gameObject, useCanvas, parentMatrix)
    {
        camera.preRender();

        gameObject.renderWebGLFilters(renderer, gameObject, { camera: camera, useCanvas: useCanvas }, parentMatrix, 0);

        return runs[runs.length - 1];
    }

    function expectMatrix (actual, expected)
    {
        for (var i = 0; i < 6; i++)
        {
            expect(actual[i]).toBeCloseTo(expected[i], 6);
        }
    }

    it('should focus a Graphics object on the context', function ()
    {
        var graphics = makeGraphics(100, 100);

        expect(graphics.filtersFocusContext).toBe(true);
    });

    it('should draw the object with its filter camera, to a framebuffer', function ()
    {
        var graphics = makeGraphics(100, 100);
        var run = render(graphics, true);

        expect(runs.length).toBe(1);
        expect(run.child).toBe(graphics);
        expect(run.filterCamera).toBe(graphics.filterCamera);
        expect(run.forceFramebuffer).toBe(true);
        expect(run.renderStep).toBe(1);
    });

    it('should give the filter camera the view of the camera', function ()
    {
        var graphics = makeGraphics(100, 100);

        camera.setScroll(120, 80).setZoom(1.5).setRotation(0.3);

        var run = render(graphics, true);

        expectMatrix(run.filterMatrix, camera.matrix.matrix);
    });

    describe('when the camera is not at the top left of the game', function ()
    {
        it('should put the texture where the camera is, when the camera draws to the canvas', function ()
        {
            var graphics = makeGraphics(100, 100);

            camera.setViewport(100, 50, 600, 400);

            var run = render(graphics, true);

            expectMatrix(run.transform, [ 1, 0, 0, 1, 100, 50 ]);
        });

        it('should not move the texture when the camera draws to a framebuffer', function ()
        {
            var graphics = makeGraphics(100, 100);

            camera.setViewport(100, 50, 600, 400);

            var run = render(graphics, false);

            expectMatrix(run.transform, [ 1, 0, 0, 1, 0, 0 ]);
        });

        it('should not move the texture when the camera is drawn to a texture of its own', function ()
        {
            var graphics = makeGraphics(100, 100);

            camera.setViewport(100, 50, 600, 400);
            camera.forceComposite = true;

            var run = render(graphics, true);

            expectMatrix(run.transform, [ 1, 0, 0, 1, 0, 0 ]);
        });

        it('should not move the texture when the camera is at the top left', function ()
        {
            var graphics = makeGraphics(100, 100);
            var run = render(graphics, true);

            expectMatrix(run.transform, [ 1, 0, 0, 1, 0, 0 ]);
        });
    });

    describe('when the object has a scroll factor', function ()
    {
        it('should move the filter camera by the part of the scroll the object does not follow', function ()
        {
            var graphics = makeGraphics(100, 100);

            graphics.setScrollFactor(0.5, 0.25);
            camera.setScroll(120, 80);

            var run = render(graphics, true);
            var expected = new TransformMatrix().copyWithScrollFactorFrom(camera.matrix, 120, 80, 0.5, 0.25);

            expectMatrix(run.filterMatrix, expected.matrix);
            expect(run.filterMatrix[4] - camera.matrix.matrix[4]).toBeCloseTo(60, 6);
            expect(run.filterMatrix[5] - camera.matrix.matrix[5]).toBeCloseTo(60, 6);
        });

        it('should hold an object with a scroll factor of 0 still', function ()
        {
            var graphics = makeGraphics(100, 100);

            graphics.setScrollFactor(0);

            var before = render(graphics, true).filterMatrix;

            camera.setScroll(300, -200);

            var after = render(graphics, true).filterMatrix;

            expectMatrix(after, before);
        });

        it('should follow the zoom and rotation of the camera', function ()
        {
            var graphics = makeGraphics(100, 100);

            graphics.setScrollFactor(0.5, 0.25);
            camera.setScroll(120, 80).setZoom(1.5).setRotation(0.3);

            var run = render(graphics, true);
            var expected = new TransformMatrix().copyWithScrollFactorFrom(camera.matrix, 120, 80, 0.5, 0.25);

            expectMatrix(run.filterMatrix, expected.matrix);
        });

        it('should draw the object with a scroll factor of 1, and put its own back', function ()
        {
            var graphics = makeGraphics(100, 100);

            graphics.setScrollFactor(0.5, 0.25);
            camera.setScroll(120, 80);

            var run = render(graphics, true);

            expect(run.scrollFactorX).toBe(1);
            expect(run.scrollFactorY).toBe(1);
            expect(graphics.scrollFactorX).toBe(0.5);
            expect(graphics.scrollFactorY).toBe(0.25);
        });

        it('should not move the filter camera for a scroll factor of 1', function ()
        {
            var graphics = makeGraphics(100, 100);

            camera.setScroll(120, 80);

            var run = render(graphics, true);

            expectMatrix(run.filterMatrix, camera.matrix.matrix);
        });

        it('should apply the scroll factor before the transform of a Container', function ()
        {
            var graphics = makeGraphics(0, 0);
            var container = scene.add.container(300, 200, [ graphics ]);

            container.setScale(0.8).setRotation(0.2);

            // The Container gives its scroll factor to its children while it renders them.
            graphics.setScrollFactor(0.5);
            camera.setScroll(60, 40);

            var run = render(graphics, true);
            var expected = new TransformMatrix().copyWithScrollFactorFrom(camera.matrix, 60, 40, 0.5, 0.5);

            expected.multiply(container.getWorldTransformMatrix());

            expectMatrix(run.filterMatrix, expected.matrix);
        });

        it('should render an object which has no scroll factor', function ()
        {
            var graphics = scene.make.graphics({ x: 100, y: 100 }, false);
            var layer = scene.add.layer([ graphics ]);

            layer.enableFilters();
            layer.filtersForceComposite = true;

            camera.setScroll(120, 80);

            var run = render(layer, true);

            expect(runs.length).toBe(1);

            run.filterMatrix.forEach(function (value)
            {
                expect(isNaN(value)).toBe(false);
            });

            expectMatrix(run.filterMatrix, camera.matrix.matrix);
        });
    });

    describe('when the filters focus on the object', function ()
    {
        it('should leave the filter camera alone, and put the scroll factor in the transform', function ()
        {
            var rectangle = scene.add.rectangle(400, 300, 200, 100, 0xff0000);

            rectangle.enableFilters();
            rectangle.filtersForceComposite = true;
            rectangle.filtersFocusContext = false;
            rectangle.setScrollFactor(0.5);

            camera.setScroll(120, 80);
            camera.setViewport(100, 50, 600, 400);

            var run = render(rectangle, true);

            // The top left of the rectangle, where the camera shows it.
            expect(run.transform[4]).toBeCloseTo(300 - 60 + 100, 6);
            expect(run.transform[5]).toBeCloseTo(250 - 40 + 50, 6);
            expect(run.scrollFactorX).toBe(1);
            expect(rectangle.scrollFactorX).toBe(0.5);
        });
    });
});

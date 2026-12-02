var helper = require('../../helper');

describe('Filters.renderWebGLFilters', function ()
{
    var scene;
    var camera;
    var renderer;
    var runs;
    var onRun;

    var TransformMatrix = helper.Phaser.GameObjects.Components.TransformMatrix;

    beforeEach(async function ()
    {
        scene = await helper.createGame();

        camera = scene.cameras.main;

        runs = [];
        onRun = null;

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
                        filterScrollX: filterCamera.scrollX,
                        filterScrollY: filterCamera.scrollY,
                        transform: transformMatrix.matrix.slice(0, 6),
                        forceFramebuffer: forceFramebuffer,
                        renderStep: renderStep,
                        scrollFactorX: children[0].scrollFactorX,
                        scrollFactorY: children[0].scrollFactorY
                    });

                    if (onRun)
                    {
                        onRun(children[0], filterCamera);
                    }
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

    //  The matrices hold 32-bit floats, so two ways of reaching
    //  the same place can differ in the last digits.
    function expectMatrix (actual, expected, digits)
    {
        if (digits === undefined) { digits = 6; }

        for (var i = 0; i < 6; i++)
        {
            expect(actual[i]).toBeCloseTo(expected[i], digits);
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

            expectMatrix(run.filterMatrix, expected.matrix, 3);
        });

        it('should give the filter camera the scroll the object follows, while it is drawn', function ()
        {
            var graphics = makeGraphics(100, 100);

            graphics.setScrollFactor(0.5, 0.25);
            camera.setScroll(120, 80);

            var run = render(graphics, true);

            expect(run.filterScrollX).toBe(60);
            expect(run.filterScrollY).toBe(20);
        });

        it('should give the filter camera a scroll of 0 for a scroll factor of 0', function ()
        {
            var graphics = makeGraphics(100, 100);

            graphics.setScrollFactor(0);
            camera.setScroll(300, -200);

            var run = render(graphics, true);

            expect(run.filterScrollX).toBe(0);
            expect(run.filterScrollY).toBe(0);
        });

        it('should put the scroll of the filter camera back afterwards', function ()
        {
            var graphics = makeGraphics(100, 100);

            graphics.setScrollFactor(0.5, 0.25);
            camera.setScroll(120, 80);

            render(graphics, true);

            expect(graphics.filterCamera.scrollX).toBe(120);
            expect(graphics.filterCamera.scrollY).toBe(80);
        });

        it('should not move the filter camera further each frame when it is not focused automatically', function ()
        {
            var graphics = makeGraphics(100, 100);

            graphics.setScrollFactor(0.5);
            camera.setScroll(120, 80);

            render(graphics, true);

            // The filters still focus on the context, but the filter camera is left where it was put.
            graphics.filtersAutoFocus = false;
            graphics.filterCamera.setScroll(200, 100);

            var first = render(graphics, true);
            var second = render(graphics, true);

            expect(first.filterScrollX).toBe(140);
            expect(first.filterScrollY).toBe(60);
            expect(second.filterScrollX).toBe(140);
            expect(second.filterScrollY).toBe(60);
            expect(graphics.filterCamera.scrollX).toBe(200);
            expect(graphics.filterCamera.scrollY).toBe(100);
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

    describe('when the object is inside a Container which has filters and a scroll factor', function ()
    {
        //  Renders a Container which has filters, and, while its filter camera
        //  draws it, renders the child with that filter camera, as the Container does.
        function renderNested (container, child, childFactor)
        {
            var childRun;

            onRun = function (drawn, filterCamera)
            {
                if (drawn !== container)
                {
                    return;
                }

                // The Container gives its scroll factor to its children while it renders them.
                var factor = child.scrollFactorX;

                child.setScrollFactor(childFactor * container.scrollFactorX, childFactor * container.scrollFactorY);

                child.renderWebGLFilters(renderer, child, { camera: filterCamera, useCanvas: false }, container.getWorldTransformMatrix(), 0);

                child.setScrollFactor(factor);

                childRun = runs[runs.length - 1];
            };

            var containerRun = render(container, true);

            onRun = null;

            return { container: containerRun, child: childRun };
        }

        function makeContainer (child)
        {
            var container = scene.add.container(0, 0, [ child ]);

            container.enableFilters();
            container.filtersForceComposite = true;

            return container;
        }

        it('should hold a child with filters still when the Container has a scroll factor of 0', function ()
        {
            var graphics = makeGraphics(0, 0);
            var container = makeContainer(graphics);

            container.setScrollFactor(0);

            var before = renderNested(container, graphics, 1);

            camera.setScroll(300, -200);

            var after = renderNested(container, graphics, 1);

            expect(after.child.filterScrollX).toBe(0);
            expect(after.child.filterScrollY).toBe(0);

            expectMatrix(after.child.filterMatrix, before.child.filterMatrix);
            expectMatrix(after.container.filterMatrix, before.container.filterMatrix);
        });

        it('should draw a child with filters where the filter camera of the Container is', function ()
        {
            var graphics = makeGraphics(0, 0);
            var container = makeContainer(graphics);

            container.setScrollFactor(0.5, 0.25);
            camera.setScroll(120, 80);

            var run = renderNested(container, graphics, 1);

            expect(run.container.filterScrollX).toBe(60);
            expect(run.container.filterScrollY).toBe(20);
            expect(run.child.filterScrollX).toBe(60);
            expect(run.child.filterScrollY).toBe(20);

            expectMatrix(run.child.filterMatrix, run.container.filterMatrix);
        });

        it('should multiply the scroll factor of the child by that of the Container', function ()
        {
            var graphics = makeGraphics(0, 0);
            var container = makeContainer(graphics);

            container.setScrollFactor(0.5);
            camera.setScroll(120, 80);

            var run = renderNested(container, graphics, 0.5);

            expect(run.child.filterScrollX).toBe(30);
            expect(run.child.filterScrollY).toBe(20);
        });

        it('should follow the zoom, rotation and transform of the Container', function ()
        {
            var graphics = makeGraphics(0, 0);
            var container = makeContainer(graphics);

            container.setPosition(300, 200).setScale(0.8).setRotation(0.2);
            container.setScrollFactor(0.5, 0.25);
            camera.setScroll(120, 80).setZoom(1.5).setRotation(0.3);

            var run = renderNested(container, graphics, 1);

            // The same child in a Container with no filters, which gives it its scroll factor.
            var plain = makeGraphics(0, 0);
            var plainContainer = scene.add.container(300, 200, [ plain ]);

            plainContainer.setScale(0.8).setRotation(0.2);
            plain.setScrollFactor(0.5, 0.25);

            var expected = render(plain, true);

            expectMatrix(run.child.filterMatrix, expected.filterMatrix, 3);
        });

        it('should leave a Container with a scroll factor of 1 as it was', function ()
        {
            var graphics = makeGraphics(0, 0);
            var container = makeContainer(graphics);

            camera.setScroll(120, 80);

            var run = renderNested(container, graphics, 1);

            expect(run.child.filterScrollX).toBe(120);
            expect(run.child.filterScrollY).toBe(80);

            expectMatrix(run.container.filterMatrix, camera.matrix.matrix);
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

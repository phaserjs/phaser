var Camera = require('../../../src/cameras/2d/Camera');

describe('Camera', function ()
{
    it('should be importable', function ()
    {
        expect(Camera).toBeDefined();
    });

    describe('worldView', function ()
    {
        function makeCamera (originX, originY, zoom)
        {
            var camera = new Camera(0, 0, 800, 600);

            camera.setOrigin(originX, originY);
            camera.setZoom(zoom);
            camera.setScroll(100, 50);
            camera.preRender();

            return camera;
        }

        function screenToWorld (camera, x, y)
        {
            var point = camera.matrix.applyInverse(x, y);

            return { x: point.x, y: point.y };
        }

        it('should be centered on the camera with the default origin', function ()
        {
            var camera = makeCamera(0.5, 0.5, 2);

            expect(camera.worldView.x).toBe(300);
            expect(camera.worldView.y).toBe(200);
            expect(camera.worldView.width).toBe(400);
            expect(camera.worldView.height).toBe(300);
        });

        it('should match the area the camera renders when the origin is not centered', function ()
        {
            var origins = [ [ 0, 0 ], [ 1, 1 ], [ 0.25, 0.75 ] ];

            for (var i = 0; i < origins.length; i++)
            {
                var camera = makeCamera(origins[i][0], origins[i][1], 3);
                var topLeft = screenToWorld(camera, 0, 0);
                var bottomRight = screenToWorld(camera, 800, 600);

                expect(camera.worldView.x).toBeCloseTo(topLeft.x);
                expect(camera.worldView.y).toBeCloseTo(topLeft.y);
                expect(camera.worldView.right).toBeCloseTo(bottomRight.x);
                expect(camera.worldView.bottom).toBeCloseTo(bottomRight.y);
            }
        });
    });

    describe('follow lerp', function ()
    {
        //  Starts following a target at 400 x 300, which puts the scroll at 0 x 0,
        //  then moves the target 1000 pixels to the right and down
        function makeFollower (lerp)
        {
            var camera = new Camera(0, 0, 800, 600);
            var target = { x: 400, y: 300 };

            camera.startFollow(target, false, lerp, lerp);

            target.x += 1000;
            target.y += 1000;

            return camera;
        }

        function step (camera, delta)
        {
            camera.update(0, delta);
            camera.preRender();
        }

        it('should move by the lerp amount each frame at 60 fps', function ()
        {
            var camera = makeFollower(0.1);

            step(camera, 1000 / 60);

            expect(camera.scrollX).toBeCloseTo(100);
            expect(camera.scrollY).toBeCloseTo(100);
        });

        it('should move by the lerp amount if update has not been called', function ()
        {
            var camera = makeFollower(0.1);

            camera.preRender();

            expect(camera.scrollX).toBeCloseTo(100);
        });

        it('should move the same distance in two frames at 120 fps as in one frame at 60 fps', function ()
        {
            var camera = makeFollower(0.1);

            step(camera, 1000 / 120);
            step(camera, 1000 / 120);

            expect(camera.scrollX).toBeCloseTo(100);
            expect(camera.scrollY).toBeCloseTo(100);
        });

        it('should move the same distance in one frame at 30 fps as in two frames at 60 fps', function ()
        {
            var camera60 = makeFollower(0.2);
            var camera30 = makeFollower(0.2);

            step(camera60, 1000 / 60);
            step(camera60, 1000 / 60);
            step(camera30, 1000 / 30);

            expect(camera30.scrollX).toBeCloseTo(camera60.scrollX);
            expect(camera30.scrollY).toBeCloseTo(camera60.scrollY);
        });

        it('should snap to the target with a lerp of 1 at any frame rate', function ()
        {
            var camera = makeFollower(1);

            step(camera, 1000 / 144);

            expect(camera.scrollX).toBe(1000);
            expect(camera.scrollY).toBe(1000);
        });

        it('should not move with a lerp of 0', function ()
        {
            var camera = makeFollower(0);

            step(camera, 1000 / 30);

            expect(camera.scrollX).toBe(0);
            expect(camera.scrollY).toBe(0);
        });
    });
});

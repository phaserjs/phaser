var helper = require('../../helper');

describe('Phaser.GameObjects.Camera3D', function ()
{
    var scene;
    var world;
    var camera;

    beforeEach(async function ()
    {
        scene = await helper.createGame();

        world = scene.add.world3D(400, 300, 800, 600);

        camera = world.camera;
    });

    afterEach(function ()
    {
        helper.destroyGame();
    });

    it('should start at the origin, looking down the negative z axis', function ()
    {
        camera.update();

        expect(camera.x).toBe(0);
        expect(camera.y).toBe(0);
        expect(camera.z).toBe(0);
        expect(camera.fov).toBe(60);

        expect(camera.forward.x).toBeCloseTo(0);
        expect(camera.forward.y).toBeCloseTo(0);
        expect(camera.forward.z).toBeCloseTo(-1);

        expect(camera.right.x).toBeCloseTo(1);
        expect(camera.up.y).toBeCloseTo(1);
    });

    describe('setPosition and setRotation', function ()
    {
        it('should set the values, and return the camera', function ()
        {
            expect(camera.setPosition(1, 2, 3)).toBe(camera);
            expect(camera.setRotation(0.1, 0.2, 0.3)).toBe(camera);

            expect(camera.x).toBe(1);
            expect(camera.y).toBe(2);
            expect(camera.z).toBe(3);
            expect(camera.rotationX).toBe(0.1);
            expect(camera.rotationY).toBe(0.2);
            expect(camera.rotationZ).toBe(0.3);
        });

        it('should turn to the left with a positive rotationY', function ()
        {
            camera.setRotation(0, Math.PI / 2, 0).update();

            expect(camera.forward.x).toBeCloseTo(-1);
            expect(camera.forward.z).toBeCloseTo(0);
        });

        it('should look up with a positive rotationX', function ()
        {
            camera.setRotation(Math.PI / 2, 0, 0).update();

            expect(camera.forward.y).toBeCloseTo(1);
        });
    });

    describe('lookAt', function ()
    {
        it('should face the point it is given', function ()
        {
            camera.setPosition(3, 4, 5).lookAt(-2, 1, -7).update();

            var dx = -2 - 3;
            var dy = 1 - 4;
            var dz = -7 - 5;
            var length = Math.sqrt(dx * dx + dy * dy + dz * dz);

            expect(camera.forward.x).toBeCloseTo(dx / length);
            expect(camera.forward.y).toBeCloseTo(dy / length);
            expect(camera.forward.z).toBeCloseTo(dz / length);
        });

        it('should stay level, with no roll', function ()
        {
            camera.setRotation(0, 0, 1).setPosition(0, 5, 5).lookAt(0, 0, 0).update();

            expect(camera.rotationZ).toBe(0);
            expect(camera.right.y).toBeCloseTo(0);
        });
    });

    describe('moveForward, moveRight and moveUp', function ()
    {
        it('should move down the negative z axis at first', function ()
        {
            camera.moveForward(2);

            expect(camera.x).toBeCloseTo(0);
            expect(camera.z).toBeCloseTo(-2);
        });

        it('should move the way the camera faces', function ()
        {
            camera.setRotation(0, Math.PI / 2, 0).moveForward(3);

            expect(camera.x).toBeCloseTo(-3);
            expect(camera.z).toBeCloseTo(0);
        });

        it('should stay level when looking up, unless flying', function ()
        {
            camera.setRotation(Math.PI / 4, 0, 0).moveForward(2);

            expect(camera.y).toBe(0);
            expect(camera.z).toBeCloseTo(-2);

            camera.setPosition(0, 0, 0).moveForward(2, true);

            expect(camera.y).toBeCloseTo(Math.SQRT2);
            expect(camera.z).toBeCloseTo(-Math.SQRT2);
        });

        it('should step to the right of the way the camera faces', function ()
        {
            camera.moveRight(2);

            expect(camera.x).toBeCloseTo(2);
            expect(camera.z).toBeCloseTo(0);

            camera.setPosition(0, 0, 0).setRotation(0, Math.PI / 2, 0).moveRight(2);

            expect(camera.x).toBeCloseTo(0);
            expect(camera.z).toBeCloseTo(-2);
        });

        it('should move up', function ()
        {
            camera.moveUp(1.5);

            expect(camera.y).toBe(1.5);
        });
    });

    describe('project', function ()
    {
        it('should put a point straight ahead in the middle of the view', function ()
        {
            camera.setPosition(0, 1, 5).update();

            var point = camera.project(0, 1, -5);

            expect(point.x).toBeCloseTo(400);
            expect(point.y).toBeCloseTo(300);
            expect(point.z).toBeCloseTo(10);
        });

        it('should put a point above the camera higher up the view, and one to its right further across', function ()
        {
            camera.update();

            expect(camera.project(0, 1, -5).y).toBeLessThan(300);
            expect(camera.project(1, 0, -5).x).toBeGreaterThan(400);
        });

        it('should put a point at the edge of the field of view at the edge of the view', function ()
        {
            camera.setPerspective(90).update();

            //  With a field of view of 90 degrees, the view is as high as twice the distance.
            var point = camera.project(0, 5, -5);

            expect(point.y).toBeCloseTo(0);
        });

        it('should give a negative distance for a point behind the camera', function ()
        {
            camera.update();

            expect(camera.project(0, 0, 5).z).toBeCloseTo(-5);
        });

        it('should write to the object it is given', function ()
        {
            camera.update();

            var out = new helper.Phaser.Math.Vector3();

            expect(camera.project(0, 0, -1, out)).toBe(out);
        });
    });

    describe('getRay', function ()
    {
        it('should point the way the camera faces, from the middle of the view', function ()
        {
            camera.setPosition(1, 2, 3).lookAt(4, 2, -1).update();

            var ray = camera.getRay(400, 300);

            expect(ray.origin.x).toBe(1);
            expect(ray.origin.y).toBe(2);
            expect(ray.origin.z).toBe(3);

            expect(ray.direction.x).toBeCloseTo(camera.forward.x);
            expect(ray.direction.y).toBeCloseTo(camera.forward.y);
            expect(ray.direction.z).toBeCloseTo(camera.forward.z);
        });

        it('should have a direction with a length of 1', function ()
        {
            camera.update();

            expect(camera.getRay(10, 590).direction.length()).toBeCloseTo(1);
        });

        it('should pass through the point which project put at that position', function ()
        {
            camera.setPosition(2, 3, 8).lookAt(0, 1, 0).update();

            var point = camera.project(1.5, 0.5, -2);
            var ray = camera.getRay(point.x, point.y);

            //  The point is along the ray, so the two directions match.
            var dx = 1.5 - 2;
            var dy = 0.5 - 3;
            var dz = -2 - 8;
            var length = Math.sqrt(dx * dx + dy * dy + dz * dz);

            expect(ray.direction.x).toBeCloseTo(dx / length);
            expect(ray.direction.y).toBeCloseTo(dy / length);
            expect(ray.direction.z).toBeCloseTo(dz / length);
        });

        it('should write to the object it is given', function ()
        {
            camera.update();

            var Vector3 = helper.Phaser.Math.Vector3;
            var out = { origin: new Vector3(), direction: new Vector3() };

            expect(camera.getRay(0, 0, out)).toBe(out);
        });
    });

    describe('setOrthographic', function ()
    {
        it('should not make things smaller with distance', function ()
        {
            camera.setOrthographic(10).update();

            var near = camera.project(2, 1, -5);
            var far = camera.project(2, 1, -50);

            expect(near.x).toBeCloseTo(far.x);
            expect(near.y).toBeCloseTo(far.y);
        });

        it('should show the height it is given', function ()
        {
            camera.setOrthographic(10).update();

            expect(camera.project(0, 5, -5).y).toBeCloseTo(0);
            expect(camera.project(0, -5, -5).y).toBeCloseTo(600);
        });

        it('should cast rays which all point the same way, from different places', function ()
        {
            camera.setOrthographic(10).update();

            var a = camera.getRay(0, 0);
            var b = camera.getRay(800, 600);

            expect(a.direction.z).toBeCloseTo(-1);
            expect(b.direction.z).toBeCloseTo(-1);

            expect(a.origin.y).toBeCloseTo(5);
            expect(b.origin.y).toBeCloseTo(-5);

            //  The view is 800 by 600, so it is 13.33 units across.
            expect(b.origin.x - a.origin.x).toBeCloseTo(10 * 800 / 600);
        });

        it('should go back to perspective with setPerspective', function ()
        {
            camera.setOrthographic(10).setPerspective(60).update();

            expect(camera.orthographicHeight).toBe(0);
            expect(camera.project(2, 1, -5).x).toBeGreaterThan(camera.project(2, 1, -50).x);
        });
    });
});

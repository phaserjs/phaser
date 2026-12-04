var helper = require('../../helper');

describe('Phaser.GameObjects.FollowControl3D', function ()
{
    var scene;
    var world;
    var camera;

    beforeEach(async function ()
    {
        scene = await helper.createGame();

        world = scene.add.world3D(400, 300, 320, 240);

        camera = world.camera;
    });

    afterEach(function ()
    {
        helper.destroyGame();
    });

    it('should have default values', function ()
    {
        var control = world.createFollowControl();

        expect(control.world).toBe(world);
        expect(control.camera).toBe(camera);
        expect(control.target).toBeNull();
        expect(control.active).toBe(true);
        expect(control.distance).toBe(6);
        expect(control.height).toBe(2.5);
        expect(control.lookHeight).toBe(1);
        expect(control.yaw).toBe(0);
        expect(control.followRotation).toBe(true);
        expect(control.lerp).toBe(0.1);
        expect(control.minY).toBe(-Infinity);
    });

    it('should take its values from a config', function ()
    {
        var mesh = world.addMesh(0, 0, 0, 'box');

        var control = world.createFollowControl({
            target: mesh,
            active: false,
            distance: 10,
            height: 4,
            lookHeight: 2,
            yaw: 0.5,
            followRotation: false,
            lerp: 1,
            minY: 3
        });

        expect(control.target).toBe(mesh);
        expect(control.active).toBe(false);
        expect(control.distance).toBe(10);
        expect(control.height).toBe(4);
        expect(control.lookHeight).toBe(2);
        expect(control.yaw).toBe(0.5);
        expect(control.followRotation).toBe(false);
        expect(control.lerp).toBe(1);
        expect(control.minY).toBe(3);
    });

    it('should be kept by the world', function ()
    {
        var control = world.createFollowControl();

        expect(world.controls).toEqual([ control ]);
    });

    describe('lateUpdate', function ()
    {
        it('should put the camera behind and above a mesh, at once, the first time', function ()
        {
            var mesh = world.addMesh(10, 0, 20, 'box');
            var control = world.createFollowControl({ target: mesh, distance: 6, height: 2.5 });

            control.update(16);
            control.lateUpdate();

            //  A mesh faces along the negative z axis, so behind it is towards the positive.
            expect(camera.x).toBeCloseTo(10);
            expect(camera.y).toBeCloseTo(2.5);
            expect(camera.z).toBeCloseTo(26);
        });

        it('should look at the target, from its look height', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'box');
            var control = world.createFollowControl({ target: mesh, distance: 6, height: 1, lookHeight: 1 });

            control.update(16);
            control.lateUpdate();

            camera.update();

            //  The camera is level with the point it looks at, so it looks straight along the z axis.
            expect(camera.forward.x).toBeCloseTo(0);
            expect(camera.forward.y).toBeCloseTo(0);
            expect(camera.forward.z).toBeCloseTo(-1);
        });

        it('should stay behind the way the mesh faces', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'box').lookAt(10, 0, 0);
            var control = world.createFollowControl({ target: mesh, distance: 6, height: 2 });

            control.update(16);
            control.lateUpdate();

            //  The mesh faces along the positive x axis.
            expect(camera.x).toBeCloseTo(-6);
            expect(camera.y).toBeCloseTo(2);
            expect(camera.z).toBeCloseTo(0);
        });

        it('should not turn with the mesh when followRotation is false', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'box').lookAt(10, 0, 0);
            var control = world.createFollowControl({ target: mesh, distance: 6, height: 2, followRotation: false });

            control.update(16);
            control.lateUpdate();

            expect(camera.x).toBeCloseTo(0);
            expect(camera.z).toBeCloseTo(6);
        });

        it('should turn around the target by its yaw', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'box');
            var control = world.createFollowControl({ target: mesh, distance: 6, height: 2, yaw: Math.PI });

            control.update(16);
            control.lateUpdate();

            //  Half a turn puts the camera in front of the mesh.
            expect(camera.x).toBeCloseTo(0);
            expect(camera.z).toBeCloseTo(-6);
        });

        it('should follow a position which is not a mesh', function ()
        {
            var target = { x: 1, y: 2, z: 3 };
            var control = world.createFollowControl({ target: target, distance: 5, height: 1 });

            control.update(16);
            control.lateUpdate();

            expect(camera.x).toBeCloseTo(1);
            expect(camera.y).toBeCloseTo(3);
            expect(camera.z).toBeCloseTo(8);
        });

        it('should follow the position of a child in the world', function ()
        {
            var parent = world.addContainer(100, 0, 0);
            var child = world.addMesh(0, 5, 0, 'box');

            parent.add(child);

            var control = world.createFollowControl({ target: child, distance: 6, height: 1 });

            control.update(16);
            control.lateUpdate();

            expect(camera.x).toBeCloseTo(100);
            expect(camera.y).toBeCloseTo(6);
            expect(camera.z).toBeCloseTo(6);
        });

        it('should catch up with the target over time', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'box');
            var control = world.createFollowControl({ target: mesh, distance: 6, height: 2, lerp: 0.1 });

            control.update(16);
            control.lateUpdate();

            mesh.x = 10;

            control.update(1000 / 60);
            control.lateUpdate();

            //  A tenth of the way, in a frame of a sixtieth of a second.
            expect(camera.x).toBeCloseTo(1);

            for (var i = 0; i < 300; i++)
            {
                control.update(1000 / 60);
                control.lateUpdate();
            }

            expect(camera.x).toBeCloseTo(10);
        });

        it('should move as far in one long frame as in two short ones', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'box');
            var control = world.createFollowControl({ target: mesh, distance: 6, height: 2, lerp: 0.1 });

            control.update(16);
            control.lateUpdate();

            mesh.x = 10;

            control.update(1000 / 60);
            control.lateUpdate();
            control.update(1000 / 60);
            control.lateUpdate();

            var twoShort = camera.x;

            control.snap();
            mesh.x = 0;
            control.update(16);
            control.lateUpdate();

            mesh.x = 10;

            //  Two updates before the camera is moved are one long frame.
            control.update(1000 / 60);
            control.update(1000 / 60);
            control.lateUpdate();

            expect(camera.x).toBeCloseTo(twoShort);
        });

        it('should always be in place with a lerp of 1', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'box');
            var control = world.createFollowControl({ target: mesh, distance: 6, height: 2, lerp: 1 });

            control.update(16);
            control.lateUpdate();

            mesh.x = 10;

            control.update(16);
            control.lateUpdate();

            expect(camera.x).toBeCloseTo(10);
        });

        it('should jump to its place after snap', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'box');
            var control = world.createFollowControl({ target: mesh, distance: 6, height: 2 });

            control.update(16);
            control.lateUpdate();

            mesh.x = 50;

            expect(control.snap()).toBe(control);

            control.update(16);
            control.lateUpdate();

            expect(camera.x).toBeCloseTo(50);
        });

        it('should not go below its minY', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'box');
            var control = world.createFollowControl({ target: mesh, distance: 6, height: 2, minY: 7 });

            control.update(16);
            control.lateUpdate();

            expect(camera.y).toBeCloseTo(7);
        });

        it('should not move the camera when it is not active', function ()
        {
            var mesh = world.addMesh(10, 0, 0, 'box');
            var control = world.createFollowControl({ target: mesh, active: false });

            camera.setPosition(1, 2, 3);

            control.update(16);
            control.lateUpdate();

            expect(camera.x).toBe(1);
            expect(camera.y).toBe(2);
            expect(camera.z).toBe(3);
        });

        it('should not move the camera when it has no target', function ()
        {
            var control = world.createFollowControl();

            camera.setPosition(1, 2, 3);

            control.update(16);
            control.lateUpdate();

            expect(camera.x).toBe(1);
        });

        it('should let go of a mesh which has been destroyed', function ()
        {
            var mesh = world.addMesh(10, 0, 0, 'box');
            var control = world.createFollowControl({ target: mesh });

            mesh.destroy();

            camera.setPosition(1, 2, 3);

            control.update(16);
            control.lateUpdate();

            expect(control.target).toBeNull();
            expect(camera.x).toBe(1);
        });
    });

    describe('setTarget', function ()
    {
        it('should change what the camera follows', function ()
        {
            var first = world.addMesh(0, 0, 0, 'box');
            var second = world.addMesh(40, 0, 0, 'box');
            var control = world.createFollowControl({ target: first, distance: 6, height: 2 });

            control.update(16);
            control.lateUpdate();

            expect(control.setTarget(second)).toBe(control);
            expect(control.target).toBe(second);

            control.update(1000 / 60);
            control.lateUpdate();

            //  It glides to the new target.
            expect(camera.x).toBeGreaterThan(0);
            expect(camera.x).toBeLessThan(40);
        });

        it('should jump to the new target when asked to', function ()
        {
            var first = world.addMesh(0, 0, 0, 'box');
            var second = world.addMesh(40, 0, 0, 'box');
            var control = world.createFollowControl({ target: first, distance: 6, height: 2 });

            control.update(16);
            control.lateUpdate();

            control.setTarget(second, true);

            control.update(16);
            control.lateUpdate();

            expect(camera.x).toBeCloseTo(40);
        });
    });

    describe('destroy', function ()
    {
        it('should leave the world', function ()
        {
            var control = world.createFollowControl();

            control.destroy();

            expect(world.controls.length).toBe(0);
            expect(control.world).toBeNull();
        });

        it('should be destroyed with the world', function ()
        {
            var control = world.createFollowControl();

            world.destroy();

            expect(control.world).toBeNull();
        });
    });
});

var helper = require('../../helper');

describe('Phaser.GameObjects.OrbitControl3D', function ()
{
    var scene;
    var world;
    var pointer;

    //  Moves the pointer, then tells the Scene about it, as the Input Plugin would.
    var send = function (event, x, y, extra)
    {
        pointer.position.set(x, y);

        if (event === 'wheel')
        {
            scene.input.emit(event, pointer, [], 0, extra, 0);
        }
        else
        {
            scene.input.emit(event, pointer, []);
        }
    };

    beforeEach(async function ()
    {
        scene = await helper.createGame();

        world = scene.add.world3D(400, 300, 800, 600);

        pointer = scene.input.activePointer;
    });

    afterEach(function ()
    {
        helper.destroyGame();
    });

    it('should be created by the world, and kept in its controls', function ()
    {
        var control = world.createOrbitControl();

        expect(control).toBeInstanceOf(helper.Phaser.GameObjects.OrbitControl3D);
        expect(world.controls).toEqual([ control ]);
        expect(control.camera).toBe(world.camera);
        expect(control.active).toBe(true);
    });

    it('should take its distance and angles from where the camera is', function ()
    {
        world.camera.setPosition(0, 3, 4);

        var control = world.createOrbitControl();

        expect(control.distance).toBeCloseTo(5);
        expect(control.yaw).toBeCloseTo(0);
        expect(control.pitch).toBeCloseTo(Math.asin(3 / 5));

        expect(world.camera.x).toBeCloseTo(0);
        expect(world.camera.y).toBeCloseTo(3);
        expect(world.camera.z).toBeCloseTo(4);
    });

    it('should put the camera at the distance and angles of its config, looking at the target', function ()
    {
        var control = world.createOrbitControl({ target: { x: 1, y: 2, z: 3 }, distance: 10, yaw: Math.PI / 2, pitch: 0 });
        var camera = world.camera;

        expect(camera.x).toBeCloseTo(11);
        expect(camera.y).toBeCloseTo(2);
        expect(camera.z).toBeCloseTo(3);

        camera.update();

        expect(camera.forward.x).toBeCloseTo(-1);
        expect(camera.forward.y).toBeCloseTo(0);
        expect(camera.forward.z).toBeCloseTo(0);

        control.setRotation(0, Math.PI / 4).setTarget(0, 0, 0).setDistance(2);

        world.preUpdate(0, 16);

        expect(camera.x).toBeCloseTo(0);
        expect(camera.y).toBeCloseTo(Math.SQRT2);
        expect(camera.z).toBeCloseTo(Math.SQRT2);
    });

    it('should turn the camera when the pointer is dragged over the world', function ()
    {
        var control = world.createOrbitControl({ distance: 5, yaw: 0, pitch: 0, rotateSpeed: 0.01 });

        send('pointerdown', 400, 300);

        expect(control.isDragging).toBe(true);

        send('pointermove', 450, 280);

        expect(control.yaw).toBeCloseTo(-0.5);
        expect(control.pitch).toBeCloseTo(-0.2);

        send('pointerup', 450, 280);

        expect(control.isDragging).toBe(false);

        send('pointermove', 500, 280);

        expect(control.yaw).toBeCloseTo(-0.5);
    });

    it('should keep the pitch within its limits', function ()
    {
        var control = world.createOrbitControl({ distance: 5, yaw: 0, pitch: 0, minPitch: 0, maxPitch: 1, rotateSpeed: 0.01 });

        send('pointerdown', 400, 300);
        send('pointermove', 400, 100);

        expect(control.pitch).toBe(0);

        send('pointermove', 400, 500);

        expect(control.pitch).toBe(1);
    });

    it('should not start a drag outside the world, or over an interactive Game Object', function ()
    {
        var small = scene.add.world3D(100, 100, 100, 100);
        var control = small.createOrbitControl();

        send('pointerdown', 400, 300);

        expect(control.isDragging).toBe(false);
        expect(small.isPointerOver(pointer)).toBe(false);

        pointer.position.set(120, 120);

        expect(small.isPointerOver(pointer)).toBe(true);

        scene.input.emit('pointerdown', pointer, [ scene.add.zone(0, 0, 10, 10) ]);

        expect(control.isDragging).toBe(false);

        scene.input.emit('pointerdown', pointer, []);

        expect(control.isDragging).toBe(true);
    });

    it('should zoom with the mouse wheel, within its limits', function ()
    {
        var control = world.createOrbitControl({ distance: 10, minDistance: 9.5, maxDistance: 10.5, zoomSpeed: 0.1 });

        send('wheel', 400, 300, 100);

        expect(control.distance).toBe(10.5);

        send('wheel', 400, 300, -100);
        send('wheel', 400, 300, -100);

        expect(control.distance).toBe(9.5);

        control.zoomSpeed = 0;

        send('wheel', 400, 300, 100);

        expect(control.distance).toBe(9.5);
    });

    it('should zoom the view of an orthographic camera', function ()
    {
        world.camera.setOrthographic(10);

        var control = world.createOrbitControl({ distance: 20 });

        control.setDistance(10);

        world.preUpdate(0, 16);

        expect(world.camera.orthographicHeight).toBeCloseTo(5);
    });

    it('should move the target across the view when it is panned', function ()
    {
        var control = world.createOrbitControl({ distance: 10, yaw: 0, pitch: 0 });

        //  The view is 600 pixels high, so with a field of view of 60 degrees a pixel is this much of the world.
        var unit = 2 * 10 * Math.tan(Math.PI / 6) / 600;

        control.pan(30, 0);

        expect(control.target.x).toBeCloseTo(-30 * unit);
        expect(control.target.y).toBeCloseTo(0);
        expect(control.target.z).toBeCloseTo(0);

        control.pan(0, 60);

        expect(control.target.y).toBeCloseTo(60 * unit);
    });

    it('should glide to where it is going when it has a lerp', function ()
    {
        var control = world.createOrbitControl({ distance: 10, yaw: 0, pitch: 0, lerp: 0.5 });
        var camera = world.camera;

        control.setDistance(20);

        world.preUpdate(0, 1000 / 60);

        expect(camera.z).toBeCloseTo(15);

        world.preUpdate(0, 1000 / 60);

        expect(camera.z).toBeCloseTo(17.5);

        control.snap();

        expect(camera.z).toBeCloseTo(20);
    });

    it('should turn by itself with autoRotate, but not while dragged', function ()
    {
        var control = world.createOrbitControl({ distance: 10, yaw: 0, pitch: 0, autoRotate: 2 });

        world.preUpdate(0, 500);

        expect(control.yaw).toBeCloseTo(1);

        send('pointerdown', 400, 300);

        world.preUpdate(0, 500);

        expect(control.yaw).toBeCloseTo(1);
    });

    it('should leave the camera alone while it is not active', function ()
    {
        var control = world.createOrbitControl({ distance: 10, yaw: 0, pitch: 0 });

        control.setActive(false);

        world.camera.setPosition(1, 2, 3);

        world.preUpdate(0, 16);

        send('pointerdown', 400, 300);

        expect(control.isDragging).toBe(false);
        expect(world.camera.x).toBe(1);
        expect(world.camera.y).toBe(2);
        expect(world.camera.z).toBe(3);
    });

    it('should stop listening, and leave the world, when destroyed', function ()
    {
        var control = world.createOrbitControl();
        var listeners = scene.input.listenerCount('pointerdown');

        control.destroy();

        expect(world.controls.length).toBe(0);
        expect(scene.input.listenerCount('pointerdown')).toBe(listeners - 1);

        //  A second call does nothing.
        control.destroy();
    });

    it('should be destroyed with its world', function ()
    {
        var control = world.createOrbitControl();

        world.destroy();

        expect(control.world).toBe(null);
    });
});

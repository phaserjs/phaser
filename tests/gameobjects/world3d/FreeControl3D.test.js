var helper = require('../../helper');

describe('Phaser.GameObjects.FreeControl3D', function ()
{
    var scene;
    var world;
    var pointer;

    var send = function (event, x, y)
    {
        pointer.position.set(x, y);

        scene.input.emit(event, pointer, []);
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

    it('should be created by the world, with the W, A, S, D and cursor keys', function ()
    {
        var control = world.createFreeControl();
        var KeyCodes = helper.Phaser.Input.Keyboard.KeyCodes;

        expect(control).toBeInstanceOf(helper.Phaser.GameObjects.FreeControl3D);
        expect(world.controls).toEqual([ control ]);

        expect(control.keys.forward.map(function (key) { return key.keyCode; })).toEqual([ KeyCodes.W, KeyCodes.UP ]);
        expect(control.keys.backward.map(function (key) { return key.keyCode; })).toEqual([ KeyCodes.S, KeyCodes.DOWN ]);
        expect(control.keys.left.map(function (key) { return key.keyCode; })).toEqual([ KeyCodes.A, KeyCodes.LEFT ]);
        expect(control.keys.right.map(function (key) { return key.keyCode; })).toEqual([ KeyCodes.D, KeyCodes.RIGHT ]);
        expect(control.keys.up[0].keyCode).toBe(KeyCodes.E);
        expect(control.keys.down[0].keyCode).toBe(KeyCodes.Q);
        expect(control.keys.fast[0].keyCode).toBe(KeyCodes.SHIFT);
        expect(control.keys.turnLeft.length).toBe(0);
    });

    it('should take key names, key codes, Key objects and null in its config', function ()
    {
        var cursors = scene.input.keyboard.createCursorKeys();

        var control = world.createFreeControl({
            forward: cursors.up,
            backward: 'X',
            left: helper.Phaser.Input.Keyboard.KeyCodes.J,
            right: [ 'L', cursors.right ],
            up: null
        });

        expect(control.keys.forward).toEqual([ cursors.up ]);
        expect(control.keys.backward[0].keyCode).toBe(helper.Phaser.Input.Keyboard.KeyCodes.X);
        expect(control.keys.left[0].keyCode).toBe(helper.Phaser.Input.Keyboard.KeyCodes.J);
        expect(control.keys.right.length).toBe(2);
        expect(control.keys.right[1]).toBe(cursors.right);
        expect(control.keys.up.length).toBe(0);

        control.setKeys('up', 'R');

        expect(control.keys.up[0].keyCode).toBe(helper.Phaser.Input.Keyboard.KeyCodes.R);

        control.setKeys('up');

        expect(control.keys.up.length).toBe(0);
    });

    it('should move the camera forward at its speed while a forward key is down', function ()
    {
        var control = world.createFreeControl({ speed: 4 });
        var camera = world.camera;

        camera.setPosition(0, 1, 0);

        control.keys.forward[0].isDown = true;

        expect(control.isDown('forward')).toBe(true);

        world.preUpdate(0, 500);

        //  The camera looks down the negative z axis.
        expect(camera.x).toBeCloseTo(0);
        expect(camera.y).toBeCloseTo(1);
        expect(camera.z).toBeCloseTo(-2);

        control.keys.forward[0].isDown = false;
        control.keys.backward[1].isDown = true;

        world.preUpdate(0, 500);

        expect(camera.z).toBeCloseTo(0);
    });

    it('should move sideways, up and down, and faster with the fast key', function ()
    {
        var control = world.createFreeControl({ speed: 2, fastScale: 5 });
        var camera = world.camera;

        control.keys.right[0].isDown = true;
        control.keys.up[0].isDown = true;

        world.preUpdate(0, 1000);

        expect(camera.x).toBeCloseTo(2);
        expect(camera.y).toBeCloseTo(2);

        control.keys.right[0].isDown = false;
        control.keys.up[0].isDown = false;
        control.keys.left[0].isDown = true;
        control.keys.fast[0].isDown = true;

        world.preUpdate(0, 1000);

        expect(camera.x).toBeCloseTo(-8);
    });

    it('should not move faster along a diagonal', function ()
    {
        var control = world.createFreeControl({ speed: 1 });
        var camera = world.camera;

        control.keys.forward[0].isDown = true;
        control.keys.right[0].isDown = true;

        world.preUpdate(0, 1000);

        expect(Math.sqrt(camera.x * camera.x + camera.z * camera.z)).toBeCloseTo(1);
    });

    it('should follow where the camera looks when it flies, and stay level when it does not', function ()
    {
        var control = world.createFreeControl({ speed: 1 });
        var camera = world.camera;

        camera.setRotation(Math.PI / 2, 0, 0);

        control.keys.forward[0].isDown = true;

        world.preUpdate(0, 1000);

        expect(camera.y).toBeCloseTo(1);
        expect(camera.z).toBeCloseTo(0);

        control.fly = false;

        world.preUpdate(0, 1000);

        expect(camera.y).toBeCloseTo(1);
        expect(camera.z).toBeCloseTo(-1);
    });

    it('should turn the camera with the turn keys', function ()
    {
        var control = world.createFreeControl({ turnLeft: 'LEFT', turnRight: 'RIGHT', left: 'A', right: 'D', turnSpeed: 1 });

        control.keys.turnLeft[0].isDown = true;

        world.preUpdate(0, 500);

        expect(world.camera.rotationY).toBeCloseTo(0.5);
        expect(world.camera.x).toBe(0);
    });

    it('should look around when the pointer is dragged over the world', function ()
    {
        var control = world.createFreeControl({ lookSpeed: 0.01 });
        var camera = world.camera;

        send('pointermove', 300, 300);

        expect(camera.rotationY).toBe(0);

        send('pointerdown', 400, 300);

        expect(control.isDragging).toBe(true);

        send('pointermove', 420, 310);

        expect(camera.rotationY).toBeCloseTo(-0.2);
        expect(camera.rotationX).toBeCloseTo(-0.1);

        send('pointerup', 420, 310);
        send('pointermove', 500, 310);

        expect(camera.rotationY).toBeCloseTo(-0.2);
    });

    it('should not look further up or down than maxPitch, and should invert the y axis', function ()
    {
        var control = world.createFreeControl({ lookSpeed: 0.01, maxPitch: 1 });
        var camera = world.camera;

        control.look(0, 500);

        expect(camera.rotationX).toBe(-1);

        control.invertY = true;

        control.look(0, 50);

        expect(camera.rotationX).toBeCloseTo(-0.5);
    });

    it('should do nothing while it is not active', function ()
    {
        var control = world.createFreeControl();

        control.setActive(false);

        control.keys.forward[0].isDown = true;

        world.preUpdate(0, 1000);

        send('pointerdown', 400, 300);

        expect(world.camera.z).toBe(0);
        expect(control.isDragging).toBe(false);
    });

    it('should stop listening, and leave the world, when destroyed', function ()
    {
        var control = world.createFreeControl();
        var listeners = scene.input.listenerCount('pointermove');

        control.destroy();

        expect(world.controls.length).toBe(0);
        expect(scene.input.listenerCount('pointermove')).toBe(listeners - 1);
    });
});

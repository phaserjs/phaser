var EventEmitter3 = require('eventemitter3');
var InputPlugin = require('../../src/input/InputPlugin');
var InputManager = require('../../src/input/InputManager');
var SceneEvents = require('../../src/scene/events');

describe('InputPlugin cursor when the Scene pauses or sleeps', function ()
{
    var plugin;
    var manager;
    var scene;
    var pointer;
    var camera;

    function createMockScene ()
    {
        pointer = { id: 0, x: 100, y: 100 };
        camera = { id: 1 };

        //  The cursor methods of the real Input Manager, which change the style of the canvas.
        manager = {
            mouse: null,
            pointers: [ pointer ],
            enabled: true,
            globalTopOnly: true,
            events: new EventEmitter3(),
            setCursor: InputManager.prototype.setCursor,
            resetCursor: InputManager.prototype.resetCursor,
            setDefaultCursor: vi.fn(),
            addPointer: vi.fn().mockReturnValue([]),
            hitTest: vi.fn().mockReturnValue([]),
            canvas: { style: { cursor: 'default' } },
            defaultCursor: 'default'
        };

        return {
            sys: {
                settings: { transitionAllowInput: true, input: {} },
                events: new EventEmitter3(),
                game: { input: manager, config: {}, loop: { now: 0 } },
                cameras: { getCamerasBelowPointer: vi.fn().mockReturnValue([ camera ]) },
                canInput: vi.fn().mockReturnValue(true),
                displayList: { getIndex: vi.fn().mockReturnValue(0) },
                depthSort: vi.fn()
            }
        };
    }

    function makeButton (cursor)
    {
        var gameObject = new EventEmitter3();

        gameObject.input = { enabled: true, cursor: cursor };

        return gameObject;
    }

    //  The Pointer moved over the Game Object, which set the cursor.
    function pointerOver (gameObject)
    {
        plugin._over[0].push(gameObject);

        manager.setCursor(gameObject.input);
    }

    beforeEach(function ()
    {
        scene = createMockScene();
        plugin = new InputPlugin(scene);
        plugin.cameras = scene.sys.cameras;
        plugin.start();
    });

    describe('onScenePause', function ()
    {
        it('should reset the cursor when the Scene sleeps', function ()
        {
            pointerOver(makeButton('pointer'));

            expect(manager.canvas.style.cursor).toBe('pointer');

            scene.sys.events.emit(SceneEvents.SLEEP, scene.sys);

            expect(manager.canvas.style.cursor).toBe('default');
        });

        it('should reset the cursor when the Scene pauses', function ()
        {
            pointerOver(makeButton('pointer'));

            scene.sys.events.emit(SceneEvents.PAUSE, scene.sys);

            expect(manager.canvas.style.cursor).toBe('default');
        });

        it('should reset the cursor to the default cursor of the Input Manager', function ()
        {
            manager.defaultCursor = 'crosshair';

            pointerOver(makeButton('pointer'));

            scene.sys.events.emit(SceneEvents.SLEEP, scene.sys);

            expect(manager.canvas.style.cursor).toBe('crosshair');
        });

        it('should not change the cursor if the Game Objects the Pointer is over have no cursor', function ()
        {
            pointerOver(makeButton(false));

            manager.canvas.style.cursor = 'wait';

            scene.sys.events.emit(SceneEvents.SLEEP, scene.sys);

            expect(manager.canvas.style.cursor).toBe('wait');
        });

        it('should not change the cursor if the Pointer is over nothing', function ()
        {
            manager.canvas.style.cursor = 'wait';

            scene.sys.events.emit(SceneEvents.SLEEP, scene.sys);

            expect(manager.canvas.style.cursor).toBe('wait');
        });

        it('should reset the cursor set by a Game Object under another Pointer', function ()
        {
            manager.pointers.push({ id: 1 }, { id: 2 }, { id: 3 });

            plugin._over[3].push(makeButton('pointer'));

            manager.canvas.style.cursor = 'pointer';

            scene.sys.events.emit(SceneEvents.SLEEP, scene.sys);

            expect(manager.canvas.style.cursor).toBe('default');
        });

        it('should keep the Game Objects on the over list, so they get a pointerout event later', function ()
        {
            var button = makeButton('pointer');

            pointerOver(button);

            scene.sys.events.emit(SceneEvents.SLEEP, scene.sys);

            expect(plugin._over[0]).toEqual([ button ]);
        });
    });

    describe('onSceneResume', function ()
    {
        it('should set the cursor again on wake if the Pointer is still over the Game Object', function ()
        {
            var button = makeButton('pointer');

            pointerOver(button);

            scene.sys.events.emit(SceneEvents.SLEEP, scene.sys);

            manager.hitTest.mockReturnValue([ button ]);

            scene.sys.events.emit(SceneEvents.WAKE, scene.sys);

            expect(manager.canvas.style.cursor).toBe('pointer');
        });

        it('should set the cursor again on resume if the Pointer is still over the Game Object', function ()
        {
            var button = makeButton('pointer');

            pointerOver(button);

            scene.sys.events.emit(SceneEvents.PAUSE, scene.sys);

            manager.hitTest.mockReturnValue([ button ]);

            scene.sys.events.emit(SceneEvents.RESUME, scene.sys);

            expect(manager.canvas.style.cursor).toBe('pointer');
        });

        it('should not set the cursor if the Pointer has moved off the Game Object', function ()
        {
            pointerOver(makeButton('pointer'));

            scene.sys.events.emit(SceneEvents.SLEEP, scene.sys);

            manager.hitTest.mockReturnValue([]);

            scene.sys.events.emit(SceneEvents.WAKE, scene.sys);

            expect(manager.canvas.style.cursor).toBe('default');
        });

        it('should only hit test the Game Objects the Pointer was over, with the cameras below it', function ()
        {
            var button = makeButton('pointer');

            pointerOver(button);

            scene.sys.events.emit(SceneEvents.WAKE, scene.sys);

            expect(scene.sys.cameras.getCamerasBelowPointer).toHaveBeenCalledWith(pointer);
            expect(manager.hitTest).toHaveBeenCalledTimes(1);
            expect(manager.hitTest.mock.calls[0][0]).toBe(pointer);
            expect(manager.hitTest.mock.calls[0][1]).toEqual([ button ]);
            expect(manager.hitTest.mock.calls[0][2]).toBe(camera);
        });

        it('should not hit test if the Pointer was over nothing', function ()
        {
            scene.sys.events.emit(SceneEvents.WAKE, scene.sys);

            expect(manager.hitTest).not.toHaveBeenCalled();
            expect(manager.canvas.style.cursor).toBe('default');
        });
    });

    describe('shutdown', function ()
    {
        it('should stop listening for the Scene pausing, sleeping, resuming and waking', function ()
        {
            pointerOver(makeButton('pointer'));

            plugin.shutdown();

            expect(scene.sys.events.listenerCount(SceneEvents.PAUSE)).toBe(0);
            expect(scene.sys.events.listenerCount(SceneEvents.SLEEP)).toBe(0);
            expect(scene.sys.events.listenerCount(SceneEvents.RESUME)).toBe(0);
            expect(scene.sys.events.listenerCount(SceneEvents.WAKE)).toBe(0);
        });
    });
});

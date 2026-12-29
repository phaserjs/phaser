var EventEmitter = require('eventemitter3');
var GamepadPlugin = require('../../../src/input/gamepad/GamepadPlugin');

function createMockSceneInputPlugin ()
{
    return {
        scene: {
            sys: {
                settings: { input: {} },
                game: {
                    config: { inputGamepad: true, inputGamepadEventTarget: window },
                    device: { input: { gamepads: true } }
                },
                isActive: function () { return true; }
            }
        },
        pluginEvents: new EventEmitter()
    };
}

function createMockPad (id, index)
{
    var buttons = [];

    for (var i = 0; i < 16; i++)
    {
        buttons.push({ value: 0, pressed: false });
    }

    return {
        id: id,
        index: index,
        buttons: buttons,
        axes: [ 0, 0, 0, 0 ],
        vibrationActuator: null,
        connected: true,
        timestamp: performance.now() + 1000
    };
}

describe('Phaser.Input.Gamepad.GamepadPlugin', function ()
{
    var plugin;
    var connectedPads;
    var originalGetGamepads;

    beforeEach(function ()
    {
        connectedPads = [ null, null, null, null ];
        originalGetGamepads = navigator.getGamepads;
        navigator.getGamepads = function () { return connectedPads; };

        plugin = new GamepadPlugin(createMockSceneInputPlugin());
        plugin.boot();
        plugin.start();
    });

    afterEach(function ()
    {
        plugin.destroy();
        navigator.getGamepads = originalGetGamepads;
    });

    describe('pad1 to pad4', function ()
    {
        it('should be undefined when no gamepads are connected', function ()
        {
            plugin.update();

            expect(plugin.pad1).toBeUndefined();
            expect(plugin.pad4).toBeUndefined();
        });

        it('should reference the gamepads in the order they were connected', function ()
        {
            connectedPads[2] = createMockPad('Pad A', 2);
            plugin.update();

            connectedPads[0] = createMockPad('Pad B', 0);
            plugin.update();

            expect(plugin.pad1.id).toBe('Pad A');
            expect(plugin.pad2.id).toBe('Pad B');
        });

        it('should reference the new gamepad when a different one takes the same index', function ()
        {
            connectedPads = [ 0, 1, 2, 3 ].map(function (index)
            {
                return createMockPad('Old Pad ' + index, index);
            });
            plugin.update();

            connectedPads = [ 0, 1, 2, 3 ].map(function (index)
            {
                return createMockPad('New Pad ' + index, index);
            });
            plugin.update();

            expect(plugin.pad1).toBe(plugin.getPad(0));
            expect(plugin.pad2).toBe(plugin.getPad(1));
            expect(plugin.pad3).toBe(plugin.getPad(2));
            expect(plugin.pad4).toBe(plugin.getPad(3));
            expect(plugin.pad1.id).toBe('New Pad 0');
        });

        it('should keep the other references when one gamepad is replaced', function ()
        {
            connectedPads[0] = createMockPad('Pad A', 0);
            connectedPads[1] = createMockPad('Pad B', 1);
            plugin.update();

            var pad1 = plugin.pad1;

            connectedPads[1] = createMockPad('Pad C', 1);
            plugin.update();

            expect(plugin.pad1).toBe(pad1);
            expect(plugin.pad2.id).toBe('Pad C');
            expect(plugin.pad3).toBeUndefined();
        });

        it('should read the buttons of the new gamepad after a replacement', function ()
        {
            connectedPads[0] = createMockPad('Pad A', 0);
            plugin.update();

            connectedPads[0] = createMockPad('Pad B', 0);
            plugin.update();

            connectedPads[0].buttons[0].value = 1;
            plugin.update();

            expect(plugin.pad1.A).toBe(true);
            expect(plugin.pad1.connected).toBe(true);
        });
    });
});

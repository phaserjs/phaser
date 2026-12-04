var helper = require('../helper');
var EventEmitter = require('eventemitter3');
var Game = require('../../src/core/Game');
var Events = require('../../src/core/events');

describe('Phaser.Game', function ()
{
    describe('addVisibilityHandlers', function ()
    {
        var ctx;
        var calls;

        function setHidden (value)
        {
            Object.defineProperty(document, 'hidden', { value: value, configurable: true });
        }

        function record (name)
        {
            ctx.events.on(name, function () { calls.push(name); });
        }

        beforeEach(function ()
        {
            ctx = { events: new EventEmitter() };
            calls = [];

            record(Events.HIDDEN);
            record(Events.VISIBLE);
            record(Events.BLUR);
            record(Events.FOCUS);
        });

        afterEach(function ()
        {
            ctx.events.emit(Events.DESTROY);

            delete document.hidden;
            delete document.webkitHidden;

            vi.restoreAllMocks();
        });

        it('should register visibilitychange on document and blur/focus on window', function ()
        {
            var docSpy = vi.spyOn(document, 'addEventListener');
            var winSpy = vi.spyOn(window, 'addEventListener');

            Game.prototype.addVisibilityHandlers.call(ctx);

            expect(docSpy.mock.calls.map(function (c) { return c[0]; })).toContain('visibilitychange');

            var winTypes = winSpy.mock.calls.map(function (c) { return c[0]; });

            expect(winTypes).toContain('blur');
            expect(winTypes).toContain('focus');
        });

        it('should emit HIDDEN when the document becomes hidden', function ()
        {
            Game.prototype.addVisibilityHandlers.call(ctx);

            setHidden(true);
            document.dispatchEvent(new Event('visibilitychange'));

            expect(calls).toEqual([ Events.HIDDEN ]);
        });

        it('should emit VISIBLE when the document becomes visible', function ()
        {
            Game.prototype.addVisibilityHandlers.call(ctx);

            setHidden(false);
            document.dispatchEvent(new Event('visibilitychange'));

            expect(calls).toEqual([ Events.VISIBLE ]);
        });

        it('should emit BLUR and FOCUS from window events', function ()
        {
            Game.prototype.addVisibilityHandlers.call(ctx);

            window.dispatchEvent(new Event('blur'));
            window.dispatchEvent(new Event('focus'));

            expect(calls).toEqual([ Events.BLUR, Events.FOCUS ]);
        });

        it('should remove all listeners when DESTROY is emitted', function ()
        {
            Game.prototype.addVisibilityHandlers.call(ctx);

            ctx.events.emit(Events.DESTROY);

            setHidden(true);
            document.dispatchEvent(new Event('visibilitychange'));
            window.dispatchEvent(new Event('blur'));
            window.dispatchEvent(new Event('focus'));

            expect(calls).toEqual([]);
        });

        it('should fall back to vendor-prefixed visibility properties', function ()
        {
            var docSpy = vi.spyOn(document, 'addEventListener');

            setHidden(undefined);
            Object.defineProperty(document, 'webkitHidden', { value: true, configurable: true });

            Game.prototype.addVisibilityHandlers.call(ctx);

            expect(docSpy.mock.calls.map(function (c) { return c[0]; })).toContain('webkitvisibilitychange');

            document.dispatchEvent(new Event('webkitvisibilitychange'));

            expect(calls).toEqual([ Events.HIDDEN ]);
        });

        it('should skip the document listener when no visibility API exists', function ()
        {
            var docSpy = vi.spyOn(document, 'addEventListener');

            setHidden(undefined);

            Game.prototype.addVisibilityHandlers.call(ctx);

            expect(docSpy).not.toHaveBeenCalled();

            window.dispatchEvent(new Event('blur'));

            expect(calls).toEqual([ Events.BLUR ]);
        });
    });

    describe('boot', function ()
    {
        var TestPlugin;

        beforeEach(function ()
        {
            var Phaser = helper.Phaser;

            TestPlugin = function (pluginManager)
            {
                Phaser.Plugins.BasePlugin.call(this, pluginManager);
            };

            TestPlugin.prototype = Object.create(Phaser.Plugins.BasePlugin.prototype);
            TestPlugin.prototype.constructor = TestPlugin;
        });

        afterEach(function ()
        {
            helper.destroyGame();
        });

        it('should map global plugins into the Scene when the renderer is HEADLESS', async function ()
        {
            var scene = await helper.createGame({
                plugins: {
                    global: [
                        { key: 'HeadlessTestPlugin', plugin: TestPlugin, mapping: 'test' }
                    ]
                }
            });

            expect(scene.test).toBeInstanceOf(TestPlugin);
            expect(scene.sys.plugins.get('HeadlessTestPlugin')).toBe(scene.test);
        });

        it('should map global plugins into the Scene when the textures are ready during the boot event', async function ()
        {
            //  Some environments, such as jsdom, load images synchronously, so the
            //  Texture Manager is ready before the other global systems have booted
            var AsyncImage = global.Image;

            global.Image = function ()
            {
                var img = {
                    width: 32,
                    height: 32,
                    naturalWidth: 32,
                    naturalHeight: 32,
                    complete: false,
                    crossOrigin: '',
                    onload: null,
                    onerror: null,
                    addEventListener: function (type, fn) { if (type === 'load') { img.onload = fn; } },
                    removeEventListener: function () {}
                };

                Object.defineProperty(img, 'src', {
                    set: function (val)
                    {
                        img._src = val;
                        img.complete = true;

                        if (typeof img.onload === 'function')
                        {
                            img.onload();
                        }
                    },
                    get: function ()
                    {
                        return img._src || '';
                    }
                });

                return img;
            };

            var scene;

            try
            {
                scene = await helper.createGame({
                    plugins: {
                        global: [
                            { key: 'BootTestPlugin', plugin: TestPlugin, mapping: 'test' }
                        ]
                    }
                });
            }
            finally
            {
                global.Image = AsyncImage;
            }

            expect(scene.test).toBeInstanceOf(TestPlugin);
        });
    });
});

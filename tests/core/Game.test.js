var helper = require('../helper');

describe('Phaser.Game', function ()
{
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

var Config = require('../../src/core/Config');
var DefaultPlugins = require('../../src/plugins/DefaultPlugins');

describe('Phaser.Core.Config', function ()
{
    describe('plugins', function ()
    {
        it('should use the default Scene plugins when no plugins are given', function ()
        {
            var config = new Config({});

            expect(config.defaultPlugins).toEqual(DefaultPlugins.DefaultScene);
        });

        it('should use an array of plugin names as the default Scene plugins', function ()
        {
            var config = new Config({ plugins: [ 'Clock', 'InputPlugin' ] });

            expect(config.defaultPlugins).toEqual([ 'Clock', 'InputPlugin' ]);
        });

        it('should use the default property of a plugins object as the default Scene plugins', function ()
        {
            var config = new Config({ plugins: { default: [ 'Clock', 'InputPlugin' ] } });

            expect(config.defaultPlugins).toEqual([ 'Clock', 'InputPlugin' ]);
        });

        it('should add the defaultMerge property of a plugins object to the default Scene plugins', function ()
        {
            var config = new Config({ plugins: { defaultMerge: [ 'MyPlugin' ] } });

            expect(config.defaultPlugins).toEqual(DefaultPlugins.DefaultScene.concat([ 'MyPlugin' ]));
        });

        it('should keep the default Scene plugins when given an array of plugin objects', function ()
        {
            var config = new Config({ plugins: [ { key: 'MyPlugin', plugin: function () {}, mapping: 'mine' } ] });

            expect(config.defaultPlugins).toEqual(DefaultPlugins.DefaultScene);
        });

        it('should keep the default Scene plugins when given an empty array', function ()
        {
            var config = new Config({ plugins: [] });

            expect(config.defaultPlugins).toEqual(DefaultPlugins.DefaultScene);
        });
    });

    describe('input', function ()
    {
        it('should turn on the keyboard and mouse when no input config is given', function ()
        {
            var config = new Config({});

            expect(config.inputKeyboard).toBe(true);
            expect(config.inputMouse).toBe(true);
            expect(config.inputGamepad).toBe(false);
        });

        it('should turn off every input device when input is false', function ()
        {
            var config = new Config({ input: false });

            expect(config.inputKeyboard).toBe(false);
            expect(config.inputMouse).toBe(false);
            expect(config.inputTouch).toBe(false);
            expect(config.inputGamepad).toBe(false);
        });

        it('should turn off only the devices set to false in an input config', function ()
        {
            var config = new Config({ input: { keyboard: false, gamepad: true } });

            expect(config.inputKeyboard).toBe(false);
            expect(config.inputMouse).toBe(true);
            expect(config.inputGamepad).toBe(true);
        });

        it('should turn on the keyboard and mouse when input is true', function ()
        {
            var config = new Config({ input: true });

            expect(config.inputKeyboard).toBe(true);
            expect(config.inputMouse).toBe(true);
        });
    });
});

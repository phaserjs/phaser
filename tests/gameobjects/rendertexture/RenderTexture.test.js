var helper = require('../../helper');

describe('Phaser.GameObjects.RenderTexture', function ()
{
    var scene;

    beforeEach(async function ()
    {
        //  jsdom has no Canvas support of its own, so give the game a canvas,
        //  which makes it use the Canvas Renderer.
        scene = await helper.createGame({
            type: helper.Phaser.CANVAS,
            canvas: document.createElement('canvas')
        });
    });

    afterEach(function ()
    {
        helper.destroyGame();
    });

    describe('snapshotArea', function ()
    {
        it('should return the Render Texture', function ()
        {
            var rt = scene.add.renderTexture(0, 0, 64, 64);

            expect(rt.snapshotArea(0, 0, 16, 16, function () {})).toBe(rt);
        });
    });

    describe('snapshot', function ()
    {
        it('should return the Render Texture, not its Dynamic Texture', function ()
        {
            var rt = scene.add.renderTexture(0, 0, 64, 64);

            expect(rt.snapshot(function () {})).toBe(rt);
        });

        it('should allow a Game Object method to be chained', function ()
        {
            var rt = scene.add.renderTexture(0, 0, 64, 64);

            rt.snapshot(function () {}).setVisible(false);

            expect(rt.visible).toBe(false);
        });
    });

    describe('snapshotPixel', function ()
    {
        it('should return the Render Texture, not its Dynamic Texture', function ()
        {
            var rt = scene.add.renderTexture(0, 0, 64, 64);

            expect(rt.snapshotPixel(1, 1, function () {})).toBe(rt);
        });

        it('should allow a Game Object method to be chained', function ()
        {
            var rt = scene.add.renderTexture(0, 0, 64, 64);

            rt.snapshotPixel(1, 1, function () {}).setVisible(false);

            expect(rt.visible).toBe(false);
        });
    });

    describe('saveTexture', function ()
    {
        var error;

        beforeEach(function ()
        {
            error = vi.spyOn(console, 'error').mockImplementation(function () {});
        });

        afterEach(function ()
        {
            error.mockRestore();
        });

        it('should save the texture under the key', function ()
        {
            var rt = scene.add.renderTexture(0, 0, 64, 64);

            rt.saveTexture('doodle');

            expect(scene.textures.get('doodle')).toBe(rt.texture);
            expect(rt.texture.key).toBe('doodle');
        });

        it('should take a key which another texture has, and destroy that texture', function ()
        {
            var first = scene.add.renderTexture(0, 0, 64, 64);
            var second = scene.add.renderTexture(0, 0, 64, 64);
            var firstTexture = first.texture;

            first.saveTexture('doodle');
            second.saveTexture('doodle');

            expect(scene.textures.get('doodle')).toBe(second.texture);
            expect(second.texture.key).toBe('doodle');
            expect(firstTexture.manager).toBe(null);
            expect(error).not.toHaveBeenCalled();
        });

        it('should not take a key which another texture has if overwrite is false, and log a warning', function ()
        {
            var warn = vi.spyOn(console, 'warn').mockImplementation(function () {});
            var first = scene.add.renderTexture(0, 0, 64, 64);
            var second = scene.add.renderTexture(0, 0, 64, 64);
            var secondKey = second.texture.key;

            first.saveTexture('doodle');
            second.saveTexture('doodle', false);

            expect(scene.textures.get('doodle')).toBe(first.texture);
            expect(second.texture.key).toBe(secondKey);
            expect(scene.textures.get(secondKey)).toBe(second.texture);
            expect(warn).toHaveBeenCalledWith('Texture key already in use: doodle');
            expect(error).not.toHaveBeenCalled();

            warn.mockRestore();
        });

        it('should replace the texture saved by a Render Texture which has been destroyed', function ()
        {
            var first = scene.add.renderTexture(0, 0, 64, 64);

            first.saveTexture('doodle');

            var saved = first.texture;

            first.destroy();

            var second = scene.add.renderTexture(0, 0, 64, 64);

            second.saveTexture('doodle');

            expect(scene.textures.get('doodle')).toBe(second.texture);
            expect(saved.manager).toBe(null);
        });

        it('should keep the texture saved by a Render Texture which has been destroyed if overwrite is false', function ()
        {
            var warn = vi.spyOn(console, 'warn').mockImplementation(function () {});
            var first = scene.add.renderTexture(0, 0, 64, 64);

            first.saveTexture('doodle');

            var saved = first.texture;

            first.destroy();

            var second = scene.add.renderTexture(0, 0, 64, 64);

            second.saveTexture('doodle', false);

            expect(scene.textures.get('doodle')).toBe(saved);
            expect(saved.manager).toBe(scene.textures);

            warn.mockRestore();
        });

        it('should destroy its texture with it, if it was not saved', function ()
        {
            var warn = vi.spyOn(console, 'warn').mockImplementation(function () {});
            var first = scene.add.renderTexture(0, 0, 64, 64);
            var second = scene.add.renderTexture(0, 0, 64, 64);
            var secondKey = second.texture.key;

            first.saveTexture('doodle');
            second.saveTexture('doodle', false);
            second.destroy();

            expect(scene.textures.exists(secondKey)).toBe(false);
            expect(scene.textures.get('doodle')).toBe(first.texture);

            warn.mockRestore();
        });

        it('should take a key which another texture has, when its texture was removed from the Texture Manager', function ()
        {
            var first = scene.add.renderTexture(0, 0, 64, 64);
            var second = scene.add.renderTexture(0, 0, 64, 64);
            var firstTexture = first.texture;

            first.saveTexture('doodle');
            scene.textures.removeKey(second.texture.key);
            second.saveTexture('doodle');

            expect(scene.textures.get('doodle')).toBe(second.texture);
            expect(firstTexture.manager).toBe(null);
        });

        it('should not take a key which another texture has, when its texture was removed from the Texture Manager, if overwrite is false', function ()
        {
            var warn = vi.spyOn(console, 'warn').mockImplementation(function () {});
            var first = scene.add.renderTexture(0, 0, 64, 64);
            var second = scene.add.renderTexture(0, 0, 64, 64);
            var secondKey = second.texture.key;

            first.saveTexture('doodle');
            scene.textures.removeKey(secondKey);
            second.saveTexture('doodle', false);

            expect(second.texture.key).toBe(secondKey);

            second.destroy();

            expect(scene.textures.get('doodle')).toBe(first.texture);
            expect(warn).toHaveBeenCalledWith('Texture key already in use: doodle');

            warn.mockRestore();
        });

        it('should save under the key once the texture which had it is removed', function ()
        {
            var first = scene.add.renderTexture(0, 0, 64, 64);
            var second = scene.add.renderTexture(0, 0, 64, 64);

            first.saveTexture('doodle');
            first.destroy();
            scene.textures.remove('doodle');
            second.saveTexture('doodle');

            expect(scene.textures.get('doodle')).toBe(second.texture);
            expect(error).not.toHaveBeenCalled();
        });
    });
});

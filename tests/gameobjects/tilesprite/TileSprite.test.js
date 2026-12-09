var helper = require('../../helper');

describe('Phaser.GameObjects.TileSprite', function ()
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

    describe('destroy', function ()
    {
        it('should remove its display texture from the Texture Manager in Canvas', function ()
        {
            var tileSprite = scene.add.tileSprite(0, 0, 64, 64, '__DEFAULT');
            var key = tileSprite.displayTexture.key;

            expect(scene.textures.exists(key)).toBe(true);

            tileSprite.destroy();

            expect(scene.textures.exists(key)).toBe(false);
        });

        it('should not leave a texture for each TileSprite which has been destroyed', function ()
        {
            var keys = Object.keys(scene.textures.list).length;

            for (var i = 0; i < 4; i++)
            {
                scene.add.tileSprite(0, 0, 64, 64, '__DEFAULT').destroy();
            }

            expect(Object.keys(scene.textures.list).length).toBe(keys);
        });

        it('should keep the texture it shows', function ()
        {
            var tileSprite = scene.add.tileSprite(0, 0, 64, 64, '__DEFAULT');

            tileSprite.destroy();

            expect(scene.textures.exists('__DEFAULT')).toBe(true);
        });
    });
});

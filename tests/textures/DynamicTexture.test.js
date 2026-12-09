var helper = require('../helper');

describe('Phaser.Textures.DynamicTexture', function ()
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

    describe('render', function ()
    {
        it('should return the Dynamic Texture when there is nothing to draw', function ()
        {
            var texture = scene.textures.addDynamicTexture('empty', 64, 64);

            expect(texture.render()).toBe(texture);
        });

        it('should return the Dynamic Texture after drawing', function ()
        {
            var texture = scene.textures.addDynamicTexture('filled', 64, 64);

            expect(texture.fill(0xff0000).render()).toBe(texture);
        });

        it('should allow a call to be chained after an empty render', function ()
        {
            var texture = scene.textures.addDynamicTexture('chained', 64, 64);

            texture.render();

            expect(texture.render().fill(0xff0000)).toBe(texture);
        });
    });
});

var helper = require('../helper');

describe('Phaser.Textures.TextureManager#destroy', function ()
{
    var CanvasPool = helper.Phaser.Display.Canvas.CanvasPool;

    var scene;
    var game;

    beforeEach(async function ()
    {
        //  jsdom has no Canvas support of its own, so give the game a canvas,
        //  which makes it use the Canvas Renderer.
        scene = await helper.createGame({
            type: helper.Phaser.CANVAS,
            canvas: document.createElement('canvas')
        });

        game = scene.sys.game;
    });

    afterEach(function ()
    {
        helper.destroyGame();
    });

    function canvasesOf (parent)
    {
        return CanvasPool.pool.filter(function (container)
        {
            return container.parent === parent;
        });
    }

    it('should free the canvases of its TileSprite when the game is destroyed', function ()
    {
        var tileSprite = game.textures.tileSprite;

        expect(canvasesOf(tileSprite).length).toBeGreaterThan(0);

        game.destroy(false);
        game.runDestroy();

        expect(canvasesOf(tileSprite).length).toBe(0);
        expect(game.textures.tileSprite).toBeNull();
    });

    it('should not leave canvases in the pool for each game which has been destroyed', async function ()
    {
        var total = CanvasPool.total();

        game.destroy(false);
        game.runDestroy();

        var after = CanvasPool.total();

        scene = await helper.createGame({
            type: helper.Phaser.CANVAS,
            canvas: document.createElement('canvas')
        });

        game = scene.sys.game;

        expect(after).toBeLessThan(total);
        expect(CanvasPool.total()).toBe(total);
    });
});

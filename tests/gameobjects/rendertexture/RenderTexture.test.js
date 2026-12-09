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
});

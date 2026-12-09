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

    describe('snapshot', function ()
    {
        var toDataURL;
        var encoded;

        beforeEach(function ()
        {
            encoded = [];

            //  Record the size of each canvas the snapshot encodes
            toDataURL = vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(function ()
            {
                encoded.push([ this.width, this.height ]);

                return 'data:image/png;base64,';
            });
        });

        afterEach(function ()
        {
            toDataURL.mockRestore();
        });

        it('should grab the whole of a Dynamic Texture larger than the game canvas', function ()
        {
            var texture = scene.textures.addDynamicTexture('big', 1024, 1024);

            texture.fill(0xff0000).render();

            texture.snapshot(function () {});

            expect(encoded).toEqual([ [ 1024, 1024 ] ]);
        });

        it('should grab an area of a Dynamic Texture outside of the size of the game canvas', function ()
        {
            var texture = scene.textures.addDynamicTexture('wide', 2048, 256);

            texture.fill(0xff0000).render();

            texture.snapshotArea(0, 0, 1500, 200, function () {});

            expect(encoded).toEqual([ [ 1500, 200 ] ]);
        });
    });

    describe('snapshotPixel', function ()
    {
        it('should send the callback a Color, at once', function ()
        {
            var texture = scene.textures.addDynamicTexture('pixel', 64, 64);
            var results = [];

            texture.fill(0xff0000).render();

            texture.snapshotPixel(1, 1, function (result)
            {
                results.push(result);
            });

            expect(results.length).toBe(1);
            expect(results[0]).toBeInstanceOf(helper.Phaser.Display.Color);
        });

        it('should not encode an image', function ()
        {
            var texture = scene.textures.addDynamicTexture('pixel', 64, 64);
            var toDataURL = vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL');

            texture.snapshotPixel(1, 1, function () {});

            expect(toDataURL).not.toHaveBeenCalled();

            toDataURL.mockRestore();
        });
    });
});

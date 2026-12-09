var TilemapGPULayer = require('../../src/tilemaps/TilemapGPULayer');
var Tileset = require('../../src/tilemaps/Tileset');

describe('Phaser.Tilemaps.TilemapGPULayer', function ()
{
    //  Like a WebGL Renderer, it lists the textures it made, and each texture holds its renderer until it is destroyed.
    function makeMockRenderer ()
    {
        var renderer = {
            glTextureWrappers: [],
            createUint8ArrayTexture: function (u8, width, height)
            {
                var texture = {
                    renderer: renderer,
                    width: width,
                    height: height,
                    destroy: function ()
                    {
                        texture.renderer = null;
                    }
                };

                renderer.glTextureWrappers.push(texture);

                return texture;
            },
            deleteTexture: function (texture)
            {
                var index = renderer.glTextureWrappers.indexOf(texture);

                if (index !== -1)
                {
                    renderer.glTextureWrappers.splice(index, 1);
                }

                texture.destroy();

                return renderer;
            }
        };

        return renderer;
    }

    function makeTile (index)
    {
        return { index: index, flipX: false, flipY: false, rotation: 0 };
    }

    //  A layer of 2 x 2 tiles, with the methods of a TilemapGPULayer, but no Scene or WebGL Renderer.
    function makeLayer (renderer)
    {
        var tileset = new Tileset('tiles', 1, 32, 32);

        tileset.updateTileData(64, 64);

        var layer = Object.create(TilemapGPULayer.prototype);

        layer.scene = { renderer: renderer };
        layer.tileset = tileset;
        layer.layerDataTexture = null;
        layer.layer = {
            width: 2,
            height: 2,
            data: [
                [ makeTile(1), makeTile(2) ],
                [ makeTile(3), makeTile(-1) ]
            ]
        };

        layer.generateLayerDataTexture();

        return layer;
    }

    describe('generateLayerDataTexture', function ()
    {
        it('should take the old layer data texture off the list of the renderer', function ()
        {
            var renderer = makeMockRenderer();
            var layer = makeLayer(renderer);

            layer.generateLayerDataTexture();
            layer.generateLayerDataTexture();

            expect(renderer.glTextureWrappers).toEqual([ layer.tileset._animationDataTexture, layer.layerDataTexture ]);
        });
    });
});

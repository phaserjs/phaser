var helper = require('../helper');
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

    describe('destroy', function ()
    {
        var scene;
        var renderer;
        var map;
        var tileset;

        //  A map of two layers of 2 x 2 tiles, which both use the one tileset.
        var mapJSON = {
            width: 2,
            height: 2,
            tilewidth: 16,
            tileheight: 16,
            orientation: 'orthogonal',
            renderorder: 'right-down',
            infinite: false,
            layers: [
                { type: 'tilelayer', id: 1, name: 'ground', width: 2, height: 2, x: 0, y: 0, opacity: 1, visible: true, data: [ 1, 2, 3, 4 ] },
                { type: 'tilelayer', id: 2, name: 'walls', width: 2, height: 2, x: 0, y: 0, opacity: 1, visible: true, data: [ 0, 2, 0, 4 ] }
            ],
            tilesets: [
                { firstgid: 1, name: 'tiles', tilewidth: 16, tileheight: 16, margin: 0, spacing: 0, columns: 2, tilecount: 4, image: 'tiles.png', imagewidth: 32, imageheight: 32 }
            ]
        };

        beforeEach(async function ()
        {
            scene = await helper.createGame();

            //  A headless game has no renderer. A TilemapGPULayer only needs one to make its
            //  textures, and those of its Tileset, so the Scene is given one which makes them.
            renderer = makeMockRenderer();
            scene.renderer = renderer;

            scene.cache.tilemap.add('map', { format: helper.Phaser.Tilemaps.Formats.TILED_JSON, data: mapJSON });

            map = scene.make.tilemap({ key: 'map' });
            tileset = map.addTilesetImage('tiles', '__DEFAULT');
        });

        afterEach(function ()
        {
            helper.destroyGame();
        });

        it('should delete its layer data texture', function ()
        {
            var layer = map.createLayer('ground', tileset, 0, 0, true);
            var texture = layer.layerDataTexture;

            expect(renderer.glTextureWrappers).toContain(texture);

            layer.destroy();

            expect(renderer.glTextureWrappers).not.toContain(texture);
            expect(layer.layerDataTexture).toBeNull();
        });

        it('should delete the animation data texture of its Tileset, if no other layer of the Tilemap uses it', function ()
        {
            var layer = map.createLayer('ground', tileset, 0, 0, true);

            layer.destroy();

            expect(renderer.glTextureWrappers.length).toBe(0);
            expect(tileset._animationDataTexture).toBeNull();
        });

        it('should keep the animation data texture of its Tileset while another layer of the Tilemap uses it', function ()
        {
            var ground = map.createLayer('ground', tileset, 0, 0, true);
            var walls = map.createLayer('walls', tileset, 0, 0, true);
            var texture = tileset._animationDataTexture;

            ground.destroy();

            expect(tileset._animationDataTexture).toBe(texture);
            expect(renderer.glTextureWrappers).toEqual([ texture, walls.layerDataTexture ]);

            walls.destroy();

            expect(renderer.glTextureWrappers.length).toBe(0);
        });

        it('should delete every texture when the Tilemap is destroyed', function ()
        {
            map.createLayer('ground', tileset, 0, 0, true);
            map.createLayer('walls', tileset, 0, 0, true);

            map.destroy();

            expect(renderer.glTextureWrappers.length).toBe(0);
        });

        it('should delete every texture when the Scene is shut down', function ()
        {
            map.createLayer('ground', tileset, 0, 0, true);
            map.createLayer('walls', tileset, 0, 0, true);

            scene.sys.shutdown();

            expect(renderer.glTextureWrappers.length).toBe(0);
        });
    });
});

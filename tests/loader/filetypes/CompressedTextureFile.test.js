var CompressedTextureFile = require('../../../src/loader/filetypes/CompressedTextureFile');

//  A 4x4 DXT1 PVR file: the 52 byte header followed by one 8 byte block.
function makePVR ()
{
    var header = new Uint32Array(15);

    header[0] = 0x03525650;
    header[2] = 7;
    header[6] = 4;
    header[7] = 4;
    header[11] = 1;

    return header.buffer;
}

describe('CompressedTextureFile', function ()
{
    describe('addMultiToCache', function ()
    {
        it('should match the atlas textures when the loader prefix contains an underscore', function ()
        {
            var loader = {
                prefix: 'menu_',
                path: '',
                baseURL: '',
                multiKeyIndex: 0,
                cacheManager: { json: {} },
                systems: {
                    renderer: {
                        supportsCompressedTexture: function () { return true; },
                        getCompressedTextureName: function () { return 'DXT1'; }
                    }
                },
                textureManager: {
                    addAtlasJSONArray: vi.fn()
                },
                addFile: vi.fn(),
                setBaseURL: function () {},
                setPath: function () {},
                setPrefix: function (prefix) { this.prefix = prefix; }
            };

            var file = new CompressedTextureFile(loader, 'atlas1', { type: 'PVR', format: 'S3TC', multiAtlasURL: 'atlas.json' });
            var json = file.files[0];
            var item = { image: 'sheet_0.pvr', frames: [] };

            json.data = { textures: [ item ] };

            file.onFileComplete(json);

            file.files[1].data = makePVR();
            file.pending = 0;

            file.addToCache();

            var args = loader.textureManager.addAtlasJSONArray.mock.calls[0];

            expect(args[0]).toBe('menu_atlas1');
            expect(args[1].length).toBe(1);
            expect(args[2]).toEqual([ item ]);
        });
    });
});

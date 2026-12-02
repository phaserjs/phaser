var helper = require('../helper');

describe('LoaderPlugin.addPack and the base URL', function ()
{
    var scene;

    beforeEach(async function ()
    {
        scene = await helper.createGame();
    });

    afterEach(function ()
    {
        helper.destroyGame();
    });

    function filesIn (load)
    {
        var out = {};

        load.list.forEach(function (file)
        {
            out[file.key + ':' + file.type] = file;
        });

        return out;
    }

    it('should give the files of a section the base URL of that section', function ()
    {
        var load = scene.load;

        load.setBaseURL('http://local.test/');

        load.addPack({
            section: {
                baseURL: 'http://cdn.test/',
                files: [
                    { type: 'image', key: 'remote', url: 'remote.png' },
                    { type: 'atlas', key: 'sheet', textureURL: 'sheet.png', atlasURL: 'sheet.json' }
                ]
            }
        });

        load.image('local', 'local.png');

        var files = filesIn(load);

        expect(files['remote:image'].baseURL).toBe('http://cdn.test/');
        expect(files['sheet:image'].baseURL).toBe('http://cdn.test/');
        expect(files['sheet:json'].baseURL).toBe('http://cdn.test/');
        expect(files['local:image'].baseURL).toBe('http://local.test/');
        expect(load.baseURL).toBe('http://local.test/');
    });

    it('should give the files of a section without a base URL the base URL of the Loader', function ()
    {
        var load = scene.load;

        load.setBaseURL('http://local.test/');

        load.addPack({
            remote: { baseURL: 'http://cdn.test/', files: [ { type: 'image', key: 'a', url: 'a.png' } ] },
            local: { files: [ { type: 'image', key: 'b', url: 'b.png' } ] }
        });

        var files = filesIn(load);

        expect(files['a:image'].baseURL).toBe('http://cdn.test/');
        expect(files['b:image'].baseURL).toBe('http://local.test/');
    });

    it('should not change a file already added when the base URL is set afterwards', function ()
    {
        var load = scene.load;

        load.setBaseURL('http://first.test/');
        load.image('a', 'a.png');
        load.setBaseURL('http://second.test/');
        load.image('b', 'b.png');

        var files = filesIn(load);

        expect(files['a:image'].baseURL).toBe('http://first.test/');
        expect(files['b:image'].baseURL).toBe('http://second.test/');
    });
});

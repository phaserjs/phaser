var File = require('../../src/loader/File');
var ImageFile = require('../../src/loader/filetypes/ImageFile');
var VideoFile = require('../../src/loader/filetypes/VideoFile');
var MultiAtlasFile = require('../../src/loader/filetypes/MultiAtlasFile');

describe('The base URL of a File', function ()
{
    var loader;
    var RealXMLHttpRequest;
    var requests;

    //  Stands in for XMLHttpRequest, so that loading a File never goes to the network.
    function FakeXMLHttpRequest ()
    {
        requests.push(this);
    }

    FakeXMLHttpRequest.prototype.open = function (method, url) { this.url = url; };
    FakeXMLHttpRequest.prototype.setRequestHeader = function () {};
    FakeXMLHttpRequest.prototype.overrideMimeType = function () {};
    FakeXMLHttpRequest.prototype.send = function () {};

    afterEach(function ()
    {
        global.XMLHttpRequest = RealXMLHttpRequest;
    });

    beforeEach(function ()
    {
        RealXMLHttpRequest = global.XMLHttpRequest;
        global.XMLHttpRequest = FakeXMLHttpRequest;
        requests = [];

        loader = {
            prefix: '',
            path: '',
            baseURL: 'http://first.test/',
            maxRetries: 2,
            multiKeyIndex: 0,
            imageLoadType: 'HTMLImageElement',
            inflight: new Set(),
            xhr: {},
            localSchemes: [ 'file://' ],
            textureManager: { addAtlasJSONArray: vi.fn() },
            cacheManager: { json: {}, video: {} },
            systems: {
                game: {
                    device: {
                        video: {
                            getVideoURL: function () { return { type: 'mp4', url: 'video.mp4' }; }
                        }
                    }
                }
            },
            addFile: vi.fn(),
            nextFile: vi.fn(),
            emit: vi.fn(),
            fileProcessComplete: vi.fn(),
            flagForRemoval: vi.fn(),
            setBaseURL: function (url) { loader.baseURL = url; },
            setPath: function (path) { loader.path = path; },
            setPrefix: function (prefix) { loader.prefix = prefix; }
        };
    });

    it('should be the base URL of the Loader when the File was created', function ()
    {
        var file = new File(loader, { type: 'json', key: 'data', url: 'data.json' });

        expect(file.baseURL).toBe('http://first.test/');
    });

    it('should not change when the base URL of the Loader changes', function ()
    {
        var file = new File(loader, { type: 'json', key: 'data', url: 'data.json' });

        loader.baseURL = 'http://second.test/';

        expect(file.baseURL).toBe('http://first.test/');
    });

    it('should be used by load, rather than the base URL of the Loader', function ()
    {
        var file = new File(loader, { type: 'json', key: 'data', url: 'data.json' });

        loader.baseURL = 'http://second.test/';

        file.load();

        expect(file.src).toBe('http://first.test/data.json');
        expect(requests[0].url).toBe('http://first.test/data.json');
    });

    it('should be prepended after the path of the Loader', function ()
    {
        loader.path = 'assets/';

        var file = new File(loader, { type: 'json', key: 'data', url: 'data.json' });

        file.load();

        expect(file.src).toBe('http://first.test/assets/data.json');
    });

    it('should not be prepended to an absolute URL', function ()
    {
        var file = new File(loader, { type: 'json', key: 'data', url: 'https://cdn.test/data.json' });

        file.load();

        expect(file.src).toBe('https://cdn.test/data.json');
    });

    it('should be used by an ImageFile loaded with an Image element', function ()
    {
        var file = new ImageFile(loader, 'pic', 'pic.png');

        loader.baseURL = 'http://second.test/';

        file.load();

        expect(file.src).toBe('http://first.test/pic.png');
    });

    it('should be used by a VideoFile', function ()
    {
        var file = new VideoFile(loader, 'clip', 'video.mp4');

        loader.baseURL = 'http://second.test/';

        file.load();

        expect(file.src).toBe('http://first.test/video.mp4');
    });

    describe('in a MultiAtlasFile', function ()
    {
        function completeJSON (multi)
        {
            var json = multi.files[0];

            json.data = { textures: [ { image: 'page-0.png', normalMap: 'page-0_n.png' }, { image: 'page-1.png' } ] };

            multi.onFileComplete(json);

            return multi.files.slice(1);
        }

        it('should give the textures the base URL of the multi atlas', function ()
        {
            var multi = new MultiAtlasFile(loader, 'atlas', 'atlas.json', 'images/', 'http://atlas.test/');

            loader.baseURL = 'http://second.test/';

            var textures = completeJSON(multi);

            expect(textures.length).toBe(3);

            textures.forEach(function (texture)
            {
                expect(texture.baseURL).toBe('http://atlas.test/');
            });

            // The Loader gets its own base URL back.
            expect(loader.baseURL).toBe('http://second.test/');
        });

        it('should give the textures the base URL the Loader had when the multi atlas was added', function ()
        {
            var multi = new MultiAtlasFile(loader, 'atlas', 'atlas.json');

            loader.baseURL = 'http://second.test/';

            var textures = completeJSON(multi);

            textures.forEach(function (texture)
            {
                expect(texture.baseURL).toBe('http://first.test/');
            });
        });
    });
});

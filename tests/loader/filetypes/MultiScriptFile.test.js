var FileTypesManager = require('../../../src/loader/FileTypesManager');
var MultiScriptFile = require('../../../src/loader/filetypes/MultiScriptFile');

//  Retrieve the scripts loader function registered by MultiScriptFile
var mockInstallTarget = {};
FileTypesManager.install(mockInstallTarget);
var scriptsLoaderFn = mockInstallTarget.scripts;

function createMockLoader ()
{
    var loader = {
        path: '',
        prefix: '',
        multiKeyIndex: 0,
        cacheManager: {},
        added: [],
        addFile: function (files)
        {
            loader.added = loader.added.concat(files);
        }
    };

    return loader;
}

describe('MultiScriptFile', function ()
{
    describe('constructor', function ()
    {
        it('should create a script file for each url', function ()
        {
            var loader = createMockLoader();
            var file = new MultiScriptFile(loader, 'libs', [ 'a.js', 'b.js' ]);

            expect(file.type).toBe('scripts');
            expect(file.files.length).toBe(2);
            expect(file.files[0].url).toBe('a.js');
            expect(file.files[1].url).toBe('b.js');
        });

        it('should read the extension from a config object', function ()
        {
            var loader = createMockLoader();
            var file = new MultiScriptFile(loader, { key: 'libs', extension: 'txt' });

            expect(file.files[0].url).toBe('libs_0.txt');
        });

        it('should use the extension argument when no url is given', function ()
        {
            var loader = createMockLoader();
            var file = new MultiScriptFile(loader, 'libs', undefined, undefined, 'txt');

            expect(file.files[0].url).toBe('libs_0.txt');
        });

        it('should use the js extension by default', function ()
        {
            var loader = createMockLoader();
            var file = new MultiScriptFile(loader, 'libs');

            expect(file.files[0].url).toBe('libs_0.js');
        });
    });

    describe('LoaderPlugin#scripts', function ()
    {
        it('should use the third argument as the extension and the fourth as the XHR settings', function ()
        {
            var loader = createMockLoader();

            scriptsLoaderFn.call(loader, 'libs', undefined, 'txt', { timeout: 5000 });

            expect(loader.added.length).toBe(1);
            expect(loader.added[0].url).toBe('libs_0.txt');
            expect(loader.added[0].xhrSettings.timeout).toBe(5000);
        });

        it('should use the XHR settings when they are given as the third argument', function ()
        {
            var loader = createMockLoader();

            scriptsLoaderFn.call(loader, 'libs', [ 'a.js', 'b.js' ], { timeout: 5000 });

            expect(loader.added.length).toBe(2);
            expect(loader.added[0].url).toBe('a.js');
            expect(loader.added[0].xhrSettings.timeout).toBe(5000);
            expect(loader.added[1].xhrSettings.timeout).toBe(5000);
        });

        it('should use the js extension when the third argument is the XHR settings', function ()
        {
            var loader = createMockLoader();

            scriptsLoaderFn.call(loader, 'libs', undefined, { timeout: 5000 });

            expect(loader.added[0].url).toBe('libs_0.js');
        });

        it('should load the urls given in a config object', function ()
        {
            var loader = createMockLoader();

            scriptsLoaderFn.call(loader, { key: 'libs', url: [ 'a.js' ], xhrSettings: { timeout: 3000 } });

            expect(loader.added.length).toBe(1);
            expect(loader.added[0].url).toBe('a.js');
            expect(loader.added[0].xhrSettings.timeout).toBe(3000);
        });

        it('should return the loader', function ()
        {
            var loader = createMockLoader();

            expect(scriptsLoaderFn.call(loader, 'libs', [ 'a.js' ])).toBe(loader);
        });
    });
});

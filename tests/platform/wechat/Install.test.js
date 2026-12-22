var Install = require('../../../src/platform/wechat/Install');

describe('Phaser WeChat adapter', function ()
{
    var originals;
    var originalHasInstance;
    var originalImageHasInstance;
    var imageElementConstructor;
    var globalKeys = [
        'window',
        'document',
        'navigator',
        'localStorage',
        'devicePixelRatio',
        'innerWidth',
        'innerHeight',
        'screen',
        'performance',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'addEventListener',
        'removeEventListener',
        'top',
        'getComputedStyle',
        'XMLHttpRequest',
        'atob',
        'CanvasRenderingContext2D',
        'WebGLRenderingContext',
        'HTMLCanvasElement',
        'HTMLImageElement',
        'Image',
        'AudioContext',
        '__phaserWeChatCreateCanvas',
        'Phaser',
        'wx'
    ];

    beforeEach(function ()
    {
        originals = {};

        globalKeys.forEach(function (key)
        {
            originals[key] = Object.getOwnPropertyDescriptor(global, key);
        });

        originalHasInstance = Object.getOwnPropertyDescriptor(HTMLCanvasElement, Symbol.hasInstance);
        imageElementConstructor = global.HTMLImageElement;
        originalImageHasInstance = Object.getOwnPropertyDescriptor(imageElementConstructor, Symbol.hasInstance);
        vi.resetModules();
    });

    afterEach(function ()
    {
        globalKeys.forEach(function (key)
        {
            if (originals[key])
            {
                Object.defineProperty(global, key, originals[key]);
            }
            else
            {
                delete global[key];
            }
        });

        if (originalHasInstance)
        {
            Object.defineProperty(HTMLCanvasElement, Symbol.hasInstance, originalHasInstance);
        }
        else
        {
            delete HTMLCanvasElement[Symbol.hasInstance];
        }

        if (originalImageHasInstance)
        {
            Object.defineProperty(imageElementConstructor, Symbol.hasInstance, originalImageHasInstance);
        }
        else
        {
            delete imageElementConstructor[Symbol.hasInstance];
        }

        vi.resetModules();
    });

    it('requires the WeChat Mini Game runtime', function ()
    {
        delete global.wx;

        expect(Install).toThrow('Phaser WeChat adapter must run in a WeChat Mini Game environment.');
    });

    it('adapts native touch events and asynchronous requests', function ()
    {
        var touchStart;
        var canvas = {
            width: 0,
            height: 0,
            getContext: function () {}
        };
        var image = {};
        var wxMock = {
            createCanvas: function () { return canvas; },
            createOffscreenCanvas: function () { return canvas; },
            createImage: function () { return image; },
            createWebAudioContext: function () { return { state: 'running' }; },
            getWindowInfo: function () { return { windowWidth: 320, windowHeight: 640, pixelRatio: 2 }; },
            getStorageSync: function () { return ''; },
            setStorageSync: function () {},
            removeStorageSync: function () {},
            onTouchStart: function (callback) { touchStart = callback; },
            request: function (options)
            {
                options.success({ statusCode: 200, data: 'loaded' });
                return { abort: function () {} };
            }
        };

        global.wx = wxMock;
        global.XMLHttpRequest = undefined;
        global.AudioContext = undefined;

        var install = require('../../../src/platform/wechat/Install');
        var runtime = install();
        var touchEvent;

        expect(new global.Image()).toBe(image);
        expect(image instanceof global.HTMLImageElement).toBe(true);
        expect(new global.AudioContext().state).toBe('running');

        runtime.createCanvas().addEventListener('touchstart', function (event)
        {
            touchEvent = event;
        });

        touchStart({
            touches: [ { id: 3, x: 14, y: 29 } ],
            changedTouches: [ { id: 3, x: 14, y: 29 } ]
        });

        expect(touchEvent.target).toBe(canvas);
        expect(touchEvent.changedTouches[0].identifier).toBe(3);
        expect(touchEvent.changedTouches[0].clientX).toBe(14);
        expect(touchEvent.changedTouches[0].clientY).toBe(29);

        var xhr = new global.XMLHttpRequest();
        var loaded;

        xhr.open('GET', '/asset.json', true);
        xhr.onload = function () { loaded = xhr.responseText; };
        xhr.send();

        expect(loaded).toBe('loaded');
        expect(xhr.status).toBe(200);
    });

    it('loads the WeChat bundle after installing the runtime globals', async function ()
    {
        var originalDocument = global.document;
        var originalImage = global.Image;
        var wxMock = {
            createCanvas: function () { return originalDocument.createElement('canvas'); },
            createOffscreenCanvas: function () { return originalDocument.createElement('canvas'); },
            createImage: function () { return new originalImage(); },
            getWindowInfo: function () { return { windowWidth: 320, windowHeight: 640, pixelRatio: 2 }; },
            getStorageSync: function () { return ''; },
            setStorageSync: function () {},
            removeStorageSync: function () {},
            request: function () { return { abort: function () {} }; }
        };

        global.wx = wxMock;

        var Phaser = require('../../../dist/phaser-wechat.js');

        expect(Phaser.Game).toBeDefined();
        expect(global.__phaserWeChatCreateCanvas()).toBeDefined();

        await new Promise(function (resolve)
        {
            setTimeout(resolve, 5);
        });
    });
});

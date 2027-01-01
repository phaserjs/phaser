var TextureManager = require('../../../src/textures/TextureManager');

describe('Phaser.GameObjects.CaptureFrame', function ()
{
    var CaptureFrame;
    var DrawingContext;
    var textureManager;
    var mockScene;

    var drawingContextPath;
    var captureFramePath;

    beforeAll(function ()
    {
        drawingContextPath = require.resolve('../../../src/renderer/webgl/DrawingContext');
        captureFramePath = require.resolve('../../../src/gameobjects/captureframe/CaptureFrame');
    });

    beforeEach(function ()
    {
        //  A DrawingContext needs a WebGL Renderer, so a stand-in provides
        //  the texture the CaptureFrame registers, and records `destroy`.
        DrawingContext = vi.fn(function (renderer, options)
        {
            this.texture = { width: options.width, height: options.height };
            this.destroy = vi.fn();
        });

        require.cache[drawingContextPath] = {
            id: drawingContextPath,
            filename: drawingContextPath,
            loaded: true,
            exports: DrawingContext,
            parent: null,
            children: []
        };

        delete require.cache[captureFramePath];

        CaptureFrame = require('../../../src/gameobjects/captureframe/CaptureFrame');

        textureManager = new TextureManager({
            events: { once: function () {}, emit: function () {} },
            config: {},
            renderer: null
        });

        mockScene = {
            renderer: { width: 800, height: 600 },
            sys: {
                textures: textureManager,
                renderer: null,
                queueDepthSort: function () {},
                displayList: { exists: function () { return false; }, remove: function () { return null; } },
                updateList: { remove: function () {} }
            }
        };
    });

    afterEach(function ()
    {
        delete require.cache[drawingContextPath];
        delete require.cache[captureFramePath];
    });

    it('should add its texture to the Texture Manager under the given key', function ()
    {
        var captureFrame = new CaptureFrame(mockScene, 'capture');

        expect(textureManager.exists('capture')).toBe(true);
        expect(textureManager.get('capture')).toBe(captureFrame.captureTexture);
    });

    it('should remove its texture from the Texture Manager when destroyed', function ()
    {
        var captureFrame = new CaptureFrame(mockScene, 'capture');

        captureFrame.destroy();

        expect(textureManager.exists('capture')).toBe(false);
        expect(captureFrame.captureTexture).toBeNull();
    });

    it('should destroy its DrawingContext when destroyed', function ()
    {
        var captureFrame = new CaptureFrame(mockScene, 'capture');
        var drawingContext = captureFrame.drawingContext;

        captureFrame.destroy();

        expect(drawingContext.destroy).toHaveBeenCalled();
        expect(captureFrame.drawingContext).toBeNull();
    });

    it('should let a new CaptureFrame use the same key after the first is destroyed', function ()
    {
        var errorSpy = vi.spyOn(console, 'error').mockImplementation(function () {});

        var first = new CaptureFrame(mockScene, 'capture');

        first.destroy();

        var second = new CaptureFrame(mockScene, 'capture');

        expect(errorSpy).not.toHaveBeenCalled();
        expect(second.captureTexture).not.toBeNull();
        expect(textureManager.get('capture')).toBe(second.captureTexture);

        errorSpy.mockRestore();
    });

    it('should not throw when destroyed after its texture was removed', function ()
    {
        var captureFrame = new CaptureFrame(mockScene, 'capture');

        textureManager.remove('capture');

        expect(function ()
        {
            captureFrame.destroy();
        }).not.toThrow();
    });
});

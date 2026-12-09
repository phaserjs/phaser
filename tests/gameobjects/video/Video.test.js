var helper = require('../../helper');
var Video = require('../../../src/gameobjects/video/Video');
var Events = require('../../../src/gameobjects/events');

//  Most of these call the Video methods on a mock, rather than a real Video, so they
//  can be tested without a Scene, a renderer or a browser.

function createSecurityError ()
{
    var error = new Error('The video element contains cross-origin data, and may not be loaded.');

    error.name = 'SecurityError';

    return error;
}

function createMockVideo (options)
{
    if (options === undefined) { options = {}; }

    var emitted = [];

    var element = {
        currentSrc: ('currentSrc' in options) ? options.currentSrc : 'https://cdn.example.test/pumpkins.mp4',
        paused: false,
        muted: true,
        loop: false,
        pause: vi.fn(),
        requestVideoFrameCallback: vi.fn(function () { return 1; })
    };

    var mock = {
        video: element,
        videoTexture: null,
        videoTextureSource: null,
        glFlipY: true,
        frameReady: false,
        isStalled: true,
        metadata: null,
        _key: 'pumpkins',
        _codePaused: false,
        _codeMuted: false,
        _lastUpdate: 0,
        _playingMarker: false,
        _getFrame: false,
        _rfvCallbackId: 0,
        emitted: emitted,
        scene: {
            sys: {
                textures: {
                    freeKey: function () { return true; },
                    create: options.create || vi.fn()
                }
            }
        },
        emit: function (event)
        {
            emitted.push({ event: event, args: Array.prototype.slice.call(arguments, 1) });
        },
        stop: vi.fn(),
        setTexture: vi.fn(),
        setSizeToFrame: vi.fn(),
        updateDisplayOrigin: vi.fn(),
        removeEventHandlers: vi.fn(),
        requestVideoFrame: Video.prototype.requestVideoFrame,
        textureErrorHandler: Video.prototype.textureErrorHandler
    };

    return mock;
}

function createMockTexture ()
{
    var source = {
        source: null,
        width: 0,
        height: 0,
        setFlipY: vi.fn(),
        update: vi.fn()
    };

    var frame = { setSize: vi.fn() };

    return {
        source: [ source ],
        add: vi.fn(),
        get: vi.fn(function () { return frame; })
    };
}

function eventNames (mock)
{
    return mock.emitted.map(function (entry) { return entry.event; });
}

var metadata = { width: 320, height: 240, mediaTime: 0.5 };

describe('Video', function ()
{
    var warn;

    beforeEach(function ()
    {
        warn = vi.spyOn(console, 'warn').mockImplementation(function () {});
    });

    afterEach(function ()
    {
        warn.mockRestore();
    });

    describe('requestVideoFrame', function ()
    {
        it('should make the texture from the first frame and request the next frame', function ()
        {
            var texture = createMockTexture();
            var mock = createMockVideo({ create: vi.fn(function () { return texture; }) });

            mock.requestVideoFrame(0, metadata);

            expect(mock.scene.sys.textures.create).toHaveBeenCalledWith('pumpkins', mock.video, 320, 240);
            expect(mock.videoTexture).toBe(texture);
            expect(eventNames(mock)).toEqual([ Events.VIDEO_TEXTURE, Events.VIDEO_CREATED, Events.VIDEO_PLAY ]);
            expect(mock.video.requestVideoFrameCallback).toHaveBeenCalledTimes(1);
            expect(mock.stop).not.toHaveBeenCalled();
            expect(warn).not.toHaveBeenCalled();
        });

        it('should stop, warn and emit VIDEO_ERROR if the first frame of a cross-origin video can\'t be made into a texture', function ()
        {
            var error = createSecurityError();
            var mock = createMockVideo({ create: vi.fn(function () { throw error; }) });

            expect(function ()
            {
                mock.requestVideoFrame(0, metadata);
            }).not.toThrow();

            expect(mock.stop).toHaveBeenCalledWith(false);
            expect(warn).toHaveBeenCalledTimes(1);
            expect(warn.mock.calls[0][0]).toContain('https://cdn.example.test/pumpkins.mp4');
            expect(warn.mock.calls[0][0]).toContain('setCORS');

            expect(eventNames(mock)).toEqual([ Events.VIDEO_ERROR ]);
            expect(mock.emitted[0].args[0]).toBe(mock);
            expect(mock.emitted[0].args[1]).toBe(error);
        });

        it('should not request another frame after a cross-origin error', function ()
        {
            var mock = createMockVideo({ create: vi.fn(function () { throw createSecurityError(); }) });

            mock.requestVideoFrame(0, metadata);

            expect(mock.video.requestVideoFrameCallback).not.toHaveBeenCalled();
            expect(mock.frameReady).toBe(false);
            expect(mock.isStalled).toBe(true);
        });

        it('should handle a cross-origin error when updating an existing texture', function ()
        {
            var texture = createMockTexture();
            var mock = createMockVideo();
            var error = createSecurityError();

            texture.source[0].source = mock.video;
            texture.source[0].update = vi.fn(function () { throw error; });

            mock.videoTexture = texture;
            mock.videoTextureSource = texture.source[0];

            mock.requestVideoFrame(0, metadata);

            expect(mock.stop).toHaveBeenCalledWith(false);
            expect(warn).toHaveBeenCalledTimes(1);
            expect(eventNames(mock)).toEqual([ Events.VIDEO_ERROR ]);
            expect(mock.emitted[0].args[1]).toBe(error);
            expect(mock.video.requestVideoFrameCallback).not.toHaveBeenCalled();
        });

        it('should throw any other error', function ()
        {
            var mock = createMockVideo({ create: vi.fn(function () { throw new TypeError('Something else'); }) });

            expect(function ()
            {
                mock.requestVideoFrame(0, metadata);
            }).toThrow('Something else');

            expect(mock.stop).not.toHaveBeenCalled();
            expect(warn).not.toHaveBeenCalled();
            expect(mock.emitted.length).toBe(0);
        });

        it('should do nothing if the video element has gone', function ()
        {
            var mock = createMockVideo();

            mock.video = null;

            mock.requestVideoFrame(0, metadata);

            expect(mock.scene.sys.textures.create).not.toHaveBeenCalled();
            expect(mock.emitted.length).toBe(0);
        });
    });

    describe('textureErrorHandler', function ()
    {
        it('should name the texture key if the video has no source URL', function ()
        {
            var mock = createMockVideo({ currentSrc: '' });

            mock.textureErrorHandler(createSecurityError());

            expect(warn).toHaveBeenCalledTimes(1);
            expect(warn.mock.calls[0][0]).toContain('Video pumpkins ');
        });

        it('should work if the video element has gone', function ()
        {
            var mock = createMockVideo();

            mock.video = null;

            expect(function ()
            {
                mock.textureErrorHandler(createSecurityError());
            }).not.toThrow();

            expect(mock.stop).toHaveBeenCalledWith(false);
            expect(eventNames(mock)).toEqual([ Events.VIDEO_ERROR ]);
        });

        it('should throw an error which isn\'t a SecurityError', function ()
        {
            var mock = createMockVideo();
            var error = new RangeError('Out of range');

            expect(function ()
            {
                mock.textureErrorHandler(error);
            }).toThrow(error);

            expect(mock.stop).not.toHaveBeenCalled();
            expect(mock.emitted.length).toBe(0);
        });
    });

    describe('changeSource', function ()
    {
        function createSourceMock ()
        {
            var mock = createMockVideo();

            mock.cacheKey = 'pumpkins';
            mock.load = vi.fn(function (key)
            {
                this.cacheKey = key;

                return this;
            });
            mock.play = vi.fn(function () { return this; });
            mock.changeSource = Video.prototype.changeSource;

            return mock;
        }

        it('should load and play the new video, and return the Video', function ()
        {
            var mock = createSourceMock();

            var result = mock.changeSource('tomatoes', true, true);

            expect(mock.load).toHaveBeenCalledWith('tomatoes');
            expect(mock.play).toHaveBeenCalledWith(true, undefined, undefined);
            expect(result).toBe(mock);
        });

        it('should not play the new video if autoplay is false, and return the Video', function ()
        {
            var mock = createSourceMock();

            var result = mock.changeSource('tomatoes', false);

            expect(mock.load).toHaveBeenCalledWith('tomatoes');
            expect(mock.play).not.toHaveBeenCalled();
            expect(result).toBe(mock);
        });

        it('should do nothing if the key is the current one, and return the Video', function ()
        {
            var mock = createSourceMock();

            var result = mock.changeSource('pumpkins');

            expect(mock.load).not.toHaveBeenCalled();
            expect(mock.play).not.toHaveBeenCalled();
            expect(result).toBe(mock);
        });
    });

    describe('textures', function ()
    {
        var scene;
        var error;

        beforeEach(async function ()
        {
            scene = await helper.createGame();

            error = vi.spyOn(console, 'error').mockImplementation(function () {});
        });

        afterEach(function ()
        {
            error.mockRestore();

            helper.destroyGame();
        });

        //  A Video with a video element, as if it had loaded one, which jsdom can't do.
        function addVideo ()
        {
            var video = scene.add.video(0, 0);
            var element = document.createElement('video');

            element.requestVideoFrameCallback = function () { return 1; };
            element.cancelVideoFrameCallback = function () {};

            video.video = element;

            return video;
        }

        //  As the browser does when the first frame of the video is ready.
        function showFirstFrame (video)
        {
            video.requestVideoFrame(0, { width: 32, height: 16, mediaTime: 0 });
        }

        describe('saveTexture', function ()
        {
            it('should save the video texture under the key', function ()
            {
                var video = addVideo();

                showFirstFrame(video);

                expect(video.saveTexture('intro')).toBe(true);
                expect(scene.textures.get('intro')).toBe(video.videoTexture);
            });

            it('should take a key which another texture has, and destroy that texture', function ()
            {
                var video = addVideo();

                showFirstFrame(video);

                var other = scene.textures.createCanvas('intro', 4, 4);

                expect(video.saveTexture('intro')).toBe(true);
                expect(scene.textures.get('intro')).toBe(video.videoTexture);
                expect(other.manager).toBe(null);
            });

            it('should not take a key which another texture has if overwrite is false, and log a warning', function ()
            {
                var warn = vi.spyOn(console, 'warn').mockImplementation(function () {});
                var video = addVideo();

                showFirstFrame(video);

                var key = video.videoTexture.key;
                var other = scene.textures.createCanvas('intro', 4, 4);

                expect(video.saveTexture('intro', true, false)).toBe(false);
                expect(video.videoTexture.key).toBe(key);
                expect(scene.textures.get(key)).toBe(video.videoTexture);
                expect(scene.textures.get('intro')).toBe(other);
                expect(warn).toHaveBeenCalledWith('Texture key already in use: intro');
                expect(error).not.toHaveBeenCalled();

                warn.mockRestore();
            });

            it('should take a key which another texture has before the first frame, on the first frame', function ()
            {
                var video = addVideo();
                var other = scene.textures.createCanvas('intro', 4, 4);

                expect(video.saveTexture('intro')).toBe(false);

                //  The other texture keeps the key until this Video has a texture to take it
                expect(scene.textures.get('intro')).toBe(other);

                expect(function ()
                {
                    showFirstFrame(video);
                }).not.toThrow();

                expect(video.videoTexture.key).toBe('intro');
                expect(scene.textures.get('intro')).toBe(video.videoTexture);
                expect(other.manager).toBe(null);
            });

            it('should take a key which is taken between saveTexture and the first frame', function ()
            {
                var video = addVideo();

                expect(video.saveTexture('intro')).toBe(false);

                var other = scene.textures.createCanvas('intro', 4, 4);

                expect(function ()
                {
                    showFirstFrame(video);
                }).not.toThrow();

                expect(scene.textures.get('intro')).toBe(video.videoTexture);
                expect(other.manager).toBe(null);
            });

            it('should not take a key which another texture has before the first frame if overwrite is false, which then does not throw', function ()
            {
                var warn = vi.spyOn(console, 'warn').mockImplementation(function () {});
                var video = addVideo();
                var other = scene.textures.createCanvas('intro', 4, 4);

                expect(video.saveTexture('intro', true, false)).toBe(false);
                expect(warn).toHaveBeenCalledWith('Texture key already in use: intro');

                expect(function ()
                {
                    showFirstFrame(video);
                }).not.toThrow();

                expect(video.videoTexture.key).not.toBe('intro');
                expect(scene.textures.get(video.videoTexture.key)).toBe(video.videoTexture);
                expect(scene.textures.get('intro')).toBe(other);

                warn.mockRestore();
            });

            it('should not take a key which is taken between saveTexture and the first frame if overwrite is false', function ()
            {
                var warn = vi.spyOn(console, 'warn').mockImplementation(function () {});
                var video = addVideo();

                expect(video.saveTexture('intro', true, false)).toBe(false);

                var other = scene.textures.createCanvas('intro', 4, 4);

                expect(function ()
                {
                    showFirstFrame(video);
                }).not.toThrow();

                expect(video.videoTexture.key).not.toBe('intro');
                expect(scene.textures.get(video.videoTexture.key)).toBe(video.videoTexture);
                expect(scene.textures.get('intro')).toBe(other);
                expect(warn).toHaveBeenCalledWith('Texture key already in use: intro');

                warn.mockRestore();
            });
        });

        describe('destroy', function ()
        {
            it('should remove its video texture from the Texture Manager', function ()
            {
                var video = addVideo();

                showFirstFrame(video);

                var key = video.videoTexture.key;

                video.destroy();

                expect(scene.textures.exists(key)).toBe(false);
            });

            it('should remove its snapshot texture from the Texture Manager', function ()
            {
                var video = addVideo();
                var key = video.snapshot().key;

                video.destroy();

                expect(scene.textures.exists(key)).toBe(false);
            });

            it('should keep a video texture which was saved', function ()
            {
                var video = addVideo();

                video.saveTexture('intro');
                showFirstFrame(video);

                var texture = video.videoTexture;

                video.destroy();

                expect(scene.textures.get('intro')).toBe(texture);
            });

            it('should keep a snapshot texture which was saved', function ()
            {
                var video = addVideo();
                var snapshot = video.snapshot();

                video.saveSnapshotTexture('still');
                video.destroy();

                expect(scene.textures.get('still')).toBe(snapshot);
            });

            it('should keep a snapshot texture which was saved before it was drawn', function ()
            {
                var video = addVideo();
                var snapshot = video.saveSnapshotTexture('still');

                video.snapshot();
                video.destroy();

                expect(scene.textures.get('still')).toBe(snapshot);
            });

            it('should not remove the missing texture when destroyed before the first frame', function ()
            {
                var video = addVideo();

                //  As loading a video does, until the first frame is ready.
                video.setTexture('__MISSING');

                video.destroy();

                expect(scene.textures.exists('__MISSING')).toBe(true);
            });

            it('should replace the texture saved by a Video of the last run of a Scene, and not throw, in the next', function ()
            {
                var first = addVideo();

                first.saveTexture('intro');
                showFirstFrame(first);

                var saved = first.videoTexture;

                first.destroy();

                var second = addVideo();

                second.saveTexture('intro');

                expect(function ()
                {
                    showFirstFrame(second);
                }).not.toThrow();

                var texture = second.videoTexture;

                expect(scene.textures.get('intro')).toBe(texture);
                expect(saved.manager).toBe(null);

                second.destroy();

                expect(scene.textures.get('intro')).toBe(texture);
            });
        });

        describe('saveSnapshotTexture', function ()
        {
            it('should take a key which another texture has, and destroy that texture', function ()
            {
                var video = addVideo();
                var snapshot = video.snapshot();
                var other = scene.textures.createCanvas('still', 4, 4);

                video.saveSnapshotTexture('still');

                expect(snapshot.key).toBe('still');
                expect(scene.textures.get('still')).toBe(snapshot);
                expect(other.manager).toBe(null);
            });

            it('should take a key which another texture has before a snapshot is taken', function ()
            {
                var video = addVideo();
                var other = scene.textures.createCanvas('still', 4, 4);

                var snapshot = video.saveSnapshotTexture('still');

                expect(snapshot).not.toBe(other);
                expect(scene.textures.get('still')).toBe(snapshot);
                expect(other.manager).toBe(null);
            });

            it('should not take a key which another texture has if overwrite is false, and log a warning', function ()
            {
                var warn = vi.spyOn(console, 'warn').mockImplementation(function () {});
                var video = addVideo();
                var snapshot = video.snapshot();
                var key = snapshot.key;
                var other = scene.textures.createCanvas('still', 4, 4);

                video.saveSnapshotTexture('still', false);

                expect(snapshot.key).toBe(key);
                expect(scene.textures.get(key)).toBe(snapshot);
                expect(scene.textures.get('still')).toBe(other);
                expect(warn).toHaveBeenCalledWith('Texture key already in use: still');
                expect(error).not.toHaveBeenCalled();

                warn.mockRestore();
            });
        });
    });
});

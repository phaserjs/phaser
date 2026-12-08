var VideoPath = require.resolve('../../src/device/Video');

function loadVideo ()
{
    delete require.cache[VideoPath];

    return require('../../src/device/Video');
}

describe('Phaser.Device.Video', function ()
{
    var proto = HTMLVideoElement.prototype;
    var hadRVFC;
    var originalRVFC;

    beforeEach(function ()
    {
        hadRVFC = Object.prototype.hasOwnProperty.call(proto, 'requestVideoFrameCallback');
        originalRVFC = proto.requestVideoFrameCallback;
    });

    afterEach(function ()
    {
        if (hadRVFC)
        {
            proto.requestVideoFrameCallback = originalRVFC;
        }
        else
        {
            delete proto.requestVideoFrameCallback;
        }

        delete require.cache[VideoPath];
    });

    describe('hasRequestVideoFrame', function ()
    {
        it('should be true when video elements have requestVideoFrameCallback', function ()
        {
            proto.requestVideoFrameCallback = function () { return 1; };

            var Video = loadVideo();

            expect(Video.hasRequestVideoFrame).toBe(true);
        });

        it('should be false when video elements do not have requestVideoFrameCallback', function ()
        {
            delete proto.requestVideoFrameCallback;

            var Video = loadVideo();

            expect(Video.hasRequestVideoFrame).toBe(false);
        });
    });

    describe('getVideoURL', function ()
    {
        it('should be a function', function ()
        {
            var Video = loadVideo();

            expect(typeof Video.getVideoURL).toBe('function');
        });

        it('should return a blob URL with an empty type', function ()
        {
            var Video = loadVideo();

            expect(Video.getVideoURL('blob:abc')).toEqual({ url: 'blob:abc', type: '' });
        });

        it('should return null, rather than throw, when the URL is undefined', function ()
        {
            var Video = loadVideo();

            expect(Video.getVideoURL(undefined)).toBe(null);
            expect(Video.getVideoURL([])).toBe(null);
        });

        it('should skip a missing URL and return the next one it can play', function ()
        {
            var Video = loadVideo();

            expect(Video.getVideoURL([ undefined, { type: 'mp4' }, 'blob:abc' ])).toEqual({ url: 'blob:abc', type: '' });
        });
    });
});

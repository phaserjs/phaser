var EventEmitter = require('eventemitter3');
var WebAudioSoundManager = require('../../../src/sound/webaudio/WebAudioSoundManager');

function createMockGainNode ()
{
    return {
        gain: { value: 1, setValueAtTime: function () {} },
        connect: function () {},
        disconnect: function () {}
    };
}

//  A suspended Audio Context, as a browser makes before the first click or key
function createMockContext ()
{
    var context = {
        state: 'suspended',
        destination: {},
        resumeCalls: 0,
        createGain: createMockGainNode,
        resume: function ()
        {
            context.resumeCalls++;

            return Promise.resolve();
        },
        suspend: function ()
        {
            return Promise.resolve();
        },
        close: function ()
        {
            return Promise.resolve();
        }
    };

    return context;
}

function createMockGame (context)
{
    return {
        isBooted: true,
        events: new EventEmitter(),
        config: { audio: { context: context } },
        cache: { json: { get: function () { return null; } } }
    };
}

function click ()
{
    document.body.dispatchEvent(new window.Event('mousedown', { bubbles: true }));
}

describe('Phaser.Sound.WebAudioSoundManager', function ()
{
    var context;
    var manager;

    beforeEach(function ()
    {
        context = createMockContext();
        manager = new WebAudioSoundManager(createMockGame(context));

        //  Taking the Audio Context from the game config resumes it once
        context.resumeCalls = 0;
    });

    afterEach(function ()
    {
        if (manager && manager.game)
        {
            manager.destroy();
        }

        manager = null;
    });

    describe('unlock', function ()
    {
        it('should be locked while the Audio Context is suspended', function ()
        {
            expect(manager.locked).toBe(true);
        });

        it('should resume the Audio Context on the first click', function ()
        {
            click();

            expect(context.resumeCalls).toBe(1);
        });

        it('should only listen for one set of input events, if called again', function ()
        {
            manager.unlock();
            manager.unlock();

            click();

            expect(context.resumeCalls).toBe(1);
        });

        it('should stop listening for input events once the Audio Context has resumed', async function ()
        {
            click();

            await Promise.resolve();

            click();

            expect(context.resumeCalls).toBe(1);
            expect(manager.unlocked).toBe(true);
        });
    });

    describe('destroy', function ()
    {
        it('should stop listening for input events', function ()
        {
            manager.destroy();

            click();

            expect(context.resumeCalls).toBe(0);
        });
    });
});

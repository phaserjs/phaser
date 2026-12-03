var EventEmitter = require('eventemitter3');
var HTML5AudioSoundManager = require('../../../src/sound/html5/HTML5AudioSoundManager');
var CustomMap = require('../../../src/structs/Map');

//  A stand-in for an HTML5 Audio tag, as the Loader adds it to the cache on a touch device:
//  locked, and not loaded until `load` is called after a tap.
function createMockTag (duration)
{
    return {
        dataset: { locked: 'true', used: 'false' },
        duration: duration,
        preload: '',
        oncanplaythrough: null,
        onerror: null,
        loadCalls: 0,
        load: function ()
        {
            this.loadCalls++;
        },
        play: function ()
        {
            return Promise.resolve();
        },
        pause: function () {}
    };
}

function createMockGame ()
{
    return {
        isBooted: true,
        events: new EventEmitter(),
        cache: {
            json: { get: function () { return null; } },
            audio: { entries: new CustomMap() }
        }
    };
}

function tap ()
{
    document.body.dispatchEvent(new window.Event('touchend', { bubbles: true }));
}

function drag ()
{
    document.body.dispatchEvent(new window.Event('touchmove', { bubbles: true }));
    document.body.dispatchEvent(new window.Event('touchend', { bubbles: true }));
}

function ready (tag)
{
    tag.oncanplaythrough();
}

function createSound (manager, key)
{
    var tags = manager.game.cache.audio.entries.get(key);

    //  Just the parts of an HTML5AudioSound which the unlock uses
    var sound = {
        key: key,
        tags: tags,
        pendingRemove: false,
        currentMarker: null,
        duration: 0,
        totalDuration: 0,
        played: 0,
        play: function ()
        {
            if (manager.isLocked(this, 'play', []))
            {
                return false;
            }

            this.played++;

            return true;
        },
        update: function () {},
        destroy: function () {}
    };

    manager.sounds.push(sound);

    return sound;
}

describe('HTML5AudioSoundManager', function ()
{
    var hadTouch;
    var manager;

    beforeEach(function ()
    {
        hadTouch = ('ontouchstart' in window);

        //  Pretend this is a touch device
        window.ontouchstart = null;
    });

    afterEach(function ()
    {
        if (manager && manager.game)
        {
            manager.destroy();
        }

        manager = null;

        if (!hadTouch)
        {
            delete window.ontouchstart;
        }
    });

    function createManager ()
    {
        manager = new HTML5AudioSoundManager(createMockGame());

        return manager;
    }

    function addAudio (key, instances, duration)
    {
        var tags = [];

        for (var i = 0; i < instances; i++)
        {
            tags.push(createMockTag(duration));
        }

        manager.game.cache.audio.entries.set(key, tags);

        return tags;
    }

    it('should be locked on a touch device', function ()
    {
        createManager();

        expect(manager.locked).toBe(true);
    });

    it('should load the locked audio when the page is tapped', function ()
    {
        createManager();

        var tags = addAudio('meow', 2, 0.5);

        tap();

        expect(tags[0].loadCalls).toBe(1);
        expect(tags[1].loadCalls).toBe(1);
        expect(tags[0].preload).toBe('auto');
    });

    it('should not load the audio after a touch which moved', function ()
    {
        createManager();

        var tags = addAudio('meow', 1, 0.5);

        drag();

        expect(tags[0].loadCalls).toBe(0);

        tap();

        expect(tags[0].loadCalls).toBe(1);
    });

    it('should unlock the tags of a sound once all of them have loaded', function ()
    {
        createManager();

        var tags = addAudio('meow', 2, 0.5);

        tap();
        ready(tags[0]);

        expect(tags[0].dataset.locked).toBe('true');

        ready(tags[1]);

        expect(tags[0].dataset.locked).toBe('false');
        expect(tags[1].dataset.locked).toBe('false');
    });

    it('should play a sound queued while locked, and emit UNLOCKED, on the next update', function ()
    {
        createManager();

        var tags = addAudio('meow', 1, 0.5);
        var sound = createSound(manager, 'meow');
        var unlocked = 0;

        manager.on('unlocked', function () { unlocked++; });

        expect(sound.play()).toBe(false);
        expect(manager.lockedActionsQueue.length).toBe(1);

        tap();
        ready(tags[0]);

        expect(sound.played).toBe(0);

        manager.update(0, 16);

        expect(sound.played).toBe(1);
        expect(sound.duration).toBe(0.5);
        expect(sound.totalDuration).toBe(0.5);
        expect(manager.lockedActionsQueue.length).toBe(0);
        expect(manager.locked).toBe(false);
        expect(unlocked).toBe(1);
    });

    it('should unlock audio loaded after the first tap with the next tap', function ()
    {
        createManager();

        var first = addAudio('meow', 1, 0.5);

        tap();
        ready(first[0]);
        manager.update(0, 16);

        //  A Scene started later loads another sound
        var second = addAudio('blaster', 1, 1.2);
        var sound = createSound(manager, 'blaster');
        var unlocked = 0;

        manager.on('unlocked', function () { unlocked++; });

        expect(sound.play()).toBe(false);

        tap();

        expect(first[0].loadCalls).toBe(1);
        expect(second[0].loadCalls).toBe(1);

        ready(second[0]);
        manager.update(0, 16);

        expect(sound.played).toBe(1);
        expect(sound.totalDuration).toBe(1.2);

        //  UNLOCKED is only emitted the first time
        expect(unlocked).toBe(0);
    });

    it('should keep the actions of sounds which are still locked, in order', function ()
    {
        createManager();

        var meowTags = addAudio('meow', 1, 0.5);

        addAudio('blaster', 1, 1.2);

        var meow = createSound(manager, 'meow');
        var blaster = createSound(manager, 'blaster');

        blaster.play();
        meow.play();
        blaster.play();

        tap();
        ready(meowTags[0]);
        manager.update(0, 16);

        expect(meow.played).toBe(1);
        expect(blaster.played).toBe(0);
        expect(manager.lockedActionsQueue.length).toBe(2);
        expect(manager.lockedActionsQueue[0].sound).toBe(blaster);
        expect(manager.lockedActionsQueue[1].sound).toBe(blaster);
    });

    it('should not load a tag again while it is loading, but should retry one which failed', function ()
    {
        createManager();

        var tags = addAudio('meow', 1, 0.5);

        tap();
        tap();

        expect(tags[0].loadCalls).toBe(1);

        tags[0].onerror();

        expect(tags[0].dataset.locked).toBe('true');

        tap();

        expect(tags[0].loadCalls).toBe(2);
    });

    it('should wait for the game to boot before listening for taps', function ()
    {
        var game = createMockGame();

        game.isBooted = false;

        manager = new HTML5AudioSoundManager(game);

        var tags = addAudio('meow', 1, 0.5);

        tap();

        expect(tags[0].loadCalls).toBe(0);

        game.events.emit('boot');

        tap();

        expect(tags[0].loadCalls).toBe(1);
    });

    it('should stop listening for taps when destroyed', function ()
    {
        createManager();

        var tags = addAudio('meow', 1, 0.5);

        manager.destroy();

        tap();

        expect(tags[0].loadCalls).toBe(0);
    });

    it('should not be locked, or listen for taps, on a device without touch', function ()
    {
        delete window.ontouchstart;

        createManager();

        expect(manager.locked).toBe(false);
        expect(manager._unlockListeners).toBe(null);

        if (hadTouch)
        {
            window.ontouchstart = null;
        }
    });
});

/**
 * @author       Richard Davey <rich@phaser.io>
 * @author       Pavle Goloskokovic <pgoloskokovic@gmail.com> (http://prunegames.com)
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var BaseSoundManager = require('../BaseSoundManager');
var Class = require('../../utils/Class');
var Events = require('../events');
var GameEvents = require('../../core/events');
var HTML5AudioSound = require('./HTML5AudioSound');

/**
 * HTML5 Audio implementation of the Sound Manager.
 *
 * To play multiple instances of the same HTML5 Audio sound, you need to provide an `instances` value when
 * loading the sound with the Loader:
 *
 * ```javascript
 * this.load.audio('explosion', 'explosion.mp3', {
 *     instances: 2
 * });
 * ```
 *
 * Not all browsers can play all audio formats.
 *
 * There is a good guide to what's supported: [Cross-browser audio basics: Audio codec support](https://developer.mozilla.org/en-US/Apps/Fundamentals/Audio_and_video_delivery/Cross-browser_audio_basics#Audio_Codec_Support).
 *
 * @class HTML5AudioSoundManager
 * @extends Phaser.Sound.BaseSoundManager
 * @memberof Phaser.Sound
 * @constructor
 * @since 3.0.0
 *
 * @param {Phaser.Game} game - Reference to the current game instance.
 */
var HTML5AudioSoundManager = new Class({

    Extends: BaseSoundManager,

    initialize:

    function HTML5AudioSoundManager (game)
    {
        /**
         * Flag indicating whether if there are no idle instances of HTML5 Audio tag,
         * for any particular sound, if one of the used tags should be hijacked and used
         * for succeeding playback or if succeeding Phaser.Sound.HTML5AudioSound#play
         * call should be ignored.
         *
         * @name Phaser.Sound.HTML5AudioSoundManager#override
         * @type {boolean}
         * @default true
         * @since 3.0.0
         */
        this.override = true;

        /**
         * Value representing time difference, in seconds, between calling
         * play method on an audio tag and when it actually starts playing.
         * It is used to achieve more accurate delayed sound playback.
         *
         * You might need to tweak this value to get the desired results
         * since audio play delay varies depending on the browser/platform.
         *
         * @name Phaser.Sound.HTML5AudioSoundManager#audioPlayDelay
         * @type {number}
         * @default 0.1
         * @since 3.0.0
         */
        this.audioPlayDelay = 0.1;

        /**
         * A value by which we should offset the loop end marker of the
         * looping sound to compensate for lag, caused by changing audio
         * tag playback position, in order to achieve gapless looping.
         *
         * You might need to tweak this value to get the desired results
         * since loop lag varies depending on the browser/platform.
         *
         * @name Phaser.Sound.HTML5AudioSoundManager#loopEndOffset
         * @type {number}
         * @default 0.05
         * @since 3.0.0
         */
        this.loopEndOffset = 0.05;

        /**
         * An array for keeping track of all the sounds
         * that were paused when game lost focus.
         *
         * @name Phaser.Sound.HTML5AudioSoundManager#onBlurPausedSounds
         * @type {Phaser.Sound.HTML5AudioSound[]}
         * @private
         * @default []
         * @since 3.0.0
         */
        this.onBlurPausedSounds = [];

        this.locked = 'ontouchstart' in window;

        /**
         * A queue of all actions performed on sound objects while audio was locked.
         * Once the audio gets unlocked, after an explicit user interaction,
         * all actions will be performed in chronological order.
         * Array of object types: { sound: Phaser.Sound.HTML5AudioSound, name: string, value?: * }
         *
         * @name Phaser.Sound.HTML5AudioSoundManager#lockedActionsQueue
         * @type {array}
         * @private
         * @since 3.0.0
         */
        this.lockedActionsQueue = this.locked ? [] : null;

        /**
         * Property that actually holds the value of global mute
         * for HTML5 Audio sound manager implementation.
         *
         * @name Phaser.Sound.HTML5AudioSoundManager#_mute
         * @type {boolean}
         * @private
         * @default false
         * @since 3.0.0
         */
        this._mute = false;

        /**
         * Property that actually holds the value of global volume
         * for HTML5 Audio sound manager implementation.
         *
         * @name Phaser.Sound.HTML5AudioSoundManager#_volume
         * @type {number}
         * @private
         * @default 1
         * @since 3.0.0
         */
        this._volume = 1;

        /**
         * The `touchmove` and `touchend` listeners added to the document body to unlock the audio
         * on a touch device. They're added when the game boots, and removed when this Sound Manager
         * is destroyed.
         *
         * @name Phaser.Sound.HTML5AudioSoundManager#_unlockListeners
         * @type {?object}
         * @private
         * @default null
         * @since 4.3.0
         */
        this._unlockListeners = null;

        /**
         * Set when the audio of one or more sounds has been unlocked, so the actions queued for them
         * are run on the next update.
         *
         * @name Phaser.Sound.HTML5AudioSoundManager#_audioUnlocked
         * @type {boolean}
         * @private
         * @default false
         * @since 4.3.0
         */
        this._audioUnlocked = false;

        BaseSoundManager.call(this, game);

        if (this.locked)
        {
            if (game.isBooted)
            {
                this.unlock();
            }
            else
            {
                game.events.once(GameEvents.BOOT, this.unlock, this);
            }
        }
    },

    /**
     * Adds a new sound into the sound manager.
     *
     * @method Phaser.Sound.HTML5AudioSoundManager#add
     * @since 3.0.0
     *
     * @param {string} key - Asset key for the sound.
     * @param {Phaser.Types.Sound.SoundConfig} [config] - An optional config object containing default sound settings.
     *
     * @return {Phaser.Sound.HTML5AudioSound} The new sound instance.
     */
    add: function (key, config)
    {
        var sound = new HTML5AudioSound(this, key, config);

        this.sounds.push(sound);

        return sound;
    },

    /**
     * Unlocks HTML5 Audio loading and playback on mobile devices, after an explicit user interaction.
     *
     * A touch device won't load or play an HTML5 Audio tag until the user has touched the page,
     * so the Loader adds the tags to the cache without loading them, and they're marked as locked.
     * This method adds a `touchend` listener to the document body, which is called automatically
     * when the game boots. Every tap, but not a touch which moves, such as a scroll, loads the
     * audio tags in the cache which are still locked. Once all of the tags of a sound have loaded,
     * they're unlocked, and anything done to a sound which uses them while they were locked, such
     * as calling `play`, is then done, in the order it was called.
     *
     * Audio loaded after a tap, such as by a Scene started later, is locked until the next tap.
     * To unlock all of your audio with the first tap, load it before then, such as in a preloader
     * Scene. The Web Audio Sound Manager, which is used unless you set `disableWebAudio` in the
     * audio config, doesn't have this limit, as it only needs to be unlocked once.
     *
     * The `UNLOCKED` event is emitted the first time audio is unlocked.
     *
     * @method Phaser.Sound.HTML5AudioSoundManager#unlock
     * @since 3.0.0
     */
    unlock: function ()
    {
        var body = document.body;

        if (this._unlockListeners || !body)
        {
            return;
        }

        var _this = this;
        var moved = false;

        var onTouchMove = function ()
        {
            moved = true;
        };

        var onTouchEnd = function ()
        {
            //  A touch which moved, such as a scroll, can't unlock audio
            if (moved)
            {
                moved = false;

                return;
            }

            _this.unlockAudio();
        };

        body.addEventListener('touchmove', onTouchMove, false);
        body.addEventListener('touchend', onTouchEnd, false);

        this._unlockListeners = { touchmove: onTouchMove, touchend: onTouchEnd };
    },

    /**
     * Loads every audio tag in the audio cache which is still locked. It's called by the
     * `touchend` listener added in `unlock`, as a touch device only loads an audio tag after
     * a user interaction. Once all of the tags of a cache entry have loaded, they're unlocked,
     * and the actions queued for the sounds that use them are run on the next update.
     *
     * A tag which is already loading isn't loaded again. If a tag fails to load, it stays locked,
     * and the next tap tries again.
     *
     * @method Phaser.Sound.HTML5AudioSoundManager#unlockAudio
     * @private
     * @since 4.3.0
     */
    unlockAudio: function ()
    {
        var _this = this;

        this.game.cache.audio.entries.each(function (key, tags)
        {
            var lockedTags = [];

            for (var i = 0; i < tags.length; i++)
            {
                var tag = tags[i];

                if (tag.dataset.locked === 'true' && tag.dataset.unlocking !== 'true')
                {
                    lockedTags.push(tag);
                }
            }

            if (lockedTags.length === 0)
            {
                return true;
            }

            var remaining = lockedTags.length;

            var onReady = function (tag)
            {
                tag.oncanplaythrough = null;
                tag.onerror = null;
                tag.dataset.unlocking = 'false';

                remaining--;

                if (remaining === 0)
                {
                    //  Unlock all of the tags of this entry together
                    for (var t = 0; t < tags.length; t++)
                    {
                        tags[t].dataset.locked = 'false';
                    }

                    _this._audioUnlocked = true;
                }
            };

            var onError = function (tag)
            {
                tag.oncanplaythrough = null;
                tag.onerror = null;
                tag.dataset.unlocking = 'false';
            };

            lockedTags.forEach(function (tag)
            {
                tag.dataset.unlocking = 'true';
                tag.oncanplaythrough = onReady.bind(null, tag);
                tag.onerror = onError.bind(null, tag);
                tag.preload = 'auto';
                tag.load();
            });

            return true;
        });
    },

    /**
     * Runs the actions queued for sounds while their audio was locked, for every sound whose
     * audio is now unlocked, in the order they were queued. Actions for sounds whose audio is
     * still locked stay in the queue.
     *
     * @method Phaser.Sound.HTML5AudioSoundManager#runLockedActions
     * @private
     * @since 4.3.0
     */
    runLockedActions: function ()
    {
        this.forEachActiveSound(function (sound)
        {
            var tag = sound.tags[0];

            if (tag.dataset.locked === 'false' && !sound.totalDuration)
            {
                if (sound.currentMarker === null && sound.duration === 0)
                {
                    sound.duration = tag.duration;
                }

                sound.totalDuration = tag.duration;
            }
        });

        var queue = this.lockedActionsQueue;

        if (!queue)
        {
            return;
        }

        var stillLocked = [];

        //  Take the actions out first, as an action may queue another
        var actions = queue.splice(0, queue.length);

        for (var i = 0; i < actions.length; i++)
        {
            var lockedAction = actions[i];
            var sound = lockedAction.sound;

            if (sound.pendingRemove || !sound.tags)
            {
                continue;
            }

            if (sound.tags[0].dataset.locked === 'true')
            {
                stillLocked.push(lockedAction);

                continue;
            }

            if (sound[lockedAction.prop].apply)
            {
                sound[lockedAction.prop].apply(sound, lockedAction.value || []);
            }
            else
            {
                sound[lockedAction.prop] = lockedAction.value;
            }
        }

        //  Keep the order: the actions still locked go before any queued while running the others
        queue.unshift.apply(queue, stillLocked);
    },

    /**
     * Update method called on every game step. Runs the actions queued for sounds whose audio has
     * just been unlocked, and emits the `UNLOCKED` event the first time, before updating every
     * active sound.
     *
     * @method Phaser.Sound.HTML5AudioSoundManager#update
     * @protected
     * @fires Phaser.Sound.Events#UNLOCKED
     * @since 4.3.0
     *
     * @param {number} time - The current timestamp as generated by the Request Animation Frame or SetTimeout.
     * @param {number} delta - The delta time elapsed since the last frame.
     */
    update: function (time, delta)
    {
        if (this._audioUnlocked)
        {
            this._audioUnlocked = false;

            this.runLockedActions();

            if (this.locked)
            {
                //  BaseSoundManager.update clears `locked` and emits the UNLOCKED event
                this.unlocked = true;
            }
        }

        BaseSoundManager.prototype.update.call(this, time, delta);
    },

    /**
     * Method used internally for pausing sound manager if
     * Phaser.Sound.HTML5AudioSoundManager#pauseOnBlur is set to true.
     *
     * @method Phaser.Sound.HTML5AudioSoundManager#onBlur
     * @protected
     * @since 3.0.0
     */
    onBlur: function ()
    {
        this.forEachActiveSound(function (sound)
        {
            if (sound.isPlaying)
            {
                this.onBlurPausedSounds.push(sound);
                sound.onBlur();
            }
        });
    },

    /**
     * Method used internally for resuming sound manager if
     * Phaser.Sound.HTML5AudioSoundManager#pauseOnBlur is set to true.
     *
     * @method Phaser.Sound.HTML5AudioSoundManager#onFocus
     * @protected
     * @since 3.0.0
     */
    onFocus: function ()
    {
        this.onBlurPausedSounds.forEach(function (sound)
        {
            sound.onFocus();
        });

        this.onBlurPausedSounds.length = 0;
    },

    /**
     * Calls Phaser.Sound.BaseSoundManager#destroy method
     * and cleans up all HTML5 Audio related resources.
     *
     * @method Phaser.Sound.HTML5AudioSoundManager#destroy
     * @since 3.0.0
     */
    destroy: function ()
    {
        this.game.events.off(GameEvents.BOOT, this.unlock, this);

        var listeners = this._unlockListeners;

        if (listeners && document.body)
        {
            document.body.removeEventListener('touchmove', listeners.touchmove, false);
            document.body.removeEventListener('touchend', listeners.touchend, false);
        }

        this._unlockListeners = null;

        BaseSoundManager.prototype.destroy.call(this);

        this.onBlurPausedSounds.length = 0;
        this.onBlurPausedSounds = null;
    },

    /**
     * Method used internally by Phaser.Sound.HTML5AudioSound class methods and property setters
     * to check if sound manager is locked and then either perform action immediately or queue it
     * to be performed once the sound manager gets unlocked.
     *
     * @method Phaser.Sound.HTML5AudioSoundManager#isLocked
     * @protected
     * @since 3.0.0
     *
     * @param {Phaser.Sound.HTML5AudioSound} sound - Sound object on which to perform queued action.
     * @param {string} prop - Name of the method to be called or property to be assigned a value to.
     * @param {*} [value] - An optional parameter that either holds an array of arguments to be passed to the method call or value to be set to the property.
     *
     * @return {boolean} Whether the sound manager is locked.
     */
    isLocked: function (sound, prop, value)
    {
        if (sound.tags[0].dataset.locked === 'true')
        {
            this.lockedActionsQueue.push({
                sound: sound,
                prop: prop,
                value: value
            });

            return true;
        }

        return false;
    },

    /**
     * Sets the muted state of this Sound Manager.
     *
     * @method Phaser.Sound.HTML5AudioSoundManager#setMute
     * @fires Phaser.Sound.Events#GLOBAL_MUTE
     * @since 3.3.0
     *
     * @param {boolean} value - `true` to mute all sounds, `false` to unmute them.
     *
     * @return {Phaser.Sound.HTML5AudioSoundManager} This Sound Manager.
     */
    setMute: function (value)
    {
        this.mute = value;

        return this;
    },

    /**
     * Gets or sets the muted state of this Sound Manager. Setting this to `true` mutes all
     * active sounds, while setting it to `false` restores their volume. Fires the
     * `GLOBAL_MUTE` event when changed.
     *
     * @name Phaser.Sound.HTML5AudioSoundManager#mute
     * @type {boolean}
     * @fires Phaser.Sound.Events#GLOBAL_MUTE
     * @since 3.0.0
     */
    mute: {

        get: function ()
        {
            return this._mute;
        },

        set: function (value)
        {
            this._mute = value;

            this.forEachActiveSound(function (sound)
            {
                sound.updateMute();
            });

            this.emit(Events.GLOBAL_MUTE, this, value);
        }

    },

    /**
     * Sets the volume of this Sound Manager.
     *
     * @method Phaser.Sound.HTML5AudioSoundManager#setVolume
     * @fires Phaser.Sound.Events#GLOBAL_VOLUME
     * @since 3.3.0
     *
     * @param {number} value - The global volume of this Sound Manager.
     *
     * @return {Phaser.Sound.HTML5AudioSoundManager} This Sound Manager.
     */
    setVolume: function (value)
    {
        this.volume = value;

        return this;
    },

    /**
     * Gets or sets the global volume of this Sound Manager. All active sounds will have their
     * volume scaled by this value. Must be between 0 (silent) and 1 (full volume). Fires the
     * `GLOBAL_VOLUME` event when changed.
     *
     * @name Phaser.Sound.HTML5AudioSoundManager#volume
     * @type {number}
     * @fires Phaser.Sound.Events#GLOBAL_VOLUME
     * @since 3.0.0
     */
    volume: {

        get: function ()
        {
            return this._volume;
        },

        set: function (value)
        {
            this._volume = value;

            this.forEachActiveSound(function (sound)
            {
                sound.updateVolume();
            });

            this.emit(Events.GLOBAL_VOLUME, this, value);
        }

    }

});

module.exports = HTML5AudioSoundManager;

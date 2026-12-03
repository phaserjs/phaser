---
name: audio-and-sound
description: "Sound and music in Phaser 4 with the Sound Manager (this.sound): this.sound.play for one-shot effects, this.sound.add for music and loops, audio sprites and markers, volume, rate, pan, spatial audio (Web Audio), global mute, and the autoplay unlock for Web Audio and HTML5 Audio (fixed for touch devices in 4.3). Use when adding sound effects, background music, a mute button or volume slider, music that carries over between Scenes, or when audio is silent on mobile or before the first click. Corrects old habits: the manager events are 'mute', 'volume', 'rate' and 'detune' (not 'globalmute'), so use Phaser.Sound.Events; this.sound.play returns a boolean, not a sound. Triggers on: sound, audio, music, sfx, this.sound, loop, mute, volume, audio sprite, marker, pan, spatial audio, unlock audio, autoplay."
metadata:
  phaser-version: "4.3.0"
---

# Audio and Sound

Playing sounds and music with `this.sound`, the game's one Sound Manager, and getting audio past the browser's autoplay block.

Source: `src/sound/BaseSoundManager.js`, `src/sound/BaseSound.js`, `src/sound/webaudio/`, `src/sound/html5/`, `src/sound/events/`, `src/sound/typedefs/`. Related: [loading-assets](../loading-assets/SKILL.md), [game-setup-and-config](../game-setup-and-config/SKILL.md), [scenes](../scenes/SKILL.md).

## Quick start

```js
preload ()
{
    //  The first format the browser can play is loaded
    this.load.audio('coin', [ 'assets/coin.ogg', 'assets/coin.mp3' ]);
    this.load.audio('theme', [ 'assets/theme.ogg', 'assets/theme.m4a' ]);
}

create ()
{
    //  One-shot: added, played, and destroyed when it completes
    this.sound.play('coin', { volume: 0.6 });

    //  Kept: for music, loops, or anything you control later
    this.music = this.sound.add('theme', { loop: true, volume: 0.5 });
    this.music.play();
}
```

- `this.sound.play(key, config)` returns `true` or `false`, not the sound.
- `this.sound.add(key, config)` returns the sound. It throws if the key isn't in the audio cache, so load it first.
- `sound.play()` on a sound that is already playing restarts it.

## Which Sound Manager you get

There is one Sound Manager for the whole game. `this.sound` is the same object in every Scene.

| Manager | When |
| --- | --- |
| `WebAudioSoundManager` | The default |
| `HTML5AudioSoundManager` | `audio: { disableWebAudio: true }`, or no Web Audio in the browser |
| `NoAudioSoundManager` | `audio: { noAudio: true }`, or no audio at all. Every call does nothing, and `this.load.audio` loads nothing |

`audio: { context }` in the game config reuses an `AudioContext`, such as when a page makes a new game without reloading.

HTML5 Audio has no pan, no spatial audio, looser looping, and plays one copy of a sound at a time unless you load more: `this.load.audio('shot', 'shot.mp3', { instances: 4 })`.

## Sound config

Passed to `add`, `play`, or `sound.play(config)`. Defaults are in `src/sound/typedefs/SoundConfig.js`.

| Key | Default | Notes |
| --- | --- | --- |
| `volume` | `1` | 0 to 1 |
| `loop` | `false` | |
| `rate` | `1` | Playback speed |
| `detune` | `0` | Cents, -1200 to 1200 |
| `seek` | `0` | Start position, in seconds |
| `delay` | `0` | In seconds, not ms |
| `pan` | `0` | -1 left to 1 right. Web Audio only |
| `mute` | `false` | |
| `source` | `null` | Spatial audio, Web Audio only, see below |

Each has a property and a chainable setter on the sound: `sound.volume`, `sound.setVolume(0.5)`, `sound.setLoop(true)`, `sound.setRate(1.2)`, `sound.setPan(-1)`, and so on. Setting `seek` only works while the sound plays or is paused: to start partway in, use `sound.play({ seek: 5 })`.

`isPlaying` and `isPaused` give the state. `pause()`, `resume()` and `stop()` return `false` when they did nothing.

## Music across Scenes

Sounds don't belong to a Scene. A looping sound keeps playing after its Scene stops, and a restarted Scene adds a second copy. Reuse the one that is there:

```js
create ()
{
    let music = this.sound.get('theme');

    if (!music)
    {
        music = this.sound.add('theme', { loop: true, volume: 0.5 });
    }

    if (!music.isPlaying)
    {
        music.play();
    }
}
```

To stop it with the Scene, call `music.stop()` (or `this.sound.removeByKey('theme')`) on `Phaser.Scenes.Events.SHUTDOWN`.

Don't use `this.sound.play` for looping sounds: it is only destroyed when it completes, and a loop never does.

## Audio sprites and markers

An audio sprite is one audio file plus JSON in the format of the `audiosprite` tool, with a `spritemap` of `{ start, end, loop }` in seconds.

```js
//  preload: the JSON goes into the JSON cache, the audio into the audio cache
this.load.audioSprite('sfx', 'assets/sfx.json', [ 'assets/sfx.ogg', 'assets/sfx.mp3' ]);

//  create
this.sound.playAudioSprite('sfx', 'explosion');

const sfx = this.sound.addAudioSprite('sfx');
sfx.play('laser', { volume: 0.5 });
```

Leave out the audio URLs to use the `resources` listed in the JSON.

Markers split any sound into named parts:

```js
const track = this.sound.add('track');

track.addMarker({ name: 'intro', start: 0, duration: 4 });
track.addMarker({ name: 'loop', start: 4, duration: 16, config: { loop: true } });

track.play('intro');
track.once(Phaser.Sound.Events.COMPLETE, () => track.play('loop'));
```

`sound.play(markerName, config)`. `updateMarker` and `removeMarker` change them.

## Global controls

```js
this.sound.setMute(!this.sound.mute);    //  a mute toggle
this.sound.setVolume(0.8);
this.sound.setRate(0.5);                  //  slow motion for every sound
this.sound.pauseOnBlur = true;            //  the default: pause when the tab is hidden

this.sound.stopAll();
this.sound.stopByKey('coin');
this.sound.pauseAll();
this.sound.resumeAll();
this.sound.removeByKey('coin');
this.sound.isPlaying('theme');
this.sound.getAllPlaying();
```

The global and per-sound values combine. A sound's playback rate is its `rate` times the manager's `rate`, with both `detune`s applied.

## Unlocking audio (autoplay)

Browsers block audio until the user interacts with the page. Phaser unlocks it for you; don't call `unlock()` yourself.

- **Web Audio**: the `AudioContext` starts suspended, and `this.sound.locked` is `true`. The first `touchstart`, `touchend`, `mousedown`, `mouseup` or `keydown` on the page resumes it, once, for the whole game. Sounds played before then start when it resumes, all at once.
- **HTML5 Audio** (4.3): on a touch device the audio isn't loaded until a tap. Each tap, but not a swipe or scroll, loads all of the audio still locked, then runs the actions queued for it, such as `play`, in order. Audio loaded by a later Scene stays locked until the next tap, so load all audio in a preloader Scene before the first tap. From 3.85 to 4.2, HTML5 Audio never unlocked on touch devices.

`Phaser.Sound.Events.UNLOCKED` fires the first time. Use it to avoid a burst of queued effects, or to start music on a title screen:

```js
if (this.sound.locked)
{
    this.sound.once(Phaser.Sound.Events.UNLOCKED, () => this.music.play());
}
else
{
    this.music.play();
}
```

## Spatial audio (Web Audio)

A sound with a `source` is placed in space with a `PannerNode`, and heard from `this.sound.listenerPosition`, which is (0, 0) by default.

```js
const enemy = this.add.sprite(900, 300, 'enemy');

const roar = this.sound.add('roar', {
    loop: true,
    source: {
        refDistance: 100,    //  default 1, which fades out very fast in pixel units
        follow: enemy        //  tracks x, y and z each frame (z since 4.3)
    }
});

roar.play();
```

- Move the listener with the player in `update`: `this.sound.setListenerPosition(player.x, player.y)`. With no arguments it uses the centre of the game.
- With `follow`, the config `x` and `y` are ignored, and a Game Object's `z` replaces the config `z`.
- `sound.x` and `sound.y` move a sound which has a `source` without `follow`.
- `distanceModel` (`'inverse'`, `'linear'`, `'exponential'`), `rolloffFactor`, `maxDistance`, `panningModel` and the cone settings are in `src/sound/typedefs/SpatialSoundConfig.js`.
- Only a sound with a `source` goes through the `PannerNode` (`sound.isSpatial`), so music and other sounds aren't affected by the listener. Before 4.3 every sound did, so moving the listener away from (0, 0) silenced the sounds without a `source`.

## Events

Sound events are emitted by the sound; manager events by `this.sound`. Use `Phaser.Sound.Events`:

| On a sound | On `this.sound` |
| --- | --- |
| `PLAY`, `PAUSE`, `RESUME`, `STOP` | `PAUSE_ALL`, `RESUME_ALL`, `STOP_ALL` |
| `COMPLETE` (not for a loop), `LOOPED` (each loop) | `GLOBAL_MUTE` = `'mute'`, `GLOBAL_VOLUME` = `'volume'` |
| `LOOP`, `MUTE`, `VOLUME`, `RATE`, `DETUNE`, `SEEK`, `PAN` (value changed) | `GLOBAL_RATE` = `'rate'`, `GLOBAL_DETUNE` = `'detune'` |
| `DESTROY` | `UNLOCKED`, `DECODED`, `DECODED_ALL` |

`this.sound` outlives every Scene, so remove your listeners from it on shutdown:

```js
create ()
{
    this.sound.on(Phaser.Sound.Events.GLOBAL_MUTE, this.updateMuteIcon, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
    {
        this.sound.off(Phaser.Sound.Events.GLOBAL_MUTE, this.updateMuteIcon, this);
    });
}
```

## Gotchas

- Give more than one format. Safari has long lacked Ogg support, so include mp3 or m4a.
- `delay` and `seek` are in seconds. Animation and tween delays are in ms.
- `sound.destroy()` removes the sound from the manager at the next step; don't use it afterwards.
- Web Audio decodes each file before `create()`, which can take a while for long music.
- `this.sound.decodeAudio(key, base64OrArrayBuffer)` adds audio at runtime (Web Audio only), then emits `DECODED` and `DECODED_ALL`.
- The `AudioContext` is `this.sound.context` (Web Audio only). Connect extra nodes, such as an analyser, from `this.sound.masterVolumeNode`, which is already connected to the output.

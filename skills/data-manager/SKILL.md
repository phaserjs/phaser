---
name: data-manager
description: "Phaser 4 DataManager key-value storage with change events, at three levels: on a Game Object (setData, getData, incData, toggleData, data.values), on a Scene (this.data) and across the whole game (this.registry). Covers the setdata, changedata, changedata-<key> and removedata events (Phaser.Data.Events), merge, query, freeze and reset. Use when storing a player's health, score, lives, coins, inventory or level, sharing the score between a game Scene and a HUD Scene, updating a health bar or score text when a value changes, or saving and loading game state. Corrects common mistakes: registry listeners leak across Scene restarts unless removed on SHUTDOWN, the first set emits setdata rather than changedata, and changing a stored object in place emits nothing. Triggers on: setData, getData, data.values, registry, changedata, game state, global variables, score, HUD."
metadata:
  phaser-version: "4.3.0"
---

# Data Manager

A `DataManager` stores key-value pairs and emits an event whenever one is set, changed or removed. Every Game Object can have one, every Scene has one, and the Game has one shared by all Scenes, the registry.

Source: `src/data/DataManager.js`, `src/data/DataManagerPlugin.js`, `src/data/events/`, the data methods in `src/gameobjects/GameObject.js`. Related: [events-system](../events-system/SKILL.md), [scenes](../scenes/SKILL.md).

## Quick start

```js
// On a Game Object. The DataManager is made on the first setData, getData, incData or toggleData.
const gem = this.add.sprite(100, 100, 'gem');
gem.setData('value', 50);
gem.setData({ color: 'red', level: 2 });
gem.getData('value');                     // 50
const [ value, color ] = gem.getData([ 'value', 'color' ]);
gem.incData('value', 10);                 // 60. Negative amounts subtract
gem.toggleData('collected');              // a missing key starts as false, so this sets true
gem.data.values.value += 5;               // emits changedata, as set() does

// On the Scene: this.data. Its events are emitted on this.events.
this.data.set('lives', 3);

// Across the game: this.registry. Its events are emitted on this.registry.events.
this.registry.set('highScore', 9999);
```

## Where each one lives

| Owner | Store | Events are emitted on | `parent` in the events | Lifetime |
| --- | --- | --- | --- | --- |
| Game Object | `obj.setData()` / `obj.data` | the Game Object | the Game Object | destroyed with the object |
| Scene | `this.data` | `this.events` | the Scene | kept when the Scene stops or restarts; cleared when it is destroyed |
| Game | `this.registry` | `this.registry.events` | the Game | the whole game |

`obj.data` is `null` until one of the Game Object's data methods has been called. Call `obj.setDataEnabled()` first if you want to use `obj.data` directly.

## Events

Use the constants in `Phaser.Data.Events`:

| Constant | String | Arguments | When |
| --- | --- | --- | --- |
| `SET_DATA` | `'setdata'` | `(parent, key, value)` | a key is set for the first time |
| `CHANGE_DATA` | `'changedata'` | `(parent, key, value, previousValue)` | an existing key is set |
| `CHANGE_DATA_KEY` | `'changedata-'` + key | `(parent, value, previousValue)` | that key is set again. No `key` argument |
| `REMOVE_DATA` | `'removedata'` | `(parent, key, value)` | a key is removed by `remove` or `pop` |

- The first `set` of a key emits only `setdata`. A `changedata-hp` listener doesn't run until `hp` is set a second time, so draw the starting value yourself.
- Setting an existing key always emits `changedata` and `changedata-<key>`, even when the value is the same.
- `inc` and `toggle` emit the same events as `set`. `values.key = x` and `values.key += x` emit `changedata` too.
- Keys are case-sensitive, and the key part of `changedata-<key>` keeps its case: `'changedata-PlayerLives'`.

## A HUD that follows the registry

The registry outlives every Scene. A listener added in `create` stays when the Scene restarts, and is added again, so remove it on `SHUTDOWN` with the same function and context:

```js
class HUD extends Phaser.Scene
{
    constructor ()
    {
        super('HUD');
    }

    create ()
    {
        this.scoreText = this.add.text(16, 16, 'Score: ' + (this.registry.get('score') ?? 0));

        this.registry.events.on(Phaser.Data.Events.CHANGE_DATA_KEY + 'score', this.onScore, this);

        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
        {
            this.registry.events.off(Phaser.Data.Events.CHANGE_DATA_KEY + 'score', this.onScore, this);
        });
    }

    onScore (game, value, previousValue)
    {
        this.scoreText.setText('Score: ' + value);
    }
}

// In the game Scene: set it once at the start, then change it
this.registry.set('score', 0);
this.registry.inc('score', 10);
```

Never call `this.registry.events.off(eventName)` without the handler: it removes every listener for that event, including other Scenes'.

The same applies to `this.events` of another Scene, such as `this.scene.get('Game').events`, which you listen to for that Scene's `this.data`.

## The DataManager API

- `set(key, value)` or `set({ key: value, ... })`. `get(key)` or `get([ keys ])`, which returns `undefined` for a missing key.
- `inc(key, amount = 1)`, from 0 for a missing key. `toggle(key)`, from `false`.
- `has(key)`, `remove(key | keys)`, `pop(key)` (get and remove), `getAll()` (a shallow copy), `query(/^enemy_/)` (keys which match the RegExp), `each((parent, key, value, ...args) => {}, context, ...args)`.
- `merge(object, overwrite = true)`: with `false`, only keys which aren't there yet are set, which suits defaults.
- `values`: a key set with `set` can be read and written here, such as `this.data.values.gold += 10`. A key added straight to `values` is not stored and emits nothing.
- `freeze` (or `setFreeze(true)`) makes `set`, `inc`, `toggle`, `merge`, `remove` and `pop` silently do nothing, with no events.
- `reset()` removes every key and unfreezes, with no `removedata` events. `count` is the number of keys whose value isn't `undefined`.
- `new Phaser.Data.DataManager(parent, eventEmitter?)` makes a standalone one. Without an emitter it uses `parent.events`, or `parent` itself.

## Save and load

```js
// Save
localStorage.setItem('save', JSON.stringify(this.registry.getAll()));

// Load, keeping any keys already set
const saved = JSON.parse(localStorage.getItem('save') ?? '{}');
this.registry.merge(saved);
```

## Gotchas

- **Changing a stored object or array in place emits nothing**, because the stored reference is the same. Set it again: `obj.setData('inventory', [ ...inventory, 'potion' ])`.
- **Scene data survives a restart.** `this.data` is cleared only when the Scene is destroyed. Call `this.data.reset()` in `init` or on `SHUTDOWN` for a fresh start.
- **The registry is never cleared for you.** Reset the keys you need at the start of a new game.
- **`inc` on a string concatenates.** Only use it on numbers.

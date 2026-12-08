---
name: physics-arcade
description: "Arcade Physics in Phaser 4: this.physics.add (sprite, image, existing, staticGroup, group, collider, overlap), body velocity, gravity and drag, blocked and touching, static bodies and refreshBody, collision categories, world bounds and wrap, and tilemap layer collision. Use when making a platformer, jump, one-way or moving platforms, bullets and pools, pickups, enemies or top-down movement. Corrects common mistakes: setPushable is on the sprite, not the body; overlap with a tilemap layer includes empty and non-colliding tiles; a new collision category stops collisions with every default body. Triggers on: arcade, physics, velocity, gravity, collide, overlap, collider, jump, platformer, one-way platform, bullet, pool, hitbox, body, worldbounds."
metadata:
  phaser-version: "4.3.0"
---

# Arcade Physics

Axis-aligned box and circle physics: bodies, colliders and overlaps, static bodies, groups and pools, and tile collision.

Source: `src/physics/arcade/` (`World.js`, `Body.js`, `StaticBody.js`, `ArcadePhysics.js`, `Factory.js`, `PhysicsGroup.js`, `components/`, `typedefs/ArcadeWorldConfig.js`). Related: [tilemaps](../tilemaps/SKILL.md), [groups-and-containers](../groups-and-containers/SKILL.md), [physics-matter](../physics-matter/SKILL.md), [game-setup-and-config](../game-setup-and-config/SKILL.md).

## Quick start

```js
class Game extends Phaser.Scene
{
    create ()
    {
        const { width, height } = this.scale;

        this.platforms = this.physics.add.staticGroup();
        this.platforms.create(width / 2, height - 16, 'ground').setDisplaySize(width, 32).refreshBody();
        this.platforms.create(700, 500, 'ground');

        this.player = this.physics.add.sprite(100, height - 200, 'hero');
        this.player.setCollideWorldBounds(true);

        this.physics.add.collider(this.player, this.platforms);

        this.cursors = this.input.keyboard.createCursorKeys();
    }

    update ()
    {
        const { left, right, up } = this.cursors;

        this.player.setVelocityX(left.isDown ? -200 : right.isDown ? 200 : 0);

        //  blocked.down: resting on a static body, an immovable body, a tile or the world bounds
        if (up.isDown && this.player.body.blocked.down)
        {
            this.player.setVelocityY(-520);
        }
    }
}

new Phaser.Game({
    type: Phaser.AUTO,
    width: 1024,
    height: 768,
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 900 }, debug: false }
    },
    scene: Game
});
```

A Scene can set its own `physics: { arcade: {...} }` in its Scene config, which is merged over the game config.

## Bodies

- **Dynamic**: `this.physics.add.sprite(x, y, key)` / `image(...)`, or `this.physics.add.existing(gameObject)` for any Game Object, such as a Zone or Rectangle shape. `this.physics.add.body(x, y, w, h)` makes a body with no Game Object.
- **Static**: `staticImage`, `staticSprite`, `staticGroup`, or `this.physics.add.existing(gameObject, true)`. Never moved by physics. After changing the Game Object's position, scale or size, call `gameObject.refreshBody()`, which resets the body to the display size and position. `body.reset(x, y)` moves it but ignores scale.
- **Shape**: `body.setSize(w, h, center = true)`, `body.setOffset(x, y)`, `body.setCircle(radius, offsetX, offsetY)`. Sizes and offsets are in unscaled texture pixels, and the body scales with the Game Object.
- Units: velocity in pixels per second, acceleration and gravity in pixels per second squared, angles in degrees.
- `drag` only applies while acceleration is 0. With `body.useDamping = true`, drag is a multiplier: `setDrag(0.05)` keeps 5% of the velocity per second.
- `immovable`: never moved by a collision. `pushable = false`: still separated, but the other body gets the velocity back. Set it with `sprite.setPushable(false)` or `body.pushable = false`. `Body` has no `setPushable` method.
- `setDirectControl()`: the body takes its velocity from changes in position, so a body moved by a tween or path still collides and carries what stands on it.
- The sprite helpers (`setVelocity`, `setBounce`, `setDrag`, `setImmovable`, `setCollideWorldBounds(value, bounceX, bounceY, onWorldBounds)` and the rest) forward to the body. See `src/physics/arcade/components/` for the full list.

## Collide and overlap

```js
//  A Collider runs every step until destroyed. collide separates; overlap only detects.
const hit = this.physics.add.collider(this.player, this.enemies,
    (player, enemy) => enemy.destroy(),            //  collide callback
    (player, enemy) => !player.getData('shield')   //  process callback: return false to skip
);
this.physics.add.overlap(this.player, this.coins, (player, coin) => coin.disableBody(true, true));

hit.active = false;   // pause it
hit.destroy();        // remove it

//  One-off checks, for use inside update(): this.physics.collide(a, b) and this.physics.overlap(a, b)
```

- The callbacks get the two Game Objects. For a sprite against a group or a tilemap layer, the sprite always comes first, whichever order you passed them in: `(sprite, groupMember)` or `(sprite, tile)`.
- The process callback runs before separation. Return `true` to allow the collision, `false` to skip it. Always return a boolean: against sprites only `false` skips, but against tiles any falsy value does.
- A group can collide with itself: `this.physics.add.collider(enemies)`. With `useTree` (the default) this uses the dynamic tree since 4.3, and is much faster for large groups.

## Platformer patterns

**Ground check.** `body.blocked.down` (also `body.onFloor()`) is set when resting on a static body, an immovable body, a colliding tile or the world bounds. `touching.down` is also set by overlaps, so don't use it alone for jumping. The flags are reset at the start of each physics step and set by the colliders, which run before your Scene's `update`.

**One-way platforms.** Turn off the faces a body can pass through:

```js
const ledge = this.physics.add.staticImage(600, 450, 'ledge');
ledge.body.checkCollision.down = false;
ledge.body.checkCollision.left = false;
ledge.body.checkCollision.right = false;
this.physics.add.collider(this.player, ledge);

//  The same for a tile: only its top face collides
//  tile.setCollision(false, false, true, false);
```

To drop down through it, skip the collision for a moment with a process callback, such as `() => !this.dropping`.

**Moving platforms.** An immovable dynamic body moved by a tween, with direct control, carries its riders by its `friction.x` (default 1):

```js
const lift = this.physics.add.image(400, 500, 'lift').setImmovable(true).setDirectControl();
lift.body.setAllowGravity(false);
this.tweens.add({ targets: lift, x: 800, duration: 2000, yoyo: true, repeat: -1 });
this.physics.add.collider(this.player, lift);
```

## Bullets and pools

```js
this.bullets = this.physics.add.group({ defaultKey: 'bullet', maxSize: 30, allowGravity: false });

//  Fire: get() reuses an inactive member, or makes one, and returns null when the pool is full
const bullet = this.bullets.get(this.player.x, this.player.y);

if (bullet)
{
    bullet.enableBody(true, this.player.x, this.player.y, true, true);   // reset, enable, activate, show
    bullet.setVelocityY(-600);
}

//  Recycle, in update()
this.bullets.children.forEach((b) => {
    if (b.active && b.y < -32) { b.disableBody(true, true); }   // disable body, deactivate, hide
});
```

- Physics group config keys (`allowGravity`, `velocityX`, `bounceY`, `collideWorldBounds`, `immovable`, `frictionX` and so on, in `typedefs/PhysicsGroupConfig.js`) are applied to each member when it's added, overwriting anything set on its body before. Set per-object body values after adding it.
- Group defaults include `frictionX: 0`, so a moving platform made in a physics group doesn't carry riders. Pass `frictionX: 1`.
- Removing a member from a physics group doesn't disable its body. It keeps moving, and colliding in any collider that names it directly. Call `member.disableBody(true, true)` too, or `group.remove(member, true, true)` to destroy it.
- `group.setVelocityX` and friends set every current member.
- Since 4.3, the dynamic tree only holds enabled bodies, so large pools of disabled bodies cost little.

## Collision with tilemap layers

```js
//  map and tileset as in the Quick start of the tilemaps skill
const ground = map.createLayer('Ground', tileset);
ground.setCollisionByProperty({ collides: true });   // mark tiles first
this.physics.add.collider(this.player, ground);
```

- A collider only tests tiles marked as colliding, so mark them first. An overlap tests every tile under the body, colliding or not, including empty ones with an index of -1. Check `tile.index` or a property in the callback.
- Tile callbacks (`setTileIndexCallback`, `tile.setCollisionCallback`) run for colliding tiles with a collider, and for every tile with an overlap. A tile callback which returns `true` cancels the collision with that tile.
- Since 4.3, a body resting on a tile is placed exactly at its edge, so there's no 1px jitter when positions are floored.
- The full rules, and the tile collision methods, are in [tilemaps](../tilemaps/SKILL.md).

## Collision categories

Often you don't need them: only add colliders between things which should collide. Categories filter pairs inside one collider, such as enemy bullets in a group which also holds the player's.

Every body, static group and tilemap layer starts with category `1` and mask `1`. A dynamic physics group's own mask is all bits. Two bodies collide only if each one's mask includes the other's category.

```js
const PLAYER = this.physics.nextCategory();   // 2, then 4, 8 ... up to 32 categories
const ENEMY = this.physics.nextCategory();

this.player.setCollisionCategory(PLAYER).setCollidesWith([ 1, ENEMY ]);   // 1 = the default category

//  Everything left at the defaults has mask 1, so it ignores PLAYER until you add it.
//  A group has a filter of its own, checked before its members': add it to both.
this.platforms.addCollidesWith(PLAYER);
this.platforms.getChildren().forEach((p) => p.body.collisionMask |= PLAYER);
```

- Giving a body category 2 or higher, and nothing else, stops it colliding with every default body, including static platforms and tilemap layers. A tilemap layer has the same methods: `layer.addCollidesWith(PLAYER)`.
- `group.setCollisionCategory()` and `group.setCollidesWith()` set the group's own filter, and don't change its members. Set each member's too.
- `resetCollisionCategory()` sets the category back to 1 and the mask to all bits.
- Also: `addCollidesWith`, `removeCollidesWith`, `willCollideWith`.

## World

```js
const world = this.physics.world;

world.setBounds(0, 0, 3200, 768);                // x, y, width, height, checkLeft, checkRight, checkUp, checkDown
world.setBoundsCollision(true, true, false, true);
world.wrap(this.asteroids, 32, 16);              // wrap objects, a group or an array; paddingY (4.3) defaults to padding
world.pause();                                   // and resume(); also this.physics.pause()
world.timeScale = 2;                             // 2 = half speed, 0.5 = double speed
world.setFPS(120);                               // physics steps per second (default 60)
```

- Bounds default to the game size. A body only collides with them if `setCollideWorldBounds(true)`. `body.setBoundsRectangle(rect)` gives one body its own bounds.
- `wrap(object, padding, paddingY)`: `padding` is added to the left and right, and `paddingY` (new in 4.3) to the top and bottom. Pass half the object's width and half its height to wrap a non-square object once it's fully off screen.
- With `fixedStep: true` (the default) the World steps at `fps`, using the frame delta. Since 4.3 the delta is correct with an `fps.limit` set in the game config; before, game time ran fast. On a display faster than `fps`, bodies move on some frames and not others: raise `fps`, or set `fixedStep: false` to step once per frame.
- `customUpdate: true` stops the automatic update: call `world.update(time, delta)` yourself, such as in the Scene's `update`. `world.postUpdate()` still runs on the Scene's `POST_UPDATE` event, so don't call it too.
- Debug drawing: `debug: true` in the config. To turn it on at runtime, call `world.createDebugGraphic()`. Setting `world.drawDebug = true` without a debug graphic throws.
- Config keys and defaults: `src/physics/arcade/typedefs/ArcadeWorldConfig.js`. `width` and `height` default to the game size.

## Events

On `this.physics.world`, using `Phaser.Physics.Arcade.Events`:

| Constant | Needs | Arguments |
|---|---|---|
| `COLLIDE` / `OVERLAP` | `body.onCollide` / `body.onOverlap` on either body | `(gameObject1, gameObject2, body1, body2)` |
| `TILE_COLLIDE` / `TILE_OVERLAP` | `body.onCollide` / `body.onOverlap` | `(gameObject, tile, body)` |
| `WORLD_BOUNDS` | `collideWorldBounds` and `body.onWorldBounds` | `(body, up, down, left, right)` |
| `WORLD_STEP` | | `(delta)` in seconds |
| `PAUSE`, `RESUME` | | |

```js
this.player.setCollideWorldBounds(true, 0, 0, true);   // 4th argument sets onWorldBounds
this.physics.world.on(Phaser.Physics.Arcade.Events.WORLD_BOUNDS, (body, up, down) => {
    if (down) { this.scene.restart(); }
});
```

The World removes its listeners when the Scene shuts down.

## 4.3 behaviour changes

- Collisions can be separated in a slightly different order: group-vs-self uses the tree, and the tree is built after earlier colliders in the step have run.
- The dynamic tree is only rebuilt when something uses it, from enabled bodies only. `overlapRect` and `overlapCirc` no longer return disabled or destroyed bodies, and no longer throw with circle bodies when `useTree` is false.
- `enableBody` on an enabled static body no longer adds it to the static tree twice.
- A body with a NaN position no longer breaks every tree-based collision.

## Gotchas

- Static bodies don't follow their Game Object. Call `refreshBody()` after moving or scaling one.
- Moving a dynamic body by setting `x` and `y` teleports it, so it can pass through things. Move it by velocity, or use `setDirectControl()`.
- A Collider isn't removed when its objects are destroyed. Keep it and call `collider.destroy()` when you no longer need it.
- Arcade bodies are never rotated: `angle` turns the sprite, not its box. Use a circle body for things that spin, or Matter for real rotation.
- Arcade tile collision expects an orthogonal map.

---
name: actions-and-utilities
description: "Phaser 4 batch Actions on arrays of Game Objects (Phaser.Actions: GridAlign, AlignTo, PlaceOnCircle, PlaceOnLine, RandomRectangle, Spread, SetXY with step, ShiftPosition, WrapInRectangle) and the v4 Actions FitToRegion, AddEffectBloom, AddEffectShine and AddMaskShape. Also Phaser.Utils.Array (GetRandom, Shuffle, NumberArray, MoveAbove), Phaser.Utils.Objects (GetValue, GetFastValue, GetAdvancedValue, Merge) and Phaser.Utils.String (Pad, Format, UUID). Use when laying out a grid of tiles or menu buttons, enemies in formation, objects in a ring, scattering pickups, a snake tail, fitting a background to the screen, adding bloom, shine or a soft circular mask, or reading config objects. Corrects v3 habits: Actions take arrays, not Groups, and group.getChildren() is a copy in v4. Triggers on: Phaser.Actions, align, grid layout, formation, spread, stagger, fit to screen, bloom, shine, Utils.Array, GetValue, Pad."
metadata:
  phaser-version: "4.3.0"
---

# Actions and utilities

`Phaser.Actions` changes many objects in one call. `Phaser.Utils` holds the array, object and string helpers that the engine uses itself.

Source: `src/actions/`, `src/actions/typedefs/`, `src/utils/array/`, `src/utils/object/`, `src/utils/string/`. Related: [groups-and-containers](../groups-and-containers/SKILL.md), [filters-and-postfx](../filters-and-postfx/SKILL.md), [masks-and-stencils](../masks-and-stencils/SKILL.md), [geometry-and-math](../geometry-and-math/SKILL.md).

## Quick start

```js
const { width, height } = this.scale;

// 20 sprites. getChildren() returns a new array, which the Actions change in place.
const gems = this.add.group({ key: 'gem', repeat: 19 }).getChildren();

// 5 columns of 64x64 cells, the grid's top-left at (100, 100), each gem centred in its cell
Phaser.Actions.GridAlign(gems, {
    width: 5,
    cellWidth: 64,
    cellHeight: 64,
    x: 100,
    y: 100,
    position: Phaser.Display.Align.CENTER
});

// Alpha from 0.2 on the first gem to 1 on the last
Phaser.Actions.Spread(gems, 'alpha', 0.2, 1);

// A ring of stars around the centre of the screen
const stars = this.add.group({ key: 'star', repeat: 11 }).getChildren();
Phaser.Actions.PlaceOnCircle(stars, new Phaser.Geom.Circle(width / 2, height / 2, 200));

// Staggered values: x = 100, 150, 200 ...
Phaser.Actions.SetX(stars, 100, 50);
```

## How Actions work

- The first argument is an array. Any object with the named properties works, not only Game Objects.
- Most return the same array. The exceptions: `GetFirst`/`GetLast` return an item or `null`, `ShiftPosition` returns a position, and the effect Actions return an array of the objects they made.
- For a Group, either pass `group.getChildren()`, or call the Group's own method, which wraps the Action: `group.setXY()`, `group.incX()`, `group.propertyValueSet()`, `group.shiftPosition()`, `group.playAnimation()`, `group.setDepth()`, `group.shuffle()` and more (`src/gameobjects/group/Group.js`).
- The set and increment Actions take `(items, value, step = 0, index = 0, direction = 1)`. Item `n` gets `value + n * step`.
- `direction = -1` walks from `index` down to 0. With the default `index` of 0 it changes only the first item, so pass `items.length - 1` as the `index` to cover the whole array backwards.
- Two-value Actions (`SetXY`, `SetScale`, `SetOrigin`, `SetScrollFactor`, `IncXY`, `ScaleXY`) take `(items, x, y, stepX, stepY, index, direction)`. If `y` is `undefined` or `null` it copies `x`, so pass `0` for a zero y.

## The Actions

| Kind | Actions |
| --- | --- |
| Set a property | `SetX`, `SetY`, `SetXY`, `SetAlpha`, `SetDepth`, `SetRotation`, `SetScale`, `SetScaleX`, `SetScaleY`, `SetOrigin`, `SetScrollFactor`, `SetScrollFactorX`, `SetScrollFactorY`, `SetVisible(items, value, index, direction)`, `SetBlendMode(items, value, index, direction)`, `SetTint(items, topLeft, topRight?, bottomLeft?, bottomRight?)`, `SetHitArea(items, hitArea?, callback?)`, `PropertyValueSet(items, key, value, ...)` |
| Add to a property | `IncX`, `IncY`, `IncXY`, `IncAlpha`, `Angle` (degrees), `Rotate` (radians), `ScaleX`, `ScaleY`, `ScaleXY`, `PropertyValueInc(items, key, value, ...)` |
| Place on a shape's edge | `PlaceOnCircle(items, circle, startAngle = 0, endAngle = 6.28)`, `PlaceOnEllipse` (same), `PlaceOnLine(items, line, ease?)`, `PlaceOnRectangle(items, rect, shift = 0)`, `PlaceOnTriangle(items, triangle, stepRate = 1)` |
| Random point in a shape | `RandomCircle`, `RandomEllipse`, `RandomLine`, `RandomRectangle`, `RandomTriangle`, each `(items, shape)` |
| Layout | `GridAlign(items, config)`, `AlignTo(items, position, offsetX?, offsetY?)`, `FitToRegion(items, scaleMode?, region?, itemCoverage?)` |
| Spread a value | `Spread(items, property, min, max, inc = false)` |
| Move | `RotateAround(items, point, radians)`, `RotateAroundDistance(items, point, radians, distance)`, `ShiftPosition(items, x, y, direction = 0, output?)`, `WrapInRectangle(items, rect, padding = 0)` |
| Other | `Call(items, callback, context)`, `GetFirst(items, compare, index?)`, `GetLast(items, compare, index?)`, `Shuffle(items)`, `ToggleVisible(items)`, `PlayAnimation(items, key, ignoreIfPlaying?)` |
| Effects (WebGL, v4) | `AddEffectBloom`, `AddEffectShine`, `AddMaskShape` |

Details that are easy to get wrong:

- **GridAlign**: `width` and `height` are counts of cells, not pixels. Set only `width` for as many rows as needed. With both set, items past `width * height` are left where they were. `cellHeight` defaults to `cellWidth`. `position` is a `Phaser.Display.Align` constant (default `TOP_LEFT`), and it takes each object's origin into account.
- **AlignTo** puts each item next to the one before it, such as `Phaser.Display.Align.RIGHT_CENTER` for a row.
- **PlaceOnLine** spaces the items by an ease if you give one. `'Sine.easeInOut'` bunches them towards the ends.
- **ShiftPosition** moves a snake. With the default `direction` of 0 the head is the **last** item: it moves to (x, y) and each other item takes the place of the one after it. Use `direction = 1` to make `items[0]` the head.
- **Spread** with one item sets it to the midpoint of `min` and `max`.
- **GetFirst/GetLast** match every property in `compare` with `===`, such as `{ active: false }`.

## v4 Actions: fit to a region, bloom, shine and masks

`FitToRegion` moves and scales each object to fill a rectangle. The region defaults to the size of the game, `(0, 0, scale.width, scale.height)`. `scaleMode` 0 (the default) stretches each axis to fit, -1 scales evenly to fit inside, and 1 scales evenly to cover it. Rotation is ignored. For an object with no size, such as a Container, pass `itemCoverage: { width, height, originX, originY }`.

```js
// Cover the whole game with a background, cropping what doesn't fit
Phaser.Actions.FitToRegion(this.add.image(0, 0, 'sky'), 1);

// Fit a logo inside the top half of the screen, keeping its aspect ratio
const { width, height } = this.scale;
Phaser.Actions.FitToRegion(this.add.image(0, 0, 'logo'), -1, new Phaser.Geom.Rectangle(0, 0, width, height / 2));
```

The other three build filters, so they need WebGL. In Canvas they throw on a Game Object, as its `filters` is `null`. Each takes one target or an array of Game Objects and Cameras, and returns an array with one result per target.

```js
if (this.renderer.type === Phaser.WEBGL)
{
    // Bloom on the whole Camera. Returns [{ item, parallelFilters, threshold, blur }]
    const [ bloom ] = Phaser.Actions.AddEffectBloom(this.cameras.main, { threshold: 0.6, blurRadius: 4 });
    // bloom.parallelFilters.active = false turns it off; .destroy() removes it

    // A moving highlight across a sprite. Returns [{ item, gradient, dynamicTexture, tween, parallelFilters, blendFilter }]
    const coin = this.add.sprite(200, 200, 'coin');
    Phaser.Actions.AddEffectShine(coin, { duration: 1500, yoyo: true });

    // Show the Camera only through a soft-edged circle. Returns [ Mask filter ]
    Phaser.Actions.AddMaskShape(this.cameras.main, { shape: 'circle', blurRadius: 4, padding: 8, scaleMode: -1 });
}
```

- `AddEffectBloom(items, config)`: `threshold` 0.5, `blurRadius` 2, `blurSteps` 4, `blurQuality` 0, `blendAmount` 1, `blendMode` ADD, `useInternal` false. It works best on a whole Camera or a solid texture.
- `AddEffectShine(items, config)`: `radius` 0.5, `direction` 0.5 (radians, 0 is to the right), `scale` 2, `colorFactor` `[1.15, 0.85, 0.85, 1]`, `duration` 2000, `yoyo`, `ease`, `repeatDelay`, `displacementMap`, `displacement` 0.1, `reveal` (show only the shiny part), `useExternal` false. Its tween and texture are destroyed with the target.
- `AddMaskShape(items, config)`: `shape` `'circle'`, `'ellipse'`, `'square'` or `'rectangle'`; `aspectRatio` 1; `invert`; `scaleMode` 0; `region` (defaults to the game size, or the object's size with `useInternal`); `padding` 0, to make room for `blurRadius`; `blurSteps`, `blurQuality`. The default circle stretches to fill the screen, so use `scaleMode: -1` for a round one. Masks are covered in [masks-and-stencils](../masks-and-stencils/SKILL.md).
- Bloom and the mask go on the external list by default, and Shine on the internal one. See [filters-and-postfx](../filters-and-postfx/SKILL.md) for the difference.

## Phaser.Utils.Array

All take the array first, except `NumberArray`, `NumberArrayStep` and `FindClosestInSorted(value, array, key?)`. Most change the array in place.

- Random: `GetRandom(array, startIndex = 0, length = array.length - startIndex)` returns an element, or `null`. `RemoveRandomElement(array, start, length)` removes and returns one, or `undefined`. `Shuffle(array)` shuffles in place. All three use `Math.random`, not the seeded `Phaser.Math.RND`.
- Ordering: `BringToTop`, `SendToBack`, `MoveUp`, `MoveDown`, `MoveTo(array, item, index)`, `Swap(array, a, b)`. `MoveAbove(array, item1, item2)` moves `item1` to just after `item2`, and `MoveBelow` to just before it. Neither moves it if it's already on that side.
- `RotateLeft(array, total = 1)` moves the first element to the end, and `RotateRight` moves the last to the start.
- Ranges: `NumberArray(start, end, prefix?, suffix?)`, such as `NumberArray(1, 3, 'frame_', '.png')` for `['frame_1.png', 'frame_2.png', 'frame_3.png']`. `NumberArrayStep(start, end, step)` works like Python's `range`.
- Search and edit: `GetAll` and `GetFirst(array, property, value, startIndex, endIndex)`, `CountAllMatching`, `SetAll`, `Add` and `AddAt` (unique items, optional `limit`), `Remove`, `RemoveAt`, `RemoveBetween`, `Replace`, `SpliceOne(array, index)` (a fast single removal), `StableSort`, `SortByDigits`, `Flatten`, `QuickSelect`, `Range`.
- `FindClosestInSorted` scans the sorted array from the start: it isn't a binary search.
- `Phaser.Utils.Array.Matrix` rotates, flips and transposes 2D arrays, such as a grid of tiles: `RotateLeft`, `RotateRight`, `Rotate180`, `ReverseRows`, `ReverseColumns`, `TransposeMatrix`, `Translate`, `CheckMatrix`, `MatrixToString`.

## Phaser.Utils.Objects

```js
const config = { physics: { arcade: { gravity: { y: 300 } } }, speed: 100 };

Phaser.Utils.Objects.GetValue(config, 'physics.arcade.gravity.y', 0); // 300, follows a dot path
Phaser.Utils.Objects.GetFastValue(config, 'speed', 50);               // 100, top level only, faster
```

- `GetValue(source, key, defaultValue, altSource?)` checks `source`, then `altSource`, then returns the default.
- `GetAdvancedValue(source, key, defaultValue)` also resolves an array (picks one), `{ randInt: [min, max] }`, `{ randFloat: [min, max] }` or a function. It uses `Phaser.Math.RND`, which is `null` until a Game exists.
- `GetMinMaxValue(source, key, min, max, defaultValue)` clamps the result. `SetValue(source, 'a.b', value)` sets a dot path that already exists, and returns `false` if it doesn't.
- `Merge(obj1, obj2)` returns a new object: everything in `obj1`, plus the keys of `obj2` which `obj1` lacks. `obj1` wins.
- `MergeRight(obj1, obj2)` returns a copy of `obj1` with the values of `obj2` for keys `obj1` already has. It never adds keys.
- `Extend(target, ...sources)` copies into `target`, jQuery style. Pass `true` first for a deep copy: `Extend(true, {}, defaults, options)`.
- `Clone` is shallow, but copies arrays one level deep. `DeepCopy` copies everything.
- Also `Pick(source, keys)`, `HasValue`, `HasAll`, `HasAny`, `IsPlainObject`.

## Phaser.Utils.String

- `Format('%1 of %2', [3, 10])` gives `'3 of 10'`.
- `Pad(value, length, char = ' ', dir = 3)`: `dir` 1 pads the left, 2 the right, 3 both. A score is `Pad(score, 6, '0', 1)`.
- `UUID()`, `UppercaseFirst`, `Reverse`, `RemoveAt(string, index)`.

`Phaser.Utils` also has `Base64` (ArrayBuffer to and from Base64), `NOOP` and `NULL`.

## Gotchas

- **Actions need arrays.** Pass `group.getChildren()`, not the Group. In v4 a Group keeps its children in a `Set`, so `getChildren()` returns a new array each call: `Phaser.Actions.Shuffle(group.getChildren())` doesn't reorder the Group. Use `group.shuffle()`.
- **Shape Game Objects keep their `geom` at (0, 0).** Passing `circleShape.geom` to `PlaceOnCircle` places items around the top-left of the game. Build a new shape at the object's position, such as `new Phaser.Geom.Circle(shape.x, shape.y, shape.radius)`, or use `shape.getBounds()`.
- **`step` is per item, not cumulative.** `IncX(items, 10, 2)` adds 10, 12, 14 ...
- **`Actions.SmoothStep` and `SmootherStep` don't spread values between `min` and `max`.** They write a 0 to 1 factor, and any item whose step is below `min` gets 0. Use `Spread`, `PlaceOnLine` with an ease, or `Phaser.Math.Interpolation.SmoothStep(t, min, max)` in your own loop.
- **The effect Actions are WebGL only**, and they return arrays even for one target.
- **Random helpers aren't seeded.** For a repeatable shuffle use `Phaser.Math.RND.shuffle(array)` or `RND.pick(array)`: see [geometry-and-math](../geometry-and-math/SKILL.md).

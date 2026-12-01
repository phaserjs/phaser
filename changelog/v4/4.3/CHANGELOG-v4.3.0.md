# Phaser 4 Changelog

## Version 4.3.0

### New Features

- `TintModes.MULTIPLY_ADD`: Taking inspiration from modes available in Flash, this two-color tint mode multiplies and adds with separate colors.
- `Tilemap.getTilesWithinShape` and `TilemapLayer.getTilesWithinShape` now support isometric tilemap layers. Each tile is tested using its diamond shape, rather than its bounding box. Previously, calling these methods on an isometric layer would log a warning and return an empty array. Fix #6671 (thanks @JernejHabjan @vtxe02023274)
- If the game config renderer type is `Phaser.AUTO` and the WebGL Renderer cannot be created, despite the device feature detection passing, Phaser will now fall back to the Canvas Renderer instead of throwing an error and failing to boot. This can happen on devices that report WebGL support but then fail to create a context, or are missing a required WebGL extension. The Canvas Renderer is given a new canvas element and the reason is logged to the console as a warning. If you explicitly set the renderer type to `Phaser.WEBGL` the error is still thrown, as before (thanks @pavle-goloskokovic)
- Web Audio Sounds that `follow` an object will now also track its `z` coordinate, if it has one. The `SpatialSoundConfig.follow` property is now typed as a `Vector3Like`. Game Objects always have a `z` property, so a Sound following a Game Object will now take its `z` position from the Game Object, overriding any `z` value set in the Sound config. Fix #7135 (thanks @andreysamode @ICOM725)
- `TilemapGPULayer` now supports rotated tiles, such as those rotated in Tiled, in multiples of 90 degrees. Other angles are rounded to the nearest 90 degrees. Rotations are converted into the flip flags and a new swap axes flag when the layer data texture is generated. The shader code that handles the swap axes flag is behind the new `TILEROTATION` shader feature, which is only enabled for layers that contain tiles rotated by 90 or 270 degrees, so other layers are not affected. Non-square tiles that are rotated by 90 or 270 degrees are stretched to fit their cell (thanks @moufmouf)

### Changes

- The Time Step no longer runs game time faster than real time when an FPS limit is set using the `fps.limit` game config property. Previously, the remainder of each limited frame was delivered to the game twice, so the delta was too high. For example, with a limit of 91 on a 75Hz display, game time ran about 1.4 times faster than real time. This affected anything driven by the delta, such as Timer Events, `delayedCall` and Arcade Physics. If you tuned your game while using an FPS limit it may now feel slower, because it is now running at the correct speed. Fix #7393 (thanks @gm0nk @snowyukitty)
- `Display.Color.GetColor32` now returns an unsigned 32-bit integer. Previously, colors with an alpha value of 128 or above returned a negative number, which caused `IntegerToRGB` and `ColorToRGBA` to lose the alpha value. This also changes the value of `Color.color32` for these colors. Fix #7305 (thanks @samme @TheOnlyJason)
- `Structs.Map.merge` now respects its `override` argument, as documented. Previously, entries that already existed in the Map were always replaced, even if `override` was `false` (thanks @Daytonrad)
- `Tilemap.createFromObjects` now positions objects on isometric maps the same way that Tiled does, and Tile objects are aligned bottom-center. Previously, positions were only correct for 2:1 tiles and were always half a tile to the left. If you were manually correcting the positions of objects created from isometric maps, you should remove that code. Fix #6790 (thanks @ddanushkin @vtxe02023274)
- Dynamic WebGL buffers, such as those used for batching, now upload their data using `bufferData` on just the range that was written, instead of `bufferSubData`. Writing into a buffer the GPU was still using could force the driver to copy it, which caused large frame rate drops when batches were broken frequently, such as when using masks. `WebGLBufferWrapper` has a new private property `_gpuByteLength` to track the size of the data on the GPU. Static buffers are unchanged. Fix #7414 (thanks @hood @notKitory)
- `Structs.RTree` no longer creates a bounding box object for every item it checks in `search` and `collides`, reducing garbage collection. Fix #7416 (thanks @hood)
- The `SubmitterTile` and `TransformerTile` render nodes have new `setupLayer` and `endLayer` methods. These calculate the values that are the same for every tile in a layer, such as the camera and parent transform and the render options, once per layer rather than once per tile, which reduces the cost of rendering a `TilemapLayer`. `TilemapLayerWebGLRenderer` only calls these methods if the render node has them, so custom render nodes continue to work. Fix #7415 (thanks @hood)
- `DynamicBitmapText` now applies `lineSpacing` when rendering, in both WebGL and Canvas. Previously, it was included in the text bounds, but ignored by the renderers, so multi-line text didn't match its bounds or a `BitmapText` with the same settings. If you set `lineSpacing` on a `DynamicBitmapText`, it will now take effect.
- The ESLint configuration has been migrated to the flat config format, in `eslint.config.mjs`, as ESLint 10 no longer supports `.eslintrc.json`. All existing rules are preserved and `npm run lint` works again. The remaining lint errors in the source have been fixed. Fix #7303 (thanks @niklas-e)
- Updated webpack to 5.113.0 and webpack-cli to 7.3.1.

### Fixes

- `TilemapGPULayer` was drawn at twice its position, because its `x` and `y` values were applied twice. Fix #7422 (thanks @liamgui @yucheng-du @moufmouf)
- `TilemapGPULayer` stepped between tiles using the tileset margin rather than the tileset spacing, so tilesets where these values were different rendered incorrectly. Fix #7423 (thanks @liamgui @moufmouf)
- `TilemapGPULayer` only displayed the first animated tile in a tileset correctly. Any other animated tiles read the wrong animation data. `Tileset.getAnimationDataIndexMap` now returns texel offsets into the animation data texture. Fix #7331 (thanks @saintflow47 @moufmouf)
- `TilemapGPULayer` now renders correctly on Android devices with lower precision GPUs, such as the Samsung S23 and Z Fold 7. The layer data samplers use high precision where available and texel values are rounded to whole bytes (thanks @moufmouf)
- `TilemapGPULayer` empty cells are now transparent. Previously, they were drawn using the top-left texel of the tileset (thanks @moufmouf)
- `TilemapGPULayer` no longer bleeds pixels from neighboring tiles along the edges of flipped tiles, when using NEAREST filtering (thanks @moufmouf)
- Tiles with `flipY` set were drawn shifted sideways in WebGL, because the vertical flip offset was applied to `x` instead of `y`. Fix #7382 (thanks @shogeki @vtxe02023274 @hood)
- `Tilemaps.Components.StaggeredWorldToTileXY` returned the wrong tile for most points on staggered maps. This affected methods such as `getTileAtWorldXY` and `putTileAtWorldXY`. Fix #7144 (thanks @justincohan @vtxe02023274)
- `Mesh2D` ordered quads used the wrong shared edge between their two triangles, which distorted the texture across the quad. Fix #7431 (thanks @iulo)
- A Container nested inside another Container could pick up the blend mode of one of its sibling Game Objects. This was a regression from the fix for #7201. Fix #7387 (thanks @rpn-ollie-james @vtxe02023274)
- `BitmapText` and `DynamicBitmapText` now round their glyph vertices according to `roundPixels` and `vertexRoundMode`, as other Game Objects do. Previously, they could render blurry at fractional positions. Fix #7397 (thanks @michal-bures @vtxe02023274)
- `WebGLRenderer.addBlendMode` returned the index of the previous blend mode, instead of the new one. If you were adding 1 to the returned value to work around this, you should remove it. Fix #7413 (thanks @JROtto5 @karma01)
- Polygon Shape strokes in WebGL could drop a vertex when its origin-adjusted position matched the previous vertex. Fix #7361 (thanks @DainDwarf @ICOM725)
- `BatchHandler` had a circular dependency on the renderer index, which caused errors in custom builds that load `core/Game` first (thanks @pavle-goloskokovic)
- `SubmitterMeshToQuad` contained a trailing comma in a function call, which isn't valid ES5 and was included in the distribution builds.
- `Camera.worldView` was calculated incorrectly when the Camera origin wasn't 0.5 and the zoom wasn't 1. This affected anything culled using it, such as Tilemap Layers, Particle Emitter view bounds and Lights (thanks @vtxe02023274)
- The Mouse Manager now removes its `wheel` event listener when it stops listening for events. Fix #7340 (thanks @CasCray @schulerj89)
- Once the page had been scrolled, the Scale Manager would refresh every 500ms, because it compared the canvas position in viewport space against bounds stored in page space. Fix #7203 (thanks @Qualzz @xecli)
- Loader level `user` and `password` XHR settings were ignored, because each File set its own empty values, which took priority. Fix #7256 (thanks @AllinolCP @xecli)
- `NineSlice.setFrame` didn't update the texture coordinates of the Nine Slice if `updateSize` was `false`. Fix #7110 (thanks @ChrisCPI @ICOM725)
- `Display.Color.RGBStringToColor` now parses alpha values without a leading zero, such as `rgba(255, 0, 0, .5)`. Previously, these strings failed to match and the Color was left unchanged (thanks @SwastikTripathi)
- `AnimationManager.toJSON` threw an error if the Animation Manager was serialized by `JSON.stringify` as part of an array or object, because the property name is passed to `toJSON` as the key. The key is now only used if an animation exists with that key, otherwise all animations are returned. Fix #7307 (thanks @samme @014-code)
- `Utils.Array.GetRandom` treated its `length` argument as an end index following a change in 4.1.0, so passing both `startIndex` and `length`, as `Container.getRandom` and `List.getRandom` do, chose from too few elements. It now chooses from `length` elements starting at `startIndex`, as documented.
- Creating a `DynamicTexture`, and therefore a `RenderTexture`, leaked a WebGL texture, which was never deleted. Fix #7379 (thanks @rmartone @014-code)
- Destroying a `Shader` Game Object didn't delete its WebGL vertex buffer or Vertex Array Objects. Fix #7394 (thanks @rmartone @k1epg01ng129-eng)
- The tint shader divided by zero on fully transparent pixels, which drew black boxes on some GPUs, such as behind Text on older iOS devices. The same problem has also been fixed in the self-shadowing feature of the lighting shader and in the Key filter. Fix #7392 (thanks @machineboycom @SamuelMalmfors)
- The multi-texture shaders compared the interpolated texture ID for an exact match, which could select the wrong texture, or none, on some GPUs, drawing transparent wedges or the wrong texture on rotated sprites. The texture ID is now rounded first. Fix #7372 (thanks @DainDwarf @AyyoubAha)
- `Pointer.leftButtonReleased` returned `true` when the left button was pressed while another button was held down. `rightButtonReleased`, `middleButtonReleased`, `backButtonReleased` and `forwardButtonReleased` had the same problem and have also been fixed. Fix #7254 (thanks @VonAncken @ICOM725)
- If a Timer Event callback removed an event from the Clock, such as by removing itself or re-adding itself with `addEvent`, the Clock skipped the next Timer Event that frame (thanks @Richman-Tan)

### Documentation and TypeScript

- Event constants now have literal types, such as `'pointerdown'`, rather than `string`. Fix #7248 (thanks @Bertie690)
- The TweenManager `create`, `addMultiple` and `chain` methods, `TweenChain.add` and the `tweenchain` factory methods now accept Tween instances, TweenChain instances and TweenChain configs in their types. `TweenChainBuilderConfig.targets` is now optional and its `repeat` and `repeatDelay` aliases are documented. Fix #7260 (thanks @Bertie690 @bagel786)
- The `getTileAt`, `getTileAtWorldXY`, `removeTileAt`, `removeTileAtWorldXY`, `putTileAt` and `putTileAtWorldXY` methods of `TilemapLayer`, and the matching Tilemap Components, now have nullable return types, because they return `null` when the coordinates are outside of the layer. If you use `strictNullChecks` in TypeScript, you will need to check for `null` when using their results. Fix #7396 (thanks @sklay-games @hkbughk)
- The `BaseTween.callbacks` property is now typed as it is at runtime, with each callback either `null` or a new `Phaser.Types.Tweens.TweenCallbackData` object, containing the `func` and `params` properties. Fix #7353 (thanks @Bertie690 @bagel786)
- `RandomDataGenerator.pick` and `weightedPick` now accept any array-like object in their types. Fix #7257 (thanks @Bertie690)
- The `BitmapText.setLineSpacing` and `lineSpacing` docs now explain that the spacing is in the font's original units and scales with `fontSize`. Fix #6932 (thanks @rexrainbow @gibkim)
- `Phaser.Types.GameObjects.Image.ImageConfig` is a new typedef used by the `image` and `captureFrame` Game Object Creator methods, so the `key` and `frame` properties are no longer rejected in TypeScript. Fix #7390 (thanks @SirzBenjie @rubenmarcus)
- The `RandomZoneSourceCallback` parameter is now typed as a `Vector2`, so Geom shapes can be used as random zone sources in TypeScript. Fix #6784 (thanks @IKhonakhbeeva @Wrethis)
- The `findByIndex`, `putTilesAt` and `swapByIndex` methods in `Tilemap` and `TilemapLayer` now document the correct parameter names (thanks @darkdi)
- The `DynamicTexture` and `RenderTexture` docs now refer to `stamp`, rather than `drawFrame`. Fix #7279 (thanks @rexrainbow @ICOM725)
- The `RandomDataGenerator.weightedPick` docs now explain how the selection is weighted. Fix #7300 (thanks @Bertie690 @ICOM725)
- Corrected errors in the `skills` docs and the Pixel Art Guide. Fix #7385 (thanks @ais4ocho)
- Fixed dead links in the JSDoc (thanks @farisbasha)

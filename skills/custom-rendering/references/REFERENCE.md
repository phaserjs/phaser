# Custom rendering reference

Lookup tables for [custom-rendering](../SKILL.md): what Phaser 4's built-in shaders give you, the template points, the default shader additions, and the render node roles of each Game Object. All WebGL only. Checked against `src/` at 4.3.0.

## Shader Game Object (ShaderQuad)

Source: `src/renderer/webgl/shaders/ShaderQuad-vert.js`, `ShaderQuad-frag.js`.

| | Name | Notes |
| --- | --- | --- |
| Attribute | `vec2 inPosition` | Quad corner in pixels |
| Attribute | `vec2 inTexCoord` | From `setTextureCoordinates`. Defaults: top left (0, 1), top right (1, 1), bottom left (0, 0), bottom right (1, 0) |
| Uniform | `mat4 uProjectionMatrix` | Set by Phaser before `setupUniforms` |
| Varying | `vec2 outTexCoord` | 0 to 1 across the quad, y = 0 at the bottom |

Nothing else is set for you. Textures go in units by their index in the `textures` list; set each sampler uniform to its unit.

Default fragment shader, with its template points:

```glsl
#pragma phaserTemplate(shaderName)
#pragma phaserTemplate(extensions)
#pragma phaserTemplate(features)
// precision: highp where the device has it, else mediump
#pragma phaserTemplate(fragmentDefine)
varying vec2 outTexCoord;
#pragma phaserTemplate(outVariables)
#pragma phaserTemplate(fragmentHeader)
void main ()
{
    vec4 fragColor = vec4(outTexCoord.xyx, 1.0);
    #pragma phaserTemplate(fragmentProcess)
    gl_FragColor = fragColor;
}
```

The default vertex shader has `shaderName`, `extensions`, `features`, `vertexDefine`, `outVariables` and `vertexHeader` before `main`, and `vertexProcess` at the end of `main`.

## Filter shaders (BaseFilterShader)

Source: `src/renderer/webgl/shaders/SimpleTexture-vert.js`, `src/renderer/webgl/renderNodes/filters/BaseFilterShader.js`, and the built-in filter shaders in `src/renderer/webgl/shaders/Filter*-frag.js`.

| | Name | Notes |
| --- | --- | --- |
| Uniform | `sampler2D uMainSampler` | The input image, unit 0. Set by Phaser |
| Varying | `vec2 outTexCoord` | Input texture coordinate. Outside 0 to 1 in the padding |
| Varying | `vec2 outFragCoord` | 0 to 1 across the output |
| Function | `vec4 boundedSampler(sampler2D sampler, vec2 uv)` | Transparent outside 0 to 1. Added at `#pragma phaserTemplate(fragmentHeader)`, so only if your shader has that line |

The vertex shader can't be changed and has only the `shaderName` template point. Set every other uniform in the node's `setupUniforms(controller, drawingContext)`. The `drawingContext` is the output: its `width` and `height` include the padding.

## Batched quads (BatchHandlerQuad)

Source: `src/renderer/webgl/shaders/Multi-vert.js`, `Multi-frag.js`, `ApplyTint-glsl.js`, `GetTexture-glsl.js`. Image, Sprite, Text, Video, BitmapText, Blitter, particles and NineSlice draw with it.

| | Name | Notes |
| --- | --- | --- |
| Attribute | `vec2 inPosition`, `vec2 inTexCoord` | |
| Attribute | `float inTexDatum` | Which texture unit in the batch |
| Attribute | `vec4 inTintEffect` | `.bgr` is the second tint color, `.a` the tint mode. A vec4 since 4.2 |
| Attribute | `vec4 inTint` | The tint color and alpha |
| Uniform | `mat4 uProjectionMatrix`, `vec2 uResolution` | Set by `setupUniforms(drawingContext)` |
| Uniform | `sampler2D uMainSampler[TEXTURE_COUNT]` | From the GetTexture addition. Set by Phaser |
| Varying | `outTexCoord`, `outTexDatum`, `outTint` | As the attributes |
| Varying | `vec4 outTintEffect` | `.a` is the tint mode as a whole number: a `Phaser.TintModes` value |

- Colors in `outTint` and `outTintEffect` are in BGR order: use `outTint.bgr` for RGB.
- The fragment shader's `main` is only `#pragma phaserTemplate(fragmentProcess)` then `gl_FragColor = fragColor;`. The additions declare `fragColor`.
- `applyTint` returns premultiplied color: `vec4(color * alpha, alpha)`.

Default additions, in order. `programManager.addAddition(addition)` adds after the last one; pass an index to go earlier.

| Name | Tags | Enabled | Does |
| --- | --- | --- | --- |
| `TexCoordOut` | `TEXCOORD` | Yes | `vec2 texCoord = outTexCoord;` and the `texCoord` template point |
| `GetTexRes` | `TEXRES` | No | Texture resolution, for smooth pixel art |
| `SmoothPixelArt` | | No | `render.smoothPixelArt` |
| `<n>TexCount` | `TexCount` | Yes | `#define TEXTURE_COUNT n` |
| `GetTexture<n>` | `TEXTURE` | Yes | `vec4 fragColor = getTexture(texCoord);` |
| `Tint` | `TINT` | Yes | `fragColor = applyTint(fragColor);` |
| `DefineLights` | `LIGHTING` | No | Light uniforms |
| `RotDatum` | `LIGHTING` | No | |
| `OutInverseRotation` | `LIGHTING` | No | |
| `NormalMap` | `LIGHTING` | No | |
| `ApplyLighting` | `LIGHTING` | No | Lighting is on when an object `setLighting(true)` |
| Alpha discard | `ALPHA_DISCARD` | No | `render.alphaStrategy` and Stencil alpha |

`BatchHandlerQuad.updateShaderConfig` changes these on every batch: it replaces the `TexCount`, `TEXTURE` and `ALPHA_DISCARD` additions and sets `disable` on the `LIGHTING` ones. Don't use those names or tags for your own additions.

## Shader additions

An addition is `{ name, additions: { templateKey: glsl }, tags?, disable? }` (`Phaser.Types.Renderer.WebGL.ShaderAdditionConfig`).

Ready-made ones are in `Phaser.Renderer.WebGL.ShaderAdditionMakers` (`src/renderer/webgl/shaders/additionMakers/`). Each is a function that returns a new addition. The last parameter is `disable`, except `MakeApplyAlphaDiscard(disable, dither, threshold)`.

`MakeAnimLength(maxAnims)`, `MakeApplyAlphaDiscard`, `MakeApplyLighting`, `MakeApplyTint`, `MakeBoundedSampler`, `MakeDefineLights`, `MakeDefineTexCount(maxTextures)`, `MakeFlatNormal`, `MakeGetNormalFromMap`, `MakeGetTexCoordOut`, `MakeGetTexRes`, `MakeGetTexture(maxTextures)`, `MakeOutFrame`, `MakeOutInverseRotation`, `MakeRotationDatum`, `MakeSampleNormal`, `MakeShapeGradient`, `MakeSmoothPixelArt`, `MakeTexCoordFrameClamp`, `MakeTexCoordFrameWrap`.

`renderNode.programManager` (`src/renderer/webgl/ProgramManager.js`):

| Method | Does |
| --- | --- |
| `setUniform(name, value)`, `removeUniform(name)`, `clearUniforms()` | Uniforms kept on the node, applied when it draws |
| `addAddition(addition, index?)`, `removeAddition(name)`, `replaceAddition(name, addition)` | Change the additions |
| `getAddition(name)`, `getAdditionsByTag(tag)`, `getAdditionIndex(name)` | Find additions |
| `addFeature(name)`, `removeFeature(name)`, `clearFeatures()` | `#define FEATURE_<NAME>` at the `features` template point |
| `setBaseShader(name, vertexSource, fragmentSource)` | Replace the base shader |

## BatchHandler config

`Phaser.Types.Renderer.WebGL.RenderNodes.BatchHandlerConfig`, the second argument of a BatchHandler constructor: `name`, `instancesPerBatch`, `verticesPerInstance` (4), `indicesPerInstance` (6), `indexBufferDynamic`, `topology` (`gl.TRIANGLE_STRIP`), `shaderName`, `vertexSource`, `fragmentSource`, `shaderAdditions`, `shaderFeatures`, `vertexBufferLayout`, `vertexBufferLayoutRemove`, `vertexBufferLayoutAdd`. Each one you give replaces the default, so `shaderAdditions` and `shaderFeatures` replace the whole default list. `maxTexturesPerBatch` is in the typedef, but has no effect in 4.3.0: the manager sets the texture count.

## Render node roles

Source: `src/renderer/webgl/renderNodes/defaults/`. Set with `obj.setRenderNodeRole(role, node)`.

| Game Object | Roles and default nodes |
| --- | --- |
| Image, Sprite, Text, Video, RenderTexture | `Submitter` SubmitterQuad, `BatchHandler` BatchHandlerQuad, `Transformer` TransformerImage, `Texturer` TexturerImage |
| Stamp | As Image, with `Transformer` TransformerStamp |
| BitmapText, Blitter, ParticleEmitter | `Submitter` SubmitterQuad, `BatchHandler` BatchHandlerQuad |
| NineSlice, CaptureFrame | `BatchHandler` BatchHandlerQuad |
| TileSprite | `Submitter` SubmitterTileSprite, `BatchHandler` BatchHandlerTileSprite, `Transformer` TransformerTileSprite, `Texturer` TexturerTileSprite |
| TilemapLayer | `Submitter` SubmitterTile, `BatchHandler` BatchHandlerTileSprite, `Transformer` TransformerTile |
| TilemapGPULayer | `Submitter` SubmitterTilemapGPULayer |
| Mesh2D | `Submitter` SubmitterMeshToQuad, `BatchHandler` BatchHandlerQuad, `BatchHandlerTriangles` BatchHandlerTri, `Transformer` TransformerVertex |
| Graphics, Shape | `Submitter` BatchHandlerShape (BatchHandlerTriFlat when `render.sdfShapes` is false), `FillPath`, `FillRect`, `FillTri`, `StrokePath` |
| Rope | `BatchHandler` BatchHandlerStrip |
| PointLight | `BatchHandler` BatchHandlerPointLight |

## Manager and DrawingContext

`renderer.renderNodes` (`RenderNodeManager.js`): `addNode`, `addNodeConstructor`, `getNode`, `hasNode`, `setDebug`, `debugToString`, `finishBatch`, `startStandAloneRender`, `maxParallelTextureUnits`. Node classes are in `Phaser.Renderer.WebGL.RenderNodes`.

A DrawingContext (`DrawingContext.js`) has `width`, `height`, `camera`, `framebuffer`, `texture`, `blendMode`, `alphaStrategy` and `state`. Methods: `getClone(preserveAutoClear)` (the clone doesn't clear unless you pass `true`), `use()`, `release()`, `setAlphaStrategy`, `setAutoClear`, `setBlendMode`, `setCamera`, `setClearColor`, `setColorWritemask`, `setScissorBox(x, y, width, height)` (y from the top), `setScissorEnable`, `setStencil`.

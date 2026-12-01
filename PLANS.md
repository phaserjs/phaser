- `MakeBoundedSampler.js`: @GN suggests altering `boundedSampler` to better support full-screen effects where we don't want transparent borders.
  - Bounded samplers are used in `BaseFilterShader`. They return transparent pixels outside the texture bounds.
  - This change would involve adding flags to filters to support different border behaviors.
- `Tint` game object component: Can we pack a shader-based ADD mode into this?
  - This replicates work from the Playson collaboration.
  - Shader-based ADD means we can batch NORMAL and ADD modes together. Because these are the two most common blend modes, this could be a significant performance improvement.
  - The `tintMode` property is an integer, and we don't want it to grow much larger than it already is. It currently goes up to 8. But it will be encoded as an 8-bit channel for the shader, so it will have several unused bits where a flag could be stored. I recommend the top bit, although we're unlikely to use more than the first 4 bits.
  - To add "shader additive" mode, we could add a boolean flag to `Tint`.
    - Technically we could implement it in more places, but this is the most technically feasible approach. It's a bit awkward to put additive blending on Tint, but it's not completely alien.
  - This flag would have to be encoded into the shader attribute data buffer somehow.
  - The shader (more specifically, the `ApplyTint` addition)would then have to check for this flag, and implement a new color output. This should be the raw RGB values of the color (no premultiplication), and alpha 0. This will create an additive effect.
  - This technique is not perfect. The problem is that alpha 0 can create unexpected results in some circumstances, in particular stencil mode and many filters. So I describe it as an opt-in feature.
- During performance comparisons, I noticed that PixiJS was using a different buffer usage hint. We use `DYNAMIC_DRAW`. PixiJS uses `STREAM_DRAW`.
  - Testing on several devices didn't show any significant performance differences. Nevertheless, this could be something to investigate more fully.
  - There are 3 options: DYNAMIC_DRAW, STREAM_DRAW, and STATIC_DRAW. All of them seemed to be competitive, so even though they might not seem useful, test all of them if you go down this path.
  - There's no guarantee that the GPU will use these hints at all.
- `renderer/webgl/renderNodes/Camera.js`: It is possible to enable mipmap regeneration on the framebuffers used in the filter rendering process. I don't recommend doing it.
  - If you were to do it, you'd set `currentContext.texture.needsMipmapRegeneration = true` in various places. (Also one case of `outputContext`.)
  - I don't recommend it, because there's a significant performance cost, and the framebuffers are typically drawing to other framebuffers with no scaling, so mipmaps are not needed.
- `FilterImageLight.frag`: It's possible to localize front-facing normals towards the texture coordinate. I don't recommend making this change, but it's an option.
  - This would have the effect of making flat surfaces reflect different parts of the environment map. Currently, any surface with the same normal vector will reflect the same part; the map is assumed to be at infinite distance.
  - We already have the bulge feature to prevent same-part reflections. It works fine. This would produce a different effect, and not one I was convinced had merit.
  - The code would alter the UV coordinate directly before running the texture sampler: `uv = mix(uv, outTexCoord, dot(normalN, vec3(0.0, 0.0, 1.0)));`.
  
  - Possible future filter ideas from my tracking file:
  
  - `SaveTexture`: capture the DrawingContext texture in another framebuffer before it is released and overwritten.
  - `Bokeh2`: a version of Bokeh which can be used with alpha, and doesn't pick up black zero-alpha content.
  - Image-driven filters: versions of existing filters, where the effect strength is driven per-sample by another texture (or a buffer, such as Depth if enabled).
  - `MotionBlur`: Use the Blur shader, but rotate the vectors of each pass away from the axes.
  - `Lighting`: Apply lighting within a filter stack, e.g. after `BumpToNormal`. Requires some enhancements to preserve light transforms within a framebuffer stack.
  - `Gamma`: Adjust color curves. Probably also include options for applying and removing sRGB, which are very similar to a gamma curve, but are not the same thing; as sRGB is the Web colorspace, this may be important. (Oh no, my compressed texture is linear and I can't fix it for some reason!)
  - `Outline`: Cheaper than running Glow+Threshold. Tempting to implement as "inline", so you can just draw lines around any color you want, with the default color being transparent.

  Note on the `SaveTexture` proposition: This sounds similar to `ParallelFilters` and `CaptureFrame`, but it actually sits somewhere in between. ParallelFilters holds onto a framebuffer during filter rendering; CaptureFrame sits in the display list and writes a texture for future use. SaveTexture would write a texture during filter rendering. Is it useful? Well... I haven't needed it for anything yet, and anybody doing particularly intense filtering should consider writing a custom filter which does all their steps in a single shader. But some shaders, e.g. Blur, have to run multiple passes to stay efficient; it's possible that there's still a role for saving textures during a repeated operation like this. And it's always possible to use it for debug.

## Batch Helper work

I developed prototypes of the Batch Helper as "examples" (it's the quickest way for me to get game code running), so I'll discuss that here.

### What is `BatchHelper`?

It's my proposal for a render acceleration tool. In scenes with extremely high batch breaking rates, it can improve frame rates by a factor of 5, 10, or higher.

The basic idea is this. Phaser renders in display order. If two objects can't batch, the batch breaks. But do we have to stick to display order? The Batch Helper looks at game objects and reorders them such that the order of overlapping objects doesn't change, but objects which share a batch are shuffled to be adjacent where possible. This increases batch size and reduces the number of draw calls.

### How does it work?

See the attached code file for a working implementation. It hasn't been generalized yet.

We start with some input list of objects to reorder. Here it's the children of a Container.

We create a list of batches. These are not system batches - they're just ordered lists of objects which we assume will batch together. Making the decision of what will actually batch is quite complex, so we leave it to the actual render system.

For each child in the list, we find its bounds. (This is not possible for all game objects, limiting the application of this technique.) We check the bounds against each batch, end to start (this ensures that the child always stays on top of the display order).
- If it could go into this batch, we note that down as the "target batch".
- If it doesn't intersect the bounding box for the entire batch, we skip to the next batch. (In practice, this check didn't help any measurable amount, and it could be removed.)
- If the batch has N or more members, assume it intersects one of them. This heuristic greatly accelerates performance. N of 32 or 64 seemed to be optimal in my testing.
- Otherwise, check all the members for intersection.
- If it intersected, add it to the target batch, or create a new top batch.

The heuristic step is vital! If we don't prevent large numbers of checks, the cost can rocket to O(n^2), which might create optimal batches but at a CPU cost that slows frame rates to a crawl. Simply going "I guess it hits something" on sufficiently large batches allows us to actually improve the frame rate.

### How should we implement a general version?

`BatchHelper(input: GameObject[], categorizer: (go: GameObject) => number | string) extends GameObject`

- `input`: list of game objects to render.
  - This list might be reallocated every frame.
  - Spine objects from the new plugin are made up of Mesh2D objects, which could be extracted and added to the list. I think they're currently private, so TypeScript will object if you try to access them, but this is a straightforward fix.
  - It's possible that game objects might have parents, e.g. children of Containers or components of Spine obejcts. In this case, extra syntax might be necessary to associate them with parents or transform matrices.
- `categorizer`: function to determine what kind of batch an object belongs to.
  - In my example, this uses blend mode.
  - It could be just about anything, though.
  - Without reimplementing the whole render system, it's hard to guarantee how an object will batch. So we rely on the user to write this function to tell us what they're doing.
    - A default categorizer might just use blend mode.
    - If different game object types are used, the user should check the docs to see which batch type they belong to.
  - Objects with the same kind of batch can go into the same batch, natch!

This extends GameObject, so it sits in the display list. Ideally, things it renders should be hidden from the main render, but that's up to the user.

This approach allows users to efficiently sort their objects for optimal rendering, given a little knowledge of the render system (available in the repo docs).

Example:

```js
class Example extends Phaser.Scene
{
    container;
    renderTexture;

    preload ()
    {
        // this.load.setBaseURL('https://cdn.phaserfiles.com/v385');
        this.load.image('box', 'assets/sprites/box-item-boxed.png');
    }

    create ()
    {
        this.container = this.add.container(0, 0);
        this.container.setVisible(false);

        const scale = 0.25;
        for (let i = 0; i < 20; i++)
        {
            const bottom = this.add.image(100 + Math.random() * 600, 100 + Math.random() * 400, 'box');
            bottom.setScale(scale);

            const middle = this.add.image(bottom.x, bottom.y, 'box');
            middle.setBlendMode(Phaser.BlendModes.ADD)
            .setScale(scale);

            const top = this.add.image(bottom.x, bottom.y, 'box').setAlpha(0.5);
            top.setScale(scale);

            this.container.add([bottom, middle, top]);
        }

        const rt = this.add.renderTexture(400, 300, 800, 600);
        rt.setRenderMode('all');
        this.renderTexture = rt;

        // setTimeout(()=>this.renderer.captureFrame(0,1),100)
        // console.log(this);
   }

    update ()
    {
        // Sort game objects into similar batches, without altering overlap order.
        const batches = [];
        const rect1 = new Phaser.Geom.Rectangle();
        const rect2 = new Phaser.Geom.Rectangle();
        const rect3 = new Phaser.Geom.Rectangle();
        // const rect1 = undefined;
        // const rect2 = undefined;
        // const rect3 = undefined;
        for (const go of this.container.list)
        {
            let targetBatch = null;
            const idMatch = go.blendMode;
            const goBounds = go.getBounds(rect1);
            findOverlap: for (let index = batches.length - 1; index >= 0; index--)
            {
                const batch = batches[index];
                if (batch.id === idMatch)
                {
                    // The game object could render in this batch.
                    targetBatch = batch;
                }
                if (Phaser.Geom.Rectangle.Intersection(goBounds, batch.bounds, rect3).isEmpty())
                {
                    // No overlap is possible.
                    continue;
                }
                if (batch.members.length >= 32)
                {
                    // Assume that a collision occurs, for efficiency.
                    // 32 seems to be an efficient breakpoint in testing.
                    break findOverlap;
                }
                for (const go2 of batch.members)
                {
                    const go2Bounds = go2.getBounds(rect2);
                    if (!Phaser.Geom.Rectangle.Intersection(goBounds, go2Bounds, rect3).isEmpty())
                    {
                        // Overlap detected. Use the latest targetBatch.
                        break findOverlap;
                    }
                }
            }
            if (!targetBatch)
            {
                // Create a new batch for the object at the end of the batches list.
                targetBatch = {
                    id: idMatch,
                    members: [ go ],
                    bounds: new Phaser.Geom.Rectangle(goBounds.x, goBounds.y, goBounds.width, goBounds.height)
                };
                batches.push(targetBatch);
            }
            else
            {
                targetBatch.members.push(go);

                // Expand batch bounds.
                Phaser.Geom.Rectangle.MergeRect(targetBatch.bounds, goBounds);
            }
        }

        const renderList = [];
        for (let index = 0; index < batches.length; index++)
        {
            for (const go of batches[index].members)
            {
                renderList.push(go);
            }
        }

        this.renderTexture
        .clear()
        .draw(renderList);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d2d',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
```

## RTree Batch Helper Acceleration

I have a version of Batch Helper which uses Phaser's RTree implementation to run faster intersection checks. RTree checks rectangles for intersections, which is... exactly what we need here.

Unfortunately, it rendered incorrectly. Something went wrong and I haven't figured out what it is. Maybe it's my code. Maybe it's RTree. Don't use this without figuring out the problem. It would be nice, because RTree runs faster than my naive checks. I found it was optimal with N=64 in the batch size heuristic step (compared to 32 in my implementation), which means fewer draw calls and better performance.

```js
class Example extends Phaser.Scene
{
    container;
    renderTexture;

    preload ()
    {
        // this.load.setBaseURL('https://cdn.phaserfiles.com/v385');
        this.load.image('box', 'assets/sprites/box-item-boxed.png');
    }

    create ()
    {
        this.container = this.add.container(0, 0);
        this.container.setVisible(false);

        const scale = 0.25;
        for (let i = 0; i < 20; i++)
        {
            const bottom = this.add.image(100 + Math.random() * 600, 100 + Math.random() * 400, 'box');
            bottom.setScale(scale);

            const middle = this.add.image(bottom.x, bottom.y, 'box');
            middle.setBlendMode(Phaser.BlendModes.ADD)
            .setScale(scale);

            const top = this.add.image(bottom.x, bottom.y, 'box').setAlpha(0.5);
            top.setScale(scale);

            this.container.add([bottom, middle, top]);
        }

        const rt = this.add.renderTexture(400, 300, 800, 600);
        rt.setRenderMode('all');
        this.renderTexture = rt;

        // setTimeout(()=>this.renderer.captureFrame(0,1),100)
        // console.log(this);
   }

    update ()
    {
        // Sort game objects into similar batches, without altering overlap order.
        const batches = [];
        const rect1 = new Phaser.Geom.Rectangle();
        const rect2 = new Phaser.Geom.Rectangle();
        const rect3 = new Phaser.Geom.Rectangle();
        // const rect1 = undefined;
        // const rect2 = undefined;
        // const rect3 = undefined;
        const bbox = {
            minX: 0,
            maxX: 0,
            minY: 0,
            maxY: 0,
        };
        for (const go of this.container.list)
        {
            let targetBatch = null;
            const idMatch = go.blendMode;
            const goBounds = go.getBounds(rect1);
            const { left, right, top, bottom } = goBounds;
            const node = {
                left: left,
                right: right,
                top: top,
                bottom: bottom
            };
            bbox.minX = left;
            bbox.maxX = right;
            bbox.minY = top;
            bbox.maxY = bottom;
            findOverlap: for (let index = batches.length - 1; index >= 0; index--)
            {
                const batch = batches[index];
                if (batch.id === idMatch)
                {
                    // The game object could render in this batch.
                    targetBatch = batch;
                }
                if (batch.members.length >= 64)
                {
                    // Assume that a collision occurs, for efficiency.
                    // 32 seems to be an efficient breakpoint in testing.
                    break findOverlap;
                }
                // for (const go2 of batch.members)
                // {
                //     const go2Bounds = go2.getBounds(rect2);
                //     if (!Phaser.Geom.Rectangle.Intersection(goBounds, go2Bounds, rect3).isEmpty())
                //     {
                //         // Overlap detected. Use the latest targetBatch.
                //         break findOverlap;
                //     }
                // }
                const results = batch.rbush.search(bbox);
                if (results.length) break findOverlap;
            }
            if (!targetBatch)
            {
                // Create a new batch for the object at the end of the batches list.
                targetBatch = {
                    id: idMatch,
                    members: [ go ],
                    rbush: new Phaser.Structs.RTree(node)
                };
                batches.push(targetBatch);
            }
            else
            {
                targetBatch.members.push(go);

                // Insert new node into RTree.
                targetBatch.rbush.insert(node);
            }
        }

        const renderList = [];
        for (let index = 0; index < batches.length; index++)
        {
            for (const go of batches[index].members)
            {
                renderList.push(go);
            }
        }

        this.renderTexture
        .clear()
        .draw(renderList);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d2d',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
```

BatchHelper makes a significant difference to performance in a worst-case scenario. It is not useful for everybody. Some scenes it can't optimize, depending on the way objects overlap. If the developer has made a game with no batch breaking, or has ordered things to batch efficiently, no gains are possible. The target audience is developers whose artists create batch-breaking assets, in such a way that it's not efficient to fix, and they need an automated method for optimizing these assets.


/**
 * The animation of the frame of a SpriteGPULayer member, given as its `frame`
 * or its `animation`.
 *
 * As a `frame`, it moves through the frames of the texture, in the order the
 * texture lists them, starting from the frame in `base`. Give it an `ease`, or the
 * frame doesn't change.
 *
 * As an `animation`, it plays an animation set with `setAnimations`, named in
 * `base`, with timing of its own.
 *
 * Frame animations always loop, and ignore `loop`.
 *
 * @typedef {object} Phaser.Types.GameObjects.SpriteGPULayer.MemberFrameAnimation
 * @since 4.3.0
 *
 * @property {string|number} base - As a `frame`, the name or number of the first frame. As an `animation`, the name of the animation, or the index of its first frame in the frame data.
 * @property {number|string} [ease] - The ease of the animation. This must be a key or value of `SpriteGPULayer.EASE`, e.g. 'Linear', 'Quad.easeIn', etc. As a `frame` there is no default, and without one the frame doesn't change. As an `animation` it defaults to 'Linear'.
 * @property {number} [amplitude] - As a `frame`, how many frames after `base` to move through. As an `animation`, how many of its frames to play, which defaults to all of them.
 * @property {number} [duration] - The duration of the animation, in milliseconds. As an `animation`, it defaults to the duration of the animation.
 * @property {number} [delay=0] - The delay of the animation, in milliseconds.
 * @property {boolean} [yoyo] - Whether the animation runs backwards when it completes. If false, it starts over from the beginning. As a `frame` it defaults to `true`, and as an `animation` to `false`.
 * @property {boolean} [loop=true] - Ignored, as frame animations always loop. `getMember` returns it as `true`.
 */

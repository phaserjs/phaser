/**
 * @typedef {object} Phaser.Types.GameObjects.Sky.SkyStarsConfig
 * @since 4.3.0
 *
 * @property {number} [count=200] - How many stars there are.
 * @property {number} [layers=3] - How many layers the stars are spread over. The furthest layers scroll the slowest.
 * @property {(string|number|Phaser.Types.Display.InputColorObject)} [color=0xffffff] - The color of the nearest stars.
 * @property {(string|number|Phaser.Types.Display.InputColorObject)} [farColor] - The color of the furthest stars. The default is the same as `color`.
 * @property {number} [alpha=1] - The alpha of the nearest stars.
 * @property {number} [farAlpha=0.3] - The alpha of the furthest stars.
 * @property {number} [size=1] - The width of the nearest stars, in pixels. With a texture, the default is the width of its frame.
 * @property {number} [farSize] - The width of the furthest stars, in pixels. The default is the same as `size`.
 * @property {number} [speedX=0] - How fast the nearest stars move right, in pixels per second. A negative value moves them left.
 * @property {number} [speedY=0] - How fast the nearest stars move down, in pixels per second. A negative value moves them up.
 * @property {number} [farSpeed=0.25] - How fast the furthest layer moves, compared to the nearest.
 * @property {number} [cameraFactor=0.5] - How much of the Camera's scroll moves the nearest stars, on both axes.
 * @property {number} [cameraFactorX=0.5] - How much of the Camera's horizontal scroll moves the nearest stars.
 * @property {number} [cameraFactorY=0.5] - How much of the Camera's vertical scroll moves the nearest stars.
 * @property {number} [scrollX=0] - How far the nearest stars have scrolled horizontally, in pixels.
 * @property {number} [scrollY=0] - How far the nearest stars have scrolled vertically, in pixels.
 * @property {boolean} [is3D=false] - Do the stars fly out from a point, rather than scroll in layers?
 * @property {number} [speedZ=0.25] - How fast 3D stars fly towards you. At 1 a star takes a second to pass.
 * @property {number} [originX=0.5] - The horizontal point 3D stars fly out from, from 0 at the left of the Sky to 1 at the right.
 * @property {number} [originY=0.5] - The vertical point 3D stars fly out from, from 0 at the top of the Sky to 1 at the bottom.
 * @property {number} [seed] - The seed which places the stars. The default is different for each set of stars in a Sky.
 * @property {string} [key] - The key of a texture to draw each star with. The default is a single pixel.
 * @property {(string|number)} [frame] - The frame of the texture.
 * @property {boolean} [visible=true] - Are the stars drawn?
 */

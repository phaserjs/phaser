/**
 * The colors of a gradient, as a Graphics object keeps them in its command
 * buffer, and a Shape keeps them in its gradients. `GetGradientStops` makes
 * one of these from the stops which the gradient methods of a Graphics
 * object or a Shape are given.
 * The three lists are the same length, and the offsets never decrease.
 * Don't change it once it is made.
 *
 * @typedef {object} Phaser.Types.GameObjects.Graphics.GradientStops
 * @since 4.3.0
 *
 * @property {number[]} offsets - Where each stop is along the gradient, from 0 to 1.
 * @property {number[]} colors - The color of each stop.
 * @property {number[]} alphas - The alpha of each stop.
 * @property {string} key - A string made from all of the values above. Two gradients with the same key have the same colors, and the WebGL Renderer keeps them in the same place.
 */

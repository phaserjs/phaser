/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

/**
 * Returns the miter limit which the WebGL Renderer strokes a path with,
 * given how its joins are drawn. This is the limit which the `StrokePath`
 * Render Node takes, where 0 makes every join round, and 1 cuts every
 * join off.
 *
 * @function Phaser.GameObjects.Graphics.GetJoinLimit
 * @private
 * @since 4.3.0
 *
 * @param {string} lineJoin - How the joins are drawn: `miter`, `bevel` or `round`. Anything else is `miter`.
 * @param {number} miterLimit - How long the point of a `miter` join may be, before it is cut off. A value below 1 is treated as 1.
 *
 * @return {number} The miter limit to give to the `StrokePath` Render Node.
 */
var GetJoinLimit = function (lineJoin, miterLimit)
{
    if (lineJoin === 'round')
    {
        return 0;
    }

    if (lineJoin === 'bevel')
    {
        return 1;
    }

    return Math.max(miterLimit, 1);
};

module.exports = GetJoinLimit;

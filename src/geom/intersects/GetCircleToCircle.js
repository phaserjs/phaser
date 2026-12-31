/**
 * @author       Florian Vazelle
 * @author       Geoffrey Glaive
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaser.io
 */

var Vector2 = require('../../math/Vector2');
var CircleToCircle = require('./CircleToCircle');

/**
 * Checks if two Circles intersect and returns the intersection points as a Point object array.
 *
 * @function Phaser.Geom.Intersects.GetCircleToCircle
 * @since 3.0.0
 *
 * @param {Phaser.Geom.Circle} circleA - The first Circle to check for intersection.
 * @param {Phaser.Geom.Circle} circleB - The second Circle to check for intersection.
 * @param {Phaser.Math.Vector2[]} [out] - An optional array of Vector2 objects in which to store the points of intersection.
 *
 * @return {Phaser.Math.Vector2[]} An array with the points of intersection if objects intersect, otherwise an empty array.
 */
var GetCircleToCircle = function (circleA, circleB, out)
{
    if (out === undefined) { out = []; }

    if (CircleToCircle(circleA, circleB))
    {
        var x0 = circleA.x;
        var y0 = circleA.y;
        var r0 = circleA.radius;

        var x1 = circleB.x;
        var y1 = circleB.y;
        var r1 = circleB.radius;

        var dx = x1 - x0;
        var dy = y1 - y0;
        var distance = Math.sqrt((dx * dx) + (dy * dy));

        if (distance === 0)
        {
            //  Concentric circles are either identical or never touch
            return out;
        }

        dx /= distance;
        dy /= distance;

        //  The distance from the center of circleA to the line through both intersection points
        var a = ((r0 * r0) - (r1 * r1) + (distance * distance)) / (2 * distance);

        //  The squared distance from that line's midpoint to each intersection point
        var h2 = (r0 * r0) - (a * a);

        var x = x0 + (a * dx);
        var y = y0 + (a * dy);

        if (h2 === 0)
        {
            out.push(new Vector2(x, y));
        }
        else if (h2 > 0)
        {
            var h = Math.sqrt(h2);

            //  The point with the larger x comes first, or the larger y if the centers are level
            if (dy < 0 || (dy === 0 && dx > 0))
            {
                h = -h;
            }

            out.push(new Vector2(x + (h * dy), y - (h * dx)));
            out.push(new Vector2(x - (h * dy), y + (h * dx)));
        }
    }

    return out;
};

module.exports = GetCircleToCircle;

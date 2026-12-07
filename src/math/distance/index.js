/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

/**
 * @namespace Phaser.Math.Distance
 */

module.exports = {

    Between: require('./DistanceBetween'),
    BetweenPoints: require('./DistanceBetweenPoints'),
    BetweenPointsSquared: require('./DistanceBetweenPointsSquared'),
    Chebyshev: require('./DistanceChebyshev'),
    Power: require('./DistancePower'),
    Snake: require('./DistanceSnake'),
    Squared: require('./DistanceSquared')

};

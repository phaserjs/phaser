/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

/**
 * The 3D Game Objects: the World3D, and the classes it is made of.
 *
 * These are not required by the `gameobjects` index. An entry point of Phaser,
 * such as `phaser.js`, merges them into `Phaser.GameObjects`. To build Phaser
 * without them, use an entry point which leaves that out.
 */

module.exports = {

    Billboard3D: require('./Billboard3D'),
    Camera3D: require('./Camera3D'),
    FollowControl3D: require('./FollowControl3D'),
    FreeControl3D: require('./FreeControl3D'),
    Geometry3D: require('./Geometry3D'),
    Light3D: require('./Light3D'),
    Mesh3D: require('./Mesh3D'),
    OrbitControl3D: require('./OrbitControl3D'),
    ParticleEmitter3D: require('./ParticleEmitter3D'),
    Terrain3D: require('./Terrain3D'),
    World3D: require('./World3D'),

    Factories: {
        World3D: require('./World3DFactory')
    },

    Creators: {
        World3D: require('./World3DCreator')
    }

};

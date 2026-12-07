/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

//  The sets of colors a Sky can be given by name. Documented in Sky.js, as Phaser.GameObjects.Sky.Presets.
var SkyPresets = {

    day: [ 0x1e6fd9, 0x6ec3f4, 0xd8f1ff ],

    dawn: [ 0x2b2d6e, 0x8e5aa8, 0xf08a6c, 0xffd59a ],

    sunset: [ 0x1b1446, 0x6a2c70, 0xd9455f, 0xff8a3d, 0xffd166 ],

    dusk: [ 0x0b0c2a, 0x2a1b5c, 0x7b3f8c, 0xe07a5f ],

    night: [ 0x000008, 0x050a24, 0x10204a ],

    rainbow: [ 0xff0000, 0xff8000, 0xffff00, 0x00ff00, 0x00ffff, 0x0000ff, 0xff00ff, 0xff0000 ]

};

module.exports = SkyPresets;

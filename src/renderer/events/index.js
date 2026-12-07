/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

/**
 * @namespace Phaser.Renderer.Events
 */

module.exports = {

    LOSE_WEBGL: require('./LOSE_WEBGL_EVENT'),
    POST_RENDER: require('./POST_RENDER_EVENT'),
    PRE_RENDER: require('./PRE_RENDER_EVENT'),
    PRE_RENDER_CLEAR: require('./PRE_RENDER_CLEAR_EVENT'),
    RENDER: require('./RENDER_EVENT'),
    RESIZE: require('./RESIZE_EVENT'),
    RESTORE_WEBGL: require('./RESTORE_WEBGL_EVENT'),
    SET_PARALLEL_TEXTURE_UNITS: require('./SET_PARALLEL_TEXTURE_UNITS_EVENT')

};

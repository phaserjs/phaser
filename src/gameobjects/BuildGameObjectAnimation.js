/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var GetAdvancedValue = require('../utils/object/GetAdvancedValue');

//  The keys of a PlayAnimationConfig, other than `key`, which are passed on to the Animation State

var PLAY_CONFIG_KEYS = [
    'frameRate',
    'duration',
    'delay',
    'repeat',
    'repeatDelay',
    'yoyo',
    'showBeforeDelay',
    'showOnStart',
    'hideOnComplete',
    'skipMissedFrames',
    'startFrame',
    'timeScale',
    'randomFrame'
];

/**
 * Reads the `anims` property from a Game Object configuration object and uses it to
 * configure the animation state of the given Sprite. If the `anims` property is absent,
 * the Sprite is returned unchanged.
 *
 * The `anims` value may be a string, an Animation instance, or a `PlayAnimationConfig`
 * object. A string is the key of the animation, which is played immediately. For an object,
 * the keys of a `PlayAnimationConfig` which it has, such as `repeat`, `yoyo`, `frameRate` and
 * `startFrame`, are passed on, and those it doesn't have are taken from the animation, as
 * they are by `Sprite.play`. Each of them can be a random or function value, as other keys
 * of the configuration object can.
 *
 * The animation is played immediately, unless the object has one of these two keys:
 *
 * - `delayedPlay`: a number of milliseconds to wait before playing the animation, unless
 *   `play` is `true`, which plays it immediately.
 * - `play`: `false` only loads the animation, ready to play later, unless `delayedPlay` is set.
 *
 * @function Phaser.GameObjects.BuildGameObjectAnimation
 * @since 3.0.0
 *
 * @param {Phaser.GameObjects.Sprite} sprite - The Sprite whose animation state will be configured.
 * @param {object} config - The Game Object configuration object. The `anims` property of this object is used to configure the animation.
 *
 * @return {Phaser.GameObjects.Sprite} The updated Sprite.
 */
var BuildGameObjectAnimation = function (sprite, config)
{
    var animConfig = GetAdvancedValue(config, 'anims', null);

    if (animConfig === null)
    {
        return sprite;
    }

    if (typeof animConfig === 'string')
    {
        //  { anims: 'key' }
        sprite.anims.play(animConfig);
    }
    else if (typeof animConfig === 'object')
    {
        //  { anims: {
        //              key: string
        //              any other key of a PlayAnimationConfig
        //              play: [boolean]
        //              delayedPlay: [float]
        //           }
        //  }

        var anims = sprite.anims;

        var key = GetAdvancedValue(animConfig, 'key', undefined);

        if (key)
        {
            //  Only the keys given are passed on, so the rest come from the animation

            var playConfig = { key: key };

            for (var i = 0; i < PLAY_CONFIG_KEYS.length; i++)
            {
                var name = PLAY_CONFIG_KEYS[i];
                var value = GetAdvancedValue(animConfig, name, null);

                if (value !== null)
                {
                    playConfig[name] = value;
                }
            }

            var play = GetAdvancedValue(animConfig, 'play', null);
            var delayedPlay = GetAdvancedValue(animConfig, 'delayedPlay', 0);

            if (!play && delayedPlay > 0)
            {
                anims.playAfterDelay(playConfig, delayedPlay);
            }
            else if (play || play === null)
            {
                anims.play(playConfig);
            }
            else
            {
                anims.load(playConfig);
            }
        }
    }

    return sprite;
};

module.exports = BuildGameObjectAnimation;

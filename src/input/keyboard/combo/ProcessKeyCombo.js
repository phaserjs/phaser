/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaser.io
 */

var AdvanceKeyCombo = require('./AdvanceKeyCombo');

/**
 * Used internally by the KeyCombo class.
 *
 * @function Phaser.Input.Keyboard.ProcessKeyCombo
 * @private
 * @since 3.0.0
 *
 * @param {KeyboardEvent} event - The native Keyboard Event.
 * @param {Phaser.Input.Keyboard.KeyCombo} combo - The KeyCombo object to be processed.
 *
 * @return {boolean} `true` if the combo was matched, otherwise `false`.
 */
var ProcessKeyCombo = function (event, combo)
{
    if (combo.matched)
    {
        return true;
    }

    var comboMatched = false;

    //  We don't check the time for the first key pressed
    if (combo.index > 0 && combo.maxKeyDelay > 0 && event.timeStamp > combo.timeLastMatched + combo.maxKeyDelay)
    {
        //  The delay between the new key and the old one was too long,
        //  so reset the combo. The new key can still be the first one of a new attempt.
        combo.index = 0;
        combo.current = combo.keyCodes[0];
    }

    if (event.keyCode === combo.current)
    {
        //  Key was correct
        comboMatched = AdvanceKeyCombo(event, combo);
    }
    else if (combo.resetOnWrongKey)
    {
        //  Wrong key was pressed
        combo.index = 0;
        combo.current = combo.keyCodes[0];
    }

    if (comboMatched)
    {
        combo.timeLastMatched = event.timeStamp;
        combo.matched = true;
        combo.timeMatched = event.timeStamp;
    }

    return comboMatched;
};

module.exports = ProcessKeyCombo;

/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var Clamp = require('../../math/Clamp');
var Class = require('../../utils/Class');
var GetValue = require('../../utils/object/GetValue');
var InputEvents = require('../../input/events');

/**
 * @classdesc
 * A Free Control moves the camera of a World3D with the keyboard, and turns
 * it with the pointer, so you can fly around the world, or walk through it.
 *
 * By default the W, A, S and D keys, and the cursor keys, move the camera
 * forward, back and to the sides. E and Q move it up and down, and holding
 * shift moves it faster. Drag the pointer to look around.
 *
 * Create one with `World3D.createFreeControl`. The world updates it each
 * frame, so there is nothing to call:
 *
 * ```javascript
 * const world = this.add.world3D(400, 300, 800, 600);
 *
 * world.createFreeControl({ speed: 4 });
 * ```
 *
 * Each key in the config is the name of a key, a key code, a Key object, or
 * an array of those, so `createCursorKeys` works: `forward: cursors.up`.
 * Give `null` for an action you don't want.
 *
 * Set `fly` to `false` to keep the camera level as it moves, as if walking.
 * Set `pointerLock` to `true` for the mouse look of a first person game:
 * clicking the world locks the pointer, and moving the mouse then turns the
 * camera, until the escape key frees it.
 *
 * The camera goes through things. As the control moves it before the
 * `update` method of your Scene runs, put it back from there if it has
 * moved somewhere it shouldn't.
 *
 * @class FreeControl3D
 * @memberof Phaser.GameObjects
 * @constructor
 * @since 4.3.0
 *
 * @param {Phaser.GameObjects.World3D} world - The World3D this control belongs to.
 * @param {Phaser.Types.GameObjects.World3D.FreeControl3DConfig} [config] - The configuration of this control.
 */
var FreeControl3D = new Class({

    initialize:

    function FreeControl3D (world, config)
    {
        /**
         * The World3D this control belongs to.
         *
         * @name Phaser.GameObjects.FreeControl3D#world
         * @type {Phaser.GameObjects.World3D}
         * @since 4.3.0
         */
        this.world = world;

        /**
         * The camera this control moves.
         *
         * @name Phaser.GameObjects.FreeControl3D#camera
         * @type {Phaser.GameObjects.Camera3D}
         * @since 4.3.0
         */
        this.camera = GetValue(config, 'camera', world.camera);

        /**
         * Is this control moving the camera? If not, it ignores the keys and the pointer too.
         *
         * @name Phaser.GameObjects.FreeControl3D#active
         * @type {boolean}
         * @default true
         * @since 4.3.0
         */
        this.active = GetValue(config, 'active', true);

        /**
         * How fast the camera moves, in units a second.
         *
         * @name Phaser.GameObjects.FreeControl3D#speed
         * @type {number}
         * @default 5
         * @since 4.3.0
         */
        this.speed = GetValue(config, 'speed', 5);

        /**
         * How many times faster the camera moves while a `fast` key is held.
         *
         * @name Phaser.GameObjects.FreeControl3D#fastScale
         * @type {number}
         * @default 3
         * @since 4.3.0
         */
        this.fastScale = GetValue(config, 'fastScale', 3);

        /**
         * How far the camera turns, in radians, for each pixel the pointer moves. 0 stops the pointer turning it.
         *
         * @name Phaser.GameObjects.FreeControl3D#lookSpeed
         * @type {number}
         * @default 0.004
         * @since 4.3.0
         */
        this.lookSpeed = GetValue(config, 'lookSpeed', 0.004);

        /**
         * How fast the `turnLeft` and `turnRight` keys turn the camera, in radians a second.
         *
         * @name Phaser.GameObjects.FreeControl3D#turnSpeed
         * @type {number}
         * @default 2
         * @since 4.3.0
         */
        this.turnSpeed = GetValue(config, 'turnSpeed', 2);

        /**
         * The furthest the camera can look up or down, in radians.
         *
         * @name Phaser.GameObjects.FreeControl3D#maxPitch
         * @type {number}
         * @default 1.55
         * @since 4.3.0
         */
        this.maxPitch = GetValue(config, 'maxPitch', 1.55);

        /**
         * Does moving forward follow where the camera looks, up and down too?
         * If not, the camera stays level as it moves, as if walking.
         *
         * @name Phaser.GameObjects.FreeControl3D#fly
         * @type {boolean}
         * @default true
         * @since 4.3.0
         */
        this.fly = GetValue(config, 'fly', true);

        /**
         * Does moving the pointer up look down?
         *
         * @name Phaser.GameObjects.FreeControl3D#invertY
         * @type {boolean}
         * @default false
         * @since 4.3.0
         */
        this.invertY = GetValue(config, 'invertY', false);

        /**
         * Does clicking the world lock the pointer, so that moving the mouse
         * turns the camera without a button held? If not, you drag to look around.
         *
         * @name Phaser.GameObjects.FreeControl3D#pointerLock
         * @type {boolean}
         * @default false
         * @since 4.3.0
         */
        this.pointerLock = GetValue(config, 'pointerLock', false);

        /**
         * The keys of each action. Each is an array of Key objects, which is
         * empty if the action has none. The actions are `forward`, `backward`,
         * `left`, `right`, `up`, `down`, `turnLeft`, `turnRight` and `fast`.
         *
         * @name Phaser.GameObjects.FreeControl3D#keys
         * @type {Object.<string, Phaser.Input.Keyboard.Key[]>}
         * @since 4.3.0
         */
        this.keys = {
            forward: this.getKeys(GetValue(config, 'forward', [ 'W', 'UP' ])),
            backward: this.getKeys(GetValue(config, 'backward', [ 'S', 'DOWN' ])),
            left: this.getKeys(GetValue(config, 'left', [ 'A', 'LEFT' ])),
            right: this.getKeys(GetValue(config, 'right', [ 'D', 'RIGHT' ])),
            up: this.getKeys(GetValue(config, 'up', 'E')),
            down: this.getKeys(GetValue(config, 'down', 'Q')),
            turnLeft: this.getKeys(GetValue(config, 'turnLeft', null)),
            turnRight: this.getKeys(GetValue(config, 'turnRight', null)),
            fast: this.getKeys(GetValue(config, 'fast', 'SHIFT'))
        };

        /**
         * Is a pointer dragging this control, to look around?
         *
         * @name Phaser.GameObjects.FreeControl3D#isDragging
         * @type {boolean}
         * @readonly
         * @since 4.3.0
         */
        this.isDragging = false;

        //  The pointer which is dragging, and where it was last seen.
        this._pointer = null;
        this._lastX = 0;
        this._lastY = 0;

        var input = world.scene.sys.input;

        if (input)
        {
            input.on(InputEvents.POINTER_DOWN, this.onPointerDown, this);
            input.on(InputEvents.POINTER_MOVE, this.onPointerMove, this);
            input.on(InputEvents.POINTER_UP, this.onPointerUp, this);
            input.on(InputEvents.POINTER_UP_OUTSIDE, this.onPointerUp, this);
        }
    },

    /**
     * Gets the Key objects for the keys of an action.
     *
     * @method Phaser.GameObjects.FreeControl3D#getKeys
     * @private
     * @since 4.3.0
     *
     * @param {(string|number|Phaser.Input.Keyboard.Key|Array.<(string|number|Phaser.Input.Keyboard.Key)>)} keys - The name of a key, a key code, a Key object, or an array of those.
     *
     * @return {Phaser.Input.Keyboard.Key[]} The Key objects.
     */
    getKeys: function (keys)
    {
        var out = [];
        var input = this.world.scene.sys.input;
        var keyboard = (input) ? input.keyboard : null;

        if (keys === null || keys === undefined || keys === false || !keyboard)
        {
            return out;
        }

        if (!Array.isArray(keys))
        {
            keys = [ keys ];
        }

        for (var i = 0; i < keys.length; i++)
        {
            var key = keyboard.addKey(keys[i]);

            if (key)
            {
                out.push(key);
            }
        }

        return out;
    },

    /**
     * Sets the keys of an action, in place of those it has.
     *
     * @method Phaser.GameObjects.FreeControl3D#setKeys
     * @since 4.3.0
     *
     * @param {string} action - The action: `forward`, `backward`, `left`, `right`, `up`, `down`, `turnLeft`, `turnRight` or `fast`.
     * @param {(string|number|Phaser.Input.Keyboard.Key|Array.<(string|number|Phaser.Input.Keyboard.Key)>)} [keys] - The name of a key, a key code, a Key object, or an array of those. If not given, the action has no keys.
     *
     * @return {this} This control.
     */
    setKeys: function (action, keys)
    {
        if (this.keys.hasOwnProperty(action))
        {
            this.keys[action] = this.getKeys(keys);
        }

        return this;
    },

    /**
     * Is any key of an action held down?
     *
     * @method Phaser.GameObjects.FreeControl3D#isDown
     * @since 4.3.0
     *
     * @param {string} action - The action: `forward`, `backward`, `left`, `right`, `up`, `down`, `turnLeft`, `turnRight` or `fast`.
     *
     * @return {boolean} `true` if a key of the action is down.
     */
    isDown: function (action)
    {
        var keys = this.keys[action];

        if (keys)
        {
            for (var i = 0; i < keys.length; i++)
            {
                if (keys[i].isDown)
                {
                    return true;
                }
            }
        }

        return false;
    },

    /**
     * Sets if this control moves the camera. While it doesn't, it ignores the keys and the pointer too.
     *
     * @method Phaser.GameObjects.FreeControl3D#setActive
     * @since 4.3.0
     *
     * @param {boolean} value - Should this control move the camera?
     *
     * @return {this} This control.
     */
    setActive: function (value)
    {
        this.active = value;

        if (!value)
        {
            this._pointer = null;
            this.isDragging = false;
        }

        return this;
    },

    /**
     * Turns the camera, by an amount in pixels, as the pointer does.
     *
     * @method Phaser.GameObjects.FreeControl3D#look
     * @since 4.3.0
     *
     * @param {number} x - How far to turn it to the right, in pixels.
     * @param {number} y - How far to turn it down, in pixels.
     *
     * @return {this} This control.
     */
    look: function (x, y)
    {
        var camera = this.camera;

        if (this.invertY)
        {
            y = -y;
        }

        camera.rotationY -= x * this.lookSpeed;
        camera.rotationX = Clamp(camera.rotationX - y * this.lookSpeed, -this.maxPitch, this.maxPitch);

        return this;
    },

    /**
     * A pointer went down. If it is over the world, and nothing interactive
     * is above it, it locks the pointer, or starts a drag.
     *
     * @method Phaser.GameObjects.FreeControl3D#onPointerDown
     * @private
     * @since 4.3.0
     *
     * @param {Phaser.Input.Pointer} pointer - The Pointer.
     * @param {Phaser.GameObjects.GameObject[]} currentlyOver - The interactive Game Objects the pointer is over.
     */
    onPointerDown: function (pointer, currentlyOver)
    {
        var world = this.world;

        if (!this.active || !world.active || !world.visible || this._pointer)
        {
            return;
        }

        var mouse = world.scene.sys.input.mouse;
        var locked = (mouse && mouse.locked);

        //  A locked pointer stays where it was, so it is over the world still.
        if (!locked && ((currentlyOver && currentlyOver.length > 0 && currentlyOver[0] !== world) || !world.isPointerOver(pointer)))
        {
            return;
        }

        if (this.pointerLock && mouse && !pointer.wasTouch)
        {
            if (!locked)
            {
                mouse.requestPointerLock();
            }

            return;
        }

        this._pointer = pointer;
        this._lastX = pointer.x;
        this._lastY = pointer.y;

        this.isDragging = true;
    },

    /**
     * A pointer moved. If the pointer is locked, or this pointer is dragging, it turns the camera.
     *
     * @method Phaser.GameObjects.FreeControl3D#onPointerMove
     * @private
     * @since 4.3.0
     *
     * @param {Phaser.Input.Pointer} pointer - The Pointer.
     */
    onPointerMove: function (pointer)
    {
        if (!this.active)
        {
            return;
        }

        var mouse = this.world.scene.sys.input.mouse;

        if (this.pointerLock && mouse && mouse.locked)
        {
            this.look(pointer.movementX, pointer.movementY);
        }
        else if (pointer === this._pointer)
        {
            this.look(pointer.x - this._lastX, pointer.y - this._lastY);

            this._lastX = pointer.x;
            this._lastY = pointer.y;
        }
    },

    /**
     * A pointer went up, which ends its drag.
     *
     * @method Phaser.GameObjects.FreeControl3D#onPointerUp
     * @private
     * @since 4.3.0
     *
     * @param {Phaser.Input.Pointer} pointer - The Pointer.
     */
    onPointerUp: function (pointer)
    {
        if (pointer === this._pointer)
        {
            this._pointer = null;
            this.isDragging = false;
        }
    },

    /**
     * Moves and turns the camera, by the keys which are held down.
     *
     * The world calls this each frame.
     *
     * @method Phaser.GameObjects.FreeControl3D#update
     * @since 4.3.0
     *
     * @param {number} delta - The delta time, in ms, elapsed since the last frame.
     */
    update: function (delta)
    {
        if (!this.active)
        {
            return;
        }

        var camera = this.camera;
        var seconds = delta / 1000;

        var turn = ((this.isDown('turnLeft')) ? 1 : 0) - ((this.isDown('turnRight')) ? 1 : 0);

        if (turn !== 0)
        {
            camera.rotationY += turn * this.turnSpeed * seconds;
        }

        var forward = ((this.isDown('forward')) ? 1 : 0) - ((this.isDown('backward')) ? 1 : 0);
        var right = ((this.isDown('right')) ? 1 : 0) - ((this.isDown('left')) ? 1 : 0);
        var up = ((this.isDown('up')) ? 1 : 0) - ((this.isDown('down')) ? 1 : 0);

        if (forward === 0 && right === 0 && up === 0)
        {
            return;
        }

        var distance = this.speed * seconds;

        if (this.isDown('fast'))
        {
            distance *= this.fastScale;
        }

        //  Moving forward and sideways together is no faster than either.
        if (forward !== 0 && right !== 0)
        {
            distance *= Math.SQRT1_2;
        }

        camera.moveForward(forward * distance, this.fly);
        camera.moveRight(right * distance);
        camera.moveUp(up * distance);
    },

    /**
     * Destroys this control, and removes it from its world. The camera stays
     * where it is, and the keys stay with the Keyboard Plugin.
     *
     * @method Phaser.GameObjects.FreeControl3D#destroy
     * @since 4.3.0
     */
    destroy: function ()
    {
        var world = this.world;

        if (!world)
        {
            return;
        }

        var input = world.scene.sys.input;

        if (input)
        {
            input.off(InputEvents.POINTER_DOWN, this.onPointerDown, this);
            input.off(InputEvents.POINTER_MOVE, this.onPointerMove, this);
            input.off(InputEvents.POINTER_UP, this.onPointerUp, this);
            input.off(InputEvents.POINTER_UP_OUTSIDE, this.onPointerUp, this);
        }

        var index = world.controls.indexOf(this);

        if (index !== -1)
        {
            world.controls.splice(index, 1);
        }

        this._pointer = null;
        this.isDragging = false;

        this.world = null;
        this.camera = null;
        this.keys = null;
    }

});

module.exports = FreeControl3D;

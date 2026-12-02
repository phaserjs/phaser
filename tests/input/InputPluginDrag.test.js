var EventEmitter3 = require('eventemitter3');
var InputPlugin = require('../../src/input/InputPlugin');
var Events = require('../../src/input/events');

describe('InputPlugin drag positions', function ()
{
    var plugin;

    function createMockScene ()
    {
        var manager = {
            mouse: null,
            pointers: [],
            enabled: true,
            globalTopOnly: true,
            events: new EventEmitter3(),
            setCursor: vi.fn(),
            resetCursor: vi.fn(),
            setDefaultCursor: vi.fn(),
            addPointer: vi.fn().mockReturnValue([]),
            canvas: { style: { cursor: '' } },
            defaultCursor: ''
        };

        return {
            sys: {
                settings: { transitionAllowInput: true, input: {} },
                events: new EventEmitter3(),
                game: { input: manager, config: {}, loop: { now: 0 } },
                canInput: vi.fn().mockReturnValue(true),
                displayList: { getIndex: vi.fn().mockReturnValue(0) },
                depthSort: vi.fn()
            }
        };
    }

    //  A Game Object at x, y, which a Pointer started dragging at startX, startY in the world.
    function makeDragged (x, y, startX, startY, container)
    {
        var gameObject = new EventEmitter3();

        gameObject.x = x;
        gameObject.y = y;
        gameObject.displayOriginX = 50;
        gameObject.displayOriginY = 50;
        gameObject.parentContainer = container || null;
        gameObject.getParentRotation = function () { return container ? container.rotation : 0; };

        gameObject.input = {
            enabled: true,
            dragState: 2,
            dragStartX: x,
            dragStartY: y,
            dragStartXGlobal: startX,
            dragStartYGlobal: startY,
            dragX: startX - x,
            dragY: startY - y,
            dragStartCamera: {},
            localX: 7,
            localY: 9,
            target: null
        };

        return gameObject;
    }

    function makePointer (worldX, worldY)
    {
        return {
            id: 0,
            worldX: worldX,
            worldY: worldY,
            positionToCamera: function () { return { x: this.worldX, y: this.worldY }; }
        };
    }

    function drag (gameObject, pointer)
    {
        plugin._drag[0] = [ gameObject ];
        plugin._dragState[0] = 4;

        var moved = null;

        gameObject.once(Events.GAMEOBJECT_DRAG, function (p, x, y) { moved = [ x, y ]; });

        plugin.processDragMoveEvent(pointer);

        return moved;
    }

    function release (gameObject, pointer)
    {
        plugin._drag[0] = [ gameObject ];
        plugin._dragState[0] = 5;

        var ended = null;

        gameObject.once(Events.GAMEOBJECT_DRAG_END, function (p, x, y, dropped) { ended = [ x, y, dropped ]; });

        plugin.processDragUpEvent(pointer);

        return ended;
    }

    beforeEach(function ()
    {
        plugin = new InputPlugin(createMockScene());
    });

    describe('getDragPosition', function ()
    {
        it('should keep the Pointer over the point of the Game Object it started dragging', function ()
        {
            var gameObject = makeDragged(100, 200, 110, 230);
            var position = plugin.getDragPosition(makePointer(300, 400), gameObject);

            expect(position.x).toBe(290);
            expect(position.y).toBe(370);
        });

        it('should give a position in the space of a parent Container', function ()
        {
            var container = { rotation: Math.PI / 2, scaleX: 2, scaleY: 2 };
            var gameObject = makeDragged(10, 20, 500, 300, container);

            //  The Pointer moves 40 to the right in the world, which is 20 down
            //  in a Container which is turned by 90 degrees and scaled by 2.
            var position = plugin.getDragPosition(makePointer(540, 300), gameObject);

            expect(position.x).toBeCloseTo(10, 6);
            expect(position.y).toBeCloseTo(0, 6);
        });

        it('should reuse the object it returns', function ()
        {
            var gameObject = makeDragged(100, 200, 110, 230);

            expect(plugin.getDragPosition(makePointer(1, 2), gameObject)).toBe(plugin.getDragPosition(makePointer(3, 4), gameObject));
        });
    });

    describe('the dragend event', function ()
    {
        it('should give the same position as the drag event', function ()
        {
            var gameObject = makeDragged(100, 200, 110, 230);
            var pointer = makePointer(300, 400);

            var moved = drag(gameObject, pointer);
            var ended = release(gameObject, pointer);

            expect(moved).toEqual([ 290, 370 ]);
            expect(ended).toEqual([ 290, 370, false ]);
        });

        it('should give the same position as the drag event in a Container', function ()
        {
            var container = { rotation: 0.4, scaleX: 1.5, scaleY: 0.5 };
            var gameObject = makeDragged(10, 20, 500, 300, container);
            var pointer = makePointer(560, 260);

            var moved = drag(gameObject, pointer);
            var ended = release(gameObject, pointer);

            expect(ended[0]).toBeCloseTo(moved[0], 10);
            expect(ended[1]).toBeCloseTo(moved[1], 10);
        });

        it('should give the position the Pointer was released at, if it moved after the last drag event', function ()
        {
            var gameObject = makeDragged(100, 200, 110, 230);

            drag(gameObject, makePointer(300, 400));

            var ended = release(gameObject, makePointer(320, 410));

            expect(ended).toEqual([ 310, 380, false ]);
        });

        it('should not give the position of the Pointer within the Game Object', function ()
        {
            var gameObject = makeDragged(100, 200, 110, 230);
            var ended = release(gameObject, makePointer(300, 400));

            expect(ended).not.toEqual([ 7 - 50, 9 - 50, false ]);
        });

        it('should leave the position in the dragX and dragY of the Interactive Object', function ()
        {
            var gameObject = makeDragged(100, 200, 110, 230);

            release(gameObject, makePointer(300, 400));

            expect(gameObject.input.dragX).toBe(290);
            expect(gameObject.input.dragY).toBe(370);
            expect(gameObject.input.dragState).toBe(0);
            expect(gameObject.input.dragStartCamera).toBe(null);
        });

        it('should still say if the Game Object was dropped on a target', function ()
        {
            var gameObject = makeDragged(100, 200, 110, 230);
            var target = {};
            var dropped = null;

            gameObject.input.target = target;
            gameObject.once(Events.GAMEOBJECT_DROP, function (p, t) { dropped = t; });

            var ended = release(gameObject, makePointer(300, 400));

            expect(dropped).toBe(target);
            expect(ended).toEqual([ 290, 370, true ]);
        });

        it('should still emit the dragend event of the Input Plugin without a position', function ()
        {
            var gameObject = makeDragged(100, 200, 110, 230);
            var args = null;

            plugin.once(Events.DRAG_END, function () { args = Array.prototype.slice.call(arguments); });

            var pointer = makePointer(300, 400);

            release(gameObject, pointer);

            expect(args).toEqual([ pointer, gameObject, false ]);
        });
    });
});

var ScaleManager = require('../../src/scale/ScaleManager');

describe('ScaleManager', function ()
{
    var pageXOffsetDescriptor;
    var pageYOffsetDescriptor;
    var clientLeftDescriptor;
    var clientTopDescriptor;

    var setPageOffset = function (x, y)
    {
        Object.defineProperty(window, 'pageXOffset', { value: x, configurable: true });
        Object.defineProperty(window, 'pageYOffset', { value: y, configurable: true });
    };

    var setDocumentClientOffset = function (x, y)
    {
        Object.defineProperty(document.documentElement, 'clientLeft', { value: x, configurable: true });
        Object.defineProperty(document.documentElement, 'clientTop', { value: y, configurable: true });
    };

    var createScale = function (options)
    {
        var refreshCount = 0;
        var parentRect = options.parentRect || { width: 800, height: 600 };
        var canvasRect = options.canvasRect;

        var scale = {
            parent: {
                getBoundingClientRect: function ()
                {
                    return parentRect;
                }
            },
            parentSize: {
                width: 800,
                height: 600,
                setSize: function (width, height)
                {
                    this.width = width;
                    this.height = height;
                }
            },
            parentIsWindow: false,
            canvas: {
                getBoundingClientRect: function ()
                {
                    return canvasRect;
                }
            },
            canvasBounds: options.canvasBounds,
            dirty: false,
            _lastCheck: 0,
            resizeInterval: 500,
            getParentBounds: function ()
            {
                return ScaleManager.prototype.getParentBounds.call(this);
            },
            getInverseCSSTransform: function ()
            {
                return ScaleManager.prototype.getInverseCSSTransform.call(this);
            },
            refresh: function ()
            {
                refreshCount++;

                ScaleManager.prototype.updateBounds.call(this);
            }
        };

        scale.getRefreshCount = function ()
        {
            return refreshCount;
        };

        return scale;
    };

    beforeEach(function ()
    {
        pageXOffsetDescriptor = Object.getOwnPropertyDescriptor(window, 'pageXOffset');
        pageYOffsetDescriptor = Object.getOwnPropertyDescriptor(window, 'pageYOffset');
        clientLeftDescriptor = Object.getOwnPropertyDescriptor(document.documentElement, 'clientLeft');
        clientTopDescriptor = Object.getOwnPropertyDescriptor(document.documentElement, 'clientTop');

        setDocumentClientOffset(0, 0);
    });

    afterEach(function ()
    {
        if (pageXOffsetDescriptor)
        {
            Object.defineProperty(window, 'pageXOffset', pageXOffsetDescriptor);
        }
        else
        {
            delete window.pageXOffset;
        }

        if (pageYOffsetDescriptor)
        {
            Object.defineProperty(window, 'pageYOffset', pageYOffsetDescriptor);
        }
        else
        {
            delete window.pageYOffset;
        }

        if (clientLeftDescriptor)
        {
            Object.defineProperty(document.documentElement, 'clientLeft', clientLeftDescriptor);
        }
        else
        {
            delete document.documentElement.clientLeft;
        }

        if (clientTopDescriptor)
        {
            Object.defineProperty(document.documentElement, 'clientTop', clientTopDescriptor);
        }
        else
        {
            delete document.documentElement.clientTop;
        }
    });

    it('does not refresh repeatedly after horizontal scrolling', function ()
    {
        setPageOffset(0, 0);

        var canvasRect = { x: 40, y: 120, left: 40, top: 120, width: 640, height: 360 };
        var scale = createScale({
            canvasRect: canvasRect,
            canvasBounds: { x: 40, y: 120, width: 640, height: 360 }
        });

        ScaleManager.prototype.step.call(scale, 501, 501);

        setPageOffset(25, 0);
        canvasRect.x = 15;
        canvasRect.left = 15;

        ScaleManager.prototype.step.call(scale, 1002, 501);
        ScaleManager.prototype.step.call(scale, 1503, 501);

        expect(scale.getRefreshCount()).toBe(0);
    });

    it('does not refresh repeatedly after vertical scrolling', function ()
    {
        setPageOffset(0, 0);

        var canvasRect = { x: 40, y: 120, left: 40, top: 120, width: 640, height: 360 };
        var scale = createScale({
            canvasRect: canvasRect,
            canvasBounds: { x: 40, y: 120, width: 640, height: 360 }
        });

        ScaleManager.prototype.step.call(scale, 501, 501);

        setPageOffset(0, 100);
        canvasRect.y = 20;
        canvasRect.top = 20;

        ScaleManager.prototype.step.call(scale, 1002, 501);
        ScaleManager.prototype.step.call(scale, 1503, 501);

        expect(scale.getRefreshCount()).toBe(0);
    });

    it('accounts for document client borders', function ()
    {
        setPageOffset(25, 100);
        setDocumentClientOffset(2, 3);

        var scale = createScale({
            canvasRect: { x: 17, y: 23, left: 17, top: 23, width: 640, height: 360 },
            canvasBounds: { x: 40, y: 120, width: 640, height: 360 }
        });

        expect(scale.getParentBounds()).toBe(false);
    });

    it('reports a parent resize', function ()
    {
        setPageOffset(25, 100);

        var scale = createScale({
            parentRect: { width: 801, height: 600 },
            canvasRect: { x: 15, y: 20, left: 15, top: 20, width: 640, height: 360 },
            canvasBounds: { x: 40, y: 120, width: 640, height: 360 }
        });

        expect(scale.getParentBounds()).toBe(true);
        expect(scale.parentSize.width).toBe(801);
        expect(scale.parentSize.height).toBe(600);
    });

    it('reports horizontal canvas movement in page space', function ()
    {
        setPageOffset(25, 100);

        var scale = createScale({
            canvasRect: { x: 16, y: 20, left: 16, top: 20, width: 640, height: 360 },
            canvasBounds: { x: 40, y: 120, width: 640, height: 360 }
        });

        expect(scale.getParentBounds()).toBe(true);
    });

    it('reports vertical canvas movement in page space', function ()
    {
        setPageOffset(25, 100);

        var scale = createScale({
            canvasRect: { x: 15, y: 21, left: 15, top: 21, width: 640, height: 360 },
            canvasBounds: { x: 40, y: 120, width: 640, height: 360 }
        });

        expect(scale.getParentBounds()).toBe(true);
    });

    it('refreshes once when a fixed canvas changes page position', function ()
    {
        setPageOffset(0, 0);

        var scale = createScale({
            canvasRect: { x: 15, y: 20, left: 15, top: 20, width: 640, height: 360 },
            canvasBounds: { x: 15, y: 20, width: 640, height: 360 }
        });

        ScaleManager.prototype.step.call(scale, 501, 501);

        setPageOffset(25, 100);

        ScaleManager.prototype.step.call(scale, 1002, 501);
        ScaleManager.prototype.step.call(scale, 1503, 501);

        expect(scale.getRefreshCount()).toBe(1);
        expect(scale.canvasBounds.x).toBe(40);
        expect(scale.canvasBounds.y).toBe(120);
    });

    describe('transformXY', function ()
    {
        var output;

        beforeEach(function ()
        {
            output = { x: 0, y: 0 };
        });

        it('should match the transformX/transformY math when no CSS transform is present', function ()
        {
            var manager = {
                _cssTransformInverse: null,
                canvasBounds: { left: 10, top: 20 },
                displayScale: { x: 2, y: 0.5 }
            };

            ScaleManager.prototype.transformXY.call(manager, 110, 120, output);

            expect(output.x).toBe(ScaleManager.prototype.transformX.call(manager, 110));
            expect(output.y).toBe(ScaleManager.prototype.transformY.call(manager, 120));
            expect(output.x).toBe(200);
            expect(output.y).toBe(50);
        });

        it('should invert a 90 degree CSS rotation', function ()
        {
            //  An 800x600 canvas rotated 90deg has a 600x800 AABB.
            //  The cached inverse is a -90deg rotation: [ 0  1 ]
            //                                           [ -1 0 ]
            var manager = {
                _cssTransformInverse: { a: 0, b: -1, c: 1, d: 0 },
                canvasBounds: { x: 0, y: 0, width: 600, height: 800 },
                canvas: { clientWidth: 800, clientHeight: 600 },
                baseSize: { width: 800, height: 600 }
            };

            //  Canvas-local (0, 0) lands at page (600, 0) after rotation
            ScaleManager.prototype.transformXY.call(manager, 600, 0, output);
            expect(output.x).toBeCloseTo(0);
            expect(output.y).toBeCloseTo(0);

            //  Canvas-local (800, 600) lands at page (0, 800)
            ScaleManager.prototype.transformXY.call(manager, 0, 800, output);
            expect(output.x).toBeCloseTo(800);
            expect(output.y).toBeCloseTo(600);

            //  The center is rotation-invariant
            ScaleManager.prototype.transformXY.call(manager, 300, 400, output);
            expect(output.x).toBeCloseTo(400);
            expect(output.y).toBeCloseTo(300);
        });

        it('should invert a CSS scale and map to game coordinates', function ()
        {
            //  A 400x300 canvas scaled 2x via CSS has an 800x600 AABB at (100, 50).
            //  The game resolution (baseSize) is 800x600.
            var manager = {
                _cssTransformInverse: { a: 0.5, b: 0, c: 0, d: 0.5 },
                canvasBounds: { x: 100, y: 50, width: 800, height: 600 },
                canvas: { clientWidth: 400, clientHeight: 300 },
                baseSize: { width: 800, height: 600 }
            };

            ScaleManager.prototype.transformXY.call(manager, 100, 50, output);
            expect(output.x).toBeCloseTo(0);
            expect(output.y).toBeCloseTo(0);

            ScaleManager.prototype.transformXY.call(manager, 500, 350, output);
            expect(output.x).toBeCloseTo(400);
            expect(output.y).toBeCloseTo(300);

            ScaleManager.prototype.transformXY.call(manager, 900, 650, output);
            expect(output.x).toBeCloseTo(800);
            expect(output.y).toBeCloseTo(600);
        });

        it('should return the output object', function ()
        {
            var manager = {
                _cssTransformInverse: null,
                canvasBounds: { left: 0, top: 0 },
                displayScale: { x: 1, y: 1 }
            };

            var result = ScaleManager.prototype.transformXY.call(manager, 5, 5, output);

            expect(result).toBe(output);
        });
    });

    describe('getInverseCSSTransform', function ()
    {
        it('should return null when DOMMatrix is unavailable or no transforms exist', function ()
        {
            //  jsdom does not implement DOMMatrix, and even if it did, this
            //  detached canvas has no CSS transforms anywhere in its chain.
            var manager = { canvas: document.createElement('canvas') };

            expect(ScaleManager.prototype.getInverseCSSTransform.call(manager)).toBeNull();
        });
    });

    describe('lockOrientation', function ()
    {
        var screenDescriptors;

        var setScreen = function (props)
        {
            [ 'orientation', 'lockOrientation', 'mozLockOrientation', 'msLockOrientation' ].forEach(function (key)
            {
                Object.defineProperty(window.screen, key, { value: props[key], configurable: true, writable: true });
            });
        };

        var createEmitter = function ()
        {
            var emitted = [];

            return {
                emitted: emitted,
                emit: function ()
                {
                    emitted.push(Array.prototype.slice.call(arguments));
                }
            };
        };

        beforeEach(function ()
        {
            screenDescriptors = {};

            [ 'orientation', 'lockOrientation', 'mozLockOrientation', 'msLockOrientation' ].forEach(function (key)
            {
                screenDescriptors[key] = Object.getOwnPropertyDescriptor(window.screen, key);
            });
        });

        afterEach(function ()
        {
            Object.keys(screenDescriptors).forEach(function (key)
            {
                if (screenDescriptors[key])
                {
                    Object.defineProperty(window.screen, key, screenDescriptors[key]);
                }
                else
                {
                    delete window.screen[key];
                }
            });
        });

        it('should ask the Screen Orientation API to lock, and emit ORIENTATION_LOCK when it has', async function ()
        {
            var asked = null;

            setScreen({
                orientation: { lock: function (orientation) { asked = orientation; return Promise.resolve(); } }
            });

            var scale = createEmitter();
            var result = ScaleManager.prototype.lockOrientation.call(scale, 'landscape');

            expect(result).toBe(true);
            expect(asked).toBe('landscape');
            expect(scale.emitted.length).toBe(0);

            await Promise.resolve();
            await Promise.resolve();

            expect(scale.emitted).toEqual([ [ 'orientationlock', 'landscape' ] ]);
        });

        it('should emit ORIENTATION_LOCK_FAILED with the error when the browser rejects the lock', async function ()
        {
            var error = new Error('Not fullscreen');
            error.name = 'SecurityError';

            setScreen({
                orientation: { lock: function () { return Promise.reject(error); } }
            });

            var scale = createEmitter();
            var result = ScaleManager.prototype.lockOrientation.call(scale, 'portrait');

            expect(result).toBe(true);

            await Promise.resolve();
            await Promise.resolve();

            expect(scale.emitted).toEqual([ [ 'orientationlockfailed', 'portrait', error ] ]);
        });

        it('should not emit ORIENTATION_LOCK_FAILED if an ORIENTATION_LOCK listener throws', async function ()
        {
            setScreen({
                orientation: { lock: function () { return Promise.resolve(); } }
            });

            var emitted = [];
            var scale = {
                emit: function (event)
                {
                    emitted.push(event);

                    if (event === 'orientationlock')
                    {
                        throw new Error('listener');
                    }
                }
            };

            var unhandled = function () {};
            process.on('unhandledRejection', unhandled);

            ScaleManager.prototype.lockOrientation.call(scale, 'landscape');

            await new Promise(function (resolve) { setTimeout(resolve, 0); });

            process.off('unhandledRejection', unhandled);

            expect(emitted).toEqual([ 'orientationlock' ]);
        });

        it('should use the old screen.lockOrientation API when there is no Screen Orientation API, and emit ORIENTATION_LOCK at once', function ()
        {
            setScreen({
                lockOrientation: function () { return true; }
            });

            var scale = createEmitter();
            var result = ScaleManager.prototype.lockOrientation.call(scale, 'landscape');

            expect(result).toBe(true);
            expect(scale.emitted).toEqual([ [ 'orientationlock', 'landscape' ] ]);
        });

        it('should return false, and emit ORIENTATION_LOCK_FAILED with a null error, when the old API fails', function ()
        {
            setScreen({
                mozLockOrientation: function () { return false; }
            });

            var scale = createEmitter();
            var result = ScaleManager.prototype.lockOrientation.call(scale, 'landscape');

            expect(result).toBe(false);
            expect(scale.emitted).toEqual([ [ 'orientationlockfailed', 'landscape', null ] ]);
        });

        it('should return false, and emit ORIENTATION_LOCK_FAILED with a null error, when the browser has no way to lock', function ()
        {
            setScreen({
                orientation: { type: 'landscape-primary' }
            });

            var scale = createEmitter();
            var result = ScaleManager.prototype.lockOrientation.call(scale, 'landscape');

            expect(result).toBe(false);
            expect(scale.emitted).toEqual([ [ 'orientationlockfailed', 'landscape', null ] ]);
        });
    });
});

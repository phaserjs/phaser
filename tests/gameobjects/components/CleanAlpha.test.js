var CleanAlpha = require('../../../src/gameobjects/components/CleanAlpha');

describe('CleanAlpha', function ()
{
    var filtersStep = function () {};
    var mainStep = function () {};

    //  An object with the component mixed in, and the parts of the
    //  AlphaSingle, Filters and RenderSteps components which it uses.
    function makeObject (overrides)
    {
        var obj = {
            alpha: 1,
            scene: { renderer: { gl: {} } },
            filterCamera: null,
            renderFilters: true,
            filtersForceComposite: false,
            filtersFocusContext: false,
            filtersAutoFocus: true,
            renderWebGLFilters: filtersStep,
            renderWebGL: mainStep,
            _renderSteps: [ mainStep ],
            internal: [],
            external: [],
            enabled: 0,
            calls: []
        };

        Object.keys(CleanAlpha).forEach(function (key)
        {
            var value = CleanAlpha[key];

            if (value && typeof value === 'object' && typeof value.get === 'function')
            {
                Object.defineProperty(obj, key, { get: value.get, set: value.set, enumerable: true, configurable: true });
            }
            else
            {
                obj[key] = value;
            }
        });

        obj.enableFilters = function ()
        {
            this.enabled++;

            if (this.filterCamera)
            {
                return this;
            }

            this.filterCamera = {
                alpha: 1,
                filters: {
                    internal: { getActive: function () { return obj.internal; } },
                    external: { getActive: function () { return obj.external; } }
                }
            };

            this._renderSteps.splice(this._renderSteps.indexOf(this.renderWebGL), 0, this.renderWebGLFilters);

            return this;
        };

        obj.addRenderStep = function (fn, index)
        {
            this._renderSteps.splice(index, 0, fn);

            return this;
        };

        //  Keeps what the object looked like when the next step ran.
        obj.renderWebGLStep = function (renderer, gameObject, drawingContext, parentMatrix, renderStep, displayList, displayListIndex)
        {
            this.calls.push({
                args: [ renderer, gameObject, drawingContext, parentMatrix, renderStep, displayList, displayListIndex ],
                alpha: gameObject.alpha,
                cameraAlpha: (gameObject.filterCamera) ? gameObject.filterCamera.alpha : undefined,
                forceComposite: gameObject.filtersForceComposite,
                focusContext: gameObject.filtersFocusContext
            });
        };

        if (overrides)
        {
            Object.keys(overrides).forEach(function (key)
            {
                obj[key] = overrides[key];
            });
        }

        return obj;
    }

    function render (obj)
    {
        obj.renderWebGLCleanAlpha('renderer', obj, 'context', 'parent', 0, 'list', 3);
    }

    describe('cleanAlpha', function ()
    {
        it('should be false by default', function ()
        {
            expect(makeObject().cleanAlpha).toBe(false);
            expect(CleanAlpha._cleanAlpha).toBe(false);
        });

        it('should be true after it is set', function ()
        {
            var obj = makeObject();

            obj.cleanAlpha = true;

            expect(obj.cleanAlpha).toBe(true);
        });

        it('should always be a boolean', function ()
        {
            var obj = makeObject();

            obj.cleanAlpha = 1;

            expect(obj.cleanAlpha).toBe(true);

            obj.cleanAlpha = undefined;

            expect(obj.cleanAlpha).toBe(false);
        });

        it('should enable filters when it is set', function ()
        {
            var obj = makeObject();

            obj.cleanAlpha = true;

            expect(obj.enabled).toBe(1);
            expect(obj.filterCamera).not.toBe(null);
        });

        it('should not enable filters when it is set to false', function ()
        {
            var obj = makeObject();

            obj.cleanAlpha = false;

            expect(obj.enabled).toBe(0);
            expect(obj._renderSteps).toEqual([ mainStep ]);
        });

        it('should add its render step before the one which draws the filters', function ()
        {
            var obj = makeObject();

            obj.cleanAlpha = true;

            expect(obj._renderSteps).toEqual([ obj.renderWebGLCleanAlpha, filtersStep, mainStep ]);
        });

        it('should add its render step only once', function ()
        {
            var obj = makeObject();

            obj.cleanAlpha = true;
            obj.cleanAlpha = false;
            obj.cleanAlpha = true;
            obj.cleanAlpha = true;

            expect(obj._renderSteps).toEqual([ obj.renderWebGLCleanAlpha, filtersStep, mainStep ]);
        });

        it('should add its render step to an object which already has filters', function ()
        {
            var obj = makeObject();

            obj.enableFilters();
            obj.cleanAlpha = true;

            expect(obj._renderSteps).toEqual([ obj.renderWebGLCleanAlpha, filtersStep, mainStep ]);
        });

        it('should keep the setting, and do nothing else, without the WebGL Renderer', function ()
        {
            var canvas = makeObject({ scene: { renderer: {} } });
            var headless = makeObject({ scene: { renderer: null } });
            var noScene = makeObject({ scene: null });

            canvas.cleanAlpha = true;
            headless.cleanAlpha = true;
            noScene.cleanAlpha = true;

            expect(canvas.cleanAlpha).toBe(true);
            expect(headless.cleanAlpha).toBe(true);
            expect(noScene.cleanAlpha).toBe(true);
            expect(canvas.enabled + headless.enabled + noScene.enabled).toBe(0);
            expect(canvas._renderSteps).toEqual([ mainStep ]);
        });

        it('should do nothing else on an object which has no filters component', function ()
        {
            var obj = makeObject({ enableFilters: undefined });

            obj.cleanAlpha = true;

            expect(obj.cleanAlpha).toBe(true);
            expect(obj._renderSteps).toEqual([ mainStep ]);
        });
    });

    describe('setCleanAlpha', function ()
    {
        it('should set the property, and return the object', function ()
        {
            var obj = makeObject();

            expect(obj.setCleanAlpha(true)).toBe(obj);
            expect(obj.cleanAlpha).toBe(true);

            obj.setCleanAlpha(false);

            expect(obj.cleanAlpha).toBe(false);
        });

        it('should turn it on when it is given no value', function ()
        {
            var obj = makeObject();

            obj.setCleanAlpha();

            expect(obj.cleanAlpha).toBe(true);
            expect(obj._renderSteps.length).toBe(3);
        });
    });

    describe('renderWebGLCleanAlpha', function ()
    {
        it('should call the next render step with what it was given', function ()
        {
            var obj = makeObject();

            obj.cleanAlpha = true;
            obj.alpha = 0.5;

            render(obj);

            expect(obj.calls.length).toBe(1);
            expect(obj.calls[0].args).toEqual([ 'renderer', obj, 'context', 'parent', 1, 'list', 3 ]);
        });

        it('should draw the object at an alpha of 1, and give its alpha to the filter camera', function ()
        {
            var obj = makeObject();

            obj.cleanAlpha = true;
            obj.alpha = 0.25;

            render(obj);

            expect(obj.calls[0].alpha).toBe(1);
            expect(obj.calls[0].cameraAlpha).toBe(0.25);
        });

        it('should draw the object to a texture, the size of the context', function ()
        {
            var obj = makeObject();

            obj.cleanAlpha = true;
            obj.alpha = 0.5;

            render(obj);

            expect(obj.calls[0].forceComposite).toBe(true);
            expect(obj.calls[0].focusContext).toBe(true);
        });

        it('should put everything back afterwards', function ()
        {
            var obj = makeObject();

            obj.cleanAlpha = true;
            obj.alpha = 0.25;

            render(obj);

            expect(obj.alpha).toBe(0.25);
            expect(obj.filterCamera.alpha).toBe(1);
            expect(obj.filtersForceComposite).toBe(false);
            expect(obj.filtersFocusContext).toBe(false);
        });

        it('should keep the settings the object had', function ()
        {
            var obj = makeObject({ filtersForceComposite: true, filtersFocusContext: true });

            obj.cleanAlpha = true;
            obj.alpha = 0.25;

            render(obj);

            expect(obj.filtersForceComposite).toBe(true);
            expect(obj.filtersFocusContext).toBe(true);
        });

        it('should multiply the alpha the filter camera already has', function ()
        {
            var obj = makeObject();

            obj.cleanAlpha = true;
            obj.alpha = 0.5;
            obj.filterCamera.alpha = 0.5;

            render(obj);

            expect(obj.calls[0].cameraAlpha).toBe(0.25);
            expect(obj.filterCamera.alpha).toBe(0.5);
        });

        it('should draw as normal when the alpha is 1', function ()
        {
            var obj = makeObject();

            obj.cleanAlpha = true;

            render(obj);

            expect(obj.calls.length).toBe(1);
            expect(obj.calls[0].args[4]).toBe(1);
            expect(obj.calls[0].alpha).toBe(1);
            expect(obj.calls[0].cameraAlpha).toBe(1);
            expect(obj.calls[0].forceComposite).toBe(false);
            expect(obj.calls[0].focusContext).toBe(false);
        });

        it('should draw as normal when clean alpha has been turned off', function ()
        {
            var obj = makeObject();

            obj.cleanAlpha = true;
            obj.cleanAlpha = false;
            obj.alpha = 0.5;

            render(obj);

            expect(obj.calls.length).toBe(1);
            expect(obj.calls[0].alpha).toBe(0.5);
            expect(obj.calls[0].cameraAlpha).toBe(1);
            expect(obj.calls[0].forceComposite).toBe(false);
        });

        it('should draw as normal when filters are not being rendered', function ()
        {
            var obj = makeObject();

            obj.cleanAlpha = true;
            obj.alpha = 0.5;
            obj.renderFilters = false;

            render(obj);

            expect(obj.calls[0].alpha).toBe(0.5);
            expect(obj.calls[0].cameraAlpha).toBe(1);
            expect(obj.calls[0].forceComposite).toBe(false);
        });

        it('should draw as normal when there is no filter camera', function ()
        {
            var obj = makeObject();

            obj._cleanAlpha = true;
            obj.alpha = 0.5;

            render(obj);

            expect(obj.calls.length).toBe(1);
            expect(obj.calls[0].alpha).toBe(0.5);
        });

        it('should leave the focus alone when the object has a filter of its own', function ()
        {
            var internal = makeObject();
            var external = makeObject();

            internal.cleanAlpha = true;
            internal.alpha = 0.5;
            internal.internal = [ {} ];

            external.cleanAlpha = true;
            external.alpha = 0.5;
            external.external = [ {} ];

            render(internal);
            render(external);

            expect(internal.calls[0].focusContext).toBe(false);
            expect(external.calls[0].focusContext).toBe(false);

            // The filters are still drawn at an alpha of 1, and then faded.
            expect(internal.calls[0].alpha).toBe(1);
            expect(internal.calls[0].cameraAlpha).toBe(0.5);
        });

        it('should leave the focus alone when the filters are focused by hand', function ()
        {
            var obj = makeObject({ filtersAutoFocus: false });

            obj.cleanAlpha = true;
            obj.alpha = 0.5;

            render(obj);

            expect(obj.calls[0].focusContext).toBe(false);
            expect(obj.calls[0].forceComposite).toBe(true);
        });
    });
});

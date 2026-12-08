describe('CustomContextCreator', function ()
{
    var GameObjectCreator;
    var CustomContext;
    var mockScene;
    var mockThis;

    var customContextPath;
    var customContextCreatorPath;

    beforeAll(function ()
    {
        customContextPath = require.resolve('../../../src/gameobjects/customcontext/CustomContext');
        customContextCreatorPath = require.resolve('../../../src/gameobjects/customcontext/CustomContextCreator');
    });

    beforeEach(function ()
    {
        //  A CustomContext is a Container, which can't be built without a renderer,
        //  so a stand-in records the arguments the creator passes to it.
        CustomContext = vi.fn(function (scene, x, y, children, customContextCallback)
        {
            this.scene = scene;
            this.x = x;
            this.y = y;
            this.children = children;
            this.customContextCallback = customContextCallback;
        });

        require.cache[customContextPath] = {
            id: customContextPath,
            filename: customContextPath,
            loaded: true,
            exports: CustomContext,
            parent: null,
            children: []
        };

        delete require.cache[customContextCreatorPath];

        GameObjectCreator = require('../../../src/gameobjects/GameObjectCreator');

        //  register() guards against re-registration, so remove the method first
        delete GameObjectCreator.prototype.customContext;

        require('../../../src/gameobjects/customcontext/CustomContextCreator');

        mockScene = {
            sys: {
                displayList: { add: vi.fn() },
                updateList: { add: vi.fn() }
            }
        };

        mockThis = {
            scene: mockScene
        };
    });

    afterEach(function ()
    {
        delete require.cache[customContextPath];
        delete require.cache[customContextCreatorPath];
    });

    it('should register customContext on the GameObjectCreator prototype', function ()
    {
        expect(typeof GameObjectCreator.prototype.customContext).toBe('function');
    });

    it('should pass the whole children array to the CustomContext', function ()
    {
        var childA = { name: 'a' };
        var childB = { name: 'b' };
        var childC = { name: 'c' };
        var children = [ childA, childB, childC ];

        var result = GameObjectCreator.prototype.customContext.call(mockThis, { children: children, add: false });

        expect(result.children).toBe(children);
    });

    it('should pass the callback to the CustomContext without calling it', function ()
    {
        var callback = vi.fn();

        var result = GameObjectCreator.prototype.customContext.call(mockThis, { customContextCallback: callback, add: false });

        expect(result.customContextCallback).toBe(callback);
        expect(callback).not.toHaveBeenCalled();
    });

    it('should default children to null and the callback to undefined', function ()
    {
        var result = GameObjectCreator.prototype.customContext.call(mockThis, { add: false });

        expect(result.children).toBeNull();
        expect(result.customContextCallback).toBeUndefined();
    });

    it('should add the CustomContext to the display list by default', function ()
    {
        var result = GameObjectCreator.prototype.customContext.call(mockThis, {});

        expect(mockScene.sys.displayList.add).toHaveBeenCalledWith(result);
    });

    it('should not add the CustomContext to the display list when addToScene is false', function ()
    {
        GameObjectCreator.prototype.customContext.call(mockThis, {}, false);

        expect(mockScene.sys.displayList.add).not.toHaveBeenCalled();
    });
});

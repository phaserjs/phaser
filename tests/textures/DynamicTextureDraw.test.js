var DynamicTexture = require('../../src/textures/DynamicTexture');
var DynamicTextureHandler = require('../../src/renderer/webgl/renderNodes/DynamicTextureHandler');

describe('DynamicTexture draw coordinates', function ()
{
    var drawn;

    //  A Game Object which records where it was when it was drawn.
    function makeGameObject (name, x, y)
    {
        return {
            name: name,
            x: x,
            y: y,
            blendMode: 0,
            willRender: function () { return true; },
            renderCanvas: function (renderer, object)
            {
                drawn.push([ object.name, object.x, object.y ]);
            },
            renderWebGLStep: function (renderer, object)
            {
                drawn.push([ object.name, object.x, object.y ]);
            }
        };
    }

    function makeGroup (children)
    {
        return {
            isParent: true,
            getChildren: function () { return children; }
        };
    }

    function makeTexture ()
    {
        var camera = { width: 800, height: 600, emit: vi.fn() };

        var drawingContext = {
            camera: camera,
            blendMode: 0,
            renderer: {
                gl: {},
                glTextureUnits: { units: [], bind: vi.fn() }
            },
            framebuffer: { renderTexture: {} },
            setScissorBox: vi.fn(),
            use: vi.fn(),
            release: vi.fn()
        };

        return {
            commandBuffer: [],
            camera: camera,
            context: {},
            renderer: { setContext: vi.fn() },
            manager: {},
            drawingContext: drawingContext,
            draw: DynamicTexture.prototype.draw
        };
    }

    function renderCanvas (texture)
    {
        DynamicTexture.prototype._renderCanvas.call(texture);
    }

    function renderWebGL (texture)
    {
        var handler = {
            onRunBegin: vi.fn(),
            onRunEnd: vi.fn(),
            _draw: DynamicTextureHandler.prototype._draw
        };

        DynamicTextureHandler.prototype.run.call(handler, texture);
    }

    beforeEach(function ()
    {
        drawn = [];
    });

    [ [ 'Canvas', renderCanvas ], [ 'WebGL', renderWebGL ] ].forEach(function (renderer)
    {
        var name = renderer[0];
        var render = renderer[1];

        describe(name, function ()
        {
            it('should draw a Game Object offset by the coordinates', function ()
            {
                var texture = makeTexture();
                var sprite = makeGameObject('sprite', 100, 50);

                texture.draw(sprite, 10, 20);

                render(texture);

                expect(drawn).toEqual([ [ 'sprite', 110, 70 ] ]);
            });

            it('should draw a Game Object at its own position without coordinates', function ()
            {
                var texture = makeTexture();
                var sprite = makeGameObject('sprite', 100, 50);

                texture.draw(sprite);

                render(texture);

                expect(drawn).toEqual([ [ 'sprite', 100, 50 ] ]);
            });

            it('should put the position of the Game Object back after drawing it', function ()
            {
                var texture = makeTexture();
                var sprite = makeGameObject('sprite', 100, 50);

                texture.draw(sprite, 10, 20);

                render(texture);

                expect(sprite.x).toBe(100);
                expect(sprite.y).toBe(50);
            });

            it('should add the coordinates to the position of each child of a Group', function ()
            {
                var texture = makeTexture();
                var group = makeGroup([ makeGameObject('a', 100, 50), makeGameObject('b', 300, 200) ]);

                texture.draw(group, 10, 20);

                render(texture);

                expect(drawn).toEqual([ [ 'a', 110, 70 ], [ 'b', 310, 220 ] ]);
            });
        });
    });
});

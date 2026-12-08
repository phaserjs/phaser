var StencilReference = require('../../../src/gameobjects/stencilreference/StencilReference');
var DisplayList = require('../../../src/gameobjects/DisplayList');

describe('Phaser.GameObjects.StencilReference', function ()
{
    var mockScene;
    var targetStencil;

    beforeEach(function ()
    {
        mockScene = {
            sys: {
                queueDepthSort: function () {}
            },
            renderer: {
                config: {
                    stencilAlphaStrategy: 'dither'
                }
            }
        };

        targetStencil = {};
    });

    describe('depth', function ()
    {
        it('should have a depth of 0 by default', function ()
        {
            var ref = new StencilReference(mockScene, targetStencil);

            expect(ref.depth).toBe(0);
        });

        it('should set the depth with setDepth and return itself', function ()
        {
            var ref = new StencilReference(mockScene, targetStencil);

            var result = ref.setDepth(5);

            expect(result).toBe(ref);
            expect(ref.depth).toBe(5);
        });

        it('should queue a depth sort on its display list when the depth changes', function ()
        {
            var ref = new StencilReference(mockScene, targetStencil);
            var queueDepthSort = vi.fn();

            ref.displayList = { queueDepthSort: queueDepthSort };

            ref.setDepth(2);

            expect(queueDepthSort).toHaveBeenCalled();
        });

        it('should sort by depth with other Game Objects on a display list', function ()
        {
            var ref = new StencilReference(mockScene, targetStencil);

            var high = { name: 'high', _depth: 5 };
            var low = { name: 'low', _depth: 0 };

            var list = [ high, ref, low ];

            list.sort(DisplayList.prototype.sortByDepth);

            expect(list[0]).toBe(ref);
            expect(list[1]).toBe(low);
            expect(list[2]).toBe(high);
        });
    });
});

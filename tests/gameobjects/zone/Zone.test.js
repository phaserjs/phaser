var Zone = require('../../../src/gameobjects/zone/Zone');

describe('Phaser.GameObjects.Zone', function ()
{
    var mockScene;
    var enabled;

    beforeEach(function ()
    {
        enabled = null;

        mockScene = {
            sys: {
                queueDepthSort: function () {},
                input: {
                    enable: function (gameObject, hitArea, hitAreaCallback, dropZone)
                    {
                        enabled = { gameObject: gameObject, hitArea: hitArea, hitAreaCallback: hitAreaCallback, dropZone: dropZone };
                        gameObject.input = { hitArea: hitArea, dropZone: dropZone };
                    }
                }
            }
        };
    });

    describe('setCircleDropZone', function ()
    {
        it('should center the circle on the origin of a Zone with a size', function ()
        {
            var zone = new Zone(mockScene, 400, 300, 200, 100);

            var result = zone.setCircleDropZone(50);

            expect(result).toBe(zone);
            expect(enabled.dropZone).toBe(true);
            expect(enabled.hitArea.x).toBe(100);
            expect(enabled.hitArea.y).toBe(50);
            expect(enabled.hitArea.radius).toBe(50);
        });

        it('should contain the local point of the Zone x and y, and not its top-left corner', function ()
        {
            var zone = new Zone(mockScene, 400, 300, 200, 100);

            zone.setCircleDropZone(50);

            expect(enabled.hitAreaCallback(enabled.hitArea, zone.displayOriginX, zone.displayOriginY)).toBe(true);
            expect(enabled.hitAreaCallback(enabled.hitArea, 0, 0)).toBe(false);
        });

        it('should center the circle on the origin of a Zone with origin 0', function ()
        {
            var zone = new Zone(mockScene, 400, 300, 200, 100);

            zone.setOrigin(0);
            zone.setCircleDropZone(50);

            expect(enabled.hitArea.x).toBe(0);
            expect(enabled.hitArea.y).toBe(0);
        });

        it('should center the circle within half a pixel of a Zone made without a size', function ()
        {
            var zone = new Zone(mockScene, 400, 300);

            zone.setCircleDropZone(50);

            expect(enabled.hitArea.x).toBe(0.5);
            expect(enabled.hitArea.y).toBe(0.5);
        });
    });

    describe('setRectangleDropZone', function ()
    {
        it('should place the rectangle at the top-left of the Zone', function ()
        {
            var zone = new Zone(mockScene, 400, 300, 200, 100);

            zone.setRectangleDropZone(200, 100);

            expect(enabled.hitArea.x).toBe(0);
            expect(enabled.hitArea.y).toBe(0);
            expect(enabled.hitArea.width).toBe(200);
            expect(enabled.hitArea.height).toBe(100);
        });
    });
});

var LightsManager = require('../../../src/gameobjects/lights/LightsManager');
var Features = require('../../../src/device/Features');

describe('LightsManager', function ()
{
    describe('sortByDistance', function ()
    {
        it('should return a negative number if the first light is closer', function ()
        {
            var manager = new LightsManager();

            expect(manager.sortByDistance({ distance: 10 }, { distance: 50 })).toBeLessThan(0);
        });

        it('should return a positive number if the first light is further away', function ()
        {
            var manager = new LightsManager();

            expect(manager.sortByDistance({ distance: 50 }, { distance: 10 })).toBeGreaterThan(0);
        });

        it('should return 0 if the lights are the same distance', function ()
        {
            var manager = new LightsManager();

            expect(manager.sortByDistance({ distance: 20 }, { distance: 20 })).toBe(0);
        });
    });

    describe('getLights', function ()
    {
        var camera;
        var originalStableSort;

        function createLight (x, y)
        {
            return {
                x: x,
                y: y,
                radius: 10,
                willRender: function () { return true; }
            };
        }

        function getDistances (manager)
        {
            return manager.getLights(camera).map(function (entry)
            {
                return entry.distance;
            });
        }

        beforeEach(function ()
        {
            originalStableSort = Features.stableSort;

            camera = {
                worldView: { x: 0, y: 0, width: 2000, height: 2000, right: 2000, bottom: 2000, centerX: 0, centerY: 0 }
            };
        });

        afterEach(function ()
        {
            Features.stableSort = originalStableSort;
        });

        function addLights (manager)
        {
            //  Added furthest first, so a sort which does nothing keeps the wrong ones.
            manager.lights.push(createLight(500, 0));
            manager.lights.push(createLight(400, 0));
            manager.lights.push(createLight(300, 0));
            manager.lights.push(createLight(200, 0));
            manager.lights.push(createLight(100, 0));
            manager.lights.push(createLight(10, 0));
        }

        it('should keep the closest lights when there are more than maxLights, with the native sort', function ()
        {
            Features.stableSort = true;

            var manager = new LightsManager();
            manager.maxLights = 3;
            addLights(manager);

            expect(getDistances(manager)).toEqual([ 10, 100, 200 ]);
            expect(manager.visibleLights).toBe(3);
        });

        it('should keep the closest lights when there are more than maxLights, with the fallback sort', function ()
        {
            Features.stableSort = false;

            var manager = new LightsManager();
            manager.maxLights = 3;
            addLights(manager);

            expect(getDistances(manager)).toEqual([ 10, 100, 200 ]);
        });

        it('should return every visible light, each with its distance, when there are no more than maxLights', function ()
        {
            var manager = new LightsManager();
            manager.maxLights = 10;
            addLights(manager);

            var result = manager.getLights(camera);

            expect(result.length).toBe(6);
            expect(result[0].light).toBe(manager.lights[0]);
            expect(result[0].distance).toBe(500);
        });
    });
});

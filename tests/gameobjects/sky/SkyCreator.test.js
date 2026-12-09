var GameObjectCreator = require('../../../src/gameobjects/GameObjectCreator');

describe('SkyCreator', function ()
{
    it('should register a sky creator on GameObjectCreator', function ()
    {
        require('../../../src/gameobjects/sky/SkyCreator');

        expect(typeof GameObjectCreator.prototype.sky).toBe('function');
    });

    describe('creating a Sky', function ()
    {
        var Sky;
        var mockThis;
        var skyPath;
        var creatorPath;

        beforeEach(function ()
        {
            skyPath = require.resolve('../../../src/gameobjects/sky/Sky');
            creatorPath = require.resolve('../../../src/gameobjects/sky/SkyCreator');

            //  A stand-in for the WebGL-only Sky, which records its config,
            //  and takes its alpha from a configuration object, as the Sky does.
            Sky = vi.fn(function (scene, config)
            {
                this.config = config;
                this.alpha = 1;

                if (config && typeof config === 'object' && !Array.isArray(config) && config.alpha !== undefined)
                {
                    this.alpha = config.alpha;
                }

                this.setAlpha = function (value) { this.alpha = value; return this; };
                this.setScale = function () { return this; };
                this.setScrollFactor = function () { return this; };
                this.setOrigin = function () { return this; };
            });

            require.cache[skyPath] = {
                id: skyPath,
                filename: skyPath,
                loaded: true,
                exports: Sky,
                parent: null,
                children: []
            };

            delete require.cache[creatorPath];
            delete GameObjectCreator.prototype.sky;

            require('../../../src/gameobjects/sky/SkyCreator');

            mockThis = {
                scene: {
                    sys: {
                        displayList: { add: vi.fn() },
                        updateList: { add: vi.fn() }
                    }
                }
            };
        });

        afterEach(function ()
        {
            delete require.cache[skyPath];
            delete require.cache[creatorPath];
            delete GameObjectCreator.prototype.sky;

            require('../../../src/gameobjects/sky/SkyCreator');
        });

        it('should pass an array of colors to the Sky as it is', function ()
        {
            var colors = [ 0x000033, 0x4466aa, 0xffcc88 ];

            //  Run it a few times, as one element was picked from the array at random
            for (var i = 0; i < 5; i++)
            {
                var sky = GameObjectCreator.prototype.sky.call(mockThis, { config: colors });

                expect(sky.config).toBe(colors);
            }
        });

        it('should pass an array of color stops to the Sky as it is', function ()
        {
            var stops = [ [ '#1b1446', 0 ], [ '#ff8c42', 100 ] ];

            var sky = GameObjectCreator.prototype.sky.call(mockThis, { config: stops });

            expect(sky.config).toBe(stops);
        });

        it('should pass a preset name and a Sky config to the Sky', function ()
        {
            var skyConfig = { colors: 'night' };

            expect(GameObjectCreator.prototype.sky.call(mockThis, { config: 'sunset' }).config).toBe('sunset');
            expect(GameObjectCreator.prototype.sky.call(mockThis, { config: skyConfig }).config).toBe(skyConfig);
        });

        it('should keep the alpha of the Sky config when the config has no alpha', function ()
        {
            var sky = GameObjectCreator.prototype.sky.call(mockThis, { config: { colors: 'night', alpha: 0.5 } });

            expect(sky.alpha).toBe(0.5);
        });

        it('should use the alpha of the config over the alpha of the Sky config', function ()
        {
            var sky = GameObjectCreator.prototype.sky.call(mockThis, { alpha: 0.25, config: { colors: 'night', alpha: 0.5 } });

            expect(sky.alpha).toBe(0.25);
        });

        it('should have an alpha of 1 when neither config has an alpha', function ()
        {
            var sky = GameObjectCreator.prototype.sky.call(mockThis, { config: 'night' });

            expect(sky.alpha).toBe(1);
        });
    });
});

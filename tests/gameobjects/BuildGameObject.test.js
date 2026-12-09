var helper = require('../helper');

describe('Phaser.GameObjects.BuildGameObject', function ()
{
    var scene;
    var BlendModes;

    beforeEach(async function ()
    {
        scene = await helper.createGame();

        BlendModes = helper.Phaser.BlendModes;
    });

    afterEach(function ()
    {
        helper.destroyGame();
    });

    describe('blendMode', function ()
    {
        it('should keep the blend mode of a Container when the config has none, as the Factory does', function ()
        {
            var viaAdd = scene.add.container();
            var viaMake = scene.make.container({});

            expect(viaAdd.blendMode).toBe(BlendModes.SKIP_CHECK);
            expect(viaMake.blendMode).toBe(BlendModes.SKIP_CHECK);
        });

        it('should keep the blend mode of a Layer when the config has none, as the Factory does', function ()
        {
            var viaAdd = scene.add.layer();
            var viaMake = scene.make.layer({});

            expect(viaAdd.blendMode).toBe(BlendModes.SKIP_CHECK);
            expect(viaMake.blendMode).toBe(BlendModes.SKIP_CHECK);
        });

        it('should set the blend mode of the config', function ()
        {
            expect(scene.make.container({ blendMode: BlendModes.ADD }).blendMode).toBe(BlendModes.ADD);
            expect(scene.make.layer({ blendMode: BlendModes.MULTIPLY }).blendMode).toBe(BlendModes.MULTIPLY);
            expect(scene.make.image({ key: '__DEFAULT', blendMode: BlendModes.SCREEN }).blendMode).toBe(BlendModes.SCREEN);
        });

        it('should give a Game Object its own default blend mode when the config has none', function ()
        {
            expect(scene.make.image({ key: '__DEFAULT' }).blendMode).toBe(BlendModes.NORMAL);
            expect(scene.make.sprite({ key: '__DEFAULT' }).blendMode).toBe(BlendModes.NORMAL);
        });
    });
});

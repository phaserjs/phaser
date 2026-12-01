var Common = require('../../../../../src/physics/matter-js/lib/core/Common');

describe('Phaser.Physics.Matter.Matter.Common', function ()
{
    describe('extend', function ()
    {
        it('should copy properties from the source objects', function ()
        {
            var result = Common.extend({ a: 1 }, { b: 2 }, { c: { d: 3 } });

            expect(result.a).toBe(1);
            expect(result.b).toBe(2);
            expect(result.c.d).toBe(3);
        });

        it('should not change the prototype of objects when given untrusted JSON', function ()
        {
            var target = {};

            Common.extend(target, JSON.parse('{ "__proto__": { "polluted": true }, "constructor": { "prototype": { "polluted": true } } }'));

            expect(({}).polluted).toBeUndefined();
            expect(target.polluted).toBeUndefined();
            expect(Object.getPrototypeOf(target)).toBe(Object.prototype);
        });
    });
});

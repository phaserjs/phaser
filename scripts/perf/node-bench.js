/**
 * Phaser performance harness: Node runner.
 *
 * Runs one scenario against one build of Phaser in Node, using the mock WebGL context
 * from `node-env.js`. No GPU is involved, so this measures only the JavaScript side of
 * the engine: the update step, and everything the renderer does up to the WebGL calls.
 *
 * Usage:
 *
 *   node --expose-gc --max-semi-space-size=128 --max-old-space-size=2048 \
 *       scripts/perf/node-bench.js --scenario quads-1tex [options]
 *
 * Options:
 *
 *   --build <path>     The Phaser build to load (default build/phaser.js)
 *   --scenario <key>   A key from scenarios.js
 *   --frames <n>       Measured frames (default 300)
 *   --warmup <n>       Frames to run first (default 120)
 *   --profile [n]      Sample the measured frames with the V8 CPU profiler, print the top n functions (default 40)
 *   --allocations [n]  Don't time anything. Sample what 60 frames allocate, and print the top n functions (default 20)
 *   --trace <file>     Record every WebGL call of one frame to a file
 *   --geometry         Don't time anything. Expand the draw calls of one frame into vertices and hash them (see geometry.js)
 *   --mobile           Pretend to be a mobile device, where Phaser batches one texture at a time
 *   --no-sdf           Turn `sdfShapes` off in the render config, so Graphics and Shapes draw triangles, as before 4.3
 *   --json             Print the results as one line of JSON
 *
 * Without `--expose-gc` the memory figures are left out.
 */

var fs = require('fs');
var path = require('path');

var root = path.resolve(__dirname, '..', '..');

function arg (name, fallback)
{
    var index = process.argv.indexOf('--' + name);

    if (index === -1) { return fallback; }

    var value = process.argv[index + 1];

    return (value === undefined || value.indexOf('--') === 0) ? true : value;
}

var bundle = arg('build', 'build/phaser.js');
var scenarioName = arg('scenario', 'quads-1tex');
var frameCount = parseInt(arg('frames', '300'), 10);
var profileArg = arg('profile', false);
var traceFile = arg('trace', false);
var asJson = arg('json', false);

var mobile = arg('mobile', false);

var geometry = arg('geometry', false);
var allocationsArg = arg('allocations', false);
var noSdf = arg('no-sdf', false);

var env = require('./node-env').setup(bundle, mobile, geometry);
var S = require('./scenarios');
var P = env.Phaser;
var scenario = S.scenarios[scenarioName];

if (!scenario)
{
    console.error('Unknown scenario: ' + scenarioName + '\nAvailable: ' + Object.keys(S.scenarios).join(', '));
    process.exit(1);
}

var warmup = parseInt(arg('warmup', String(scenario.warmup || 120)), 10);

function stats (values)
{
    var sorted = values.slice().sort(function (a, b) { return a - b; });
    var sum = 0;

    for (var i = 0; i < sorted.length; i++) { sum += sorted[i]; }

    return {
        mean: sum / sorted.length,
        median: sorted[Math.floor(sorted.length / 2)],
        min: sorted[0],
        p95: sorted[Math.floor(sorted.length * 0.95)]
    };
}

function heapUsed ()
{
    return process.memoryUsage().heapUsed;
}

var rnd = S.makeRandom(12345);

Math.random = S.makeRandom(67890);

var result = { scenario: scenarioName, build: bundle, version: P.VERSION, mobile: !!mobile };
var state;
var heapBeforeCreate = 0;

var config = {
    type: P.WEBGL,
    width: S.width,
    height: S.height,
    parent: 'game',
    banner: false,
    audio: { noAudio: true },
    input: { keyboard: false, gamepad: false },
    scene: {
        create: function ()
        {
            S.createTextures(this, P);

            if (global.gc)
            {
                global.gc();
                heapBeforeCreate = heapUsed();
            }

            state = scenario.create(this, rnd, P);

            setTimeout(measure, 0, this);
        }
    }
};

if (noSdf)
{
    config.render = { sdfShapes: false };
}

if (scenario.physics)
{
    config.physics = { default: 'arcade', arcade: { gravity: { x: 0, y: 0 } } };
}

var game = new P.Game(config);

function measure (scene)
{
    var renderer = game.renderer;
    var gl = renderer.gl;
    var ee = game.events;
    var E = P.Core.Events;
    var time = 1000;
    var delta = 1000 / 60;
    var frame = 0;
    var i;

    game.loop.stop();

    var tScript = 0;
    var tUpdate = 0;
    var tRender = 0;

    function step ()
    {
        time += delta;
        frame++;

        var ts = performance.now();

        if (scenario.update) { scenario.update(scene, state, frame); }

        var t0 = performance.now();

        ee.emit(E.PRE_STEP, time, delta);
        ee.emit(E.STEP, time, delta);

        game.scene.update(time, delta);

        ee.emit(E.POST_STEP, time, delta);

        var t1 = performance.now();

        renderer.preRender();

        ee.emit(E.PRE_RENDER, renderer, time, delta);

        game.scene.render(renderer);

        renderer.postRender();

        ee.emit(E.POST_RENDER, renderer, time, delta);

        var t2 = performance.now();

        tScript = t0 - ts;
        tUpdate = t1 - t0;
        tRender = t2 - t1;
    }

    //  Geometry check: no timing, just what one frame draws.
    if (geometry)
    {
        for (i = 0; i < 30; i++) { step(); }

        gl._geometry.start();

        step();

        result.geometry = gl._geometry.stop();

        console.log(asJson ? JSON.stringify(result) : result.geometry);

        process.exit(0);
    }

    //  Allocation profile: no timing, just which functions allocate memory during a frame.
    if (allocationsArg)
    {
        for (i = 0; i < 60; i++) { step(); }

        var allocFrames = 60;
        var allocSession = new (require('inspector').Session)();

        allocSession.connect();
        allocSession.post('HeapProfiler.enable');
        allocSession.post('HeapProfiler.startSampling', { samplingInterval: 512, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });

        for (i = 0; i < allocFrames; i++) { step(); }

        allocSession.post('HeapProfiler.stopSampling', function (err, data)
        {
            if (err)
            {
                console.error(err);
            }
            else
            {
                reportAllocations(data.profile, allocFrames);
            }
        });

        allocSession.disconnect();

        process.exit(0);
    }

    //  How much memory the Scene's objects hold on to.
    if (global.gc)
    {
        step();

        global.gc();

        result.sceneMB = (heapUsed() - heapBeforeCreate) / 1048576;
    }

    for (i = 0; i < warmup; i++) { step(); }

    //  Pass 1: CPU time of each step.
    var scripts = [];
    var updates = [];
    var renders = [];

    var session = null;

    if (profileArg)
    {
        session = new (require('inspector').Session)();
        session.connect();
        session.post('Profiler.enable');
        session.post('Profiler.setSamplingInterval', { interval: 100 });
        session.post('Profiler.start');
    }

    for (i = 0; i < frameCount; i++)
    {
        step();

        scripts.push(tScript);
        updates.push(tUpdate);
        renders.push(tRender);
    }

    var profile = null;

    if (session)
    {
        session.post('Profiler.stop', function (err, data)
        {
            if (!err) { profile = data.profile; }
        });

        session.disconnect();
    }

    result.script = stats(scripts);
    result.update = stats(updates);
    result.render = stats(renders);

    //  Pass 2: memory allocated per frame.
    //  Collect the garbage before each frame, so that a collection part way through
    //  can't hide what the frame allocated.
    if (global.gc)
    {
        var allocs = [];

        for (i = 0; i < 9; i++)
        {
            global.gc();

            var before = heapUsed();

            step();

            allocs.push(Math.max(0, heapUsed() - before));
        }

        result.allocKBPerFrame = stats(allocs).median / 1024;
    }

    //  Pass 3: count, and optionally record, the WebGL calls of one frame.
    var stop = env.record(gl);

    step();

    var calls = stop();
    var counts = {};

    calls.forEach(function (call)
    {
        var name = call.slice(0, call.indexOf('('));

        counts[name] = (counts[name] || 0) + 1;
    });

    result.glCalls = calls.length;
    result.drawCalls = (counts.drawElements || 0) + (counts.drawArrays || 0) + (counts.drawArraysInstanced || 0) + (counts.drawElementsInstanced || 0);
    result.glCallCounts = counts;

    //  A hash of the whole call stream, so two builds can be compared at a glance.
    var hash = 2166136261;

    for (i = 0; i < calls.length; i++)
    {
        var text = calls[i];

        for (var c = 0; c < text.length; c++)
        {
            hash ^= text.charCodeAt(c);
            hash = Math.imul(hash, 16777619);
        }
    }

    result.glHash = (hash >>> 0).toString(16);
    result.frames = frame;

    if (traceFile)
    {
        fs.writeFileSync(path.resolve(root, traceFile), calls.join('\n') + '\n');
    }

    if (asJson)
    {
        console.log(JSON.stringify(result));
    }
    else
    {
        report(result, profile);
    }

    process.exit(0);
}

function report (r, profile)
{
    var f = function (v) { return v.toFixed(3); };

    console.log(r.scenario + '  [' + r.build + ', Phaser ' + r.version + ']');
    console.log('  ' + scenario.title);
    console.log('  update  median ' + f(r.update.median) + ' ms   p95 ' + f(r.update.p95) + ' ms');
    console.log('  render  median ' + f(r.render.median) + ' ms   p95 ' + f(r.render.p95) + ' ms');

    if (r.script.median > 0.01) { console.log('  script  median ' + f(r.script.median) + ' ms   (the scenario\'s own per-frame code)'); }

    if (r.sceneMB !== undefined)
    {
        console.log('  memory  scene holds ' + r.sceneMB.toFixed(2) + ' MB, each frame allocates ' + r.allocKBPerFrame.toFixed(1) + ' KB');
    }

    console.log('  WebGL   ' + r.drawCalls + ' draw calls, ' + r.glCalls + ' calls in all, stream hash ' + r.glHash);

    if (profile) { reportProfile(profile); }
}

//  Returns a function which names the place a call frame is in: a source module of
//  the Phaser bundle, another file, or native code.
function makeLocator ()
{
    var bundlePath = path.resolve(root, bundle);
    var lines = fs.readFileSync(bundlePath, 'utf8').split('\n');
    var moduleAt = [];
    var current = '';

    for (var i = 0; i < lines.length; i++)
    {
        var match = /^\/\*\*\*\/ "(\.\/[^"]+)"/.exec(lines[i]);

        if (match) { current = match[1].replace(/^\.\//, ''); }

        moduleAt[i] = current;
    }

    return function (cf)
    {
        var where;

        if (cf.url && cf.url.indexOf(bundlePath) !== -1)
        {
            where = moduleAt[cf.lineNumber] || 'phaser';
        }
        else if (cf.url)
        {
            where = path.basename(cf.url);
        }
        else
        {
            where = 'native';
        }

        return (cf.functionName || '(anonymous)') + '  (' + where + ')';
    };
}

function reportAllocations (profile, frames)
{
    var count = (allocationsArg === true) ? 20 : parseInt(allocationsArg, 10);
    var locate = makeLocator();
    var self = {};
    var total = 0;

    var visit = function (node)
    {
        if (node.selfSize > 0)
        {
            var key = locate(node.callFrame);

            self[key] = (self[key] || 0) + node.selfSize;
            total += node.selfSize;
        }

        node.children.forEach(visit);
    };

    visit(profile.head);

    console.log(scenarioName + '  [' + bundle + ']');
    console.log('  About ' + (total / frames / 1024).toFixed(1) + ' KB allocated per frame, by the function that allocated it:');

    Object.keys(self).sort(function (a, b) { return self[b] - self[a]; }).slice(0, count).forEach(function (key)
    {
        console.log('  ' + (self[key] / frames / 1024).toFixed(1).padStart(9) + ' KB  ' + key);
    });
}

function reportProfile (profile)
{
    var count = (profileArg === true) ? 40 : parseInt(profileArg, 10);
    var locate = makeLocator();
    var i;

    var self = {};
    var total = 0;

    profile.nodes.forEach(function (node)
    {
        var key = locate(node.callFrame);

        self[key] = (self[key] || 0) + node.hitCount;
        total += node.hitCount;
    });

    console.log('\n  Self time, top ' + count + ' (' + total + ' samples):');

    Object.keys(self).sort(function (a, b) { return self[b] - self[a]; }).slice(0, count).forEach(function (key)
    {
        console.log('  ' + (self[key] / total * 100).toFixed(1).padStart(6) + '%  ' + key);
    });
}

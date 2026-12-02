/**
 * Phaser performance harness: compare builds in Node.
 *
 * Runs scenarios against one or more builds with `node-bench.js`, one process at a time,
 * and prints a table. Each pairing is run several times and the best median is kept,
 * because noise only ever adds time.
 *
 * It also compares the WebGL call stream of the last build against the first. If the
 * hashes match ("calls same"), the two builds sent exactly the same commands and data to WebGL.
 *
 * A build that lays out its buffers differently can't match that way, so each build is also
 * run with `--geometry`, which expands every draw call into the vertices it draws. If those
 * match ("drawn same"), the two builds draw the same triangles, in the same order, with the
 * same state. "upload KB" is how much buffer data one frame sends to WebGL.
 *
 * Usage:
 *
 *   node scripts/perf/node-compare.js [--builds a.js,b.js] [--rounds 3] [--frames 300] [--mobile] [--save name] [scenario ...]
 *
 * With no scenarios, all of them are run. The default builds are
 * `build/phaser-baseline.js` and `build/phaser.js`.
 */

var childProcess = require('child_process');
var fs = require('fs');
var path = require('path');

var root = path.resolve(__dirname, '..', '..');
var S = require('./scenarios');

var builds = [ 'build/phaser-baseline.js', 'build/phaser.js' ];
var rounds = 3;
var frames = 300;
var names = [];
var save = null;
var mobile = false;

for (var i = 2; i < process.argv.length; i++)
{
    var a = process.argv[i];

    if (a === '--builds') { builds = process.argv[++i].split(','); }
    else if (a === '--rounds') { rounds = parseInt(process.argv[++i], 10); }
    else if (a === '--frames') { frames = parseInt(process.argv[++i], 10); }
    else if (a === '--save') { save = process.argv[++i]; }
    else if (a === '--mobile') { mobile = true; }
    else { names.push(a); }
}

if (names.length === 0) { names = Object.keys(S.scenarios); }

function run (build, scenario, geometry)
{
    var args = [
        '--expose-gc', '--max-semi-space-size=128', '--max-old-space-size=2048',
        path.join(__dirname, 'node-bench.js'),
        '--build', build, '--scenario', scenario, '--frames', String(frames), '--json'
    ];

    if (mobile) { args.push('--mobile'); }
    if (geometry) { args.push('--geometry'); }

    try
    {
        var out = childProcess.execFileSync(process.execPath, args, { cwd: root, timeout: 180000, stdio: [ 'ignore', 'pipe', 'pipe' ] }).toString();
        var line = out.trim().split('\n').pop();

        return JSON.parse(line);
    }
    catch (e)
    {
        return { error: String(e.stderr || e.message).split('\n')[0] };
    }
}

function pad (v, n)
{
    v = String(v);

    while (v.length < n) { v = ' ' + v; }

    return v;
}

var all = [];
var header = pad('scenario', 16) + pad('build', 10) + pad('script', 9) + pad('update', 9) + pad('render', 9) + pad('scene MB', 10) + pad('KB/frame', 10) + pad('draws', 7) + pad('glCalls', 9) + pad('upload KB', 10) + '  stream    calls  drawn';

console.log(header);

names.forEach(function (name)
{
    var best = {};

    for (var r = 0; r < rounds; r++)
    {
        builds.forEach(function (build)
        {
            var result = run(build, name);

            if (result.error)
            {
                best[build] = best[build] || result;

                return;
            }

            var b = best[build];

            if (!b || b.error)
            {
                best[build] = result;
            }
            else
            {
                if (result.script.median < b.script.median) { b.script = result.script; }
                if (result.update.median < b.update.median) { b.update = result.update; }
                if (result.render.median < b.render.median) { b.render = result.render; }
                //  A garbage collection during the measurement makes this figure too low, so keep the highest.
                if (result.allocKBPerFrame > b.allocKBPerFrame) { b.allocKBPerFrame = result.allocKBPerFrame; }
            }
        });
    }

    //  What each build draws, and how much data it uploads to do it.
    builds.forEach(function (build)
    {
        if (best[build].error) { return; }

        var result = run(build, name, true);

        best[build].geometry = result.geometry || { hash: 'error', uploadBytes: 0 };
    });

    builds.forEach(function (build, index)
    {
        var b = best[build];
        var label = path.basename(build, '.js').replace('phaser-', '').replace('phaser', 'dev');

        if (b.error)
        {
            console.log(pad(name, 16) + pad(label, 10) + '  ERROR ' + b.error);

            return;
        }

        var same = '';

        if (index > 0 && !best[builds[0]].error)
        {
            same = (b.glHash === best[builds[0]].glHash) ? '  same' : '  DIFFERENT';
            same += (b.geometry.hash === best[builds[0]].geometry.hash) ? '  same' : '  DIFFERENT';
        }

        console.log(
            pad(name, 16) + pad(label, 10) +
            pad(b.script.median.toFixed(3), 9) + pad(b.update.median.toFixed(3), 9) + pad(b.render.median.toFixed(3), 9) +
            pad(b.sceneMB.toFixed(2), 10) + pad(b.allocKBPerFrame.toFixed(1), 10) +
            pad(b.drawCalls, 7) + pad(b.glCalls, 9) + pad((b.geometry.uploadBytes / 1024).toFixed(1), 10) + '  ' + b.glHash + same
        );

        all.push({ scenario: name, build: label, script: b.script.median, update: b.update.median, render: b.render.median, sceneMB: b.sceneMB, allocKB: b.allocKBPerFrame, drawCalls: b.drawCalls, glCalls: b.glCalls, uploadKB: b.geometry.uploadBytes / 1024, glHash: b.glHash, geometryHash: b.geometry.hash });
    });
});

if (save)
{
    var dir = path.join(root, 'build', 'perf-results');

    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, save + '.json'), JSON.stringify(all, null, 2));
}

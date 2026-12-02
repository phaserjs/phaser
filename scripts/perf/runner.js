/**
 * Phaser performance harness: browser runner.
 *
 * Runs one scenario against one build of Phaser on a real GPU, to check what the Node
 * runner can't: that the pixels on screen are right, and what a frame costs once the
 * GPU is involved.
 *
 * It is deliberately gentle. An earlier version stepped the game in a tight loop and
 * overloaded the GPU process badly enough to bring the whole machine down. So:
 *
 * - One scenario per page load. There is no suite mode. Load the page again for another.
 * - One frame per `requestAnimationFrame`, so it never runs faster than a real game would.
 * - A hard cap of 300 frames, about 5 seconds.
 * - After every frame a single pixel is read back, which makes the browser wait for the
 *   GPU to finish. The GPU can never fall behind and build up a queue of work.
 * - If a frame takes longer than half a second, the run stops there.
 * - The game is destroyed when the run ends, so the page holds nothing on the GPU.
 *
 * Usage:
 *
 *   /scripts/perf/index.html?scenario=quads-1tex&build=build/phaser.js&frames=60
 *
 * `build` is `build/phaser.js` by default. `frames` is 60 by default.
 *
 * To check several, add `queue`, a comma-separated list of `scenario@build` pairs:
 *
 *   ?scenario=shapes&build=build/phaser-baseline.js&frames=30&queue=shapes@build/phaser.js,lights@build/phaser.js
 *
 * This is still one scenario per page load. When a run ends the game is destroyed, and
 * after a pause the page loads itself again for the next pair. If a run is stopped for
 * being too slow, the queue stops with it. The results so far are kept in `sessionStorage`
 * and left in `window.__perfResults` when the queue is empty.
 *
 * The result is shown on the page and left in `window.__perfResult`:
 *
 * - `pixelHash`: a hash of every pixel of the last frame. Two builds draw the same thing
 *   if their hashes match. The scenarios are deterministic, so they must.
 * - `update`, `render`: the time of each step in milliseconds, as in the Node runner.
 * - `frame`: the time of a whole frame, including waiting for the GPU to finish it.
 * - `slowFrames`: the frames which took more than 3 times the median, and how long they took.
 *   A shader being compiled part way through a run shows up here.
 */

(function ()
{
    var S = window.PerfScenarios;
    var out = document.getElementById('out');
    var params = new URLSearchParams(window.location.search);

    var MAX_FRAMES = 300;
    var WARMUP = 10;
    var ABORT_MS = 500;

    var scenarioName = params.get('scenario');
    var build = params.get('build') || 'build/phaser.js';
    var frames = Math.max(1, Math.min(MAX_FRAMES, parseInt(params.get('frames') || '60', 10)));
    var scenario = S.scenarios[scenarioName];

    function show (text)
    {
        out.textContent = text;
    }

    if (!scenario)
    {
        show('Add ?scenario=name to the address. One scenario is run per page load.\n\n' + Object.keys(S.scenarios).map(function (key)
        {
            return key + '  -  ' + S.scenarios[key].title;
        }).join('\n'));

        return;
    }

    if (!/^build\/[a-zA-Z0-9._-]+\.js$/.test(build))
    {
        show('The build must be a file in the build folder.');

        return;
    }

    function stats (values)
    {
        var sorted = values.slice().sort(function (a, b) { return a - b; });
        var sum = 0;

        for (var i = 0; i < sorted.length; i++) { sum += sorted[i]; }

        return {
            mean: sum / sorted.length,
            median: sorted[Math.floor(sorted.length / 2)],
            p95: sorted[Math.floor(sorted.length * 0.95)],
            max: sorted[sorted.length - 1]
        };
    }

    function hashPixels (gl)
    {
        var width = gl.drawingBufferWidth;
        var height = gl.drawingBufferHeight;
        var pixels = new Uint8Array(width * height * 4);

        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);

        var hash = 2166136261;

        for (var i = 0; i < pixels.length; i++)
        {
            hash ^= pixels[i];
            hash = Math.imul(hash, 16777619);
        }

        return (hash >>> 0).toString(16);
    }

    function start ()
    {
        var P = window.Phaser;
        var rnd = S.makeRandom(12345);

        Math.random = S.makeRandom(67890);

        var state;
        var game;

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

                    state = scenario.create(this, rnd, P);

                    //  Let the game finish booting before it is stepped by hand.
                    setTimeout(run, 0, this);
                }
            }
        };

        if (scenario.physics)
        {
            config.physics = { default: 'arcade', arcade: { gravity: { x: 0, y: 0 } } };
        }

        game = new P.Game(config);

        function run (scene)
        {
            var renderer = game.renderer;
            var gl = renderer.gl;
            var ee = game.events;
            var E = P.Core.Events;
            var time = 1000;
            var delta = 1000 / 60;
            var frame = 0;
            var total = WARMUP + frames;
            var sync = new Uint8Array(4);

            var updates = [];
            var renders = [];
            var wholes = [];
            var all = [];
            var aborted = null;

            //  The game must not step itself. From here, a frame only happens when `step` is called.
            game.loop.stop();

            function step ()
            {
                time += delta;
                frame++;

                var t0 = performance.now();

                if (scenario.update) { scenario.update(scene, state, frame); }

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

                //  Wait for the GPU to finish this frame before anything else is sent to it.
                gl.bindFramebuffer(gl.FRAMEBUFFER, null);
                gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, sync);

                var t3 = performance.now();

                all.push(t3 - t0);

                if (frame > WARMUP)
                {
                    updates.push(t1 - t0);
                    renders.push(t2 - t1);
                    wholes.push(t3 - t0);
                }

                if (t3 - t0 > ABORT_MS)
                {
                    aborted = 'Frame ' + frame + ' took ' + (t3 - t0).toFixed(0) + ' ms. Stopped.';
                }
            }

            function finish ()
            {
                var result = {
                    scenario: scenarioName,
                    build: build,
                    version: P.VERSION,
                    frames: frame,
                    aborted: aborted
                };

                if (wholes.length > 0)
                {
                    result.update = stats(updates);
                    result.render = stats(renders);
                    result.frame = stats(wholes);

                    var median = stats(all).median;

                    result.slowFrames = [];

                    all.forEach(function (ms, index)
                    {
                        if (ms > median * 3 && ms > 2)
                        {
                            result.slowFrames.push({ frame: index + 1, ms: Math.round(ms * 10) / 10 });
                        }
                    });
                }

                if (!aborted)
                {
                    //  The last frame is still in the drawing buffer, as nothing has yielded since it was drawn.
                    result.pixelHash = hashPixels(gl);
                }

                var debug = gl.getExtension('WEBGL_debug_renderer_info');

                result.gpu = debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : 'unknown';

                window.__perfResult = result;

                //  Give everything back.
                game.destroy(true);

                var queue = (params.get('queue') || '').split(',').filter(function (entry) { return entry.indexOf('@') > 0; });
                var results = [];

                try
                {
                    results = JSON.parse(sessionStorage.getItem('perfResults') || '[]');
                }
                catch (e)
                {
                    results = [];
                }

                if (queue.length > 0 || results.length > 0)
                {
                    results.push({
                        scenario: result.scenario,
                        build: result.build,
                        pixelHash: result.pixelHash,
                        aborted: result.aborted,
                        render: result.render ? result.render.median : null,
                        frame: result.frame ? result.frame.median : null,
                        frameP95: result.frame ? result.frame.p95 : null
                    });
                }

                if (queue.length > 0 && !aborted)
                {
                    sessionStorage.setItem('perfResults', JSON.stringify(results));

                    var next = queue.shift().split('@');

                    show('Done ' + scenarioName + '. Next: ' + next[0] + ' ...');

                    setTimeout(function ()
                    {
                        window.location.href = window.location.pathname +
                            '?scenario=' + encodeURIComponent(next[0]) +
                            '&build=' + encodeURIComponent(next[1]) +
                            '&frames=' + frames +
                            '&queue=' + encodeURIComponent(queue.join(','));
                    }, 500);

                    return;
                }

                sessionStorage.removeItem('perfResults');

                if (results.length > 0)
                {
                    window.__perfResults = results;

                    show(results.map(function (row)
                    {
                        return [ row.scenario, row.build, row.pixelHash, row.aborted || '' ].join('  ');
                    }).join('\n'));
                }
                else
                {
                    show(JSON.stringify(result, null, 2));
                }
            }

            function tick ()
            {
                step();

                if (aborted || frame >= total)
                {
                    finish();
                }
                else
                {
                    requestAnimationFrame(tick);
                }
            }

            show('Running ' + scenarioName + ' ...');

            requestAnimationFrame(tick);
        }
    }

    var script = document.createElement('script');

    script.src = '/' + build;
    script.onload = start;
    script.onerror = function () { show('Could not load ' + build); };

    document.head.appendChild(script);
}());

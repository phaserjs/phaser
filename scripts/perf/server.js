/**
 * Static file server for the Phaser performance harness.
 *
 * Serves the Phaser repo root, with the headers needed for:
 *
 * - `crossOriginIsolated` (high resolution `performance.now` and `measureUserAgentSpecificMemory`)
 * - the JS Self-Profiling API (`new Profiler()`), for sampled call stacks in the browser
 *
 * A POST to `/save?name=x` writes the body to `build/perf-results/x.json`, which is how
 * the browser runner hands its results back.
 *
 * Usage: node scripts/perf/server.js [port]
 */

var http = require('http');
var fs = require('fs');
var path = require('path');

var root = path.resolve(__dirname, '..', '..');
var port = parseInt(process.argv[2], 10) || 8091;

var types = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.map': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.css': 'text/css; charset=utf-8'
};

http.createServer(function (req, res)
{
    var urlPath = decodeURIComponent(req.url.split('?')[0]);

    if (urlPath === '/')
    {
        urlPath = '/scripts/perf/index.html';
    }

    if (urlPath === '/save' && req.method === 'POST')
    {
        var name = (req.url.split('name=')[1] || 'suite').replace(/[^a-zA-Z0-9_-]/g, '');
        var body = '';

        req.on('data', function (chunk) { body += chunk; });
        req.on('end', function ()
        {
            var dir = path.join(root, 'build', 'perf-results');

            fs.mkdirSync(dir, { recursive: true });
            fs.writeFileSync(path.join(dir, name + '.json'), body);

            res.writeHead(200);
            res.end('saved');
        });

        return;
    }

    var file = path.join(root, urlPath);

    if (file.indexOf(root) !== 0)
    {
        res.writeHead(403);
        res.end();
        return;
    }

    fs.readFile(file, function (err, data)
    {
        if (err)
        {
            res.writeHead(404);
            res.end('Not found: ' + urlPath);
            return;
        }

        res.writeHead(200, {
            'Content-Type': types[path.extname(file)] || 'application/octet-stream',
            'Cache-Control': 'no-store',
            'Cross-Origin-Opener-Policy': 'same-origin',
            'Cross-Origin-Embedder-Policy': 'require-corp',
            'Document-Policy': 'js-profiling'
        });
        res.end(data);
    });

}).listen(port, function ()
{
    console.log('Phaser perf harness: http://localhost:' + port + '/');
});

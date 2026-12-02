/**
 * Prints a profile saved by the browser runner (`profile=1&save=name`), with each
 * bundle line number resolved to its source module.
 *
 * Usage: node scripts/perf/profile-report.js <name> [bundle] [count]
 */

var fs = require('fs');
var path = require('path');

var root = path.resolve(__dirname, '..', '..');
var name = process.argv[2];
var bundle = process.argv[3] || 'build/phaser-baseline.js';
var count = parseInt(process.argv[4], 10) || 35;

var result = JSON.parse(fs.readFileSync(path.join(root, 'build', 'perf-results', name + '.json'), 'utf8'));
var lines = fs.readFileSync(path.join(root, bundle), 'utf8').split('\n');

//  Map every line of the bundle to the webpack module it belongs to.
var moduleAt = [];
var current = '';

for (var i = 0; i < lines.length; i++)
{
    var match = /^\/\*\*\*\/ "(\.\/[^"]+)"/.exec(lines[i]);

    if (match) { current = match[1].replace(/^\.\//, ''); }

    moduleAt[i] = current;
}

var label = function (entry)
{
    var parts = entry.split(':');
    var line = parseInt(parts[1], 10);

    if (!line || !moduleAt[line - 1]) { return entry; }

    return parts[0] + '  (' + moduleAt[line - 1] + ')';
};

console.log(result.scenario + ' / ' + result.build + ': render median ' + result.render.median.toFixed(3) + ' ms, update median ' + result.update.median.toFixed(3) + ' ms, ' + result.profile.samples + ' samples');
console.log('\nSelf time %:');

result.profile.self.slice(0, count).forEach(function (row)
{
    console.log('  ' + String(row[1]).padStart(5) + '  ' + label(row[0]));
});

if (process.argv[5] === 'inc')
{
    console.log('\nInclusive time %:');

    result.profile.inclusive.slice(0, count).forEach(function (row)
    {
        console.log('  ' + String(row[1]).padStart(5) + '  ' + label(row[0]));
    });
}

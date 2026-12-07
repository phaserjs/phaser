var fs = require('fs');
var path = require('path');

//  Checks the agent skills in skills/ against the source, so they don't drift from it.
//  It reads the files as text: nothing in a skill is run.

var ROOT = path.resolve(__dirname, '../..');
var SKILLS = path.join(ROOT, 'skills');
var SRC = path.join(ROOT, 'src');

var JS_BLOCK_LANGUAGES = [ '', 'js', 'javascript', 'ts', 'typescript' ];

//  DOM events, which a DOMElement emits from its node, and which aren't in src
var DOM_EVENTS = [ 'click', 'dblclick', 'input', 'change', 'submit', 'focus', 'blur', 'keypress', 'mouseover', 'mouseout' ];

//  Git can check files out with CRLF line endings on Windows, so they're read as LF.
function readText (file)
{
    return fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
}

function walk (dir, test, results)
{
    if (results === undefined) { results = []; }

    fs.readdirSync(dir, { withFileTypes: true }).forEach(function (entry)
    {
        var full = path.join(dir, entry.name);

        if (entry.isDirectory())
        {
            walk(full, test, results);
        }
        else if (test(full))
        {
            results.push(full);
        }
    });

    return results;
}

function skillFolders ()
{
    return fs.readdirSync(SKILLS, { withFileTypes: true })
        .filter(function (entry) { return entry.isDirectory(); })
        .map(function (entry) { return entry.name; })
        .sort();
}

function markdownFiles ()
{
    return walk(SKILLS, function (file) { return file.endsWith('.md'); });
}

function relative (file)
{
    return path.relative(ROOT, file);
}

//  Splits YAML frontmatter into name, description and the phaser-version stamp.
//  The skills use a small, fixed subset of YAML, so this doesn't need a parser.
function readFrontmatter (text)
{
    var match = (/^---\n([\s\S]*?)\n---\n/).exec(text);

    if (!match)
    {
        return null;
    }

    var body = match[1];
    var result = {};

    var name = (/^name:\s*(.+)$/m).exec(body);
    var description = (/^description:\s*(.+)$/m).exec(body);
    var version = (/^\s+phaser-version:\s*(.+)$/m).exec(body);

    result.name = name ? unquote(name[1]) : null;
    result.description = description ? unquote(description[1]) : null;
    result.version = version ? unquote(version[1]) : null;
    result.hasMetadata = (/^metadata:\s*$/m).test(body);

    return result;
}

function unquote (value)
{
    value = value.trim();

    if ((value[0] === '"' && value[value.length - 1] === '"') || (value[0] === '\'' && value[value.length - 1] === '\''))
    {
        value = value.slice(1, -1);
    }

    return value;
}

//  The fenced code blocks of a Markdown file in a JavaScript or TypeScript language, or with none.
function codeBlocks (text)
{
    var blocks = [];
    var regex = /^```([A-Za-z]*)[^\n]*\n([\s\S]*?)^```/gm;
    var match;

    while ((match = regex.exec(text)) !== null)
    {
        if (JS_BLOCK_LANGUAGES.indexOf(match[1].toLowerCase()) !== -1)
        {
            blocks.push(match[2]);
        }
    }

    return blocks;
}

//  The method names of a Phaser class or plugin, as written in Rich's style: `    name: function (`
//  at the top level of the class definition, plus `this.name =` properties.
function classMembers (file)
{
    var text = readText(path.join(SRC, file));
    var names = {};
    var regex = /^ {4}([A-Za-z0-9_]+): function/gm;
    var match;

    while ((match = regex.exec(text)) !== null)
    {
        names[match[1]] = true;
    }

    regex = /^ {8}this\.([A-Za-z0-9_]+) =/gm;

    while ((match = regex.exec(text)) !== null)
    {
        names[match[1]] = true;
    }

    return names;
}

function registered (kind)
{
    var names = {};
    var regex = new RegExp(kind + '\\.register\\(\\s*\'([A-Za-z0-9]+)\'', 'g');

    walk(SRC, function (file) { return file.endsWith('.js'); }).forEach(function (file)
    {
        var text = readText(file);
        var match;

        while ((match = regex.exec(text)) !== null)
        {
            names[match[1]] = true;
        }
    });

    return names;
}

function merge ()
{
    var result = {};

    for (var i = 0; i < arguments.length; i++)
    {
        Object.assign(result, arguments[i]);
    }

    return result;
}

var EMITTER_METHODS = {
    on: true, once: true, off: true, emit: true, addListener: true, removeListener: true,
    removeAllListeners: true, listeners: true, listenerCount: true, eventNames: true, shutdown: true, destroy: true
};

//  What `this.add.X`, `this.make.X`, `this.load.X`, `this.physics.add.X` and `this.matter.add.X` can be.
var FACTORIES = {
    add: merge(registered('GameObjectFactory'), classMembers('gameobjects/GameObjectFactory.js')),
    make: merge(registered('GameObjectCreator'), classMembers('gameobjects/GameObjectCreator.js')),
    load: merge(registered('FileTypesManager'), classMembers('loader/LoaderPlugin.js'), EMITTER_METHODS),
    physicsAdd: classMembers('physics/arcade/Factory.js'),
    matterAdd: classMembers('physics/matter-js/Factory.js')
};

var FACTORY_PATTERNS = [
    { regex: /\b(?:this|scene|this\.scene)\.add\.([A-Za-z0-9_]+)/g, names: FACTORIES.add, label: 'this.add' },
    { regex: /\b(?:this|scene|this\.scene)\.make\.([A-Za-z0-9_]+)/g, names: FACTORIES.make, label: 'this.make' },
    { regex: /\b(?:this|scene|this\.scene)\.load\.([A-Za-z0-9_]+)/g, names: FACTORIES.load, label: 'this.load' },
    { regex: /\.physics\.add\.([A-Za-z0-9_]+)/g, names: FACTORIES.physicsAdd, label: 'physics.add' },
    { regex: /\.matter\.add\.([A-Za-z0-9_]+)/g, names: FACTORIES.matterAdd, label: 'matter.add' }
];

//  Every event name in src, and the names which are prefixes, such as 'keydown-'.
//  Most are in an events folder. A few are emitted as a string, such as Matter's 'collideEnd'.
function eventNames ()
{
    var exact = {};
    var prefixes = [];

    walk(SRC, function (file) { return file.endsWith('.js'); }).forEach(function (file)
    {
        var emitRegex = /\.emit\(\s*'([^']+)'/g;
        var text = readText(file);
        var found;

        while ((found = emitRegex.exec(text)) !== null)
        {
            exact[found[1]] = true;
        }
    });

    walk(SRC, function (file) { return file.endsWith('.js') && file.split(path.sep).indexOf('events') !== -1; }).forEach(function (file)
    {
        var match = (/^module\.exports = '([^']*)';$/m).exec(readText(file));

        if (match)
        {
            if (match[1].endsWith('-'))
            {
                prefixes.push(match[1]);
            }
            else
            {
                exact[match[1]] = true;
            }
        }
    });

    return { exact: exact, prefixes: prefixes };
}

var EVENTS = eventNames();

function isKnownEvent (name, emitted)
{
    if (EVENTS.exact[name] || emitted[name] || DOM_EVENTS.indexOf(name) !== -1)
    {
        return true;
    }

    return EVENTS.prefixes.some(function (prefix) { return name.indexOf(prefix) === 0 && name.length > prefix.length; });
}

describe('skills', function ()
{
    var folders = skillFolders();
    var files = markdownFiles();

    it('should have skills', function ()
    {
        expect(folders.length).toBeGreaterThan(0);
    });

    it('should have a SKILL.md with valid frontmatter in every skill folder', function ()
    {
        var problems = [];

        folders.forEach(function (folder)
        {
            var file = path.join(SKILLS, folder, 'SKILL.md');

            if (!fs.existsSync(file))
            {
                problems.push(folder + ': no SKILL.md');

                return;
            }

            var frontmatter = readFrontmatter(readText(file));

            if (!frontmatter)
            {
                problems.push(folder + ': no frontmatter');

                return;
            }

            if (frontmatter.name !== folder)
            {
                problems.push(folder + ': name is ' + frontmatter.name);
            }

            if (!frontmatter.description)
            {
                problems.push(folder + ': no description');
            }
            else if (frontmatter.description.length > 1024)
            {
                problems.push(folder + ': description is ' + frontmatter.description.length + ' characters, over 1024');
            }

            if (!frontmatter.hasMetadata || !(/^\d+\.\d+\.\d+$/).test(frontmatter.version || ''))
            {
                problems.push(folder + ': no metadata phaser-version stamp');
            }
        });

        expect(problems).toEqual([]);
    });

    it('should keep every SKILL.md under 500 lines', function ()
    {
        var problems = [];

        folders.forEach(function (folder)
        {
            var file = path.join(SKILLS, folder, 'SKILL.md');

            if (fs.existsSync(file))
            {
                var lines = readText(file).split('\n').length;

                if (lines > 500)
                {
                    problems.push(folder + ': ' + lines + ' lines');
                }
            }
        });

        expect(problems).toEqual([]);
    });

    it('should list every skill in skills/README.md', function ()
    {
        var index = path.join(SKILLS, 'README.md');

        expect(fs.existsSync(index)).toBe(true);

        var text = readText(index);

        var missing = folders.filter(function (folder)
        {
            return text.indexOf('(' + folder + '/SKILL.md)') === -1;
        });

        expect(missing).toEqual([]);
    });

    it('should only link to files which exist', function ()
    {
        var problems = [];

        files.forEach(function (file)
        {
            var text = readText(file).replace(/^```[\s\S]*?^```/gm, '');
            var regex = /\]\(([^)\s]+)\)/g;
            var match;

            while ((match = regex.exec(text)) !== null)
            {
                var target = match[1];

                if ((/^[a-z]+:/i).test(target) || target[0] === '#')
                {
                    continue;
                }

                target = decodeURIComponent(target.split('#')[0]);

                if (!fs.existsSync(path.resolve(path.dirname(file), target)))
                {
                    problems.push(relative(file) + ': ' + match[1]);
                }
            }
        });

        expect(problems).toEqual([]);
    });

    it('should only use factory and loader methods which exist', function ()
    {
        var problems = [];

        files.forEach(function (file)
        {
            var blocks = codeBlocks(readText(file));

            //  A skill can register a factory of its own, such as for a custom Game Object
            var own = {};

            blocks.forEach(function (block)
            {
                var registerRegex = /\.register\(\s*['"]([A-Za-z0-9_]+)['"]/g;
                var match;

                while ((match = registerRegex.exec(block)) !== null)
                {
                    own[match[1]] = true;
                }
            });

            blocks.forEach(function (block)
            {
                FACTORY_PATTERNS.forEach(function (pattern)
                {
                    var match;

                    pattern.regex.lastIndex = 0;

                    while ((match = pattern.regex.exec(block)) !== null)
                    {
                        if (!pattern.names[match[1]] && !own[match[1]])
                        {
                            problems.push(relative(file) + ': ' + pattern.label + '.' + match[1]);
                        }
                    }
                });
            });
        });

        expect(Array.from(new Set(problems))).toEqual([]);
    });

    it('should only listen for events which Phaser emits, or which the skill emits itself', function ()
    {
        var problems = [];

        files.forEach(function (file)
        {
            var blocks = codeBlocks(readText(file));
            var emitted = {};
            var match;

            //  A skill's own events: emitted by it, or set as the `event` of a Timeline config
            blocks.forEach(function (block)
            {
                var emitRegex = /(?:\.emit\(|\bevent:)\s*['"]([^'"]+)['"]/g;

                while ((match = emitRegex.exec(block)) !== null)
                {
                    emitted[match[1]] = true;
                }
            });

            blocks.forEach(function (block)
            {
                var listenRegex = /\.(?:on|once|off|addListener|removeListener)\(\s*['"]([^'"]+)['"]/g;

                while ((match = listenRegex.exec(block)) !== null)
                {
                    if (!isKnownEvent(match[1], emitted))
                    {
                        problems.push(relative(file) + ': \'' + match[1] + '\'');
                    }
                }
            });
        });

        expect(Array.from(new Set(problems))).toEqual([]);
    });
});

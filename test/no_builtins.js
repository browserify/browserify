var browserify = require('../');
var test = require('tap').test;
var path = require('path');
var vm = require('vm');
var isCoreModule = require('is-core-module');

test('builtins false', function (t) {
    t.plan(1);

    var file = __dirname + '/no_builtins/main.js';
    var b = browserify({
        entries: [ file ],
        commondir: false,
        builtins: false
    });
    b.bundle(function (err, src) {
        var c = {
            console: { log: function (msg) {
                t.equal(msg, 'beep boop\n');
            } },
            require: require,
            __dirname: process.cwd()
        };
        vm.runInNewContext(src, c);
    });
});

test('builtins []', function (t) {
    t.plan(1);
    var b = browserify({
        entries: [ __dirname + '/no_builtins/main.js' ],
        commondir: false,
        builtins: []
    });
    b.bundle(function (err, src) {
        var c = {
            console: { log: function (msg) {
                t.equal(msg, 'beep boop\n');
            } },
            require: require
        };
        vm.runInNewContext(src, c);
    });
});

test('builtins object', function (t) {
    t.plan(2);
    var b = browserify({
        entries: [ __dirname + '/no_builtins/main.js' ],
        commondir: false,
        builtins: {
            fs: require.resolve('./no_builtins/extra/fs.js'),
            tls: require.resolve('./no_builtins/extra/tls.js')
        }
    });
    var expected = [
        'WRITE CODE EVERY DAY',
        'WHATEVER'
    ];
    b.bundle(function (err, src) {
        var c = { console: { log: log }, require: require };
        function log (msg) {
            t.equal(msg, expected.shift());
        }
        vm.runInNewContext(src, c);
    });
});

test('node: builtins are external with node: true', {
    skip: !isCoreModule('node:fs') || !isCoreModule('node:test')
}, function (t) {
    var b = browserify({
        entries: [ __dirname + '/no_builtins/node-prefix.js' ],
        node: true
    });
    var done = false;
    b.bundle(function (err, src) {
        if (done) return;
        done = true;
        t.error(err);
        if (err) return t.end();
        var ids = [];
        vm.runInNewContext(src, {
            console: { log: function () {} },
            require: function (id) { ids.push(id); }
        });
        t.deepEqual(ids, [ 'node:fs', 'node:test' ]);
        t.end();
    });
});

test('node: builtins are external with builtins: false', {
    skip: !isCoreModule('node:fs') || !isCoreModule('node:test')
}, function (t) {
    var b = browserify({
        entries: [ __dirname + '/no_builtins/node-prefix.js' ],
        builtins: false
    });
    var done = false;
    b.bundle(function (err, src) {
        if (done) return;
        done = true;
        t.error(err);
        if (err) return t.end();
        var ids = [];
        vm.runInNewContext(src, {
            console: { log: function () {} },
            require: function (id) { ids.push(id); }
        });
        t.deepEqual(ids, [ 'node:fs', 'node:test' ]);
        t.end();
    });
});

test('unknown node: names are not treated as builtins', function (t) {
    var b = browserify(__dirname + '/no_builtins/node-prefix-missing.js', { builtins: false });
    var done = false;
    b.bundle(function (err) {
        if (done) return;
        done = true;
        t.ok(err, 'missing core module should cause a bundle error');
        t.end();
    });
});

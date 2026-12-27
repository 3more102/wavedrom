'use strict';

const assert = require('node:assert/strict');
const renderAny = require('../lib/render-any.js');
const skin = require('../skins/default.js');

function labels (source) {
    const svg = renderAny(0, source, skin);
    const groups = [];
    function text (node) {
        return Array.isArray(node) ? node.slice(2).map(text).join('') : String(node);
    }
    function walk (node) {
        if (!Array.isArray(node)) { return; }
        if (node[1] && node[1].class === 'muted') {
            groups.push(node.slice(2).map(text).filter(s => s !== ''));
        }
        node.forEach(walk);
    }
    walk(svg);
    return groups;
}

const wave = [{name: 'clock', wave: 'p...'}];

describe('tick and tock label values', function () {
    it('preserves literal string labels in headers and footers', function () {
        const source = {signal: wave, head: {tick: 'A B C D', tock: 'E F'}, foot: {tick: 'G', tock: 'H I J'}};
        const original = JSON.stringify(source);
        assert.deepEqual(labels(source), [['A', 'B', 'C', 'D'], ['E', 'F'], ['G'], ['H', 'I', 'J']]);
        assert.equal(JSON.stringify(source), original);
    });
    it('preserves literal label arrays without stringifying the list', function () {
        const source = {signal: wave, head: {tick: ['idle', 'run', 'done']}, foot: {tock: ['yes', 'no']}};
        assert.deepEqual(labels(source), [['idle', 'run', 'done'], ['yes', 'no']]);
    });
    it('interprets a numeric start string correctly', function () {
        assert.deepEqual(labels({signal: wave, head: {tick: '3'}}), [['3', '4', '5', '6', '7']]);
    });
    it('preserves requested decimal precision and numeric array steps', function () {
        const expected = [['0.3', '0.4', '0.5', '0.6', '0.7']];
        assert.deepEqual(labels({signal: wave, head: {tick: '3 0.1'}}), expected);
        assert.deepEqual(labels({signal: wave, head: {tick: [3, 0.1]}}), expected);
    });
    it('preserves numeric start, applies horizontal bounds once and does not mutate the source', function () {
        const source = {signal: [{name: 'clock', wave: 'p.......'}], head: {tick: 1}, foot: {tock: -1}, config: {hbounds: [2, 6]}};
        const original = JSON.stringify(source);
        const expected = [['3', '4', '5', '6', '7'], ['1', '2', '3', '4']];
        assert.deepEqual(labels(source), expected);
        assert.equal(JSON.stringify(source), original);
        assert.deepEqual(labels(source), expected);
    });
    it('keeps numeric labels for a one-cycle wave', function () {
        assert.deepEqual(labels({signal: [{name: 'clk', wave: 'p'}], head: {tick: 0}, foot: {tock: 0}}), [['0', '1'], ['0']]);
    });
    it('preserves ordinary numeric and every-nth mark behavior', function () {
        assert.deepEqual(labels({signal: wave, head: {tick: 0, every: 2}, foot: {tock: 1}}), [['0', '2', '4'], ['1', '2', '3', '4']]);
    });
});

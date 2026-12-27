'use strict';

const assert = require('node:assert/strict');
const renderAny = require('../lib/render-any.js');
const skin = require('../skins/default.js');

function waveform (name, d) {
    return {name, wave: ['pw', {d}]};
}

function inspect (source) {
    const svg = renderAny(0, source, skin);
    let x;
    let gridRight;
    const paths = [];
    function visit (node) {
        if (!Array.isArray(node)) { return; }
        const attr = node[1] || {};
        if (attr.id === 'lanes_0') {
            x = Number(attr.transform.match(/translate\(([^,]+),/)[1]);
        }
        if (node[0] === 'line' && /^gmark_\d+_0$/.test(attr.id || '')) {
            gridRight = Math.max(gridRight || 0, attr.x1);
        }
        if (node[0] === 'path' && attr.style === 'fill:none;stroke:#000;stroke-width:1px;') {
            paths.push(attr.d);
        }
        node.forEach(visit);
    }
    visit(svg);
    return {width: svg[1].width, right: svg[1].width - x, gridRight, paths};
}

describe('piece-wise waveform horizontal extent', function () {
    it('fits an all-PW triangle from the existing analog example', function () {
        const diagram = inspect({signal: [waveform('triangle', 'm,0,0 l,2,1 l,2,-1 l,2,1 l,2,-1')]});
        assert.ok(diagram.right > 320, '8 cycles must fit within the viewport');
        assert.equal(diagram.gridRight, 320);
        assert.deepEqual(diagram.paths[0].map(String), ['m','0','0','l','80','-20','l','80','20','l','80','-20','l','80','20']);
    });
    it('uses the longest PW path even beside a shorter digital lane', function () {
        const diagram = inspect({signal: [{name: 'clock', wave: 'p..'}, waveform('analog', 'M 0 0 H 8'), waveform('short', 'm 0 0 h 2')]});
        assert.equal(diagram.paths.length, 2);
        assert.ok(diagram.right > 320);
        assert.equal(diagram.gridRight, 320);
    });
    it('includes horizontal control points and smooth quadratic continuation', function () {
        // The first quadratic reaches x = 5 (half the control point) before
        // returning to x = 0, even though all explicit endpoints are <= 1.
        const diagram = inspect({signal: [waveform('curve', 'M 0 0 Q 10 1 0 0 T 1 0')]});
        assert.ok(diagram.right > 200);
        assert.ok(diagram.gridRight >= 200);
    });
    it('does not mutate array paths or enlarge the diagram on repeat rendering', function () {
        const source = {signal: [waveform('array', ['m', 1, 0, 'l', 2, 1, 'v', -1, 'l', 2, 1, 'v', -1])]};
        const original = JSON.stringify(source);
        const first = inspect(source);
        assert.equal(JSON.stringify(source), original);
        assert.deepEqual(inspect(source), first);
        assert.ok(first.right > 200);
    });
    it('still honors an explicit horizontal width crop', function () {
        const diagram = inspect({signal: [waveform('analog', 'm 0 0 h 8')], config: {hbounds: [0, 2]}});
        assert.equal(diagram.gridRight, 80);
        assert.ok(diagram.right < 100);
    });
    it('does not change digital-only diagram extent', function () {
        const diagram = inspect({signal: [{name: 'clock', wave: 'p...'}]});
        assert.equal(diagram.paths.length, 0);
        assert.equal(diagram.gridRight, 160);
        assert.ok(diagram.right > 160 && diagram.right < 180);
    });
});

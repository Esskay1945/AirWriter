import test from 'node:test';
import assert from 'node:assert/strict';
import { createPinchTracker } from '../pinch.js';
import { addStroke, hasBody, layoutText } from '../handwriting-layout.js';

const aspect = 16 / 9;
function hand(ratio, x = 0.5) {
    const landmarks = Array.from({ length: 21 }, () => ({ x, y: 0.5, z: 0 }));
    landmarks[0].y = 0.75;
    landmarks[4].x = x + ratio * 0.25 / aspect;
    return landmarks;
}

test('pinch thresholds keep drawing stable without extending ink on release', () => {
    const track = createPinchTracker();
    assert.equal(track({ landmarks: hand(0.42), aspect, now: 0 }), 'open');
    assert.equal(track({ landmarks: hand(0.29), aspect, now: 25 }), 'draw');
    assert.equal(track({ landmarks: hand(0.42), aspect, now: 50 }), 'draw');
    assert.equal(track({ landmarks: hand(0.52), aspect, now: 75 }), 'waiting');
    assert.equal(track({ landmarks: hand(0.52), aspect, now: 135 }), 'open');
});

test('brief occlusion recovers while a long occlusion starts a new stroke', () => {
    const track = createPinchTracker();
    assert.equal(track({ landmarks: hand(0.24), aspect, now: 0 }), 'draw');
    assert.equal(track({ aspect, now: 33 }), 'waiting');
    assert.equal(track({ landmarks: hand(0.36, 0.51), aspect, now: 65 }), 'draw');
    assert.equal(track({ landmarks: hand(0.36, 0.53), aspect, now: 210 }), 'draw');
    assert.equal(track({ aspect, now: 240 }), 'waiting');
    assert.equal(track({ landmarks: hand(0.24, 0.74), aspect, now: 335 }), 'restart');
});

function append(glyphs, coordinates) {
    return addStroke(glyphs, coordinates.map(([x, y]) => ({ x, y })));
}

test('join a crossbar across both stems and keep adjacent letters separate', () => {
    let glyphs = append([], [[0.1, 0.2], [0.1, 0.4]]);
    glyphs = append(glyphs, [[0.22, 0.2], [0.22, 0.4]]);
    glyphs = append(glyphs, [[0.1, 0.3], [0.22, 0.3]]);
    assert.equal(glyphs.length, 1);
    assert.equal(glyphs[0].strokes.length, 3);
    glyphs = append(glyphs, [[0.26, 0.2], [0.26, 0.4]]);
    assert.equal(glyphs.length, 2);
});

test('rejoin a late dot and infer reading order, word spaces, and new lines', () => {
    let glyphs = append([], [[0.10, 0.23], [0.10, 0.35]]);
    glyphs = append(glyphs, [[0.15, 0.21], [0.21, 0.35]]);
    glyphs = append(glyphs, [[0.10, 0.52], [0.20, 0.67]]);
    glyphs = append(glyphs, [[0.34, 0.21], [0.43, 0.35]]);
    glyphs = append(glyphs, [[0.102, 0.18]]);
    assert.equal(glyphs.length, 4);
    assert.equal(glyphs.at(-1).strokes.length, 2);
    assert.ok(glyphs.every(hasBody));
    glyphs.forEach((glyph, index) => { glyph.result = { label: String(index) }; });
    const lines = layoutText(glyphs);
    assert.deepEqual(lines.map(line => line.map(({ glyph, space }) => (space ? ' ' : '') + glyph.result.label).join('')),
        ['30 2', '1']);
});

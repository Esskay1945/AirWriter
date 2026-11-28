function height({ top, bottom }) { return bottom - top; }
function width({ left, right }) { return right - left; }
function centerX({ left, right }) { return (left + right) / 2; }
function centerY({ top, bottom }) { return (top + bottom) / 2; }

export function getBounds(points) {
    const bounds = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
    for (const { x, y } of points) {
        bounds.left = Math.min(bounds.left, x);
        bounds.top = Math.min(bounds.top, y);
        bounds.right = Math.max(bounds.right, x);
        bounds.bottom = Math.max(bounds.bottom, y);
    }
    return bounds;
}

function union(a, b) {
    return {
        left: Math.min(a.left, b.left), right: Math.max(a.right, b.right),
        top: Math.min(a.top, b.top), bottom: Math.max(a.bottom, b.bottom)
    };
}

function dimensions(bounds) {
    return Math.max(width(bounds), height(bounds));
}

function canJoin(a, b) {
    const size = Math.max(dimensions(a), dimensions(b));
    const gapX = Math.max(a.left, b.left) - Math.min(a.right, b.right);
    const gapY = Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom);
    const [small, large] = dimensions(a) <= dimensions(b) ? [a, b] : [b, a];

    // A dot can sit above its stem and can be drawn after other characters.
    if (dimensions(small) < size * 0.24 && gapY > 0) {
        return gapY < size * 0.55 && Math.abs(centerX(small) - centerX(large)) < size * 0.24;
    }

    const bounds = union(a, b);
    const separatedStems = width(a) + width(b) < size * 0.30 &&
        Math.abs(centerX(a) - centerX(b)) > size * 0.17;
    return !separatedStems && gapX < size * 0.07 && gapY < size * 0.08 &&
        height(bounds) <= size * 1.35 && width(bounds) <= size * 1.35;
}

export function addStroke(glyphs, points) {
    const bounds = getBounds(points);
    const glyph = { bounds, strokes: [{ points, bounds }] };
    // Compare to the new stroke, not the growing combined bounds, to avoid joining adjacent letters.
    return glyphs.filter(previous => {
        if (previous.correction !== undefined || !canJoin(previous.bounds, bounds)) return true;
        const combined = union(previous.bounds, glyph.bounds);
        const maxSize = Math.max(dimensions(bounds), dimensions(previous.bounds));
        if (dimensions(combined) > 1.6 * maxSize) return true;
        glyph.bounds = combined;
        glyph.strokes.push(...previous.strokes);
        return false;
    }).concat(glyph);
}

export function hasBody(glyph) {
    return dimensions(glyph.bounds) >= 0.022;
}

function median(values) {
    const sorted = values.slice().sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)];
}

export function layoutText(glyphs) {
    const lines = [];
    const recognized = glyphs.filter(glyph => glyph.result && glyph.correction !== '');
    recognized.sort((a, b) => centerY(a.bounds) - centerY(b.bounds));
    for (const glyph of recognized) {
        const bounds = glyph.bounds;
        const y = centerY(bounds);
        const line = lines.find(row => {
            const rowHeight = median(row.glyphs.map(item => height(item.bounds)));
            return Math.abs(y - row.y) <= 0.52 * Math.max(rowHeight, height(bounds), 0.025);
        });
        if (!line) {
            lines.push({ y, glyphs: [glyph] });
        } else {
            line.glyphs.push(glyph);
            line.y = median(line.glyphs.map(item => centerY(item.bounds)));
        }
    }

    return lines.map(({ glyphs: row }) => {
        row.sort((a, b) => a.bounds.left - b.bounds.left);
        const typicalHeight = median(row.map(item => height(item.bounds)));
        return row.map((glyph, index) => ({
            glyph,
            space: index > 0 && glyph.bounds.left - row[index - 1].bounds.right >
                0.52 * Math.max(typicalHeight, 0.03)
        }));
    });
}

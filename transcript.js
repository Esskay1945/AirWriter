import { addStroke, hasBody, layoutText } from './handwriting-layout.js';
import { loadHandwritingModel } from './handwriting-model.js';

const transcript = document.getElementById('recognized-text');
const message = document.getElementById('recognition-status');
const copy = document.getElementById('copy-text');
const dialog = document.getElementById('correct-translation');
const correction = document.getElementById('correct-character');
const guidance = 'Write separate letters. Move down to start a new line.';
let glyphs = [];
let model;
let timer;
let version = 0;
let selected;

function render() {
    const lines = layoutText(glyphs);
    transcript.replaceChildren();
    lines.forEach((line, index) => {
        if (index) transcript.append('\n');
        for (const { glyph, space } of line) {
            const text = glyph.correction ?? glyph.result.label;
            if (space) transcript.append(' ');
            const letter = document.createElement('button');
            letter.type = 'button';
            letter.className = 'recognized-letter';
            if (glyph.correction === undefined && glyph.result.confidence < 0.65) {
                letter.classList.add('uncertain');
            }
            letter.textContent = text;
            letter.setAttribute('aria-label', `Correct ${text}`);
            letter.addEventListener('click', () => {
                selected = glyph;
                dialog.returnValue = '';
                correction.value = text;
                dialog.showModal();
                correction.select();
            });
            transcript.append(letter);
        }
    });
    copy.disabled = !transcript.textContent.trim();
}

dialog.addEventListener('close', () => {
    if (dialog.returnValue === 'save' && glyphs.includes(selected)) {
        selected.correction = correction.value.trim();
        render();
    }
    selected = null;
});
dialog.addEventListener('cancel', () => { dialog.returnValue = 'cancel'; });
copy.addEventListener('click', async () => {
    try {
        await navigator.clipboard.writeText(transcript.textContent);
        message.textContent = 'Copied.';
    } catch {
        message.textContent = 'Copy unavailable. You can select the text on screen.';
    }
});

async function recognize(request) {
    try {
        model ??= loadHandwritingModel();
        const classify = await model;
        if (request !== version) return;
        for (const glyph of glyphs) {
            if (hasBody(glyph)) glyph.result ??= classify(glyph);
        }
        render();
        message.textContent = copy.disabled ? guidance : 'Select a letter to correct it.';
    } catch (error) {
        model = undefined;
        if (request !== version) return;
        console.error('Handwriting recognition failed', error);
        message.textContent = 'Could not load handwriting recognition. Write again to retry.';
    }
}

export function recognizeStroke(points) {
    glyphs = addStroke(glyphs, points);
    clearTimeout(timer);
    const request = ++version;
    message.textContent = 'Reading handwriting…';
    timer = setTimeout(() => recognize(request), 380);
}

export function clearTranscript() {
    clearTimeout(timer);
    version++;
    glyphs = [];
    render();
    message.textContent = guidance;
}

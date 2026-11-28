// Inference for the EMNIST Balanced CNN credited in model/LICENSE and README.md.
const labels = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabdefghnqrt';
const sharedCase = 'CIJKLMOPSUVWXYZ';
const imageSize = 28;

export async function loadHandwritingModel() {
    const response = await fetch(new URL('./model/handwriting.bin', import.meta.url));
    if (!response.ok) throw new Error('Could not download handwriting model');
    const data = new DataView(await response.arrayBuffer());
    let offset = 0;

    function layer(inputs, outputs) {
        const weights = new Float32Array(inputs * outputs);
        const bias = new Float32Array(outputs);
        const scale = data.getFloat32(offset, true);
        offset += 4;
        for (let i = 0; i < weights.length; i++) weights[i] = scale * data.getInt8(offset++);
        for (let i = 0; i < outputs; i++, offset += 4) bias[i] = data.getFloat32(offset, true);
        return { weights, bias };
    }

    const first = layer(9, 32);
    const second = layer(9 * 32, 64);
    const hidden = layer(25 * 64, 128);
    const output = layer(128, labels.length);
    return glyph => {
        const firstPass = convolutionPool(rasterize(glyph), 28, 1, first);
        const secondPass = convolutionPool(firstPass, 13, 32, second);
        const logits = dense(dense(secondPass, hidden).map(value => Math.max(0, value)), output);
        let best = 0;
        for (let i = 1; i < logits.length; i++) {
            if (logits[i] > logits[best]) best = i;
        }
        const total = logits.reduce((sum, score) => sum + Math.exp(score - logits[best]), 0);
        const label = labels[best];
        return {
            label: sharedCase.includes(label) ? label.toLowerCase() : label,
            confidence: 1 / total
        };
    };
}

const raster = document.createElement('canvas');
const rasterSize = imageSize * 3;
raster.width = raster.height = rasterSize;
const rasterCtx = raster.getContext('2d');
const sample = document.createElement('canvas');
sample.width = sample.height = imageSize;
const sampleCtx = sample.getContext('2d', { willReadFrequently: true });

function rasterize({ strokes, bounds }) {
    const width = bounds.right - bounds.left;
    const height = bounds.bottom - bounds.top;
    const scale = 65 / Math.max(width, height);
    const xOffset = (rasterSize - width * scale) / 2 - bounds.left * scale;
    const yOffset = (rasterSize - height * scale) / 2 - bounds.top * scale;

    rasterCtx.clearRect(0, 0, rasterSize, rasterSize);
    rasterCtx.lineWidth = 6;
    rasterCtx.lineCap = rasterCtx.lineJoin = 'round';
    rasterCtx.strokeStyle = rasterCtx.fillStyle = '#fff';
    for (const { points } of strokes) {
        const startX = points[0].x * scale + xOffset;
        const startY = points[0].y * scale + yOffset;
        rasterCtx.beginPath();
        if (points.length === 1) {
            rasterCtx.arc(startX, startY, 3, 0, 2 * Math.PI);
            rasterCtx.fill();
            continue;
        }
        rasterCtx.moveTo(startX, startY);
        for (const point of points.slice(1)) {
            rasterCtx.lineTo(point.x * scale + xOffset, point.y * scale + yOffset);
        }
        rasterCtx.stroke();
    }

    sampleCtx.clearRect(0, 0, imageSize, imageSize);
    sampleCtx.imageSmoothingQuality = 'high';
    sampleCtx.drawImage(raster, 0, 0, imageSize, imageSize);
    const rgba = sampleCtx.getImageData(0, 0, imageSize, imageSize).data;
    const input = new Float32Array(imageSize * imageSize);
    // The original model was trained on transposed EMNIST images.
    for (let y = 0; y < imageSize; y++) {
        for (let x = 0; x < imageSize; x++) {
            input[x * imageSize + y] = rgba[(y * imageSize + x) * 4 + 3] / 255;
        }
    }
    return input;
}

function convolutionPool(input, size, channels, { weights, bias }) {
    const filters = bias.length;
    const pooledSize = Math.floor((size - 2) / 2);
    const pooled = new Float32Array(pooledSize * pooledSize * filters);
    const activation = new Float32Array(filters);
    for (let y = 0; y < pooledSize * 2; y++) {
        for (let x = 0; x < pooledSize * 2; x++) {
            activation.set(bias);
            let weightIndex = 0;
            for (let row = 0; row < 3; row++) {
                const start = ((y + row) * size + x) * channels;
                for (let i = start; i < start + 3 * channels; i++) {
                    const pixel = input[i];
                    for (let f = 0; f < filters; f++) activation[f] += pixel * weights[weightIndex++];
                }
            }
            const cell = (Math.floor(y / 2) * pooledSize + Math.floor(x / 2)) * filters;
            for (let f = 0; f < filters; f++) pooled[cell + f] = Math.max(pooled[cell + f], activation[f]);
        }
    }
    return pooled;
}

function dense(input, { weights, bias }) {
    const result = bias.slice();
    for (let i = 0; i < input.length; i++) {
        const offset = i * bias.length;
        for (let j = 0; j < bias.length; j++) result[j] += input[i] * weights[offset + j];
    }
    return result;
}

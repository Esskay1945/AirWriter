const videoElement = document.getElementById('input-video');
const canvasElement = document.getElementById('output-canvas');
const writingCanvas = document.getElementById('writing-canvas');
const canvasCtx = canvasElement.getContext('2d');
const writingCtx = writingCanvas.getContext('2d');

const statusText = document.getElementById('detection-status');
const gestureText = document.getElementById('gesture-detected');
const fpsVal = document.getElementById('fps-val');
const clearBtn = document.getElementById('clear-btn');
const downloadBtn = document.getElementById('download-btn');
const colorBtns = document.querySelectorAll('.color-btn');
const brushSizeInput = document.getElementById('brush-size');
const gallery = document.getElementById('snapshot-gallery');
const flashOverlay = document.getElementById('flash-effect');

const retryBtn = document.getElementById('manual-start-btn');
const smoothingAlpha = 0.45;
const palmHoldMs = 650;
let lastPoint = null;
let lastGesture = 'None';
let palmStarted = null;
let currentBrushColor = '#ff3e3e';
let currentBrushSize = Number(brushSizeInput.value);
let lastTime = null;

// Store ink in camera coordinates. CSS applies the same centered crop to all three layers.
function sizeToVideo() {
    const width = videoElement.videoWidth;
    const height = videoElement.videoHeight;
    if (!width || !height || (width === writingCanvas.width && height === writingCanvas.height)) return;

    const previous = document.createElement('canvas');
    previous.width = writingCanvas.width;
    previous.height = writingCanvas.height;
    previous.getContext('2d').drawImage(writingCanvas, 0, 0);
    finishStroke();
    canvasElement.width = writingCanvas.width = width;
    canvasElement.height = writingCanvas.height = height;
    writingCtx.drawImage(previous, 0, 0, width, height);
}
videoElement.addEventListener('resize', sizeToVideo);

// Controls
colorBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        colorBtns.forEach(b => {
            b.classList.toggle('active', b === btn);
            b.setAttribute('aria-pressed', String(b === btn));
        });
        currentBrushColor = btn.getAttribute('data-color');
    });
});

brushSizeInput.addEventListener('input', (e) => {
    currentBrushSize = parseInt(e.target.value);
});

function clearCanvas() {
    lastPoint = null;
    writingCtx.clearRect(0, 0, writingCanvas.width, writingCanvas.height);
}

clearBtn.addEventListener('click', clearCanvas);

function triggerScreenshot() {
    // Visual flash
    flashOverlay.classList.remove('trigger');
    void flashOverlay.offsetWidth; // Trigger reflow
    flashOverlay.classList.add('trigger');

    // Download
    const link = document.createElement('a');
    link.download = `air-art-${Date.now()}.png`;
    link.href = writingCanvas.toDataURL();
    link.click();
}

downloadBtn.addEventListener('click', triggerScreenshot);

// Gesture Recognition Logic
function recognizeGesture(landmarks) {
    if (!landmarks) return "None";

    // Gestures check
    const fingerTips = [8, 12, 16, 20];
    const fingerJoints = [6, 10, 14, 18];
    let extendedCount = 0;
    let fistCandidate = true;

    for (let i = 0; i < fingerTips.length; i++) {
        // Extended Check
        if (landmarks[fingerTips[i]].y < landmarks[fingerJoints[i]].y) {
            extendedCount++;
        }
        // Fist Check (Tips below MCP joints)
        const mcpJoint = fingerTips[i] - 3;
        if (landmarks[fingerTips[i]].y < landmarks[mcpJoint].y) {
            fistCandidate = false;
        }
    }

    // Index Finger Pointing Check
    // Index tip (8) above its PIP joint (6) AND other fingers folded
    const isIndexExtended = landmarks[8].y < landmarks[6].y;
    const isMiddleFolded = landmarks[12].y > landmarks[10].y;
    const isRingFolded = landmarks[16].y > landmarks[14].y;
    const isPinkyFolded = landmarks[20].y > landmarks[18].y;

    if (isIndexExtended && isMiddleFolded && isRingFolded && isPinkyFolded) {
        return "Pointing";
    }

    if (fistCandidate && extendedCount === 0) {
        return "Fist";
    }

    if (extendedCount === 4) {
        return "Open Palm";
    }

    return "Unknown";
}

function saveSnapshot() {
    const emptyMsg = gallery.querySelector('.empty-msg');
    if (emptyMsg) emptyMsg.remove();

    const dataURL = writingCanvas.toDataURL();
    const item = document.createElement('div');
    item.className = 'snapshot-item';
    item.innerHTML = `<img src="${dataURL}" alt="Strokes">`;

    gallery.prepend(item);

    if (gallery.children.length > 10) {
        gallery.lastElementChild.remove();
    }
}

function drawPoint(tip) {
    const x = (1 - tip.x) * writingCanvas.width;
    const y = tip.y * writingCanvas.height;
    const scale = Math.max(writingCanvas.clientWidth / writingCanvas.width,
        writingCanvas.clientHeight / writingCanvas.height);
    const size = currentBrushSize / scale;
    writingCtx.beginPath();
    if (lastPoint) {
        const nextX = lastPoint.x + smoothingAlpha * (x - lastPoint.x);
        const nextY = lastPoint.y + smoothingAlpha * (y - lastPoint.y);
        writingCtx.strokeStyle = currentBrushColor;
        writingCtx.lineWidth = size;
        writingCtx.lineCap = 'round';
        writingCtx.moveTo(lastPoint.x, lastPoint.y);
        writingCtx.lineTo(nextX, nextY);
        writingCtx.stroke();
        lastPoint = { x: nextX, y: nextY };
    } else {
        writingCtx.fillStyle = currentBrushColor;
        writingCtx.arc(x, y, size / 2, 0, Math.PI * 2);
        writingCtx.fill();
        lastPoint = { x, y };
    }
}

function finishStroke() {
    if (lastPoint) saveSnapshot();
    lastPoint = null;
}

function setStatus(message, active = false) {
    statusText.textContent = message;
    statusText.className = active ? 'value status-active' : 'value status-inactive';
}

function onResults(results) {
    const now = performance.now();
    if (lastTime !== null && now > lastTime) fpsVal.textContent = Math.round(1000 / (now - lastTime));
    lastTime = now;
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);

    const landmarks = results.multiHandLandmarks?.[0];
    const gesture = recognizeGesture(landmarks);
    gestureText.textContent = gesture;
    setStatus(landmarks ? 'Tracking Active' : 'Searching for hand...', Boolean(landmarks));

    if (landmarks) {
        const mirrored = landmarks.map(point => ({ ...point, x: 1 - point.x }));
        drawConnectors(canvasCtx, mirrored, HAND_CONNECTIONS, { color: '#6c5ce7', lineWidth: 1 });
        drawLandmarks(canvasCtx, mirrored, { color: '#ffffff', lineWidth: 0.5, radius: 1.5 });
    }
    if (gesture === 'Pointing') drawPoint(landmarks[8]);
    else finishStroke();

    if (gesture === 'Open Palm') {
        if (lastGesture !== gesture) palmStarted = now;
        if (palmStarted !== null && now - palmStarted >= palmHoldMs) {
            clearCanvas();
            palmStarted = null;
        }
    }
    if (gesture === 'Fist' && lastGesture !== gesture) triggerScreenshot();
    lastGesture = gesture;
}

let session = null;

function stopCamera() {
    const current = session;
    if (!current) return;
    session = null;
    cancelAnimationFrame(current.frame);
    current.stream?.getTracks().forEach(track => track.stop());
    videoElement.srcObject = null;
    finishStroke();
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
    gestureText.textContent = lastGesture = 'None';
    fpsVal.textContent = '0';
    palmStarted = lastTime = null;
    // The frame loop closes the model after any pending inference finishes.
    if (!current.processing) closeHands(current);
}

function closeHands(current) {
    current.hands?.close().catch(error => console.error('Tracker cleanup failed', error));
}

function showFailure(message) {
    stopCamera();
    setStatus(message);
    retryBtn.hidden = false;
}

async function processFrame(current) {
    if (current !== session) return;
    try {
        if (videoElement.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
            videoElement.currentTime !== current.videoTime) {
            current.videoTime = videoElement.currentTime;
            current.processing = true;
            await current.hands.send({ image: videoElement });
        }
    } catch (error) {
        console.error('Hand tracking failed', error);
        if (session === current) showFailure('Hand tracking failed. Check your connection and retry.');
    } finally {
        current.processing = false;
        if (session !== current) closeHands(current);
    }
    if (session === current) current.frame = requestAnimationFrame(() => processFrame(current));
}

async function initApp() {
    if (session) return;
    retryBtn.hidden = true;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        setStatus('Camera access requires HTTPS or localhost and a camera-capable browser.');
        return;
    }
    if (!window.Hands || !window.drawConnectors || !window.drawLandmarks || !window.HAND_CONNECTIONS) {
        setStatus('Hand tracking could not load. Check your connection and reload.');
        retryBtn.textContent = 'Reload';
        retryBtn.onclick = () => location.reload();
        retryBtn.hidden = false;
        return;
    }

    const current = {};
    session = current;
    setStatus('Starting camera...');
    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            audio: false, video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }
        });
        if (session !== current) {
            stream.getTracks().forEach(track => track.stop());
            return;
        }
        current.stream = stream;
        stream.getVideoTracks()[0].addEventListener('ended', () => {
            if (session === current) showFailure('Camera disconnected. Reconnect it and retry.');
        });
        videoElement.srcObject = stream;
        await videoElement.play();
        if (session !== current) return;
        sizeToVideo();
        setStatus('Loading hand tracker...');
        current.hands = new Hands({
            locateFile: file => new URL(file, document.getElementById('hands-library').src).href
        });
        current.hands.setOptions({
            maxNumHands: 1, modelComplexity: 1, minDetectionConfidence: 0.7, minTrackingConfidence: 0.7
        });
        current.hands.onResults(results => {
            if (session === current) onResults(results);
        });
        processFrame(current);
    } catch (error) {
        if (session !== current) return;
        console.error('Startup failed', error);
        const messages = {
            NotAllowedError: 'Camera access denied. Allow camera access and retry.',
            NotFoundError: 'No camera found. Connect a webcam and retry.',
            NotReadableError: 'Camera unavailable. Close other camera apps and retry.'
        };
        showFailure(messages[error.name] || 'Could not start the camera or tracker. Please retry.');
    }
}

retryBtn.onclick = initApp;
window.addEventListener('pagehide', stopCamera);
window.addEventListener('pageshow', event => { if (event.persisted) initApp(); });
initApp();

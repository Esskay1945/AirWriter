// Different thresholds prevent normal landmark jitter from toggling the pen.
const closeRatio = 0.34;
const openRatio = 0.48;
const releaseDelay = 55;
const trackingGrace = 105;

function distance(a, b, aspect) {
    return Math.hypot((a.x - b.x) * aspect, a.y - b.y, ((a.z ?? 0) - (b.z ?? 0)) * aspect * 0.65);
}

export function createPinchTracker() {
    let pinched = false;
    let lastSeen = null;
    let pushedApart = null;
    let lastTip = null;
    let missing = false;

    return ({ landmarks, aspect, now }) => {
        const expired = pinched && (missing || !landmarks) && now - lastSeen > trackingGrace;
        if (expired) pinched = false;
        if (!landmarks) {
            missing = true;
            return pinched ? 'waiting' : 'open';
        }

        const tip = landmarks[8];
        const palm = Math.max(distance(landmarks[0], landmarks[9], aspect),
            distance(landmarks[5], landmarks[17], aspect));
        const ratio = palm > 0.001 ? distance(landmarks[4], tip, aspect) / palm : Infinity;
        // If tracking returns on a different part of the frame, start a fresh stroke.
        const jumped = pinched && missing && now - lastSeen > 45 &&
            distance(tip, lastTip, aspect) > Math.max(0.045, palm * 0.70);
        const restart = expired || jumped;
        missing = false;
        lastTip = tip;
        lastSeen = now;
        if (restart) pinched = false;

        if (!pinched) {
            pushedApart = null;
            pinched = ratio < closeRatio;
            return pinched ? (restart ? 'restart' : 'draw') : 'open';
        }

        if (ratio <= openRatio) {
            pushedApart = null;
            return 'draw';
        }
        pushedApart ??= now;
        if (ratio > 0.61 || now - pushedApart >= releaseDelay) {
            pinched = false;
            return 'open';
        }
        return 'waiting';
    };
}

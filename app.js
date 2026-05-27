const videoElement = document.getElementById('webcam');
const canvasElement = document.getElementById('output-canvas');
const canvasCtx = canvasElement.getContext('2d');
const startBtn = document.getElementById('start-btn');
const statusText = document.getElementById('status-text');

let audioCtx, delay, feedback, filter;
let isAudioPlaying = false;
let oscillators = {};
let gains = {};
let ripples = [];
let handsAreBound = false;

startBtn.addEventListener('click', () => {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        
        delay = audioCtx.createDelay();
        delay.delayTime.value = 0.8; 
        
        feedback = audioCtx.createGain();
        feedback.gain.value = 0.5; 
        
        filter = audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 800; 
        
        delay.connect(feedback);
        feedback.connect(delay);
        feedback.connect(filter);
        filter.connect(audioCtx.destination);

        isAudioPlaying = true;
        
        startBtn.innerText = "Audio Active";
        startBtn.style.background = "rgba(255, 255, 255, 0.1)";
        startBtn.style.color = "white";
        statusText.innerText = "Bring hands together, then pull apart";
    }
});

function createVoice(id) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = 'sine'; 
    gain.gain.value = 0;
    
    osc.connect(gain);
    gain.connect(audioCtx.destination); 
    gain.connect(delay); 
    
    osc.start();
    oscillators[id] = osc;
    gains[id] = gain;
}

function playChime() {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, audioCtx.currentTime); 
    osc.frequency.exponentialRampToValueAtTime(300, audioCtx.currentTime + 1.5);
    
    gain.gain.setValueAtTime(0.8, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 1.5);
    
    osc.connect(gain);
    gain.connect(delay); 
    gain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 1.5);
}

function getDist(p1, p2) {
    return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
}

const hands = new Hands({
    locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
});

hands.setOptions({
    maxNumHands: 2, 
    modelComplexity: 1,
    minDetectionConfidence: 0.6,
    minTrackingConfidence: 0.6
});

hands.onResults((results) => {
    canvasElement.width = window.innerWidth;
    canvasElement.height = window.innerHeight;
    
    canvasCtx.fillStyle = '#050508'; 
    canvasCtx.fillRect(0, 0, canvasElement.width, canvasElement.height);

    if (isAudioPlaying) {
        ['Hand_0', 'Hand_1'].forEach(id => {
            if (gains[id]) gains[id].gain.setTargetAtTime(0, audioCtx.currentTime, 0.5);
        });
    }

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        let sortedHands = [...results.multiHandLandmarks].sort((a, b) => a[0].x - b[0].x);

        if (sortedHands.length === 2) {
            const p1 = sortedHands[0][9];
            const p2 = sortedHands[1][9]; 
            const dist = getDist(p1, p2);

            const x1 = p1.x * canvasElement.width;
            const y1 = p1.y * canvasElement.height;
            const x2 = p2.x * canvasElement.width;
            const y2 = p2.y * canvasElement.height;

            if (dist < 0.15) {
                handsAreBound = true;
                canvasCtx.beginPath();
                canvasCtx.moveTo(x1, y1);
                canvasCtx.lineTo(x2, y2);
                canvasCtx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
                canvasCtx.lineWidth = 3;
                canvasCtx.shadowColor = '#FFFFFF';
                canvasCtx.shadowBlur = 20;
                canvasCtx.stroke();
            } else if (handsAreBound && dist > 0.25) {
                handsAreBound = false;
                ripples.push({
                    x: (x1 + x2) / 2, 
                    y: (y1 + y2) / 2,
                    radius: 20,
                    opacity: 1.0
                });
                playChime();
            }
        }

        sortedHands.forEach((landmarks, index) => {
            const handId = `Hand_${index}`;
            if (isAudioPlaying && !oscillators[handId]) createVoice(handId);

            const palm = landmarks[9]; 
            const x = palm.x * canvasElement.width;
            const y = palm.y * canvasElement.height;

            const gradient = canvasCtx.createRadialGradient(x, y, 0, x, y, 250);
            if (index === 0) {
                gradient.addColorStop(0, 'rgba(157, 193, 131, 0.6)'); 
                gradient.addColorStop(1, 'rgba(157, 193, 131, 0)');
            } else {
                gradient.addColorStop(0, 'rgba(177, 156, 217, 0.6)'); 
                gradient.addColorStop(1, 'rgba(177, 156, 217, 0)');
            }
            
            canvasCtx.fillStyle = gradient;
            canvasCtx.beginPath();
            canvasCtx.arc(x, y, 250, 0, 2 * Math.PI);
            canvasCtx.fill();

            canvasCtx.fillStyle = 'rgba(255, 255, 255, 0.4)';
            landmarks.forEach(joint => {
                canvasCtx.beginPath();
                canvasCtx.arc(joint.x * canvasElement.width, joint.y * canvasElement.height, 2, 0, 2 * Math.PI);
                canvasCtx.fill();
            });

            if (isAudioPlaying && oscillators[handId]) {
                const baseFreq = index === 0 ? 100 : 400; 
                const freqRange = index === 0 ? 150 : 400; 
                const targetFreq = baseFreq + ((1 - palm.y) * freqRange);
                const targetVol = 0.4; 

                oscillators[handId].frequency.setTargetAtTime(targetFreq, audioCtx.currentTime, 0.2);
                gains[handId].gain.setTargetAtTime(targetVol, audioCtx.currentTime, 0.2);
            }
        });
    }

    for (let i = ripples.length - 1; i >= 0; i--) {
        let r = ripples[i];
        r.radius += 12;
        r.opacity -= 0.015;

        canvasCtx.beginPath();
        canvasCtx.arc(r.x, r.y, r.radius, 0, 2 * Math.PI);
        canvasCtx.strokeStyle = `rgba(255, 255, 255, ${r.opacity})`;
        canvasCtx.lineWidth = 8 * r.opacity; 
        canvasCtx.shadowColor = '#FFFFFF';
        canvasCtx.shadowBlur = 30;
        canvasCtx.stroke();

        if (r.opacity <= 0) ripples.splice(i, 1); 
    }
});

const camera = new Camera(videoElement, {
    onFrame: async () => { await hands.send({image: videoElement}); },
    width: 640, height: 480
});
camera.start();

window.addEventListener('resize', () => {
    canvasElement.width = window.innerWidth;
    canvasElement.height = window.innerHeight;
});
class AudioEngine {
    constructor() {
        this.ctx = null;
        this.buffer = null;
        this.isPlaying = false;
        this.grainPosition = 0; 
        this.playbackRate = 1;  
    }

    async init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
    }

    async recordSample(statusElement) {
        await this.init();
        statusElement.innerText = "🎤 RECORDING... SAY A WORD!";
        statusElement.style.color = "#FF4136";

        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mediaRecorder = new MediaRecorder(stream);
        const chunks = [];

        return new Promise((resolve) => {
            mediaRecorder.ondataavailable = e => chunks.push(e.data);
            mediaRecorder.onstop = async () => {
                statusElement.innerText = "PROCESSING AUDIO...";
                const blob = new Blob(chunks, { type: 'audio/webm' });
                const arrayBuffer = await blob.arrayBuffer();
                this.buffer = await this.ctx.decodeAudioData(arrayBuffer);
                
                statusElement.innerText = "GRANULAR SYNTH ONLINE. RAISE HAND.";
                statusElement.style.color = "#9DC183";
                resolve();
            };
            
            mediaRecorder.start();
            setTimeout(() => {
                mediaRecorder.stop();
                stream.getTracks().forEach(track => track.stop());
            }, 1500); 
        });
    }

    startGranular() {
        if (this.isPlaying) return;
        this.isPlaying = true;
        this.scheduleGrain();
    }

    stopGranular() {
        this.isPlaying = false;
    }

    scheduleGrain() {
        if (!this.isPlaying || !this.buffer) return;

        const source = this.ctx.createBufferSource();
        const gainNode = this.ctx.createGain();

        source.buffer = this.buffer;
        source.playbackRate.value = this.playbackRate;
        const grainSize = 0.1; 
        gainNode.gain.setValueAtTime(0, this.ctx.currentTime);
        gainNode.gain.linearRampToValueAtTime(1, this.ctx.currentTime + grainSize / 2);
        gainNode.gain.linearRampToValueAtTime(0, this.ctx.currentTime + grainSize);

        source.connect(gainNode);
        gainNode.connect(this.ctx.destination);

        const offset = this.grainPosition * (this.buffer.duration - grainSize);
        const safeOffset = Math.max(0, Math.min(offset, this.buffer.duration - grainSize));

        source.start(this.ctx.currentTime, safeOffset, grainSize);

        setTimeout(() => this.scheduleGrain(), (grainSize / 2) * 1000);
    }

    updateParams(x, y) {
        this.playbackRate = 0.5 + (x * 1.5);
        this.grainPosition = y;
    }
}
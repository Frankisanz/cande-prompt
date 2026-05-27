// teleprompter.js - High Performance Scrolling and Voice Tracking Engine

class TeleprompterEngine {
    constructor() {
        // App State
        this.isPlaying = false;
        this.voiceTrackingActive = false;
        this.speedFactor = 15; // default speed (1-100 range)
        this.fontSize = 38; // default reading font size (px)
        this.lineHeight = 1.6;
        this.textAlignment = 'left';
        this.mirrorMode = 'normal'; // normal, mirror-x, mirror-y, mirror-xy
        this.eyeLineHeight = 50; // percentage of viewport height
        this.selectedLanguage = 'es-ES'; // standard default Spanish
        
        // Element references
        this.viewport = null;
        this.content = null;
        this.badgeVoice = null;
        this.floatingControls = null;
        
        // Scrolling variables
        this.currentScrollTop = 0;
        this.targetScrollTop = 0;
        this.lastTime = 0;
        this.animationFrameId = null;
        this.controlsTimeout = null;
        
        // Speech Recognition variables
        this.recognition = null;
        this.scriptWords = []; // array of { text: string, id: number }
        this.currentWordIndex = 0;
        
        // Bind functions
        this.scrollStep = this.scrollStep.bind(this);
    }

    /**
     * Initialize elements and speech recognition
     */
    init(viewportEl, contentEl, badgeVoiceEl, floatingControlsEl) {
        this.viewport = viewportEl;
        this.content = contentEl;
        this.badgeVoice = badgeVoiceEl;
        this.floatingControls = floatingControlsEl;
        
        this.setupKeyboardShortcuts();
        this.setupMouseIdleFade();
        this.setupSpeechRecognition();
        
        // Click on a word to jump directly to it
        this.content.addEventListener('click', (event) => {
            if (event.target.classList.contains('word')) {
                const targetIdx = parseInt(event.target.getAttribute('data-index'), 10);
                if (!isNaN(targetIdx)) {
                    this.jumpToWord(targetIdx);
                }
            }
        });
    }

    /**
     * Setup global keyboard controls
     */
    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (event) => {
            // Only capture keyboard if we are in the Prompter Screen
            const prompterScreen = document.getElementById('screen-prompter');
            if (!prompterScreen || !prompterScreen.classList.contains('active')) return;

            switch (event.code) {
                case 'Space':
                    event.preventDefault();
                    this.togglePlay();
                    break;
                case 'ArrowUp':
                    event.preventDefault();
                    if (event.shiftKey) {
                        this.adjustFontSize(2);
                    } else {
                        this.adjustSpeed(1);
                    }
                    break;
                case 'ArrowDown':
                    event.preventDefault();
                    if (event.shiftKey) {
                        this.adjustFontSize(-2);
                    } else {
                        this.adjustSpeed(-1);
                    }
                    break;
                case 'KeyR':
                    event.preventDefault();
                    this.resetPrompter();
                    break;
                case 'Escape':
                    event.preventDefault();
                    if (typeof window.appController !== 'undefined') {
                        window.appController.switchScreen('dashboard');
                    }
                    break;
            }
        });
    }

    /**
     * Setup UI idle fade control to keep screen clean for stream
     */
    setupMouseIdleFade() {
        const resetFadeTimeout = () => {
            if (!this.floatingControls) return;
            this.floatingControls.classList.remove('hidden');
            document.body.style.cursor = 'default';
            
            clearTimeout(this.controlsTimeout);
            
            // Only hide controls if script is running/scrolling
            if (this.isPlaying || this.voiceTrackingActive) {
                this.controlsTimeout = setTimeout(() => {
                    this.floatingControls.classList.add('hidden');
                    document.body.style.cursor = 'none';
                }, 2500);
            }
        };

        document.addEventListener('mousemove', resetFadeTimeout);
        document.addEventListener('mousedown', resetFadeTimeout);
        document.addEventListener('keydown', resetFadeTimeout);
        
        // Expose trigger for play status changes
        this.resetControlsFade = resetFadeTimeout;
    }

    /**
     * Parse raw text script into word tokens
     */
    loadScriptText(text) {
        if (!text) text = "...";
        
        // Clean text and split by space but keep exact structure for displaying
        // We split by spaces but we want to render it elegantly.
        // A premium way is to wrap all individual words in span elements, while retaining newlines!
        const paragraphs = text.split(/\n/);
        this.content.innerHTML = '';
        this.scriptWords = [];
        let wordCounter = 0;

        paragraphs.forEach((pText) => {
            const p = document.createElement('div');
            p.style.marginBottom = '1.5em';
            p.style.minHeight = '1em';
            
            // Extract words and keep spacing
            const regex = /(\s+)/g;
            const parts = pText.split(regex);
            
            parts.forEach((part) => {
                if (part.trim() === '') {
                    // It's spacing or empty
                    p.appendChild(document.createTextNode(part));
                } else {
                    // It's a word! Wrap it.
                    const span = document.createElement('span');
                    span.className = 'word';
                    span.setAttribute('data-index', wordCounter);
                    span.id = `word-${wordCounter}`;
                    span.textContent = part;
                    
                    // Cleanup word punctuation for matching algorithm
                    const cleanWord = part.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"¡!¿]/g, "");
                    
                    this.scriptWords.push({
                        text: cleanWord,
                        index: wordCounter,
                        element: span
                    });
                    
                    p.appendChild(span);
                    wordCounter++;
                }
            });
            
            this.content.appendChild(p);
        });

        this.currentWordIndex = 0;
        this.updateWordsStyle();
        this.resetPrompter();
    }

    /**
     * Highlight read/active words based on current index
     */
    updateWordsStyle() {
        this.scriptWords.forEach((word) => {
            if (word.index < this.currentWordIndex) {
                word.element.className = 'word read';
            } else if (word.index === this.currentWordIndex) {
                word.element.className = 'word active';
            } else {
                word.element.className = 'word';
            }
        });
    }

    /**
     * Jump to a specific word and sync scroll
     */
    jumpToWord(index) {
        if (index < 0) index = 0;
        if (index >= this.scriptWords.length) index = this.scriptWords.length - 1;
        
        this.currentWordIndex = index;
        this.updateWordsStyle();
        
        // Calculate scroll target for this word
        const activeWordSpan = document.getElementById(`word-${index}`);
        if (activeWordSpan && this.viewport) {
            const viewportHeight = this.viewport.clientHeight;
            const wordTop = activeWordSpan.offsetTop;
            const wordHeight = activeWordSpan.clientHeight;
            
            const target = wordTop - (viewportHeight * (this.eyeLineHeight / 100)) + (wordHeight / 2);
            this.targetScrollTop = Math.max(0, target);
            
            // If not playing, jump instantly
            if (!this.isPlaying && !this.voiceTrackingActive) {
                this.currentScrollTop = this.targetScrollTop;
                this.viewport.scrollTop = this.currentScrollTop;
            }
            
            // Broadcast sync
            if (window.remoteSync) {
                window.remoteSync.sendCommand('SCROLL_TO_WORD', { index, targetScrollTop: this.targetScrollTop });
            }
        }
    }

    /**
     * Play / Pause toggle
     */
    togglePlay(sync = true) {
        if (this.voiceTrackingActive) {
            // Voice tracking has its own play system, but if we manually press play,
            // we toggle voice tracking off and standard play on, or vice versa.
            this.setVoiceTracking(false, sync);
        }
        
        this.isPlaying = !this.isPlaying;
        
        // Update play button text/icon
        const playBtn = document.getElementById('prompter-play-btn');
        if (playBtn) {
            playBtn.innerHTML = this.isPlaying 
                ? '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/></svg>'
                : '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 3 20 12 6 21 6 3"/></svg>';
        }

        if (this.isPlaying) {
            this.lastTime = performance.now();
            this.currentScrollTop = this.viewport.scrollTop;
            if (!this.animationFrameId) {
                this.animationFrameId = requestAnimationFrame(this.scrollStep);
            }
        } else {
            if (this.animationFrameId) {
                cancelAnimationFrame(this.animationFrameId);
                this.animationFrameId = null;
            }
        }

        if (this.resetControlsFade) this.resetControlsFade();

        if (sync && window.remoteSync) {
            window.remoteSync.sendCommand('PLAY', { isPlaying: this.isPlaying });
        }
    }

    /**
     * Toggle voice-activated tracking mode
     */
    setVoiceTracking(active, sync = true) {
        this.voiceTrackingActive = active;
        
        const voiceToggleBtn = document.getElementById('voice-toggle');
        if (voiceToggleBtn) {
            voiceToggleBtn.checked = this.voiceTrackingActive;
        }

        if (this.voiceTrackingActive) {
            // Stop manual scroll play
            if (this.isPlaying) {
                this.isPlaying = false;
                const playBtn = document.getElementById('prompter-play-btn');
                if (playBtn) {
                    playBtn.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 3 20 12 6 21 6 3"/></svg>';
                }
            }
            
            // Start voice recognition
            this.startSpeechRecognition();
            
            this.lastTime = performance.now();
            this.currentScrollTop = this.viewport.scrollTop;
            if (!this.animationFrameId) {
                this.animationFrameId = requestAnimationFrame(this.scrollStep);
            }
            
            if (this.badgeVoice) {
                this.badgeVoice.className = 'indicator-badge voice-active';
            }
        } else {
            this.stopSpeechRecognition();
            if (this.badgeVoice) {
                this.badgeVoice.className = 'indicator-badge';
            }
            
            if (!this.isPlaying && this.animationFrameId) {
                cancelAnimationFrame(this.animationFrameId);
                this.animationFrameId = null;
            }
        }

        if (this.resetControlsFade) this.resetControlsFade();

        if (sync && window.remoteSync) {
            window.remoteSync.sendCommand('VOICE_TRACK', { voiceTrackingActive: this.voiceTrackingActive });
        }
    }

    /**
     * BUTTER SMOOTH Animation Step
     */
    scrollStep(timestamp) {
        if (!this.lastTime) this.lastTime = timestamp;
        const dt = (timestamp - this.lastTime) / 1000; // time elapsed in seconds
        this.lastTime = timestamp;
        
        let shouldContinue = false;

        if (this.isPlaying && !this.voiceTrackingActive) {
            // Auto-scrolling based on speed factor
            // Speed Factor 1-100 translates directly to smooth pixel scrolling
            const speedPxPerSec = this.speedFactor * 3.5; 
            this.currentScrollTop += speedPxPerSec * dt;
            this.viewport.scrollTop = this.currentScrollTop;
            
            // Keep targetScrollTop in sync
            this.targetScrollTop = this.currentScrollTop;
            
            // Stop at bottom
            if (this.viewport.scrollTop >= this.viewport.scrollHeight - this.viewport.clientHeight) {
                this.isPlaying = false;
                this.togglePlay(true);
            }
            shouldContinue = true;
        }
        
        if (this.voiceTrackingActive) {
            // Lerp scrolling to keep current reading word centered
            const diff = this.targetScrollTop - this.currentScrollTop;
            
            if (Math.abs(diff) > 0.5) {
                // Easing lerp factor: 0.08 creates a highly polished smooth cinematic follow
                this.currentScrollTop += diff * 0.06;
                this.viewport.scrollTop = this.currentScrollTop;
            }
            shouldContinue = true;
        }

        if (shouldContinue) {
            this.animationFrameId = requestAnimationFrame(this.scrollStep);
        } else {
            this.animationFrameId = null;
        }
    }

    /**
     * Stop and reset script scrolling to start
     */
    resetPrompter(sync = true) {
        this.isPlaying = false;
        
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
            this.animationFrameId = null;
        }
        
        this.currentScrollTop = 0;
        this.targetScrollTop = 0;
        if (this.viewport) {
            this.viewport.scrollTop = 0;
        }
        
        this.currentWordIndex = 0;
        this.updateWordsStyle();
        
        const playBtn = document.getElementById('prompter-play-btn');
        if (playBtn) {
            playBtn.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 3 20 12 6 21 6 3"/></svg>';
        }

        if (this.voiceTrackingActive) {
            this.setVoiceTracking(false, sync);
        }

        if (sync && window.remoteSync) {
            window.remoteSync.sendCommand('RESET', {});
        }
    }

    /**
     * Adjust text size in view
     */
    adjustFontSize(amount, sync = true) {
        this.fontSize = Math.max(16, Math.min(100, this.fontSize + amount));
        if (this.content) {
            this.content.style.fontSize = `${this.fontSize}px`;
        }
        
        // Update font size display badge
        const badge = document.getElementById('val-font-size');
        if (badge) badge.textContent = `${this.fontSize}px`;
        
        const prompterBadge = document.getElementById('prompter-val-font');
        if (prompterBadge) prompterBadge.textContent = `${this.fontSize}px`;
        
        const inputSize = document.getElementById('input-font-size');
        if (inputSize) inputSize.value = this.fontSize;

        // Re-align scroll position to active word because font size shift changes line heights!
        this.jumpToWord(this.currentWordIndex);

        if (sync && window.remoteSync) {
            window.remoteSync.sendCommand('FONT_SIZE', { fontSize: this.fontSize });
        }
    }

    /**
     * Adjust auto-scrolling speed
     */
    adjustSpeed(amount, sync = true) {
        this.speedFactor = Math.max(1, Math.min(100, this.speedFactor + amount));
        
        const badge = document.getElementById('val-speed');
        if (badge) badge.textContent = this.speedFactor;
        
        const prompterBadge = document.getElementById('prompter-val-speed');
        if (prompterBadge) prompterBadge.textContent = this.speedFactor;
        
        const inputSpeed = document.getElementById('input-speed');
        if (inputSpeed) inputSpeed.value = this.speedFactor;

        // Estimate & update estimated WPM display: 1 factor is roughly ~10 WPM
        const wpmBadge = document.getElementById('val-wpm');
        if (wpmBadge) {
            wpmBadge.textContent = `${this.speedFactor * 8} WPM`;
        }

        if (sync && window.remoteSync) {
            window.remoteSync.sendCommand('SPEED', { speedFactor: this.speedFactor });
        }
    }

    /**
     * Configure text visual alignments
     */
    setAlignment(alignment, sync = true) {
        this.textAlignment = alignment;
        if (this.content) {
            this.content.className = `prompter-content text-${alignment}-align`;
        }

        // Highlight align tabs
        ['left', 'center', 'right'].forEach((align) => {
            const btn = document.getElementById(`align-${align}-btn`);
            if (btn) {
                if (align === alignment) btn.classList.add('btn-toggle-active');
                else btn.classList.remove('btn-toggle-active');
            }
        });

        if (sync && window.remoteSync) {
            window.remoteSync.sendCommand('ALIGN', { textAlignment: this.textAlignment });
        }
    }

    /**
     * Mirror modes logic
     */
    setMirrorMode(mode, sync = true) {
        this.mirrorMode = mode;
        if (this.content) {
            // Remove previous mirror classes
            this.content.classList.remove('mirror-x', 'mirror-y', 'mirror-xy');
            if (mode !== 'normal') {
                this.content.classList.add(mode);
            }
        }

        // Highlight mirror tabs
        ['normal', 'mirror-x', 'mirror-y', 'mirror-xy'].forEach((m) => {
            const btn = document.getElementById(`mirror-${m}-btn`);
            if (btn) {
                if (m === mode) btn.classList.add('btn-toggle-active');
                else btn.classList.remove('btn-toggle-active');
            }
        });

        if (sync && window.remoteSync) {
            window.remoteSync.sendCommand('MIRROR', { mirrorMode: this.mirrorMode });
        }
    }

    /**
     * Eye-line Indicator position adjustments (default 50% / center)
     */
    setEyeLineHeight(percentage, sync = true) {
        this.eyeLineHeight = Math.max(10, Math.min(90, percentage));
        
        const indicator = document.querySelector('.eyeline-indicator');
        if (indicator) {
            indicator.style.top = `${this.eyeLineHeight}%`;
        }
        const pointerLeft = document.querySelector('.eyeline-pointer-left');
        const pointerRight = document.querySelector('.eyeline-pointer-right');
        if (pointerLeft) pointerLeft.style.top = `${this.eyeLineHeight}%`;
        if (pointerRight) pointerRight.style.top = `${this.eyeLineHeight}%`;

        // Update active word position
        this.jumpToWord(this.currentWordIndex);

        if (sync && window.remoteSync) {
            window.remoteSync.sendCommand('EYELINE', { eyeLineHeight: this.eyeLineHeight });
        }
    }

    /**
     * Setup Web Speech API for voice tracing
     */
    setupSpeechRecognition() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            console.warn('Speech Recognition not supported in this browser. Please use Chrome.');
            return;
        }

        this.recognition = new SpeechRecognition();
        this.recognition.continuous = true;
        this.recognition.interimResults = true;
        this.recognition.lang = this.selectedLanguage;

        this.recognition.onresult = (event) => {
            if (!this.voiceTrackingActive) return;

            let transcript = '';
            // We iterate from current resultIndex to check both interim and final results
            for (let i = event.resultIndex; i < event.results.length; ++i) {
                transcript += event.results[i][0].transcript;
            }

            this.processSpeechTranscript(transcript);
        };

        this.recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            if (event.error === 'not-allowed') {
                alert('Micrófono no permitido. Habilita el micrófono para utilizar el seguimiento por voz.');
                this.setVoiceTracking(false);
            }
        };

        this.recognition.onend = () => {
            // Keep microphone alive if we are still in Voice Tracking mode
            if (this.voiceTrackingActive) {
                try {
                    this.recognition.start();
                } catch (e) {
                    // Ignore start error if already running
                }
            }
        };
    }

    /**
     * Start speech recognition
     */
    startSpeechRecognition() {
        if (!this.recognition) return;
        this.recognition.lang = this.selectedLanguage;
        try {
            this.recognition.start();
        } catch (e) {
            // Catch if already started
        }
    }

    /**
     * Stop speech recognition
     */
    stopSpeechRecognition() {
        if (!this.recognition) return;
        try {
            this.recognition.stop();
        } catch (e) {
            // Catch if already stopped
        }
    }

    /**
     * Match spoken text against script word-tokens (Sliding Window Algorithm)
     */
    processSpeechTranscript(transcript) {
        if (!transcript || this.scriptWords.length === 0) return;

        // Clean up transcript
        const cleanSpoken = transcript.toLowerCase()
            .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"¡!¿]/g, "")
            .trim();
        
        const spokenWords = cleanSpoken.split(/\s+/);
        if (spokenWords.length === 0) return;

        // Look-ahead matching algorithm
        // We look ahead up to 15 words from our current word position to see if the speaker spoken any of them.
        const searchRange = 15;
        const startIdx = this.currentWordIndex;
        const endIdx = Math.min(this.scriptWords.length, startIdx + searchRange);

        // We check words in the transcript, starting from the latest ones
        for (let s = Math.max(0, spokenWords.length - 5); s < spokenWords.length; s++) {
            const spokenWord = spokenWords[s];
            if (!spokenWord) continue;

            for (let i = startIdx; i < endIdx; i++) {
                const scriptWord = this.scriptWords[i];
                
                // Perfect or fuzzy match (fuzzy helps with accents/mis-recognitions)
                if (scriptWord.text === spokenWord || this.isFuzzyMatch(scriptWord.text, spokenWord)) {
                    // Match found! Jump directly to this word
                    this.jumpToWord(i);
                    return; // Break to wait for next spoken words
                }
            }
        }
    }

    /**
     * Fuzzy matching helper for minor speech variations
     */
    isFuzzyMatch(w1, w2) {
        if (w1.length < 3 || w2.length < 3) return false;
        
        // Remove standard Spanish accents for cleaner matches
        const normalize = str => str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        const n1 = normalize(w1);
        const n2 = normalize(w2);
        
        if (n1 === n2) return true;
        
        // Levenshtein-like simplified check for speed: if length is similar and prefix matches
        if (Math.abs(n1.length - n2.length) <= 1) {
            // if words are long and differ by 1 char
            let matches = 0;
            const len = Math.min(n1.length, n2.length);
            for (let i = 0; i < len; i++) {
                if (n1[i] === n2[i]) matches++;
            }
            if (matches >= len - 1) return true;
        }
        
        return false;
    }
}

// Global single instance
window.teleprompterEngine = new TeleprompterEngine();

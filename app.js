// app.js - Main Application Orchestrator and Script Library for Cande-Prompt

class AppController {
    constructor() {
        this.scripts = [];
        this.activeScriptId = null;
        this.currentScreen = 'dashboard'; // dashboard, editor, prompter, remote
        
        // Settings defaults
        this.settings = {
            speedFactor: 16,
            fontSize: 38,
            textAlignment: 'left',
            mirrorMode: 'normal',
            eyeLineHeight: 50,
            selectedLanguage: 'es-ES'
        };
    }

    /**
     * Bootstraps the application on DOM ready
     */
    init() {
        this.loadSettings();
        this.loadScripts();
        this.setupEventListeners();
        this.setupRemoteListeners();
        
        // Render initial view
        this.renderScriptsList();
        this.updateStats();
        this.applySettingsToEngine();
        
        // Determine if URL contains '#remote' to open straight in Remote mode
        if (window.location.hash === '#remote') {
            this.switchScreen('remote');
        } else {
            this.switchScreen('dashboard');
        }
    }

    /**
     * Load settings from localStorage
     */
    loadSettings() {
        const stored = localStorage.getItem('cande-prompt-settings');
        if (stored) {
            try {
                this.settings = { ...this.settings, ...JSON.parse(stored) };
            } catch (e) {
                console.error('Failed to parse settings:', e);
            }
        }
        
        // Sync setting form inputs with loaded settings
        document.getElementById('input-speed').value = this.settings.speedFactor;
        document.getElementById('val-speed').textContent = this.settings.speedFactor;
        document.getElementById('val-wpm').textContent = `${this.settings.speedFactor * 8} WPM`;
        
        document.getElementById('input-font-size').value = this.settings.fontSize;
        document.getElementById('val-font-size').textContent = `${this.settings.fontSize}px`;
        
        document.getElementById('input-eyeline').value = this.settings.eyeLineHeight;
        document.getElementById('val-eyeline').textContent = `${this.settings.eyeLineHeight}%`;
        
        document.getElementById('select-lang').value = this.settings.selectedLanguage;
    }

    /**
     * Save settings to localStorage
     */
    saveSettings() {
        localStorage.setItem('cande-prompt-settings', JSON.stringify(this.settings));
    }

    /**
     * Push active settings to teleprompter engine
     */
    applySettingsToEngine() {
        const engine = window.teleprompterEngine;
        if (!engine) return;
        
        engine.speedFactor = parseInt(this.settings.speedFactor, 10);
        engine.fontSize = parseInt(this.settings.fontSize, 10);
        engine.textAlignment = this.settings.textAlignment;
        engine.mirrorMode = this.settings.mirrorMode;
        engine.eyeLineHeight = parseInt(this.settings.eyeLineHeight, 10);
        engine.selectedLanguage = this.settings.selectedLanguage;

        // Apply visual alignment classes
        engine.setAlignment(this.settings.textAlignment, false);
        engine.setMirrorMode(this.settings.mirrorMode, false);
        engine.setEyeLineHeight(this.settings.eyeLineHeight, false);
        
        // Apply styling directly
        if (engine.content) {
            engine.content.style.fontSize = `${engine.fontSize}px`;
        }
    }

    /**
     * Load or initialize script library
     */
    loadScripts() {
        const stored = localStorage.getItem('cande-prompt-scripts');
        if (stored) {
            try {
                this.scripts = JSON.parse(stored);
            } catch (e) {
                console.error('Failed to parse scripts:', e);
            }
        }
        
        // Initialize default welcome script if empty library
        if (this.scripts.length === 0) {
            this.scripts = [{
                id: 'welcome-script',
                title: '¡Bienvenido a Cande-Prompt!',
                text: '¡Hola! Este es un guion de prueba por defecto de Cande-Prompt.\n\nCande-Prompt es un teleprompter web ultra-premium diseñado para ofrecerte el máximo control en tus directos o grabaciones.\n\nPuedes pulsar la BARRA ESPACIADORA para iniciar o pausar el desplazamiento continuo automático de forma ultra-suave.\n\nTambién puedes activar el interruptor de "Seguimiento por Voz" en el panel flotante inferior. Al hacerlo, el micrófono del navegador escuchará tu voz e irá avanzando palabra por palabra a la velocidad exacta en la que hables en español.\n\nSi necesitas cambiar el tamaño de la letra de forma rápida en directo, mantén presionado SHIFT y presiona la flecha ARRIBA o ABAJO de tu teclado. Para reiniciar el guion al principio presiona la tecla R.\n\n¡Importa tus archivos (.txt, .md, .docx o .pdf) arrastrándolos al dashboard y disfruta de tu directo!',
                date: new Date().toISOString(),
                words: 141
            }];
            this.saveScripts();
        }

        // Set first script as active by default
        this.activeScriptId = this.scripts[0].id;
    }

    /**
     * Save scripts array to localStorage
     */
    saveScripts() {
        localStorage.setItem('cande-prompt-scripts', JSON.stringify(this.scripts));
    }

    /**
     * Renders library scripts onto dashboard card container
     */
    renderScriptsList() {
        const container = document.getElementById('scripts-container');
        if (!container) return;

        container.innerHTML = '';
        this.scripts.forEach((script) => {
            const card = document.createElement('div');
            card.className = `script-card ${script.id === this.activeScriptId ? 'active' : ''}`;
            card.onclick = () => this.setActiveScript(script.id);

            const header = document.createElement('div');
            header.className = 'script-card-header';

            const title = document.createElement('h3');
            title.className = 'script-title';
            title.textContent = script.title;

            const actions = document.createElement('div');
            actions.className = 'script-actions';
            
            // Edit button
            const editBtn = document.createElement('button');
            editBtn.className = 'btn btn-secondary btn-icon';
            editBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
            editBtn.onclick = (e) => {
                e.stopPropagation();
                this.setActiveScript(script.id);
                this.switchScreen('editor');
            };

            // Delete button
            const delBtn = document.createElement('button');
            delBtn.className = 'btn btn-danger btn-icon';
            delBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>';
            delBtn.onclick = (e) => {
                e.stopPropagation();
                this.deleteScript(script.id);
            };

            actions.appendChild(editBtn);
            if (this.scripts.length > 1) {
                actions.appendChild(delBtn);
            }

            header.appendChild(title);
            header.appendChild(actions);

            const excerpt = document.createElement('p');
            excerpt.className = 'script-excerpt';
            excerpt.textContent = script.text;

            const footer = document.createElement('div');
            footer.className = 'script-stats-row';

            const dateLabel = document.createElement('span');
            const d = new Date(script.date);
            dateLabel.textContent = d.toLocaleDateString();

            const wordsLabel = document.createElement('span');
            wordsLabel.textContent = `${script.words} palabras`;

            footer.appendChild(dateLabel);
            footer.appendChild(wordsLabel);

            card.appendChild(header);
            card.appendChild(excerpt);
            card.appendChild(footer);

            container.appendChild(card);
        });
    }

    /**
     * Deletes a script and updates view
     */
    deleteScript(id) {
        if (confirm('¿Estás seguro de que deseas eliminar este guion?')) {
            this.scripts = this.scripts.filter(s => s.id !== id);
            if (this.activeScriptId === id) {
                this.activeScriptId = this.scripts[0].id;
            }
            this.saveScripts();
            this.renderScriptsList();
            this.updateStats();
        }
    }

    /**
     * Sets active script
     */
    setActiveScript(id) {
        this.activeScriptId = id;
        this.renderScriptsList();
        this.updateStats();
        
        // Sync script load to active components
        const script = this.scripts.find(s => s.id === id);
        if (script) {
            const editorTextarea = document.getElementById('editor-textarea');
            if (editorTextarea) editorTextarea.value = script.text;
            
            const editorTitle = document.getElementById('editor-title-input');
            if (editorTitle) editorTitle.value = script.title;
            
            // Sync with teleprompter engine
            window.teleprompterEngine.loadScriptText(script.text);
            
            // Broadcast load script command to other screen sync
            if (window.remoteSync) {
                window.remoteSync.sendCommand('LOAD_SCRIPT', {
                    id: script.id,
                    title: script.title,
                    text: script.text
                });
            }
        }
    }

    /**
     * Compute statistics for current active script
     */
    updateStats() {
        const script = this.scripts.find(s => s.id === this.activeScriptId);
        if (!script) return;

        const wpm = this.settings.speedFactor * 8; // ballpark speed index
        const readingTimeMins = Math.ceil(script.words / wpm);

        const badgeWords = document.getElementById('badge-stat-words');
        if (badgeWords) badgeWords.textContent = `${script.words} palabras`;

        const badgeTime = document.getElementById('badge-stat-time');
        if (badgeTime) badgeTime.textContent = `Est. ${readingTimeMins} min`;
    }

    /**
     * Setup user events inputs
     */
    setupEventListeners() {
        // Drag and drop file import
        const dropzone = document.getElementById('import-zone');
        const fileInput = document.getElementById('file-import-input');

        if (dropzone && fileInput) {
            dropzone.onclick = () => fileInput.click();
            
            dropzone.ondragover = (e) => {
                e.preventDefault();
                dropzone.classList.add('dragover');
            };
            
            dropzone.ondragleave = () => {
                dropzone.classList.remove('dragover');
            };
            
            dropzone.ondrop = (e) => {
                e.preventDefault();
                dropzone.classList.remove('dragover');
                if (e.dataTransfer.files.length > 0) {
                    this.importFile(e.dataTransfer.files[0]);
                }
            };

            fileInput.onchange = (e) => {
                if (e.target.files.length > 0) {
                    this.importFile(e.target.files[0]);
                }
            };
        }

        // Settings input adjustments
        document.getElementById('input-speed').addEventListener('input', (e) => {
            this.settings.speedFactor = e.target.value;
            this.saveSettings();
            this.applySettingsToEngine();
        });

        document.getElementById('input-font-size').addEventListener('input', (e) => {
            this.settings.fontSize = e.target.value;
            this.saveSettings();
            this.applySettingsToEngine();
        });

        document.getElementById('input-eyeline').addEventListener('input', (e) => {
            this.settings.eyeLineHeight = e.target.value;
            this.saveSettings();
            this.applySettingsToEngine();
            document.getElementById('val-eyeline').textContent = `${this.settings.eyeLineHeight}%`;
        });

        document.getElementById('select-lang').addEventListener('change', (e) => {
            this.settings.selectedLanguage = e.target.value;
            this.saveSettings();
            this.applySettingsToEngine();
        });

        // Alignment toggles
        ['left', 'center', 'right'].forEach((align) => {
            const btn = document.getElementById(`align-${align}-btn`);
            if (btn) {
                btn.onclick = () => {
                    this.settings.textAlignment = align;
                    this.saveSettings();
                    this.applySettingsToEngine();
                };
            }
        });

        // Mirror toggles
        ['normal', 'mirror-x', 'mirror-y', 'mirror-xy'].forEach((mode) => {
            const btn = document.getElementById(`mirror-${mode}-btn`);
            if (btn) {
                btn.onclick = () => {
                    this.settings.mirrorMode = mode;
                    this.saveSettings();
                    this.applySettingsToEngine();
                };
            }
        });

        // Prompt Screen buttons
        const playBtn = document.getElementById('prompter-play-btn');
        if (playBtn) playBtn.onclick = () => window.teleprompterEngine.togglePlay();

        const resetBtn = document.getElementById('prompter-reset-btn');
        if (resetBtn) resetBtn.onclick = () => window.teleprompterEngine.resetPrompter();

        const exitBtn = document.getElementById('prompter-exit-btn');
        if (exitBtn) exitBtn.onclick = () => this.switchScreen('dashboard');

        const voiceToggle = document.getElementById('voice-toggle');
        if (voiceToggle) {
            voiceToggle.onchange = (e) => {
                window.teleprompterEngine.setVoiceTracking(e.target.checked);
            };
        }

        // Font Adjustment Controls on floating panel
        const fontUpBtn = document.getElementById('font-up-btn');
        if (fontUpBtn) fontUpBtn.onclick = () => window.teleprompterEngine.adjustFontSize(2);

        const fontDownBtn = document.getElementById('font-down-btn');
        if (fontDownBtn) fontDownBtn.onclick = () => window.teleprompterEngine.adjustFontSize(-2);

        const speedUpBtn = document.getElementById('speed-up-btn');
        if (speedUpBtn) speedUpBtn.onclick = () => window.teleprompterEngine.adjustSpeed(1);

        const speedDownBtn = document.getElementById('speed-down-btn');
        if (speedDownBtn) speedDownBtn.onclick = () => window.teleprompterEngine.adjustSpeed(-1);

        // Editor Screen buttons
        const editorSaveBtn = document.getElementById('editor-save-btn');
        if (editorSaveBtn) {
            editorSaveBtn.onclick = () => this.saveEditorChanges();
        }

        const editorCancelBtn = document.getElementById('editor-cancel-btn');
        if (editorCancelBtn) {
            editorCancelBtn.onclick = () => this.switchScreen('dashboard');
        }

        // Open Remote Controller tab button
        const openRemoteBtn = document.getElementById('btn-open-remote');
        if (openRemoteBtn) {
            openRemoteBtn.onclick = () => {
                window.open(`${window.location.origin}${window.location.pathname}#remote`, '_blank');
            };
        }

        // Remote Screen Actions
        const rPlay = document.getElementById('remote-play-btn');
        if (rPlay) {
            rPlay.onclick = () => {
                const playing = !rPlay.classList.contains('btn-primary'); // toggle state
                if (window.remoteSync) {
                    window.remoteSync.sendCommand('REMOTE_TOGGLE_PLAY', { playing });
                }
            };
        }

        const rReset = document.getElementById('remote-reset-btn');
        if (rReset) {
            rReset.onclick = () => {
                if (window.remoteSync) window.remoteSync.sendCommand('REMOTE_RESET', {});
            };
        }

        const rExit = document.getElementById('remote-exit-btn');
        if (rExit) rExit.onclick = () => this.switchScreen('dashboard');

        const rSpeedUp = document.getElementById('remote-speed-up');
        if (rSpeedUp) {
            rSpeedUp.onclick = () => {
                if (window.remoteSync) window.remoteSync.sendCommand('REMOTE_SPEED_ADJUST', { amount: 1 });
            };
        }

        const rSpeedDown = document.getElementById('remote-speed-down');
        if (rSpeedDown) {
            rSpeedDown.onclick = () => {
                if (window.remoteSync) window.remoteSync.sendCommand('REMOTE_SPEED_ADJUST', { amount: -1 });
            };
        }

        const rFontUp = document.getElementById('remote-font-up');
        if (rFontUp) {
            rFontUp.onclick = () => {
                if (window.remoteSync) window.remoteSync.sendCommand('REMOTE_FONT_ADJUST', { amount: 2 });
            };
        }

        const rFontDown = document.getElementById('remote-font-down');
        if (rFontDown) {
            rFontDown.onclick = () => {
                if (window.remoteSync) window.remoteSync.sendCommand('REMOTE_FONT_ADJUST', { amount: -2 });
            };
        }

        const rVoiceToggle = document.getElementById('remote-voice-toggle');
        if (rVoiceToggle) {
            rVoiceToggle.onchange = (e) => {
                if (window.remoteSync) {
                    window.remoteSync.sendCommand('REMOTE_SET_VOICE_TRACKING', { active: e.target.checked });
                }
            };
        }

        // Live editor sync from remote controller screen
        const rEditor = document.getElementById('remote-editor-textarea');
        if (rEditor) {
            rEditor.addEventListener('input', (e) => {
                const text = e.target.value;
                if (window.remoteSync) {
                    window.remoteSync.sendCommand('REMOTE_EDIT_TEXT', { text });
                }
            });
        }
    }

    /**
     * Setup Remote Sync listeners
     */
    setupRemoteListeners() {
        if (!window.remoteSync) return;

        window.remoteSync.addListener((type, data) => {
            const engine = window.teleprompterEngine;
            
            switch (type) {
                // Prompter Receiving Director Controls
                case 'REMOTE_TOGGLE_PLAY':
                    if (this.currentScreen === 'prompter') {
                        engine.togglePlay(false);
                    }
                    break;
                case 'REMOTE_RESET':
                    if (this.currentScreen === 'prompter') {
                        engine.resetPrompter(false);
                    }
                    break;
                case 'REMOTE_SPEED_ADJUST':
                    if (this.currentScreen === 'prompter') {
                        engine.adjustSpeed(data.amount, false);
                    }
                    break;
                case 'REMOTE_FONT_ADJUST':
                    if (this.currentScreen === 'prompter') {
                        engine.adjustFontSize(data.amount, false);
                    }
                    break;
                case 'REMOTE_SET_VOICE_TRACKING':
                    if (this.currentScreen === 'prompter') {
                        engine.setVoiceTracking(data.active, false);
                    }
                    break;
                case 'REMOTE_EDIT_TEXT':
                    // Update active script content live!
                    const script = this.scripts.find(s => s.id === this.activeScriptId);
                    if (script) {
                        script.text = data.text;
                        script.words = data.text.trim().split(/\s+/).filter(w => w.length > 0).length;
                        this.saveScripts();
                        
                        if (this.currentScreen === 'prompter') {
                            engine.loadScriptText(data.text);
                        }
                    }
                    break;

                // Director Tab Syncing states FROM the Prompter Screen
                case 'PLAY':
                    this.syncRemoteViewPlay(data.isPlaying);
                    break;
                case 'RESET':
                    this.syncRemoteViewPlay(false);
                    this.syncRemotePreviewScroll(0);
                    break;
                case 'SPEED':
                    this.settings.speedFactor = data.speedFactor;
                    const rSpeedVal = document.getElementById('remote-val-speed');
                    if (rSpeedVal) rSpeedVal.textContent = data.speedFactor;
                    break;
                case 'FONT_SIZE':
                    this.settings.fontSize = data.fontSize;
                    const rFontVal = document.getElementById('remote-val-font-size');
                    if (rFontVal) rFontVal.textContent = `${data.fontSize}px`;
                    break;
                case 'VOICE_TRACK':
                    this.syncRemoteViewVoice(data.voiceTrackingActive);
                    break;
                case 'LOAD_SCRIPT':
                    // Load script onto director view
                    const rTextarea = document.getElementById('remote-editor-textarea');
                    if (rTextarea) rTextarea.value = data.text;
                    const rTitle = document.getElementById('remote-script-title');
                    if (rTitle) rTitle.textContent = data.title;
                    this.renderRemotePreviewWords(data.text);
                    break;
                case 'SCROLL_TO_WORD':
                    this.syncRemotePreviewScroll(data.index);
                    break;
            }
        });
    }

    /**
     * Renders active words in remote preview screen
     */
    renderRemotePreviewWords(text) {
        const preview = document.getElementById('remote-preview-content');
        if (!preview) return;

        preview.innerHTML = '';
        const words = text.split(/\s+/).filter(w => w.length > 0);
        words.forEach((word, idx) => {
            const span = document.createElement('span');
            span.id = `remote-word-${idx}`;
            span.textContent = word + ' ';
            span.style.opacity = '0.5';
            preview.appendChild(span);
        });
    }

    /**
     * Highlights scroll items on Director's Screen
     */
    syncRemotePreviewScroll(wordIdx) {
        const previewBox = document.getElementById('remote-preview');
        const activeWord = document.getElementById(`remote-word-${wordIdx}`);
        
        if (activeWord && previewBox) {
            // Mark read words
            const children = document.getElementById('remote-preview-content').children;
            for (let i = 0; i < children.length; i++) {
                if (i < wordIdx) {
                    children[i].style.opacity = '0.9';
                    children[i].style.color = '#ffffff';
                } else if (i === wordIdx) {
                    children[i].style.opacity = '1';
                    children[i].style.color = '#06b6d4';
                    children[i].style.fontWeight = 'bold';
                } else {
                    children[i].style.opacity = '0.5';
                    children[i].style.color = '#9ca3af';
                    children[i].style.fontWeight = 'normal';
                }
            }

            // Smooth scroll preview element
            const boxHeight = previewBox.clientHeight;
            const wordTop = activeWord.offsetTop;
            previewBox.scrollTo({
                top: wordTop - (boxHeight / 2),
                behavior: 'smooth'
            });
        }
    }

    /**
     * Synchronizes play button visually in Remote Screen
     */
    syncRemoteViewPlay(isPlaying) {
        const rPlay = document.getElementById('remote-play-btn');
        if (rPlay) {
            if (isPlaying) {
                rPlay.textContent = 'Pausar Desplazamiento';
                rPlay.className = 'btn btn-secondary btn-remote-large';
            } else {
                rPlay.textContent = 'Iniciar Desplazamiento';
                rPlay.className = 'btn btn-primary btn-remote-large';
            }
        }
    }

    /**
     * Syncs voice switch in Remote Screen
     */
    syncRemoteViewVoice(active) {
        const rVoice = document.getElementById('remote-voice-toggle');
        if (rVoice) {
            rVoice.checked = active;
        }
    }

    /**
     * Advanced multiple files format importer (TXT, MD, DOCX, PDF)
     */
    importFile(file) {
        const extension = file.name.split('.').pop().toLowerCase();
        const title = file.name.replace(/\.[^/.]+$/, ""); // strip extension
        
        if (extension === 'docx') {
            const reader = new FileReader();
            reader.onload = (e) => {
                const arrayBuffer = e.target.result;
                if (typeof mammoth !== 'undefined') {
                    mammoth.extractRawText({ arrayBuffer: arrayBuffer })
                        .then((result) => {
                            const text = result.value;
                            this.addNewScript(title, text);
                        })
                        .catch((err) => {
                            console.error('Error parsing DOCX:', err);
                            alert('Error al leer el archivo Word (.docx). Asegúrate de que no esté corrupto.');
                        });
                } else {
                    alert('Librería Mammoth.js no cargada todavía.');
                }
            };
            reader.readAsArrayBuffer(file);
        } else if (extension === 'pdf') {
            const reader = new FileReader();
            reader.onload = (e) => {
                const arrayBuffer = new Uint8Array(e.target.result);
                if (typeof pdfjsLib !== 'undefined') {
                    pdfjsLib.getDocument({ data: arrayBuffer }).promise.then((pdf) => {
                        const maxPages = pdf.numPages;
                        const pagePromises = [];
                        
                        for (let i = 1; i <= maxPages; i++) {
                            pagePromises.push(
                                pdf.getPage(i).then((page) => {
                                    return page.getTextContent().then((textContent) => {
                                        return textContent.items.map(item => item.str).join(' ');
                                    });
                                })
                            );
                        }
                        
                        Promise.all(pagePromises).then((pagesText) => {
                            const text = pagesText.join('\n\n');
                            this.addNewScript(title, text);
                        }).catch((err) => {
                            console.error('Error extracting PDF page text:', err);
                            alert('Error al extraer texto del PDF.');
                        });
                    }).catch((err) => {
                        console.error('Error loading PDF document:', err);
                        alert('Error al procesar el archivo PDF.');
                    });
                } else {
                    alert('Librería PDF.js no cargada todavía.');
                }
            };
            reader.readAsArrayBuffer(file);
        } else {
            // Default plain text importer (TXT, MD)
            const reader = new FileReader();
            reader.onload = (e) => {
                const text = e.target.result;
                this.addNewScript(title, text);
            };
            reader.readAsText(file);
        }
    }

    /**
     * Add and activate a new script in library
     */
    addNewScript(title, text) {
        if (!text || text.trim() === '') {
            alert('El archivo cargado no contiene texto legible.');
            return;
        }

        const words = text.trim().split(/\s+/).filter(w => w.length > 0).length;
        const newScript = {
            id: `script-${Date.now()}`,
            title: title,
            text: text,
            date: new Date().toISOString(),
            words: words
        };

        this.scripts.unshift(newScript);
        this.saveScripts();
        
        // Set active and render
        this.setActiveScript(newScript.id);
        this.renderScriptsList();
        this.updateStats();
    }

    /**
     * Editor save button actions
     */
    saveEditorChanges() {
        const text = document.getElementById('editor-textarea').value;
        const title = document.getElementById('editor-title-input').value || 'Guion sin título';
        const words = text.trim().split(/\s+/).filter(w => w.length > 0).length;

        const scriptIndex = this.scripts.findIndex(s => s.id === this.activeScriptId);
        if (scriptIndex !== -1) {
            this.scripts[scriptIndex].text = text;
            this.scripts[scriptIndex].title = title;
            this.scripts[scriptIndex].words = words;
            this.scripts[scriptIndex].date = new Date().toISOString();
            
            this.saveScripts();
            this.setActiveScript(this.activeScriptId);
            this.renderScriptsList();
            this.updateStats();
            this.switchScreen('dashboard');
        }
    }

    /**
     * Navigation Switch Screen
     */
    switchScreen(screenName) {
        this.currentScreen = screenName;

        // Hide all screens
        ['dashboard', 'editor', 'prompter', 'remote'].forEach((s) => {
            const el = document.getElementById(`screen-${s}`);
            if (el) {
                el.classList.remove('active');
            }
        });

        // Show active screen
        const target = document.getElementById(`screen-${screenName}`);
        if (target) {
            target.classList.add('active');
        }

        // Adjust body heights/overflow rules per screen
        if (screenName === 'prompter') {
            document.body.style.overflow = 'hidden';
            
            // Auto start active script rendering
            const activeScript = this.scripts.find(s => s.id === this.activeScriptId);
            if (activeScript) {
                window.teleprompterEngine.init(
                    document.getElementById('prompter-viewport'),
                    document.getElementById('prompter-content'),
                    document.getElementById('badge-voice-indicator'),
                    document.getElementById('prompter-floating-controls')
                );
                
                this.applySettingsToEngine();
                window.teleprompterEngine.loadScriptText(activeScript.text);
            }

            // Trigger countdown first
            this.startCountdown(() => {
                // start automatic playing or mic
                if (this.settings.selectedLanguage) {
                    // Loaded settings
                }
            });

        } else if (screenName === 'remote') {
            document.body.style.overflow = 'auto';
            // Sync current script layout on Director tab boot
            const activeScript = this.scripts.find(s => s.id === this.activeScriptId);
            if (activeScript) {
                const rTextarea = document.getElementById('remote-editor-textarea');
                if (rTextarea) rTextarea.value = activeScript.text;
                const rTitle = document.getElementById('remote-script-title');
                if (rTitle) rTitle.textContent = activeScript.title;
                this.renderRemotePreviewWords(activeScript.text);
            }
            
            // Sync settings badge visually
            const rSpeedVal = document.getElementById('remote-val-speed');
            if (rSpeedVal) rSpeedVal.textContent = this.settings.speedFactor;
            
            const rFontVal = document.getElementById('remote-val-font-size');
            if (rFontVal) rFontVal.textContent = `${this.settings.fontSize}px`;

        } else {
            document.body.style.overflow = 'auto';
            // Stop speech and prompter loops on dashboard/editor
            if (window.teleprompterEngine) {
                window.teleprompterEngine.resetPrompter(false);
            }
        }
    }

    /**
     * Cinematic count down overlay logic
     */
    startCountdown(callback) {
        const overlay = document.getElementById('countdown-box');
        const numEl = document.getElementById('countdown-num');
        if (!overlay || !numEl) {
            callback();
            return;
        }

        overlay.classList.add('active');
        let count = 3;
        numEl.textContent = count;

        const interval = setInterval(() => {
            count--;
            if (count > 0) {
                numEl.textContent = count;
            } else if (count === 0) {
                numEl.textContent = "¡ACCION!";
            } else {
                clearInterval(interval);
                overlay.classList.remove('active');
                callback();
            }
        }, 1000);
    }
}

// Instantiate and bind to window load
window.appController = new AppController();
window.addEventListener('DOMContentLoaded', () => {
    window.appController.init();
});

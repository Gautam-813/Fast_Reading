// Flash Read - Speed Reading Trainer
class FlashReadApp {
    constructor() {
        this.state = 'IDLE';
        this.words = [];
        this.currentWordIndex = 0;
        this.wpm = 250;
        this.timer = null;
        this.startTime = null;
        this.currentTheme = 'dark';
        this.mouseTrail = [];
        this.ripples = [];
        
        // DOM Elements
        this.elements = {
            // Input section
            textInput: document.getElementById('textInput'),
            charCount: document.getElementById('charCount'),
            clearBtn: document.getElementById('clearBtn'),
            inputSection: document.getElementById('inputSection'),

            // Reader section
            readerSection: document.getElementById('readerSection'),
            wordLeft: document.getElementById('wordLeft'),
            wordOrp: document.getElementById('wordOrp'),
            wordRight: document.getElementById('wordRight'),
            progressFill: document.getElementById('progressFill'),
            wordPosition: document.getElementById('wordPosition'),
            timeRemaining: document.getElementById('timeRemaining'),

            // Controls
            wpmSlider: document.getElementById('wpmSlider'),
            wpmValue: document.getElementById('wpmValue'),
            currentWPM: document.getElementById('currentWPM'),
            wordCount: document.getElementById('wordCount'),
            startBtn: document.getElementById('startBtn'),
            pauseBtn: document.getElementById('pauseBtn'),
            resumeBtn: document.getElementById('resumeBtn'),
            resetBtn: document.getElementById('resetBtn'),

            // Preset buttons
            presetBtns: document.querySelectorAll('.preset-btn'),

            // Mode buttons
            modeBtns: document.querySelectorAll('.mode-btn'),

            // Live speed display elements
            currentSpeedValue: document.getElementById('currentSpeedValue'),
            currentLevel: document.getElementById('currentLevel'),
            nextTargetWPM: document.getElementById('nextTargetWPM'),
            learningProgress: document.getElementById('learningProgress'),

            // Theme controls
            themeToggle: document.getElementById('themeToggle'),
            themeBtn: document.getElementById('themeBtn'),
            themeIcon: document.getElementById('themeIcon'),
            themeDropdown: document.getElementById('themeDropdown'),
            themeOptions: document.querySelectorAll('.theme-option')
        };

        // Learning mode properties
        this.learningMode = false;
        this.userLevel = 1; // Starting level
        this.sessionCount = 0; // Number of completed sessions
        this.successfulSessions = 0; // Consecutive successful sessions
        this.currentTargetWPM = 150; // Starting WPM for learning mode
        
        this.init();
    }
    
    init() {
        this.loadFromStorage();
        this.initializeTheme();
        this.bindEvents();
        this.initializeMouseEffects();
        this.updateUI();
        this.initializeLearningMode();
    }
    
    // Initialize learning mode
    initializeLearningMode() {
        // Load learning mode settings if they exist
        const learningData = JSON.parse(localStorage.getItem('flashReadLearningData') || '{}');

        this.userLevel = learningData.userLevel || 1;
        this.sessionCount = learningData.sessionCount || 0;
        this.successfulSessions = learningData.successfulSessions || 0;
        this.currentTargetWPM = learningData.currentTargetWPM || 150;

        // Update UI to reflect current learning state
        if (this.learningMode) {
            this.wpm = this.currentTargetWPM;
            this.elements.wpmSlider.value = this.wpm;
            this.updateWPMDisplay();
        }

        // Update live speed display
        this.updateLiveSpeedDisplay();
    }

    // Word Parser with ORP calculation
    parseText(text) {
        if (!text || text.trim() === '') {
            return [];
        }

        // Split text into words, preserving punctuation
        const wordRegex = /(\b[^\s]+\b)/g;
        const matches = text.match(wordRegex) || [];

        return matches.map(word => {
            // Clean word and calculate ORP
            const cleanWord = word.replace(/[^\w]/g, '');
            const orpIndex = this.calculateORP(cleanWord);

            return {
                text: word,
                cleanText: cleanWord,
                orpIndex: orpIndex,
                hasPunctuation: /[.,!?;:]$/.test(word),
                isEndOfSentence: /[.!?]$/.test(word),
                delay: this.calculateDelay(word)
            };
        });
    }
    
    // ORP (Optimal Recognition Point) calculation
    calculateORP(word) {
        if (!word || word.length === 0) return 0;
        
        // ORP formula: Math.max(1, Math.round(word.length * 0.35))
        const orpIndex = Math.max(1, Math.round(word.length * 0.35));
        return Math.min(orpIndex, word.length - 1);
    }
    
    // Calculate timing delay based on punctuation
    calculateDelay(word) {
        const baseDelay = 60000 / this.wpm; // Base delay in milliseconds

        if (/[.,!?;:]$/.test(word)) {
            if (/[.!?]$/.test(word)) {
                // End of sentence - 100% delay increase
                return baseDelay * 2;
            } else {
                // Comma or other punctuation - 30% delay increase
                return baseDelay * 1.3;
            }
        }

        return baseDelay;
    }

    // Determine if in learning mode
    isInLearningMode() {
        return this.learningMode;
    }

    // Set learning mode
    setLearningMode(enabled) {
        this.learningMode = enabled;

        if (enabled) {
            // Set initial WPM for learning mode based on user's progress
            this.wpm = this.currentTargetWPM;
            this.elements.wpmSlider.value = this.wpm;
            this.updateWPMDisplay();

            // Disable manual WPM adjustment when in learning mode
            this.elements.wpmSlider.disabled = true;
            this.elements.presetBtns.forEach(btn => {
                btn.disabled = true;
            });
        } else {
            // Re-enable manual controls
            this.elements.wpmSlider.disabled = false;
            this.elements.presetBtns.forEach(btn => {
                btn.disabled = false;
            });
        }

        // Update live speed display to show/hide learning progress
        this.updateLiveSpeedDisplay();

        this.saveToStorage();
    }

    // Advance to next level in learning mode
    advanceLearningLevel() {
        if (!this.learningMode) return;

        this.userLevel++;
        this.successfulSessions = 0; // Reset consecutive successes for new level

        // Calculate new target WPM based on level (increase by 10-25 WPM per level)
        const increment = Math.min(25, 10 + Math.floor(this.userLevel / 3)); // Start with smaller increases, grow over time
        this.currentTargetWPM += increment;

        // Cap the WPM at a reasonable maximum
        this.currentTargetWPM = Math.min(this.currentTargetWPM, 800);

        // Update current WPM to the new target
        this.wpm = this.currentTargetWPM;
        this.elements.wpmSlider.value = this.wpm;
        this.updateWPMDisplay();

        // Show achievement message
        this.showMessage(`Congratulations! You've advanced to Level ${this.userLevel} (${this.currentTargetWPM} WPM)`, 'success');

        // Update live speed display
        this.updateLiveSpeedDisplay();

        // Save progress
        this.saveLearningProgress();
    }

    // Record a successful session
    recordSuccessfulSession() {
        if (!this.learningMode) return;

        this.sessionCount++;
        this.successfulSessions++;

        // Check if we should advance to the next level
        // For example, advance after 3 consecutive successful sessions at current level
        if (this.successfulSessions >= 3) {
            this.advanceLearningLevel();
        } else {
            // Save progress without advancing
            this.saveLearningProgress();
        }
    }

    // Reset successful sessions counter (when user struggles)
    resetSuccessfulSessions() {
        if (!this.learningMode) return;

        this.successfulSessions = 0;
        this.saveLearningProgress();
    }

    // Save learning progress to localStorage
    saveLearningProgress() {
        const learningData = {
            userLevel: this.userLevel,
            sessionCount: this.sessionCount,
            successfulSessions: this.successfulSessions,
            currentTargetWPM: this.currentTargetWPM,
            timestamp: Date.now()
        };

        localStorage.setItem('flashReadLearningData', JSON.stringify(learningData));
    }
    
    // Format word with fixed ORP position
    formatWordWithORP(wordData) {
        const { text, orpIndex } = wordData;
        
        if (orpIndex >= 0 && orpIndex < text.length) {
            const leftPart = text.substring(0, orpIndex);
            const orpLetter = text.substring(orpIndex, orpIndex + 1);
            const rightPart = text.substring(orpIndex + 1);
            
            return {
                left: leftPart,
                orp: orpLetter,
                right: rightPart
            };
        }
        
        // Fallback for single character words
        return {
            left: '',
            orp: text,
            right: ''
        };
    }
    
    // State Machine
    setState(newState) {
        const oldState = this.state;
        this.state = newState;
        
        console.log(`State changed: ${oldState} → ${newState}`);
        this.updateUI();
        
        // Handle state transitions
        switch (newState) {
            case 'RUNNING':
                this.startReading();
                break;
            case 'PAUSED':
                this.pauseReading();
                break;
            case 'COMPLETED':
                this.completeReading();
                break;
            case 'IDLE':
                this.resetReading();
                break;
        }
    }
    
    // Reading Engine
    startReading() {
        if (this.words.length === 0) {
            this.showMessage('Please paste some text to start reading.');
            return;
        }
        
        this.startTime = Date.now();
        this.displayNextWord();
    }
    
    displayNextWord() {
        if (this.state !== 'RUNNING') return;
        
        if (this.currentWordIndex >= this.words.length) {
            this.setState('COMPLETED');
            return;
        }
        
        const wordData = this.words[this.currentWordIndex];
        const formattedWord = this.formatWordWithORP(wordData);
        
        // Update display with fixed ORP positioning
        const wordContainer = document.querySelector('.word-container');
        wordContainer.classList.add('word-change');
        
        this.elements.wordLeft.textContent = formattedWord.left;
        this.elements.wordOrp.textContent = formattedWord.orp;
        this.elements.wordRight.textContent = formattedWord.right;
        
        // Reset ORP color in case it was changed for completion
        this.elements.wordOrp.style.color = '';
        
        setTimeout(() => {
            wordContainer.classList.remove('word-change');
        }, 300);
        
        this.updateProgress();
        this.updateStats();
        
        // Schedule next word
        this.timer = setTimeout(() => {
            this.currentWordIndex++;
            this.displayNextWord();
        }, wordData.delay);
    }
    
    pauseReading() {
        if (this.timer) {
            clearTimeout(this.timer);
            this.timer = null;
        }

        // If user pauses frequently during a session, it might indicate difficulty
        // Reset successful sessions counter to prevent advancement when struggling
        if (this.isInLearningMode() && this.currentWordIndex > 0) {
            // Only reset if user has progressed somewhat into the session
            const progressPercentage = (this.currentWordIndex / this.words.length) * 100;
            if (progressPercentage < 70) { // If less than 70% through, consider it a struggle
                this.resetSuccessfulSessions();
            }
        }
    }
    
    resumeReading() {
        if (this.state === 'PAUSED') {
            this.setState('RUNNING');
        }
    }
    
    resetReading() {
        if (this.timer) {
            clearTimeout(this.timer);
            this.timer = null;
        }

        this.currentWordIndex = 0;
        this.startTime = null;

        // Reset display
        this.elements.wordLeft.textContent = '';
        this.elements.wordOrp.textContent = 'Ready';
        this.elements.wordRight.textContent = '';
        this.elements.wordOrp.style.color = '';

        // If in learning mode and resetting mid-session, consider it a struggle
        if (this.isInLearningMode() && this.words.length > 0) {
            const progressPercentage = (this.currentWordIndex / this.words.length) * 100;
            if (progressPercentage > 0 && progressPercentage < 70) {
                this.resetSuccessfulSessions();
            }
        }

        this.updateUI();
    }
    
    completeReading() {
        if (this.timer) {
            clearTimeout(this.timer);
            this.timer = null;
        }

        const totalTime = (Date.now() - this.startTime) / 1000;
        const actualWPM = Math.round((this.words.length / totalTime) * 60);

        this.elements.wordLeft.textContent = '';
        this.elements.wordOrp.textContent = '🎉';
        this.elements.wordRight.textContent = `Complete! ${actualWPM} WPM`;
        this.elements.wordOrp.style.color = 'var(--success-color)';

        // Record successful session if in learning mode
        if (this.isInLearningMode()) {
            this.recordSuccessfulSession();
        }

        this.saveToStorage();

        // Auto-reset after 3 seconds
        setTimeout(() => {
            this.setState('IDLE');
        }, 3000);
    }
    
    // UI Updates
    updateUI() {
        const { state } = this;

        // Update button visibility
        this.elements.startBtn.style.display = state === 'IDLE' ? 'flex' : 'none';
        this.elements.pauseBtn.style.display = state === 'RUNNING' ? 'flex' : 'none';
        this.elements.resumeBtn.style.display = state === 'PAUSED' ? 'flex' : 'none';

        // Update section visibility
        const showReader = state !== 'IDLE';
        this.elements.inputSection.style.display = showReader ? 'none' : 'block';
        this.elements.readerSection.style.display = showReader ? 'block' : 'none';

        // Update stats with animation
        this.updateStatWithAnimation('currentWPM', this.wpm);
        this.updateStatWithAnimation('wordCount', this.words.length);

        // Update live speed display
        this.updateLiveSpeedDisplay();

        // Show reading mode indicator
        this.showReadingModeIndicator(state);
    }
    
    updateStatWithAnimation(elementId, value) {
        const element = this.elements[elementId];
        if (element && element.textContent !== value.toString()) {
            element.textContent = value;
            element.classList.add('updated');
            setTimeout(() => element.classList.remove('updated'), 500);
        }
    }

    // Update live speed display
    updateLiveSpeedDisplay() {
        // Update current speed display
        if (this.elements.currentSpeedValue) {
            this.elements.currentSpeedValue.textContent = this.wpm;
        }

        // Show/hide learning progress based on mode
        if (this.elements.learningProgress) {
            if (this.learningMode) {
                this.elements.learningProgress.style.display = 'flex';

                // Update level info
                if (this.elements.currentLevel) {
                    this.elements.currentLevel.textContent = this.userLevel;
                }

                // Calculate and show next target WPM
                if (this.elements.nextTargetWPM) {
                    // Calculate next target based on current level
                    const increment = Math.min(25, 10 + Math.floor(this.userLevel / 3));
                    const nextTarget = this.currentTargetWPM + increment;
                    this.elements.nextTargetWPM.textContent = Math.min(nextTarget, 800);
                }
            } else {
                this.elements.learningProgress.style.display = 'none';
            }
        }
    }
    
    showReadingModeIndicator(state) {
        let indicator = document.querySelector('.reading-mode');
        if (!indicator) {
            indicator = document.createElement('div');
            indicator.className = 'reading-mode';
            document.body.appendChild(indicator);
        }
        
        switch (state) {
            case 'RUNNING':
                indicator.textContent = '📖 Reading Mode';
                indicator.classList.add('show');
                break;
            case 'PAUSED':
                indicator.textContent = '⏸ Paused';
                indicator.classList.add('show');
                break;
            case 'COMPLETED':
                indicator.textContent = '🎉 Complete!';
                indicator.classList.add('show');
                break;
            default:
                indicator.classList.remove('show');
        }
    }
    
    updateProgress() {
        const progress = (this.currentWordIndex / this.words.length) * 100;
        this.elements.progressFill.style.width = `${progress}%`;
        
        this.elements.wordPosition.textContent = `${this.currentWordIndex + 1} / ${this.words.length}`;
    }
    
    updateStats() {
        if (this.startTime && this.currentWordIndex > 0) {
            const elapsed = (Date.now() - this.startTime) / 1000;
            const remainingWords = this.words.length - this.currentWordIndex;
            const avgTimePerWord = elapsed / this.currentWordIndex;
            const remainingSeconds = Math.round(remainingWords * avgTimePerWord);
            
            const minutes = Math.floor(remainingSeconds / 60);
            const seconds = remainingSeconds % 60;
            this.elements.timeRemaining.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        }
    }
    
    // Event Handlers
    bindEvents() {
        // Text input
        this.elements.textInput.addEventListener('input', (e) => {
            window.performanceOptimizer.debounce(() => {
                this.updateCharCount();
                this.saveToStorage();
            }, 300, 'textInput');
        });

        this.elements.clearBtn.addEventListener('click', () => {
            this.elements.textInput.value = '';
            this.updateCharCount();
            this.saveToStorage();
        });

        // Mode selection
        this.elements.modeBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const mode = btn.dataset.mode;

                // Update active button
                this.elements.modeBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                // Set the mode
                if (mode === 'learning') {
                    this.setLearningMode(true);
                    this.showMessage('Learning Mode: Speed will gradually increase as you improve!', 'success');
                } else {
                    this.setLearningMode(false);
                    this.showMessage('Normal Mode: Adjust speed manually', 'success');
                }
            });
        });

        // WPM controls
        this.elements.wpmSlider.addEventListener('input', (e) => {
            // Only allow manual adjustment when not in learning mode
            if (!this.isInLearningMode()) {
                this.wpm = parseInt(e.target.value);
                this.updateWPMDisplay();

                // Recalculate delays if currently reading
                if (this.words.length > 0) {
                    this.words = this.parseText(this.elements.textInput.value);
                }

                this.saveToStorage();
            }
        });

        // Preset buttons
        this.elements.presetBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                // Only allow preset changes when not in learning mode
                if (!this.isInLearningMode()) {
                    const presetWPM = parseInt(btn.dataset.wpm);
                    this.wpm = presetWPM;
                    this.elements.wpmSlider.value = presetWPM;
                    this.updateWPMDisplay();
                    this.updatePresetButtons(btn);

                    if (this.words.length > 0) {
                        this.words = this.parseText(this.elements.textInput.value);
                    }

                    this.saveToStorage();
                }
            });
        });

        // Control buttons
        this.elements.startBtn.addEventListener('click', () => {
            const text = this.elements.textInput.value.trim();
            if (!text) {
                this.showMessage('Please paste some text to start reading.');
                return;
            }

            this.words = this.parseText(text);
            this.currentWordIndex = 0;

            // Reset ORP color
            this.elements.wordOrp.style.color = '';

            this.setState('RUNNING');
        });

        this.elements.pauseBtn.addEventListener('click', () => {
            this.setState('PAUSED');
        });

        this.elements.resumeBtn.addEventListener('click', () => {
            this.setState('RUNNING');
        });

        this.elements.resetBtn.addEventListener('click', () => {
            this.setState('IDLE');
        });

        // Theme controls
        this.elements.themeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleThemeDropdown();
        });

        this.elements.themeOptions.forEach(option => {
            option.addEventListener('click', () => {
                const theme = option.dataset.theme;
                this.setTheme(theme);
                this.closeThemeDropdown();
            });
        });

        // Close dropdown when clicking outside
        document.addEventListener('click', () => {
            this.closeThemeDropdown();
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            switch (e.key) {
                case ' ':
                    e.preventDefault();
                    if (this.state === 'RUNNING') {
                        this.setState('PAUSED');
                    } else if (this.state === 'PAUSED') {
                        this.setState('RUNNING');
                    } else if (this.state === 'IDLE') {
                        this.elements.startBtn.click();
                    }
                    break;
                case 'Escape':
                    this.setState('IDLE');
                    this.closeThemeDropdown();
                    break;
                case 'ArrowUp':
                    e.preventDefault();
                    // Only allow manual adjustment when not in learning mode
                    if (!this.isInLearningMode()) {
                        this.adjustWPM(10);
                    }
                    break;
                case 'ArrowDown':
                    e.preventDefault();
                    // Only allow manual adjustment when not in learning mode
                    if (!this.isInLearningMode()) {
                        this.adjustWPM(-10);
                    }
                    break;
                case 't':
                case 'T':
                    e.preventDefault();
                    this.cycleTheme();
                    break;
            }
        });
    }
    
    // Helper Methods
    updateCharCount() {
        const count = this.elements.textInput.value.length;
        this.elements.charCount.textContent = `${count} characters`;
    }
    
    updateWPMDisplay() {
        this.elements.wpmValue.textContent = `${this.wpm} WPM`;
        this.elements.currentWPM.textContent = this.wpm;
    }
    
    updatePresetButtons(activeBtn) {
        this.elements.presetBtns.forEach(btn => {
            btn.classList.toggle('active', btn === activeBtn);
        });
    }
    
    adjustWPM(delta) {
        const newWPM = Math.max(100, Math.min(1000, this.wpm + delta));
        this.wpm = newWPM;
        this.elements.wpmSlider.value = newWPM;
        this.updateWPMDisplay();
        
        if (this.words.length > 0) {
            this.words = this.parseText(this.elements.textInput.value);
        }
        
        this.saveToStorage();
    }
    
    showMessage(message, type = 'error') {
        ErrorHandler.showUserMessage(message, type);
    }
    
    // Theme System
    initializeTheme() {
        const savedTheme = localStorage.getItem('flashReadTheme') || 'dark';
        this.setTheme(savedTheme);
    }
    
    setTheme(theme) {
        this.currentTheme = theme;
        document.documentElement.setAttribute('data-theme', theme);
        
        // Update theme icon
        const icons = {
            dark: '🌙',
            light: '☀️',
            sepia: '📖',
            auto: '🎯'
        };
        this.elements.themeIcon.textContent = icons[theme];
        
        // Save to storage
        localStorage.setItem('flashReadTheme', theme);
        
        // Add theme transition effect
        document.body.style.transition = 'all 0.3s ease';
        setTimeout(() => {
            document.body.style.transition = '';
        }, 300);
    }
    
    toggleThemeDropdown() {
        this.elements.themeDropdown.classList.toggle('show');
    }
    
    closeThemeDropdown() {
        this.elements.themeDropdown.classList.remove('show');
    }
    
    cycleTheme() {
        const themes = ['dark', 'light', 'sepia', 'auto'];
        const currentIndex = themes.indexOf(this.currentTheme);
        const nextIndex = (currentIndex + 1) % themes.length;
        this.setTheme(themes[nextIndex]);
    }
    
    // Mouse Effects
    initializeMouseEffects() {
        // Mouse trail effect
        document.addEventListener('mousemove', (e) => {
            window.performanceOptimizer.throttle(() => {
                this.createMouseTrail(e);
            }, 50, 'mouseTrail');
        });
        
        // Ripple effect for buttons
        const buttons = document.querySelectorAll('.btn, .preset-btn, .theme-btn');
        buttons.forEach(button => {
            button.addEventListener('click', (e) => {
                this.createRipple(e, button);
            });
        });
    }
    
    createMouseTrail(e) {
        if (this.state !== 'RUNNING') return;
        
        const trail = document.createElement('div');
        trail.className = 'mouse-trail';
        trail.style.cssText = `
            position: fixed;
            top: ${e.clientY}px;
            left: ${e.clientX}px;
            width: 8px;
            height: 8px;
            background: var(--text-accent);
            border-radius: 50%;
            pointer-events: none;
            z-index: 9999;
            opacity: 0.6;
            animation: trailFade 1s ease-out forwards;
        `;
        
        document.body.appendChild(trail);
        
        setTimeout(() => {
            trail.remove();
        }, 1000);
    }
    
    createRipple(e, button) {
        const rect = button.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const x = e.clientX - rect.left - size / 2;
        const y = e.clientY - rect.top - size / 2;
        
        const ripple = document.createElement('div');
        ripple.className = 'ripple';
        ripple.style.cssText = `
            position: absolute;
            top: ${y}px;
            left: ${x}px;
            width: ${size}px;
            height: ${size}px;
            background: rgba(255, 255, 255, 0.3);
            border-radius: 50%;
            pointer-events: none;
            animation: rippleEffect 0.6s ease-out forwards;
        `;
        
        button.style.position = 'relative';
        button.style.overflow = 'hidden';
        button.appendChild(ripple);
        
        setTimeout(() => {
            ripple.remove();
        }, 600);
    }
    
    // Local Storage
    saveToStorage() {
        const data = {
            text: this.elements.textInput.value,
            wpm: this.wpm,
            lastWordIndex: this.currentWordIndex,
            theme: this.currentTheme,
            learningMode: this.learningMode,
            userLevel: this.userLevel,
            sessionCount: this.sessionCount,
            successfulSessions: this.successfulSessions,
            currentTargetWPM: this.currentTargetWPM,
            timestamp: Date.now()
        };

        localStorage.setItem('flashReadData', JSON.stringify(data));
    }

    loadFromStorage() {
        try {
            const stored = localStorage.getItem('flashReadData');
            if (stored) {
                const data = JSON.parse(stored);

                // Only restore if data is recent (within 24 hours)
                const isRecent = (Date.now() - data.timestamp) < 24 * 60 * 60 * 1000;

                if (isRecent) {
                    this.elements.textInput.value = data.text || '';
                    this.wpm = data.wpm || 250;

                    // Restore learning mode state
                    this.learningMode = data.learningMode || false;
                    this.userLevel = data.userLevel || 1;
                    this.sessionCount = data.sessionCount || 0;
                    this.successfulSessions = data.successfulSessions || 0;
                    this.currentTargetWPM = data.currentTargetWPM || 150;

                    // Update slider and display
                    this.elements.wpmSlider.value = this.wpm;

                    // Update mode buttons UI to reflect saved state
                    if (this.learningMode) {
                        this.elements.modeBtns.forEach(btn => {
                            btn.classList.toggle('active', btn.dataset.mode === 'learning');
                        });

                        // Disable manual controls if in learning mode
                        if (this.learningMode) {
                            this.elements.wpmSlider.disabled = true;
                            this.elements.presetBtns.forEach(btn => {
                                btn.disabled = true;
                            });
                        }
                    } else {
                        this.elements.modeBtns.forEach(btn => {
                            btn.classList.toggle('active', btn.dataset.mode === 'normal');
                        });
                    }

                    this.updateCharCount();
                    this.updateWPMDisplay();

                    // Update live speed display to reflect loaded state
                    this.updateLiveSpeedDisplay();
                }
            }
        } catch (error) {
            console.warn('Failed to load from storage:', error);
        }
    }
}

// Production Optimizations
class PerformanceOptimizer {
    constructor() {
        this.debounceTimers = new Map();
        this.throttleTimers = new Map();
    }
    
    debounce(func, delay, key) {
        if (this.debounceTimers.has(key)) {
            clearTimeout(this.debounceTimers.get(key));
        }
        
        const timer = setTimeout(() => {
            func();
            this.debounceTimers.delete(key);
        }, delay);
        
        this.debounceTimers.set(key, timer);
    }
    
    throttle(func, delay, key) {
        if (this.throttleTimers.has(key)) {
            return;
        }
        
        func();
        const timer = setTimeout(() => {
            this.throttleTimers.delete(key);
        }, delay);
        
        this.throttleTimers.set(key, timer);
    }
}

// Error Handling
class ErrorHandler {
    static log(error, context = '') {
        console.error(`[FlashRead Error] ${context}:`, error);
        
        // In production, you might send this to a logging service
        if (typeof gtag !== 'undefined') {
            gtag('event', 'exception', {
                description: `${context}: ${error.message}`,
                fatal: false
            });
        }
    }
    
    static showUserMessage(message, type = 'error') {
        const messageEl = document.createElement('div');
        messageEl.className = `message ${type}`;
        messageEl.textContent = message;
        messageEl.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: ${type === 'error' ? 'var(--error-color)' : 'var(--success-color)'};
            color: white;
            padding: 1rem 2rem;
            border-radius: var(--border-radius);
            z-index: 10000;
            animation: slideDown 0.3s ease-out;
            max-width: 400px;
            text-align: center;
        `;
        
        document.body.appendChild(messageEl);
        
        setTimeout(() => {
            messageEl.remove();
        }, 5000);
    }
}

// Initialize the app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    try {
        // Initialize performance optimizer
        window.performanceOptimizer = new PerformanceOptimizer();
        
        // Hide loading screen after app loads
        const loadingScreen = document.getElementById('loadingScreen');
        
        // Initialize the main app
        window.flashReadApp = new FlashReadApp();
        
        // Add some sample text for demonstration
        const sampleText = `The rapid serial visual presentation (RSVP) method is a powerful technique for increasing reading speed. By displaying words one at a time in a fixed position, readers can eliminate the need for eye movements and focus solely on comprehension. The optimal recognition point (ORP) is the specific location within a word where our brain processes information most efficiently. For most words, this point is approximately 35% from the beginning of the word. By highlighting this ORP letter in red, we train our eyes to focus on the most critical part of each word, leading to faster reading without sacrificing comprehension.`;
        
        const textInput = document.getElementById('textInput');
        if (!textInput.value) {
            textInput.value = sampleText;
            window.flashReadApp.updateCharCount();
        }
        
        // Hide loading screen
        setTimeout(() => {
            loadingScreen.classList.add('hide');
            setTimeout(() => {
                loadingScreen.style.display = 'none';
            }, 500);
        }, 1000);
        
        // Show keyboard shortcuts hint after 5 seconds
        setTimeout(() => {
            showKeyboardShortcuts();
        }, 5000);
        
        // Add performance monitoring
        if ('performance' in window) {
            window.addEventListener('load', () => {
                const loadTime = performance.timing.loadEventEnd - performance.timing.navigationStart;
                console.log(`Flash Read loaded in ${loadTime}ms`);
                
                // Show performance message for debugging
                if (loadTime > 3000) {
                    console.warn('Slow load time detected');
                }
            });
        }
        
        // Service Worker registration for PWA (if needed)
        if ('serviceWorker' in navigator && window.location.protocol === 'https:') {
            navigator.serviceWorker.register('/sw.js').catch(() => {
                // Service worker registration failed, but that's okay
            });
        }
        
    } catch (error) {
        ErrorHandler.log(error, 'App Initialization');
        ErrorHandler.showUserMessage('Failed to initialize the app. Please refresh the page.');
        
        // Hide loading screen even on error
        const loadingScreen = document.getElementById('loadingScreen');
        if (loadingScreen) {
            loadingScreen.style.display = 'none';
        }
    }
});

// Global error handling
window.addEventListener('error', (event) => {
    ErrorHandler.log(event.error, 'Global Error');
});

window.addEventListener('unhandledrejection', (event) => {
    ErrorHandler.log(event.reason, 'Unhandled Promise Rejection');
});

// Keyboard Shortcuts Helper
function showKeyboardShortcuts() {
    const hint = document.createElement('div');
    hint.className = 'keyboard-hint';
    hint.innerHTML = `
        <h4>⌨️ Keyboard Shortcuts</h4>
        <div><kbd>Space</kbd> Play/Pause</div>
        <div><kbd>↑</kbd> Increase WPM</div>
        <div><kbd>↓</kbd> Decrease WPM</div>
        <div><kbd>Esc</kbd> Reset</div>
    `;
    
    document.body.appendChild(hint);
    
    // Show the hint
    setTimeout(() => hint.classList.add('show'), 100);
    
    // Hide after 10 seconds
    setTimeout(() => {
        hint.classList.remove('show');
        setTimeout(() => hint.remove(), 300);
    }, 10000);
}
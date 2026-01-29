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

            // File upload elements
            fileUploadArea: document.getElementById('fileUploadArea'),
            fileInput: document.getElementById('fileInput'),
            browseBtn: document.getElementById('browseBtn'),
            removeFileBtn: document.getElementById('removeFileBtn'),
            filePreview: document.getElementById('filePreview'),
            fileName: document.getElementById('fileName'),
            fileType: document.getElementById('fileType'),
            fileSize: document.getElementById('fileSize'),

            // OCR elements
            ocrUploadArea: document.getElementById('ocrUploadArea'),
            ocrFileInput: document.getElementById('ocrFileInput'),
            ocrBrowseBtn: document.getElementById('ocrBrowseBtn'),
            ocrCameraBtn: document.getElementById('ocrCameraBtn'),

            // Full page mode elements
            fullPageControls: document.getElementById('fullPageControls'),
            readingModeToggle: document.getElementById('readingModeToggle'),
            highlightColorPicker: document.getElementById('highlightColorPicker'),
            colorPresetBtns: document.querySelectorAll('.color-preset-btn'),
            zoomInBtn: document.getElementById('zoomInBtn'),
            zoomOutBtn: document.getElementById('zoomOutBtn'),

            // Page selection elements
            pageSelectionModal: document.getElementById('pageSelectionModal'),
            startPageSelect: document.getElementById('startPageSelect'),
            endPageSelect: document.getElementById('endPageSelect'),
            pagePreview: document.getElementById('pagePreview'),
            startPosition: document.getElementById('startPosition'),
            positionPercent: document.getElementById('positionPercent'),
            applyPageSelection: document.getElementById('applyPageSelection'),
            cancelPageSelection: document.getElementById('cancelPageSelection'),
            closePageModal: document.getElementById('closePageModal'),

            // Multi-word elements
            multiWordSlider: document.getElementById('multiWordSlider'),
            multiWordValue: document.getElementById('multiWordValue'),
            multiWordPresets: document.querySelectorAll('[data-words]'),

            // Navigation elements
            prevWordBtn: document.getElementById('prevWordBtn'),
            nextWordBtn: document.getElementById('nextWordBtn'),

            // Dictionary elements
            dictionaryPopup: document.getElementById('dictionaryPopup'),
            dictWord: document.getElementById('dictWord'),
            wordDefinition: document.getElementById('wordDefinition'),
            wordSynonyms: document.getElementById('wordSynonyms'),
            closeDictBtn: document.getElementById('closeDictBtn'),

            // Content generation elements
            contentGenerationPanel: document.getElementById('contentGenerationPanel'),
            contentTopic: document.getElementById('contentTopic'),
            contentType: document.getElementById('contentType'),
            contentDifficulty: document.getElementById('contentDifficulty'),
            contentLength: document.getElementById('contentLength'),
            generateContentBtn: document.getElementById('generateContentBtn'),
            closeContentGenBtn: document.getElementById('closeContentGenBtn'),
            showContentGenBtn: document.getElementById('showContentGenBtn'),

            // Theme controls
            themeToggle: document.getElementById('themeToggle'),
            themeBtn: document.getElementById('themeBtn'),
            themeIcon: document.getElementById('themeIcon'),
            themeDropdown: document.getElementById('themeDropdown'),
            themeOptions: document.querySelectorAll('.theme-option')
        };

        // Multi-word properties
        this.multiWordCount = 1; // Default to single word

        // File handling properties
        this.currentFile = null;
        this.fileContent = '';
        this.pdfPages = []; // Store individual page content
        this.loadedPagesCache = new Map(); // Cache for loaded pages to manage memory
        this.maxCachedPages = 20; // Maximum number of pages to keep in cache

        // OCR properties
        this.ocrSupported = false;
        this.tesseractWorker = null;

        // Full page reading properties
        this.fullPageMode = false;
        this.highlightColor = '#ff4757'; // Default red color
        this.zoomLevel = 100; // Default zoom level
        this.currentHighlightedIndex = -1; // Index of currently highlighted word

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
        this.loadUserProfile(); // Load user profile and progress
        this.initializeTheme();
        this.bindEvents();
        this.initializeMouseEffects();
        this.updateUI();
        this.initializeLearningMode();
        this.initializeMultiWordControls();
        this.initializeOCR();

        // Initialize full page mode UI
        this.updateReadingModeUI();
    }
    
    // Initialize multi-word controls
    initializeMultiWordControls() {
        // Set initial value from storage or default
        const storedData = JSON.parse(localStorage.getItem('flashReadData') || '{}');
        this.multiWordCount = storedData.multiWordCount || 1;

        // Update the slider and display
        this.elements.multiWordSlider.value = this.multiWordCount;
        this.updateMultiWordDisplay();
    }

    // Initialize OCR functionality
    async initializeOCR() {
        // Check if we can load the OCR library
        this.ocrSupported = typeof Tesseract !== 'undefined';

        if (!this.ocrSupported) {
            // Dynamically load Tesseract.js if not already loaded
            await this.loadTesseractJS();
        }

        this.ocrSupported = typeof Tesseract !== 'undefined';
    }

    // Dynamically load Tesseract.js library
    async loadTesseractJS() {
        return new Promise((resolve, reject) => {
            if (typeof Tesseract !== 'undefined') {
                resolve();
                return;
            }

            const script = document.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@4/dist/tesseract.min.js';
            script.onload = () => {
                console.log('Tesseract.js loaded successfully');
                resolve();
            };
            script.onerror = () => {
                console.error('Failed to load Tesseract.js');
                reject(new Error('Failed to load Tesseract.js library'));
            };
            document.head.appendChild(script);
        });
    }

    // Process image for OCR
    async processImageForOCR(imageFile) {
        if (!this.ocrSupported) {
            this.showMessage('OCR functionality is not available. Please check your internet connection.', 'error');
            return '';
        }

        try {
            this.showMessage('Processing image for text extraction...', 'success');

            // Create a temporary image element to draw the image
            const img = new Image();
            const imageUrl = URL.createObjectURL(imageFile);

            img.onload = () => {
                // Create a canvas to draw the image and enhance it for OCR
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');

                // Set canvas dimensions to match the image
                canvas.width = img.width;
                canvas.height = img.height;

                // Draw the image on the canvas
                ctx.drawImage(img, 0, 0);

                // Enhance the image for better OCR results
                this.enhanceImageForOCR(ctx, canvas.width, canvas.height);

                // Process the enhanced image with Tesseract
                Tesseract.recognize(canvas, 'eng', { logger: m => console.log(m) })
                    .then(({ data: { text } }) => {
                        if (text && text.trim() !== '') {
                            this.fileContent = text;
                            this.populateTextInput(text);
                            this.showMessage('Text extracted successfully! Ready for reading.', 'success');
                        } else {
                            this.showMessage('Could not extract text from the image. Please try another image.', 'error');
                        }

                        // Clean up
                        URL.revokeObjectURL(imageUrl);
                    })
                    .catch(err => {
                        console.error('OCR Error:', err);
                        this.showMessage('Error processing image. Please try another image.', 'error');
                        URL.revokeObjectURL(imageUrl);
                    });
            };

            img.onerror = () => {
                this.showMessage('Error loading image. Please try another file.', 'error');
                URL.revokeObjectURL(imageUrl);
            };

            img.src = imageUrl;
        } catch (error) {
            console.error('Error in processImageForOCR:', error);
            this.showMessage('Error processing image. Please try another file.', 'error');
        }
    }

    // Enhance image for better OCR results
    enhanceImageForOCR(ctx, width, height) {
        // Get image data
        const imageData = ctx.getImageData(0, 0, width, height);
        const data = imageData.data;

        // Convert to grayscale
        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];

            // Calculate grayscale value
            const gray = 0.299 * r + 0.587 * g + 0.114 * b;

            // Set RGB channels to grayscale value
            data[i] = gray;
            data[i + 1] = gray;
            data[i + 2] = gray;
        }

        // Apply the enhanced image data back to canvas
        ctx.putImageData(imageData, 0, 0);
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

        // Remove all punctuation to create a cleaner reading flow
        // Keep only alphanumeric characters, spaces, and accented characters
        const cleanText = text.replace(/[^\w\u00C0-\u017F\s]/g, '');

        // Split the cleaned text into words
        const tokens = cleanText.split(/\s+/).filter(token => token.trim() !== '');

        // Create individual word objects with ORP calculation
        const wordObjects = tokens.map(word => {
            if (!word) return null; // Skip empty tokens

            // Clean word and calculate ORP
            const cleanWord = word.replace(/[^\w\u00C0-\u017F]/gi, '');
            const orpIndex = this.calculateORP(cleanWord);

            return {
                text: word,  // Use the punctuation-free word
                cleanText: cleanWord,
                orpIndex: orpIndex,
                hasPunctuation: false,  // No punctuation since we removed it
                isEndOfSentence: false, // No sentence endings since we removed punctuation
                delay: this.calculateDelay(word)  // Use the base delay without punctuation modifiers
            };
        }).filter(Boolean); // Remove any null values

        // If multi-word display is enabled, group words accordingly
        if (this.multiWordCount > 1) {
            return this.groupWordsIntoChunks(wordObjects);
        }

        return wordObjects;
    }

    // Group individual words into chunks for multi-word display
    groupWordsIntoChunks(words) {
        if (this.multiWordCount <= 1) {
            return words;
        }

        const chunks = [];
        for (let i = 0; i < words.length; i += this.multiWordCount) {
            const chunk = words.slice(i, i + this.multiWordCount);

            // Combine the text of all words in the chunk
            const chunkText = chunk.map(w => w.text).join(' ');

            // Calculate ORP for each word in the chunk
            const chunkORPs = chunk.map(w => ({
                text: w.text,
                cleanText: w.cleanText,
                orpIndex: w.orpIndex
            }));

            // Use the delay of the first word in the chunk
            const chunkDelay = chunk[0].delay;

            chunks.push({
                text: chunkText,
                words: chunkORPs, // Store individual words for ORP highlighting
                delay: chunkDelay,
                isChunk: true
            });
        }

        return chunks;
    }
    
    // ORP (Optimal Recognition Point) calculation
    calculateORP(word) {
        if (!word || word.length === 0) return 0;

        // For ORP calculation, we should consider only the alphabetic characters
        // Remove trailing punctuation for ORP calculation but keep the word structure
        const cleanWord = word.replace(/[^\w\u00C0-\u017F]/gi, '');

        if (!cleanWord || cleanWord.length === 0) return 0;

        // ORP formula: Math.max(1, Math.round(cleanWord.length * 0.35))
        const orpIndex = Math.max(1, Math.round(cleanWord.length * 0.35));

        // Map the ORP index from the clean word back to the original word with punctuation
        // Find the position of the ORP character in the original word
        let cleanCharIndex = 0;
        for (let i = 0; i < word.length; i++) {
            if (/\w/.test(word[i])) { // If it's a word character
                if (cleanCharIndex === orpIndex - 1) { // -1 because ORP is 0-indexed for display purposes
                    return i;
                }
                cleanCharIndex++;
            }
        }

        // Fallback: if we couldn't map it properly, use the original calculation on the full word
        const fallbackOrpIndex = Math.max(1, Math.round(word.length * 0.35));
        return Math.min(fallbackOrpIndex, word.length - 1);
    }
    
    // Calculate timing delay (no punctuation delays since punctuation is removed)
    calculateDelay(word) {
        const baseDelay = 60000 / this.wpm; // Base delay in milliseconds

        // Since punctuation has been removed, use only the base delay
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

    // Handle file selection
    handleFileSelect(file) {
        // Validate file type
        const validTextTypes = ['text/plain'];
        const validDocumentTypes = ['application/pdf'];
        const validImageTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
        const fileExtension = file.name.split('.').pop().toLowerCase();

        // Check file size (limit to 10MB)
        if (file.size > 10 * 1024 * 1024) {
            this.showMessage('File too large. Please upload a file smaller than 10MB.', 'error');
            return;
        }

        // Determine file type and process accordingly
        if (validTextTypes.includes(file.type) || fileExtension === 'txt') {
            this.currentFile = file;
            this.updateFilePreview();
            this.processTxtFile(file);
        } else if (validDocumentTypes.includes(file.type) || fileExtension === 'pdf') {
            this.currentFile = file;
            this.updateFilePreview();
            this.processPdfFile(file);
        } else if (validImageTypes.includes(file.type) || ['jpeg', 'jpg', 'png', 'webp', 'gif'].includes(fileExtension)) {
            this.currentFile = file;
            this.updateFilePreview();
            this.processImageForOCR(file);
        } else {
            this.showMessage('Invalid file type. Please upload a TXT, PDF, or image file (JPG, PNG, WEBP, GIF).', 'error');
            return;
        }
    }

    // Process TXT file
    processTxtFile(file) {
        const reader = new FileReader();

        reader.onload = (e) => {
            this.fileContent = e.target.result;
            this.populateTextInput(this.fileContent);
            this.showMessage('Text file loaded successfully!', 'success');
        };

        reader.onerror = () => {
            this.showMessage('Error reading text file.', 'error');
            this.removeCurrentFile();
        };

        reader.readAsText(file);
    }

    // Process PDF file with smart loading for large documents
    async processPdfFile(file) {
        // Show loading message
        this.showMessage('Processing PDF file...', 'success');

        try {
            // Dynamically load PDF.js if not already loaded
            if (typeof pdfjsLib === 'undefined') {
                await this.loadPdfJs();
            }

            const typedArray = await this.readFileAsArrayBuffer(file);
            this.pdfDoc = await pdfjsLib.getDocument(typedArray).promise;
            const numPages = this.pdfDoc.numPages;

            // Create lightweight index of pages without loading all content
            this.pdfPages = [];
            for (let i = 1; i <= numPages; i++) {
                this.pdfPages.push({
                    pageNumber: i,
                    content: null, // Will load content on demand
                    length: 0, // Will update when content is loaded
                    loaded: false // Flag to track if content is loaded
                });
            }

            // Show page selection modal with virtual scrolling
            this.showPageSelectionModal();

            this.showMessage(`PDF indexed successfully! Found ${numPages} page(s). Content will load on demand.`, 'success');
        } catch (error) {
            console.error('Error processing PDF:', error);
            this.showMessage('Error processing PDF file. Please try another file.', 'error');
            this.removeCurrentFile();
        }
    }

    // Dynamically load PDF.js library
    async loadPdfJs() {
        return new Promise((resolve, reject) => {
            if (typeof pdfjsLib !== 'undefined') {
                resolve();
                return;
            }

            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
            script.onload = () => {
                // Set the worker source
                pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
                resolve();
            };
            script.onerror = () => {
                reject(new Error('Failed to load PDF.js library'));
            };
            document.head.appendChild(script);
        });
    }

    // Helper to read file as ArrayBuffer
    readFileAsArrayBuffer(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = () => {
                resolve(reader.result);
            };

            reader.onerror = () => {
                reject(new Error('Error reading file'));
            };

            reader.readAsArrayBuffer(file);
        });
    }

    // Populate text input with file content
    populateTextInput(content) {
        // Only populate if the textarea is empty or user confirms
        if (this.elements.textInput.value.trim() === '' ||
            confirm('This will replace the current text. Continue?')) {
            this.elements.textInput.value = content;
            this.updateCharCount();
            this.saveToStorage();
        }
    }

    // Update file preview display
    updateFilePreview() {
        if (this.currentFile) {
            this.elements.fileName.textContent = this.currentFile.name;
            this.elements.fileType.textContent = this.currentFile.type || this.currentFile.name.split('.').pop().toUpperCase();
            this.elements.fileSize.textContent = this.formatFileSize(this.currentFile.size);

            this.elements.filePreview.style.display = 'block';
            this.elements.fileUploadArea.style.display = 'none';
        }
    }

    // Remove current file
    removeCurrentFile() {
        this.currentFile = null;
        this.fileContent = '';

        this.elements.filePreview.style.display = 'none';
        this.elements.fileUploadArea.style.display = 'block';

        // Optionally clear the text input
        if (confirm('Do you want to clear the text as well?')) {
            this.elements.textInput.value = '';
            this.updateCharCount();
            this.saveToStorage();
        }
    }

    // Format file size for display
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';

        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));

        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    // Show page selection modal
    showPageSelectionModal() {
        // Populate page selection dropdowns
        this.populatePageSelectors();

        // Show the modal
        this.elements.pageSelectionModal.style.display = 'flex';

        // Set up event listeners for the modal
        this.setupPageSelectionEvents();
    }

    // Populate page selection dropdowns
    populatePageSelectors() {
        // Clear existing options
        this.elements.startPageSelect.innerHTML = '<option value="">Select starting page</option>';
        this.elements.endPageSelect.innerHTML = '<option value="">Select ending page</option>';

        // Add options for each page
        this.pdfPages.forEach(page => {
            const startOption = document.createElement('option');
            startOption.value = page.pageNumber;
            startOption.textContent = `Page ${page.pageNumber}`;
            this.elements.startPageSelect.appendChild(startOption);

            const endOption = document.createElement('option');
            endOption.value = page.pageNumber;
            endOption.textContent = `Page ${page.pageNumber}`;
            this.elements.endPageSelect.appendChild(endOption);
        });

        // Set default end page to the last page
        if (this.pdfPages.length > 0) {
            this.elements.endPageSelect.value = this.pdfPages[this.pdfPages.length - 1].pageNumber;
        }
    }

    // Set up event listeners for page selection modal
    setupPageSelectionEvents() {
        // Start page selection change
        this.elements.startPageSelect.addEventListener('change', async (e) => {
            const pageNum = parseInt(e.target.value);
            if (pageNum) {
                await this.showPagePreview(pageNum);
            }
        });

        // Position slider change
        this.elements.startPosition.addEventListener('input', async (e) => {
            const percent = e.target.value;
            this.elements.positionPercent.textContent = `${percent}%`;

            // Update preview based on position
            const selectedPage = parseInt(this.elements.startPageSelect.value);
            if (selectedPage) {
                await this.showPagePreview(selectedPage, percent);
            }
        });

        // Apply selection button
        this.elements.applyPageSelection.removeEventListener('click', this.handleApplyPageSelection);
        this.elements.applyPageSelection.addEventListener('click', this.handleApplyPageSelection.bind(this));

        // Cancel/close buttons
        this.elements.cancelPageSelection.addEventListener('click', () => {
            this.closePageSelectionModal();
        });

        this.elements.closePageModal.addEventListener('click', () => {
            this.closePageSelectionModal();
        });

        // Close modal when clicking outside
        this.elements.pageSelectionModal.addEventListener('click', (e) => {
            if (e.target === this.elements.pageSelectionModal) {
                this.closePageSelectionModal();
            }
        });
    }

    // Load page content on demand with caching
    async loadPageContent(pageNum) {
        // Check if page content is already in cache
        if (this.loadedPagesCache.has(pageNum)) {
            return this.loadedPagesCache.get(pageNum);
        }

        const pageIndex = pageNum - 1;
        if (pageIndex < 0 || pageIndex >= this.pdfPages.length) {
            throw new Error(`Page number ${pageNum} is out of range`);
        }

        const page = this.pdfPages[pageIndex];

        // If content is already loaded in the page object, return it
        if (page.loaded && page.content) {
            // Add to cache
            this.addToCache(pageNum, page.content);
            return page.content;
        }

        // Show loading indicator
        this.elements.pagePreview.textContent = 'Loading page...';

        try {
            // Get the PDF document reference
            if (!this.pdfDoc) {
                throw new Error('PDF document reference not available. File may have been closed.');
            }

            // Load the specific page content
            const pdfPage = await this.pdfDoc.getPage(pageNum);
            const textContent = await pdfPage.getTextContent();
            const pageText = textContent.items.map(item => item.str).join(' ');

            // Update the page object with content
            page.content = pageText;
            page.length = pageText.length;
            page.loaded = true;

            // Add to cache
            this.addToCache(pageNum, pageText);

            return pageText;
        } catch (error) {
            console.error(`Error loading page ${pageNum}:`, error);
            throw error;
        }
    }

    // Add page content to cache
    addToCache(pageNum, content) {
        // If cache is at max capacity, remove oldest entry
        if (this.loadedPagesCache.size >= this.maxCachedPages) {
            const firstKey = this.loadedPagesCache.keys().next().value;
            this.loadedPagesCache.delete(firstKey);
        }

        // Add new content to cache
        this.loadedPagesCache.set(pageNum, content);
    }

    // Clear cache when needed
    clearCache() {
        this.loadedPagesCache.clear();
    }

    // Check memory usage and warn if too high
    checkMemoryUsage() {
        // Simple check: if we have too many pages loaded, warn the user
        const loadedPagesCount = Array.from(this.loadedPagesCache.values()).length;

        if (loadedPagesCount > this.maxCachedPages * 0.8) { // 80% of max
            console.warn(`High memory usage: ${loadedPagesCount}/${this.maxCachedPages} pages loaded.`);
            // Could show a warning to the user here if needed
        }
    }

    // Cleanup resources when removing file
    removeCurrentFile() {
        this.currentFile = null;
        this.fileContent = '';
        this.pdfPages = [];
        this.clearCache(); // Clear the page cache

        // Close and clean up PDF document reference
        if (this.pdfDoc) {
            this.pdfDoc.cleanup(); // PDF.js cleanup method
            this.pdfDoc = null;
        }

        this.elements.filePreview.style.display = 'none';
        this.elements.fileUploadArea.style.display = 'block';

        // Optionally clear the text input
        if (confirm('Do you want to clear the text as well?')) {
            this.elements.textInput.value = '';
            this.updateCharCount();
            this.saveToStorage();
        }
    }

    // Monitor memory and manage cache size
    async monitorAndManageMemory() {
        // Check cache size periodically
        if (this.loadedPagesCache.size > this.maxCachedPages) {
            // Remove oldest entries to maintain cache size
            const keys = Array.from(this.loadedPagesCache.keys());
            const excessCount = this.loadedPagesCache.size - this.maxCachedPages;

            for (let i = 0; i < excessCount; i++) {
                this.loadedPagesCache.delete(keys[i]);
            }
        }

        // Check memory usage
        this.checkMemoryUsage();
    }

    // Switch between regular file upload and OCR upload
    switchUploadType(type) {
        const regularUploadBtn = document.getElementById('regularUploadBtn');
        const ocrUploadBtn = document.getElementById('ocrUploadBtn');

        if (type === 'regular') {
            this.elements.fileUploadArea.style.display = 'block';
            this.elements.ocrUploadArea.style.display = 'none';
            regularUploadBtn.classList.add('active');
            ocrUploadBtn.classList.remove('active');
        } else if (type === 'ocr') {
            this.elements.fileUploadArea.style.display = 'none';
            this.elements.ocrUploadArea.style.display = 'block';
            regularUploadBtn.classList.remove('active');
            ocrUploadBtn.classList.add('active');
        }
    }

    // Update multi-word display
    updateMultiWordDisplay() {
        // Update the display value
        const wordText = this.multiWordCount === 1 ? 'word' : 'words';
        this.elements.multiWordValue.textContent = `${this.multiWordCount} ${wordText}`;

        // Update preset buttons active state
        this.elements.multiWordPresets.forEach(btn => {
            btn.classList.toggle('active', parseInt(btn.dataset.words) === this.multiWordCount);
        });
    }

    // Toggle between RSVP and Full Page modes
    toggleReadingMode() {
        this.fullPageMode = !this.fullPageMode;

        // Update UI to reflect the current mode
        this.updateReadingModeUI();

        // Show appropriate view based on mode
        if (this.fullPageMode) {
            this.showFullPageView();
        } else {
            this.showRSVPView();
        }
    }

    // Update UI to reflect current reading mode
    updateReadingModeUI() {
        const modeToggleBtn = document.getElementById('readingModeToggle');
        if (modeToggleBtn) {
            if (this.fullPageMode) {
                modeToggleBtn.textContent = 'Switch to RSVP Mode';
                modeToggleBtn.title = 'Show one word at a time';
            } else {
                modeToggleBtn.textContent = 'Switch to Full Page Mode';
                modeToggleBtn.title = 'Show full page with highlighted words';
            }
        }
    }

    // Show full page view with text and highlighting
    showFullPageView() {
        // Hide RSVP elements
        this.elements.readerSection.style.display = 'none';

        // Show full page elements
        const fullPageContainer = document.getElementById('fullPageContainer');
        if (fullPageContainer) {
            fullPageContainer.style.display = 'block';

            // Render the text with proper formatting
            this.renderFullPageText(fullPageContainer);
        } else {
            // Create the full page container if it doesn't exist
            this.createFullPageContainer();
        }
    }

    // Show RSVP view (original single word display)
    showRSVPView() {
        // Hide full page elements
        const fullPageContainer = document.getElementById('fullPageContainer');
        if (fullPageContainer) {
            fullPageContainer.style.display = 'none';
        }

        // Show RSVP elements
        this.elements.readerSection.style.display = 'block';
    }

    // Create the full page container if it doesn't exist
    createFullPageContainer() {
        // Create the container element
        const container = document.createElement('div');
        container.id = 'fullPageContainer';
        container.className = 'full-page-container';

        // Add the container to the main content area
        const mainContent = document.querySelector('.main-content');
        mainContent.insertBefore(container, this.elements.controlsSection);

        // Render the text in the container
        this.renderFullPageText(container);
    }

    // Render text in full page format
    renderFullPageText(container) {
        // Clear the container
        container.innerHTML = '';

        // Create a scrollable text area
        const textArea = document.createElement('div');
        textArea.id = 'fullPageTextArea';
        textArea.className = 'full-page-text-area';
        textArea.style.fontSize = `${this.zoomLevel}%`;

        // Add the text content with word spans for highlighting
        let htmlContent = '';
        this.words.forEach((wordObj, index) => {
            htmlContent += `<span class="text-word" data-index="${index}">${wordObj.text}</span> `;
        });

        textArea.innerHTML = htmlContent;
        container.appendChild(textArea);

        // Apply current zoom level
        this.applyZoomLevel();
    }

    // Highlight the current word in full page mode
    highlightCurrentWord() {
        if (!this.fullPageMode || this.currentWordIndex >= this.words.length) return;

        // Remove previous highlight
        const prevHighlighted = document.querySelector('.highlighted-word');
        if (prevHighlighted) {
            prevHighlighted.classList.remove('highlighted-word');
            prevHighlighted.style.backgroundColor = '';
        }

        // Add highlight to current word
        const currentWordSpan = document.querySelector(`.text-word[data-index="${this.currentWordIndex}"]`);
        if (currentWordSpan) {
            currentWordSpan.classList.add('highlighted-word');
            currentWordSpan.style.backgroundColor = this.highlightColor;
            currentWordSpan.style.borderRadius = '2px';
            currentWordSpan.style.padding = '1px 2px';

            // Scroll to keep the highlighted word visible
            this.scrollToHighlightedWord(currentWordSpan);
        }

        this.currentHighlightedIndex = this.currentWordIndex;
    }

    // Scroll to keep the highlighted word visible
    scrollToHighlightedWord(element) {
        element.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
            inline: 'center'
        });
    }

    // Change the highlight color
    setHighlightColor(color) {
        this.highlightColor = color;

        // Update any currently highlighted word
        const highlightedWord = document.querySelector('.highlighted-word');
        if (highlightedWord) {
            highlightedWord.style.backgroundColor = this.highlightColor;
        }
    }

    // Apply zoom level to the text
    applyZoomLevel() {
        const textArea = document.getElementById('fullPageTextArea');
        if (textArea) {
            textArea.style.fontSize = `${this.zoomLevel}%`;
        }

        // Update zoom display
        const zoomDisplay = document.getElementById('zoomLevelDisplay');
        if (zoomDisplay) {
            zoomDisplay.textContent = `${this.zoomLevel}%`;
        }
    }

    // Increase zoom level
    zoomIn() {
        this.zoomLevel = Math.min(200, this.zoomLevel + 10);
        this.applyZoomLevel();
    }

    // Decrease zoom level
    zoomOut() {
        this.zoomLevel = Math.max(50, this.zoomLevel - 10);
        this.applyZoomLevel();
    }

    // Show dictionary popup for a word
    async showDictionaryPopup(word) {
        if (!word || word.trim() === '') return;

        // Set the word in the header
        this.elements.dictWord.textContent = word;

        // Show loading state
        this.elements.wordDefinition.textContent = 'Loading definition...';
        this.elements.wordSynonyms.textContent = '';

        // Show the popup
        this.elements.dictionaryPopup.style.display = 'flex';

        try {
            // Fetch definition from a free dictionary API
            const definition = await this.fetchWordDefinition(word);

            if (definition) {
                this.elements.wordDefinition.innerHTML = definition.definition || 'No definition found.';
                this.elements.wordSynonyms.innerHTML = definition.synonyms ? `<strong>Synonyms:</strong> ${definition.synonyms.join(', ')}` : '';
            } else {
                this.elements.wordDefinition.textContent = 'Definition not found.';
            }
        } catch (error) {
            console.error('Error fetching definition:', error);
            this.elements.wordDefinition.textContent = 'Error loading definition. Please try again.';
        }
    }

    // Fetch word definition from API
    async fetchWordDefinition(word) {
        try {
            // Using a free dictionary API
            const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();

            if (data && data[0]) {
                const firstResult = data[0];
                const meaning = firstResult.meanings[0]; // Get first meaning

                if (meaning && meaning.definitions[0]) {
                    const definition = meaning.definitions[0].definition;
                    const example = meaning.definitions[0].example ? `Example: ${meaning.definitions[0].example}` : '';

                    // Get synonyms if available
                    const synonyms = meaning.definitions[0].synonyms || [];

                    return {
                        definition: `${definition} ${example}`,
                        synonyms: synonyms
                    };
                }
            }

            return null;
        } catch (error) {
            console.error('Error fetching definition:', error);
            return null;
        }
    }

    // Close dictionary popup
    closeDictionaryPopup() {
        this.elements.dictionaryPopup.style.display = 'none';
    }

    // Show content generation panel
    showContentGenerationPanel() {
        this.elements.contentGenerationPanel.style.display = 'block';
    }

    // Close content generation panel
    closeContentGenerationPanel() {
        this.elements.contentGenerationPanel.style.display = 'none';
    }

    // Generate content using browser-based AI
    async generateContent() {
        const topic = this.elements.contentTopic.value.trim();
        const type = this.elements.contentType.value;
        const difficulty = this.elements.contentDifficulty.value;
        const length = this.elements.contentLength.value;

        if (!topic) {
            this.showMessage('Please enter a topic or request.', 'error');
            return;
        }

        // Show loading state
        this.elements.generateContentBtn.disabled = true;
        this.elements.generateContentBtn.innerHTML = '<span class="btn-icon">⏳</span> Generating...';

        try {
            // Simulate AI generation with predefined templates
            // In a real implementation, this would connect to a browser-based AI model
            const generatedContent = await this.simulateContentGeneration(topic, type, difficulty, length);

            // Insert the generated content into the text input
            this.elements.textInput.value = generatedContent;
            this.updateCharCount();
            this.saveToStorage();

            // Add to generated content history
            const params = {
                topic,
                type,
                difficulty,
                length
            };
            this.addToGeneratedContentHistory(generatedContent, params);

            // Show success message
            this.showMessage('Content generated successfully! Ready for reading.', 'success');

            // Close the panel
            this.closeContentGenerationPanel();
        } catch (error) {
            console.error('Error generating content:', error);
            this.showMessage('Error generating content. Please try again.', 'error');
        } finally {
            // Reset button state
            this.elements.generateContentBtn.disabled = false;
            this.elements.generateContentBtn.innerHTML = '<span class="btn-icon">✨</span> Generate Content';
        }
    }

    // Simulate content generation (in a real implementation, this would use AI)
    async simulateContentGeneration(topic, type, difficulty, length) {
        // This is a simulation - in a real implementation, we would use a browser-based AI model
        // For now, we'll create template-based content

        // Wait to simulate processing time
        await new Promise(resolve => setTimeout(resolve, 1000));

        // Define content templates based on parameters
        const templates = {
            paragraph: {
                easy: [
                    `The ${topic} is wonderful. It makes people happy. Everyone loves ${topic}.`,
                    `A ${topic} is special. It brings joy. Many people enjoy ${topic}.`,
                    `Look at the ${topic}. It is amazing. The ${topic} shines bright.`
                ],
                medium: [
                    `The fascinating world of ${topic} offers numerous benefits. Experts agree that ${topic} plays a crucial role in our daily lives. Understanding ${topic} can lead to improved outcomes.`,
                    `When discussing ${topic}, it's important to consider various perspectives. The impact of ${topic} extends beyond immediate observations. Further exploration reveals deeper insights about ${topic}.`,
                    `Modern approaches to ${topic} have evolved significantly. The study of ${topic} encompasses multiple disciplines. Researchers continue to uncover new aspects of ${topic}.`
                ],
                hard: [
                    `The ontological implications of ${topic} present a complex philosophical framework. Contemporary discourse on ${topic} challenges traditional epistemological assumptions. The hermeneutical interpretation of ${topic} requires interdisciplinary synthesis.`,
                    `Quantum mechanics and ${topic} intersect in unexpected ways. The theoretical framework of ${topic} suggests novel approaches to understanding consciousness. Empirical evidence supports the correlation between ${topic} and observable phenomena.`,
                    `Postmodern interpretations of ${topic} reveal underlying structural patterns. The dialectical relationship between ${topic} and societal constructs demands rigorous analysis. Phenomenological studies of ${topic} contribute to broader anthropological understanding.`
                ]
            },
            rhyme: {
                easy: [
                    `The ${topic} goes up high,\nIt dances in the sky.\nThe ${topic} is fun to see,\nIt floats so happily.`,
                    `Little ${topic} here and there,\nDancing in the air.\n${topic} is so bright and new,\nBringing joy to me and you.`
                ],
                medium: [
                    `In the realm where ${topic} dwells,\nStories that enchantment tells,\nAncient wisdom, modern grace,\n${topic} lights up time and space.`,
                    `When the ${topic} comes to play,\nSunshine brightens up the day.\nChildren laugh and flowers bloom,\n${topic} chases winter's gloom.`
                ],
                hard: [
                    `Upon the precipice of ${topic}'s domain,\nWhere thoughts converge and souls remain,\nPhilosophical echoes resonate,\nThrough the corridors of fate.`,
                    `The metaphysical ${topic} unfolds,\nIn quantum patterns, truth beholds.\nRelativistic frames align,\nIn ${topic}'s space-time design.`
                ]
            },
            story: {
                easy: [
                    `Once upon a time, there was a ${topic}. The ${topic} lived in a house. The ${topic} had friends. The ${topic} was happy.`,
                    `There lived a ${topic} long ago. The ${topic} liked to play. The ${topic} had fun every day. The ${topic} smiled.`
                ],
                medium: [
                    `In a distant land, there existed a remarkable ${topic}. This ${topic} possessed unique abilities that amazed everyone. People traveled from far and wide to witness the ${topic}'s extraordinary talents. Eventually, the ${topic} became a legend.`,
                    `The village was home to an unusual ${topic}. This ${topic} had a special gift that helped others. Day by day, the ${topic} grew wiser. Soon, everyone looked up to the ${topic} for guidance.`
                ],
                hard: [
                    `In the annals of temporal displacement, the ${topic} emerged as a paradigmatic anomaly. Its existence challenged conventional understanding of causality. Through multidimensional analysis, scholars discovered that the ${topic} operated within a non-linear framework of reality. This revelation transformed our comprehension of existential constants.`,
                    `The chronicles of ${topic} began in an era of unprecedented scientific discovery. As quantum theorists explored the boundaries of perception, the ${topic} manifested as a bridge between classical and relativistic physics. The implications of ${topic}'s presence extended beyond theoretical frameworks into practical applications.`
                ]
            }
        };

        // Select appropriate template based on parameters
        const selectedTemplates = templates[type]?.[difficulty] || templates.paragraph.easy;
        const randomTemplate = selectedTemplates[Math.floor(Math.random() * selectedTemplates.length)];

        // Adjust length based on user selection
        let content = randomTemplate;

        if (length === 'medium') {
            // Add more content for medium length
            content += ' ' + randomTemplate;
        } else if (length === 'long') {
            // Add even more content for long length
            content += ' ' + randomTemplate + ' ' + randomTemplate;
        }

        return content;
    }

    // Save user profile and progress
    saveUserProfile() {
        const userProfile = {
            userLevel: this.userLevel,
            sessionCount: this.sessionCount,
            successfulSessions: this.successfulSessions,
            currentTargetWPM: this.currentTargetWPM,
            multiWordCount: this.multiWordCount,
            learningMode: this.learningMode,
            readingStats: {
                totalWordsRead: this.totalWordsRead || 0,
                totalReadingTime: this.totalReadingTime || 0,
                averageWPM: this.averageWPM || 0,
                lastActive: Date.now()
            },
            preferences: {
                theme: this.currentTheme,
                wpm: this.wpm,
                autoAdvance: this.autoAdvance || true
            },
            generatedContentHistory: this.generatedContentHistory || [],
            timestamp: Date.now()
        };

        localStorage.setItem('flashReadUserProfile', JSON.stringify(userProfile));
    }

    // Load user profile and progress
    loadUserProfile() {
        try {
            const stored = localStorage.getItem('flashReadUserProfile');
            if (stored) {
                const profile = JSON.parse(stored);

                // Only restore if data is recent (within 30 days)
                const isRecent = (Date.now() - profile.timestamp) < 30 * 24 * 60 * 60 * 1000;

                if (isRecent) {
                    // Restore learning mode settings
                    this.userLevel = profile.userLevel || this.userLevel;
                    this.sessionCount = profile.sessionCount || this.sessionCount;
                    this.successfulSessions = profile.successfulSessions || this.successfulSessions;
                    this.currentTargetWPM = profile.currentTargetWPM || this.currentTargetWPM;
                    this.learningMode = profile.learningMode || this.learningMode;

                    // Restore reading stats
                    this.totalWordsRead = profile.readingStats?.totalWordsRead || 0;
                    this.totalReadingTime = profile.readingStats?.totalReadingTime || 0;
                    this.averageWPM = profile.readingStats?.averageWPM || 0;

                    // Restore preferences
                    this.currentTheme = profile.preferences?.theme || this.currentTheme;
                    this.wpm = profile.preferences?.wpm || this.wpm;
                    this.multiWordCount = profile.multiWordCount || this.multiWordCount;
                    this.autoAdvance = profile.preferences?.autoAdvance ?? true;

                    // Restore generated content history
                    this.generatedContentHistory = profile.generatedContentHistory || [];

                    // Update UI to reflect loaded settings
                    this.updateUI();
                    this.updateLiveSpeedDisplay();
                }
            }
        } catch (error) {
            console.warn('Failed to load user profile:', error);
        }
    }

    // Update reading statistics
    updateReadingStats(wordsRead, readingTime) {
        this.totalWordsRead = (this.totalWordsRead || 0) + wordsRead;
        this.totalReadingTime = (this.totalReadingTime || 0) + readingTime;

        // Calculate average WPM
        if (this.totalReadingTime > 0) {
            const totalMinutes = this.totalReadingTime / 60000; // Convert ms to minutes
            this.averageWPM = Math.round(this.totalWordsRead / totalMinutes);
        }

        this.saveUserProfile();
    }

    // Add generated content to history
    addToGeneratedContentHistory(content, params) {
        if (!this.generatedContentHistory) {
            this.generatedContentHistory = [];
        }

        const historyItem = {
            content: content,
            params: params,
            timestamp: Date.now(),
            wordCount: content.split(/\s+/).length
        };

        // Add to beginning of array
        this.generatedContentHistory.unshift(historyItem);

        // Keep only last 20 items
        if (this.generatedContentHistory.length > 20) {
            this.generatedContentHistory = this.generatedContentHistory.slice(0, 20);
        }

        this.saveUserProfile();
    }

    // Scroll to reading area for better mobile UX
    scrollToReadingArea() {
        const readerSection = this.elements.readerSection;
        if (readerSection) {
            // Use smooth scrolling to bring the reading area into view
            readerSection.scrollIntoView({
                behavior: 'smooth',
                block: 'center',
                inline: 'nearest'
            });
        }
    }

    // Navigate to previous word
    previousWord() {
        if (this.currentWordIndex > 0) {
            this.currentWordIndex--;
            this.displayCurrentWord();
        } else {
            this.showMessage('Already at the beginning of the text.', 'warning');
        }
    }

    // Navigate to next word
    nextWord() {
        if (this.currentWordIndex < this.words.length - 1) {
            this.currentWordIndex++;
            this.displayCurrentWord();
        } else {
            this.showMessage('Already at the end of the text.', 'warning');
        }
    }

    // Display the current word without advancing
    displayCurrentWord() {
        if (this.currentWordIndex >= 0 && this.currentWordIndex < this.words.length) {
            const wordData = this.words[this.currentWordIndex];
            const formattedWord = this.formatWordWithORP(wordData);

            // Update display with fixed ORP positioning
            const wordContainer = document.querySelector('.word-container');
            wordContainer.classList.add('word-change');

            this.elements.wordLeft.textContent = formattedWord.left;
            // For multi-word chunks, we need to set innerHTML to render the spans
            if (wordData.isChunk) {
                this.elements.wordOrp.innerHTML = formattedWord.orp;
                // Ensure the ORP element has the right style for multiple highlighted letters
                this.elements.wordOrp.style.fontSize = this.multiWordCount > 1 ? '2.5rem' : '3.5rem';
            } else {
                this.elements.wordOrp.textContent = formattedWord.orp;
                // Reset to normal size for single words
                this.elements.wordOrp.style.fontSize = '3.5rem';
            }
            this.elements.wordRight.textContent = formattedWord.right;

            // Reset ORP color in case it was changed for completion
            this.elements.wordOrp.style.color = '';

            setTimeout(() => {
                wordContainer.classList.remove('word-change');
            }, 300);

            this.updateProgress();
            this.updateStats();

            // Highlight current word in full page mode
            if (this.fullPageMode) {
                this.highlightCurrentWord();
            }
        }
    }

    // Show page preview with on-demand loading
    async showPagePreview(pageNum, positionPercent = 0) {
        try {
            // Load page content if not already loaded
            const pageContent = await this.loadPageContent(pageNum);

            // Calculate the text to show based on position percentage
            const positionIndex = Math.floor((positionPercent / 100) * pageContent.length);
            let previewText = pageContent.substring(positionIndex, positionIndex + 300);

            // If we're not at the beginning, add ellipsis to indicate there's more before
            if (positionIndex > 0) {
                previewText = '...' + previewText;
            }

            // If we reach the end of the page content, indicate that too
            if (positionIndex + 300 >= pageContent.length) {
                previewText += '...';
            }

            // Format preview text (truncate if too long)
            if (previewText.length > 300) {
                previewText = previewText.substring(0, 300) + '...';
            }

            this.elements.pagePreview.textContent = previewText || 'No content to preview';
        } catch (error) {
            console.error('Error showing page preview:', error);
            this.elements.pagePreview.textContent = 'Error loading page content';
        }
    }

    // Handle applying page selection
    async handleApplyPageSelection() {
        const startPage = parseInt(this.elements.startPageSelect.value);
        const endPage = parseInt(this.elements.endPageSelect.value);
        const startPosition = parseInt(this.elements.startPosition.value) / 100; // Convert to decimal

        if (!startPage) {
            this.showMessage('Please select a starting page.', 'error');
            return;
        }

        if (endPage && startPage > endPage) {
            this.showMessage('Starting page cannot be after ending page.', 'error');
            return;
        }

        // Generate content based on selection
        await this.generateContentFromSelection(startPage, endPage, startPosition);

        // Close the modal
        this.closePageSelectionModal();
    }

    // Generate content from selected pages and position
    async generateContentFromSelection(startPage, endPage, startPosition) {
        let selectedContent = '';

        // Determine the range of pages to include
        const startPageIndex = startPage - 1; // Convert to 0-based index
        const endPageIndex = endPage ? endPage - 1 : this.pdfPages.length - 1; // Default to last page if no end specified

        for (let i = startPageIndex; i <= endPageIndex; i++) {
            if (i >= this.pdfPages.length) break;

            const pageNum = i + 1; // Convert back to 1-based page number
            const pageContent = await this.loadPageContent(pageNum);

            if (i === startPageIndex) {
                // For the first page, start from the specified position
                const startPositionIndex = Math.floor(startPosition * pageContent.length);
                selectedContent += pageContent.substring(startPositionIndex);
            } else {
                // For subsequent pages, include all content
                selectedContent += ' ' + pageContent;
            }

            // Add page separator
            if (i < endPageIndex) {
                selectedContent += '\n\n---------- PAGE BREAK ----------\n\n';
            }
        }

        // Update the text input with the selected content
        this.fileContent = selectedContent.trim();
        this.populateTextInput(this.fileContent);

        this.showMessage(`Content selected from page ${startPage}${endPage ? ` to ${endPage}` : ''}.`, 'success');
    }

    // Close page selection modal
    closePageSelectionModal() {
        this.elements.pageSelectionModal.style.display = 'none';
    }
    
    // Format word with fixed ORP position (handles both single words and chunks)
    formatWordWithORP(wordData) {
        // If this is a multi-word chunk, format differently
        if (wordData.isChunk && wordData.words) {
            return this.formatWordChunk(wordData);
        }

        // Single word formatting with proper punctuation handling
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

        // Fallback for cases where ORP index is invalid
        return {
            left: '',
            orp: text,
            right: ''
        };
    }

    // Format a chunk of multiple words with ORP highlighting
    formatWordChunk(chunkData) {
        const { text, words } = chunkData;

        // For multi-word chunks, we'll highlight the ORP of each word
        let formattedText = '';

        // Split the chunk text into individual words
        const chunkWords = text.split(' ');

        chunkWords.forEach((word, index) => {
            if (index < words.length) {
                const wordData = words[index];
                const orpIndex = wordData.orpIndex;

                if (orpIndex >= 0 && orpIndex < word.length) {
                    const leftPart = word.substring(0, orpIndex);
                    const orpLetter = `<span class="orp-highlight">${word.substring(orpIndex, orpIndex + 1)}</span>`;
                    const rightPart = word.substring(orpIndex + 1);

                    formattedText += `${leftPart}${orpLetter}${rightPart}`;
                } else {
                    formattedText += word; // If no ORP found, use the whole word
                }
            } else {
                formattedText += word; // For words without ORP data
            }

            // Add space between words except for the last one
            if (index < chunkWords.length - 1) {
                formattedText += ' ';
            }
        });

        return {
            left: '',
            orp: formattedText,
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
                // Show full page controls when starting to read
                if (this.elements.fullPageControls) {
                    this.elements.fullPageControls.style.display = 'block';
                }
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
        // For multi-word chunks, we need to set innerHTML to render the spans
        if (wordData.isChunk) {
            this.elements.wordOrp.innerHTML = formattedWord.orp;
            // Ensure the ORP element has the right style for multiple highlighted letters
            this.elements.wordOrp.style.fontSize = this.multiWordCount > 1 ? '2.5rem' : '3.5rem';
        } else {
            this.elements.wordOrp.textContent = formattedWord.orp;
            // Reset to normal size for single words
            this.elements.wordOrp.style.fontSize = '3.5rem';
        }
        this.elements.wordRight.textContent = formattedWord.right;

        // Reset ORP color in case it was changed for completion
        this.elements.wordOrp.style.color = '';

        setTimeout(() => {
            wordContainer.classList.remove('word-change');
        }, 300);

        this.updateProgress();
        this.updateStats();

        // Highlight current word in full page mode
        if (this.fullPageMode) {
            this.highlightCurrentWord();
        }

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

        // Also hide full page container if it exists
        const fullPageContainer = document.getElementById('fullPageContainer');
        if (fullPageContainer) {
            fullPageContainer.style.display = 'none';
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

        // Show/hide full page controls based on state
        if (this.elements.fullPageControls) {
            this.elements.fullPageControls.style.display = showReader ? 'block' : 'none';
        }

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

        // File upload functionality
        this.elements.browseBtn.addEventListener('click', () => {
            this.elements.fileInput.click();
        });

        this.elements.fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                this.handleFileSelect(e.target.files[0]);
            }
        });

        // Drag and drop functionality
        this.elements.fileUploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            this.elements.fileUploadArea.classList.add('drag-over');
        });

        this.elements.fileUploadArea.addEventListener('dragleave', (e) => {
            e.preventDefault();
            this.elements.fileUploadArea.classList.remove('drag-over');
        });

        this.elements.fileUploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            this.elements.fileUploadArea.classList.remove('drag-over');

            if (e.dataTransfer.files.length > 0) {
                this.handleFileSelect(e.dataTransfer.files[0]);
            }
        });

        // Click to upload functionality
        this.elements.fileUploadArea.addEventListener('click', (e) => {
            // Only trigger file selection if not clicking on the remove button
            if (!e.target.closest('.remove-file-btn')) {
                this.elements.fileInput.click();
            }
        });

        // Upload type switching
        const regularUploadBtn = document.getElementById('regularUploadBtn');
        const ocrUploadBtn = document.getElementById('ocrUploadBtn');

        if (regularUploadBtn && ocrUploadBtn) {
            regularUploadBtn.addEventListener('click', () => {
                this.switchUploadType('regular');
            });

            ocrUploadBtn.addEventListener('click', () => {
                this.switchUploadType('ocr');
            });
        }

        // OCR functionality
        this.elements.ocrBrowseBtn.addEventListener('click', () => {
            this.elements.ocrFileInput.click();
        });

        this.elements.ocrFileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                this.handleFileSelect(e.target.files[0]); // Reuse the same handler for images
            }
        });

        // Camera button functionality
        this.elements.ocrCameraBtn.addEventListener('click', () => {
            // Trigger camera capture
            this.elements.ocrFileInput.click(); // Mobile browsers will typically show camera option when clicking file input with image accept
        });

        // Full page mode controls
        this.elements.readingModeToggle.addEventListener('click', () => {
            this.toggleReadingMode();
        });

        // Highlight color picker
        this.elements.highlightColorPicker.addEventListener('change', (e) => {
            this.setHighlightColor(e.target.value);
        });

        // Color preset buttons
        this.elements.colorPresetBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const color = e.target.getAttribute('data-color');
                this.setHighlightColor(color);
                this.elements.highlightColorPicker.value = color;
            });
        });

        // Zoom controls
        this.elements.zoomInBtn.addEventListener('click', () => {
            this.zoomIn();
        });

        this.elements.zoomOutBtn.addEventListener('click', () => {
            this.zoomOut();
        });

        // Remove file functionality
        this.elements.removeFileBtn.addEventListener('click', () => {
            this.removeCurrentFile();
        });

        // Multi-word controls
        this.elements.multiWordSlider.addEventListener('input', (e) => {
            this.multiWordCount = parseInt(e.target.value);
            this.updateMultiWordDisplay();

            // Regenerate word chunks if we have text
            if (this.elements.textInput.value.trim() !== '') {
                this.words = this.parseText(this.elements.textInput.value);
                this.currentWordIndex = 0;
            }

            this.saveToStorage();
        });

        // Multi-word preset buttons
        this.elements.multiWordPresets.forEach(btn => {
            btn.addEventListener('click', () => {
                const wordCount = parseInt(btn.dataset.words);
                this.multiWordCount = wordCount;
                this.elements.multiWordSlider.value = wordCount;
                this.updateMultiWordDisplay();

                // Regenerate word chunks if we have text
                if (this.elements.textInput.value.trim() !== '') {
                    this.words = this.parseText(this.elements.textInput.value);
                    this.currentWordIndex = 0;
                }

                this.saveToStorage();
            });
        });

        // Navigation controls
        this.elements.prevWordBtn.addEventListener('click', () => {
            this.previousWord();
        });

        this.elements.nextWordBtn.addEventListener('click', () => {
            this.nextWord();
        });

        // Dictionary popup close button
        this.elements.closeDictBtn.addEventListener('click', () => {
            this.closeDictionaryPopup();
        });

        // Close dictionary popup when clicking outside
        this.elements.dictionaryPopup.addEventListener('click', (e) => {
            if (e.target === this.elements.dictionaryPopup) {
                this.closeDictionaryPopup();
            }
        });

        // Content generation panel controls
        this.elements.showContentGenBtn.addEventListener('click', () => {
            this.showContentGenerationPanel();
        });

        this.elements.closeContentGenBtn.addEventListener('click', () => {
            this.closeContentGenerationPanel();
        });

        this.elements.generateContentBtn.addEventListener('click', async () => {
            await this.generateContent();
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

            // Auto-scroll to reading area on mobile
            this.scrollToReadingArea();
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
            // Only process shortcuts when not in an input field
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
                return;
            }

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
                    // Close dictionary popup if open, otherwise reset
                    if (this.elements.dictionaryPopup.style.display === 'flex') {
                        this.closeDictionaryPopup();
                    } else {
                        this.setState('IDLE');
                        this.closeThemeDropdown();
                    }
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
                case 'ArrowLeft':
                    e.preventDefault();
                    // Navigate to previous word
                    if (this.state !== 'IDLE') {
                        this.previousWord();
                    }
                    break;
                case 'ArrowRight':
                    e.preventDefault();
                    // Navigate to next word
                    if (this.state !== 'IDLE') {
                        this.nextWord();
                    }
                    break;
                case 'd':
                case 'D':
                    e.preventDefault();
                    // Show dictionary for current word
                    if (this.state !== 'IDLE' && this.currentWordIndex < this.words.length) {
                        const currentWord = this.words[this.currentWordIndex];
                        // Extract the first word from the chunk if it's a multi-word chunk
                        let wordToLookup = currentWord.text;
                        if (currentWord.isChunk && currentWord.words && currentWord.words.length > 0) {
                            wordToLookup = currentWord.words[0].text || currentWord.text.split(' ')[0];
                        }
                        this.showDictionaryPopup(wordToLookup);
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
            multiWordCount: this.multiWordCount,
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

                    // Restore multi-word count
                    this.multiWordCount = data.multiWordCount || 1;

                    // Update sliders and displays
                    this.elements.wpmSlider.value = this.wpm;
                    this.elements.multiWordSlider.value = this.multiWordCount;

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
                    this.updateMultiWordDisplay();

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

// Register service worker for PWA functionality
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .then((registration) => {
                console.log('ServiceWorker registration successful with scope: ', registration.scope);
            })
            .catch((error) => {
                console.log('ServiceWorker registration failed: ', error);
            });
    });
}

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
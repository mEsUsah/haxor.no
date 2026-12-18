<template>
    <div class="phonetic-checker">
        <div v-if="!browserSupported" class="error-message">
            Your browser does not support the Web Speech API. Please use Chrome, Edge, or Safari.
        </div>
        
        <template v-else>
            <div class="mode-selector">
                <label class="mode-switch">
                    <input type="checkbox" v-model="showLetters" @change="onModeChange">
                    <span class="switch-label">Letters</span>
                </label>
                <label class="mode-switch">
                    <input type="checkbox" v-model="showNumbers" @change="onModeChange">
                    <span class="switch-label">Numbers</span>
                </label>
            </div>
            
            
            <div class="score-board">
                <span data-score class="mr-1.5 inline-block rounded-sm bg-score p-3.5 text-white">{{ score }} / {{ attempts }}</span>
                <span data-score class="mr-1.5 inline-block rounded-sm bg-score p-3.5 text-white">Streak: {{ streak }}</span>
            </div>
            
            <div class="word-display">
                <div class="letter">{{ currentLetter || '-' }}</div>
                <div class="word">{{ showAnswer ? currentWord : '?????' }}</div>
            </div>
            
            <div class="controls">
                <button 
                    v-if="!showAnswer"
                    @click="startListening" 
                    :disabled="isListening || (!showLetters && !showNumbers)"
                    class="btn-start"
                >
                    🎤 {{ isListening ? 'Listening...' : 'Start Speaking' }}
                </button>
                <button 
                    v-else
                    @click="showNewWord" 
                    :disabled="!showLetters && !showNumbers"
                    class="btn-next"
                >
                    Next Word
                </button>
            </div>
            
            
            <div v-if="feedback" class="feedback">
                <div :class="feedbackType">
                    <template v-if="feedbackType === 'success'">
                        ✅ Correct! You said: "{{ transcript }}"
                    </template>
                    <template v-else>
                        ❌ Incorrect. You said: "{{ transcript }}"<br>
                    </template>
                </div>
            </div>
            <div v-if="!showLetters && !showNumbers" class="warning-message">
                ⚠️ Please select at least one mode
            </div>
            
        </template>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';

type FeedbackType = '' | 'success' | 'error';

interface PhoneticAlphabetData {
    phoneticAlphabet: Record<string, string>;
    phoneticNumbers: Record<string, string>;
    showLetters: boolean;
    showNumbers: boolean;
    currentLetter: string | null;
    currentWord: string | null;
    recognition: SpeechRecognition | null;
    isListening: boolean;
    score: number;
    streak: number;
    attempts: number;
    statusMessage: string;
    feedback: boolean;
    feedbackType: FeedbackType;
    transcript: string;
    showAnswer: boolean;
    browserSupported: boolean;
    currentCharacterSeries: string[];
    currentCharacterIndex: number;
}

// Words that speech recognition may hear for a digit's phonetic word.
const DIGIT_ALTERNATIVES: Record<string, string[]> = {
    'zero': ['0', 'zero'],
    'one': ['1', 'one', 'won'],
    'two': ['2', 'two', 'to', 'too'],
    'three': ['3', 'three'],
    'four': ['4', 'four', 'for', 'fore'],
    'five': ['5', 'five'],
    'six': ['6', 'six'],
    'seven': ['7', 'seven'],
    'eight': ['8', 'eight', 'ate'],
    'nine': ['9', 'nine'],
    'niner': ['9', 'nine', 'niner']
};

export default defineComponent({
    name: 'PhoneticAlphabet',
    
    data(): PhoneticAlphabetData {
        return {
            phoneticAlphabet: {
                'A': 'Alpha',
                'B': 'Bravo',
                'C': 'Charlie',
                'D': 'Delta',
                'E': 'Echo',
                'F': 'Foxtrot',
                'G': 'Golf',
                'H': 'Hotel',
                'I': 'India',
                'J': 'Juliet',
                'K': 'Kilo',
                'L': 'Lima',
                'M': 'Mike',
                'N': 'November',
                'O': 'Oscar',
                'P': 'Papa',
                'Q': 'Quebec',
                'R': 'Romeo',
                'S': 'Sierra',
                'T': 'Tango',
                'U': 'Uniform',
                'V': 'Victor',
                'W': 'Whiskey',
                'X': 'X-ray',
                'Y': 'Yankee',
                'Z': 'Zulu'
            },
            phoneticNumbers: {
                '0': 'Zero',
                '1': 'One',
                '2': 'Two',
                '3': 'Three',
                '4': 'Four',
                '5': 'Five',
                '6': 'Six',
                '7': 'Seven',
                '8': 'Eight',
                '9': 'Niner'
            },
            showLetters: true,
            showNumbers: false,
            currentLetter: null,
            currentWord: null,
            recognition: null,
            isListening: false,
            score: 0,
            streak: 0,
            attempts: 0,
            statusMessage: 'Click "Start Speaking" and say the phonetic word',
            feedback: false,
            feedbackType: '',
            transcript: '',
            showAnswer: false,
            browserSupported: true,
            currentCharacterSeries: [],
            currentCharacterIndex: 0
        };
    },
    
    mounted() {
        this.createNewCharacterSeries();
        this.initSpeechRecognition();
        if (this.browserSupported) {
            this.showNewWord();
        }
    },
    
    beforeUnmount() {
        if (this.recognition) {
            this.recognition.abort();
        }
    },
    
    methods: {
        createNewCharacterSeries(): void {
            let characters: string[] = [];
            
            if (this.showLetters) {
                characters = characters.concat(Object.keys(this.phoneticAlphabet));
            }
            if (this.showNumbers) {
                characters = characters.concat(Object.keys(this.phoneticNumbers));
            }
            
            // Shuffle all characters
            this.currentCharacterSeries = characters.sort(() => Math.random() - 0.5);
        },
        
        onModeChange(): void {
            if (!this.showLetters && !this.showNumbers) {
                // At least one must be selected - do nothing, just show warning
                return;
            }
            
            this.score = 0;
            this.attempts = 0;
            this.streak = 0;
            this.currentCharacterIndex = 0;
            this.createNewCharacterSeries();
            this.showNewWord();
        },
        
        initSpeechRecognition(): void {
            // Check for browser support
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SpeechRecognition) {
                this.browserSupported = false;
                return;
            }
            
            // Initialize Speech Recognition
            const recognition = new SpeechRecognition();
            recognition.continuous = false;
            recognition.interimResults = false;
            recognition.lang = 'en-US';
            
            // Set up event listeners
            recognition.onresult = (event) => this.handleResult(event);
            recognition.onerror = (event) => this.handleError(event);
            recognition.onend = () => this.handleEnd();
            this.recognition = recognition;
        },
        
        showNewWord(): void {
            const letter = this.currentCharacterSeries[this.currentCharacterIndex] ?? null;
            this.currentLetter = letter;
            
            // Check which dictionary to use
            if (letter === null) {
                this.currentWord = null;
            } else if (this.phoneticAlphabet[letter]) {
                this.currentWord = this.phoneticAlphabet[letter];
            } else {
                this.currentWord = this.phoneticNumbers[letter] ?? null;
            }
            
            this.currentCharacterIndex++;

            if (this.currentCharacterIndex >= this.currentCharacterSeries.length) {
                this.createNewCharacterSeries();
                this.currentCharacterIndex = 0;
            }
            
            this.feedback = false;
            this.feedbackType = '';
            this.transcript = '';
            this.showAnswer = false;
            this.statusMessage = 'Click "Start Speaking" and say the phonetic word';
        },
        
        startListening(): void {
            if (this.isListening) return;
            
            this.isListening = true;
            this.statusMessage = '🎤 Listening...';
            
            try {
                this.recognition?.start();
            } catch (error) {
                console.error('Recognition start error:', error);
                this.isListening = false;
            }
        },
        
        handleResult(event: SpeechRecognitionEvent): void {
            this.transcript = (event.results[0]?.[0]?.transcript ?? '').trim().toLowerCase();
            const correctWord = (this.currentWord ?? '').toLowerCase();
            
            this.attempts++;
            
            // Check if the spoken word matches
            let isCorrect = this.transcript === correctWord || this.transcript.includes(correctWord);
            
            // For numbers, also accept the digit itself (e.g., "1" for "one", "2" for "two")
            if (!isCorrect && this.currentLetter !== null && this.phoneticNumbers[this.currentLetter]) {
                const alternatives = DIGIT_ALTERNATIVES[correctWord] || [];
                isCorrect = alternatives.some(alt => 
                    this.transcript === alt || 
                    this.transcript.includes(alt) ||
                    this.transcript === this.currentLetter
                );
            }
            
            if (isCorrect) {
                this.score++;
                this.streak++;
                this.showFeedback(true);
            } else {
                this.showFeedback(false);
                this.streak = 0;
            }
        },
        
        showFeedback(isCorrect: boolean): void {
            this.feedback = true;
            this.feedbackType = isCorrect ? 'success' : 'error';
            this.showAnswer = true;
            this.statusMessage = 'Click "Next Word" to continue';
        },
        
        handleError(event: SpeechRecognitionErrorEvent): void {
            console.error('Speech recognition error:', event.error);
            
            if (event.error === 'no-speech') {
                this.statusMessage = 'No speech detected. Please try again.';
            } else if (event.error === 'not-allowed') {
                this.statusMessage = 'Microphone access denied. Please allow microphone access.';
            } else {
                this.statusMessage = `Error: ${event.error}. Please try again.`;
            }
        },
        
        handleEnd(): void {
            this.isListening = false;
        }
    }
});
</script>

<style scoped>
.phonetic-checker {
    max-width: 600px;
    padding: 2rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1.5rem;
    font-family: "Open Sans", "Segoe UI", Tahoma, sans-serif;
}

.mode-selector {
    display: flex;
    gap: 1rem;
    justify-content: center;
    flex-wrap: wrap;
}

.mode-switch {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    cursor: pointer;
    font-size: 1rem;
    font-weight: 500;
    color: var(--color-content);
    position: relative;
}

.mode-switch input[type="checkbox"] {
    appearance: none;
    -webkit-appearance: none;
    width: 20px;
    height: 20px;
    cursor: pointer;
    border: 2px solid #4CAF50;
    border-radius: 4px;
    background: var(--color-field);
    position: relative;
    transition: all 0.3s ease;
}

.mode-switch input[type="checkbox"]:checked {
    background: #4CAF50;
    border-color: #4CAF50;
}

.mode-switch input[type="checkbox"]:checked::after {
    content: '✓';
    position: absolute;
    top: 44%;
    left: 50%;
    transform: translate(-50%, -50%);
    color: white;
    font-size: 14px;
    font-weight: bold;
}

.switch-label {
    user-select: none;
}

.warning-message {
    text-align: center;
    background: #fef3c7;
    color: #92400e;
    font-weight: 500;
    padding: 0.5rem;
    border-radius: 8px;
    border: 2px solid #92400e;
}

.word-display {
    width: 260px;
    height: 200px;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    border-radius: 6px;
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
}

.letter {
    font-size: 5rem;
    font-weight: bold;
    color: white;
    margin-bottom: 0.5rem;
    text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.2);
}

.word {
    font-size: 2rem;
    color: rgba(255, 255, 255, 0.9);
    font-weight: 500;
}

.controls {
    text-align: center;
    margin-bottom: 1.5rem;
}

.controls button {
    padding: 1rem 2rem;
    font-size: 1.1rem;
    border: none;
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.3s ease;
    font-weight: 500;
}

.btn-start {
    position: relative;
    background-color: #4CAF50;
    color: white;
    border-radius: 6px;
    border: 2px solid #4CAF50;
    font-size: 18px;
    padding: 10px 20px;
    height: 100%;
    transition: color 0.15s ease-in-out, background-color 0.15s;
    cursor: pointer;
}

.btn-start:disabled {
    background: var(--color-muted);
    cursor: not-allowed;
}

.btn-next {
    background: #4CAF50;
    color: white;
}

.status {
    text-align: center;
    padding: 1rem;
    background: var(--color-subtle);
    border-radius: 8px;
    margin-bottom: 1rem;
    font-size: 1rem;
    color: var(--color-content);
    min-height: 1.5rem;
}

.feedback,.warning-message {
    text-align: center;
    border-radius: 8px;
    font-size: 1rem;
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    bottom: 102px;
    width: 100%;
    max-width: 300px;
}
@media only screen and (max-width: 800px) {
    .feedback,.warning-message {
        bottom: 44px;
    }
}
.success {
    background: #d1fae5;
    color: #065f46;
    padding: 0.5rem;
    border-radius: 8px;
    border: 2px solid #10b981;
}

.error {
    background: #fee2e2;
    color: #991b1b;
    padding: 0.5rem;
    border-radius: 8px;
    border: 2px solid #ef4444;
}

.error-message {
    background: #fee2e2;
    color: #991b1b;
    padding: 2rem;
    border-radius: 8px;
    border: 2px solid #ef4444;
    text-align: center;
    font-size: 1.1rem;
}
</style>

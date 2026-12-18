// Browser APIs that TypeScript's DOM library leaves out, and the site's own events.

import type { Theme } from "../components/theme";

declare global {
    // The Web Speech API's recogniser (Chrome ships it as webkitSpeechRecognition).
    // lib.dom has its events and results, but not the recogniser itself.
    interface SpeechRecognition extends EventTarget {
        continuous: boolean;
        interimResults: boolean;
        lang: string;
        onresult: ((this: SpeechRecognition, event: SpeechRecognitionEvent) => void) | null;
        onerror: ((this: SpeechRecognition, event: SpeechRecognitionErrorEvent) => void) | null;
        onend: ((this: SpeechRecognition, event: Event) => void) | null;
        start(): void;
        stop(): void;
        abort(): void;
    }

    interface SpeechRecognitionConstructor {
        new (): SpeechRecognition;
    }

    interface Window {
        SpeechRecognition?: SpeechRecognitionConstructor;
        webkitSpeechRecognition?: SpeechRecognitionConstructor;
    }

    // Sent on document by components/theme.ts whenever light/dark mode changes.
    interface DocumentEventMap {
        themechange: CustomEvent<{ theme: Theme }>;
    }
}

export {};

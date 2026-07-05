// src/core/speech/index.ts
export { useSpeechStore, speechManager } from "./speechStore";
export { isSpeechSupported, getAvailableVoices } from "./speechEngine";
export type { SpeechEventType, SpeechItem, SpeechPriority, SpeechState } from "./speechTypes";
export type { ScriptContext } from "./speechScripts";

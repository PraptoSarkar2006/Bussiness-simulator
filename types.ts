export type AppView = 'game' | 'chat' | 'studio';

export interface GameMetrics {
  revenue: number;
  cash: number;
  users: number;
  engagement: number;
}

export interface Situation {
  situationText: string;
  choices: string[];
}

export interface GameTurnResponse extends Situation {
    newMetrics: GameMetrics;
}

export interface Message {
  author: 'user' | 'ai';
  content: string;
}

export type CreativeStudioTool = 'generateImage' | 'editImage' | 'analyzeImage' | 'generateVideo';

// window.aistudio type definition
// FIX: Inlined the aistudio type to resolve declaration modifier conflicts with a potentially existing global AIStudio interface.
declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

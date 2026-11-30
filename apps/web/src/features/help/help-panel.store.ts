import { create } from 'zustand';

type HelpMode = 'guide' | 'assistant' | 'term';
type HelpPanelState = {
  visible: boolean;
  mode: HelpMode;
  topicId: string | null;
  termId: string | null;
  openGuide: (topicId: string) => void;
  openTerm: (termId: string) => void;
  startAssistant: () => void;
  close: () => void;
  reset: () => void;
};
export const useHelpPanelStore = create<HelpPanelState>((set) => ({
  visible: false,
  mode: 'guide',
  topicId: null,
  termId: null,
  openGuide: (topicId) => set({ visible: true, mode: 'guide', topicId, termId: null }),
  openTerm: (termId) => set({ visible: true, mode: 'term', termId, topicId: null }),
  startAssistant: () => set({ visible: true, mode: 'assistant', topicId: null, termId: null }),
  close: () => set({ visible: false }),
  reset: () => set({ visible: false, mode: 'guide', topicId: null, termId: null }),
}));

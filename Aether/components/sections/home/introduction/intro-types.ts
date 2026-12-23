export type IntroQuestion = {
  question: string;
  answer: string;
};

export type IntroAudioCopy = {
  play: string;
  pause: string;
  pending: string;
};

export type IntroCopy = {
  index: string;
  label: string;
  header: string;
  photoAlt: string;
  photoPending: string;
  outlineBg: string;
  bubbleAiLabel: string;
  bubbleUserLabel: string;
  thinkingSteps: string[];
  greeting: string;
  questions: IntroQuestion[];
  viewProjects: string;
  readOracle: string;
  audio: IntroAudioCopy;
};

export type IntroLocale = 'en' | 'id';

export type IntroQuestion = {
  question: string;
  answer: string;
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
};

export type IntroLocale = 'en' | 'id';

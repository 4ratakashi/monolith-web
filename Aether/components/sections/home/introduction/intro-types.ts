export type IntroQuestion = {
  chunks: string[];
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
  typeHint: string;
  send: string;
  sendAria: string;
  getInTouch: string;
  resetAria: string;
  thinkingLabel: string;
  thinkingDone: string;
  thinkingShort: string;
  thinkingSteps: string[];
  greeting: string;
  questions: IntroQuestion[];
  audio: IntroAudioCopy;
};

export type IntroLocale = 'en' | 'id';

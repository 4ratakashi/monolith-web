export type IntroStep = {
  index: string;
  title: string;
  description: string;
};

export type IntroCopy = {
  index: string;
  label: string;
  header: string;
  caption: string;
  steps: IntroStep[];
  viewProjects: string;
  readOracle: string;
};

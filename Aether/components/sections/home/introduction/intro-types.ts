export type IntroStep = {
  index: string;
  title: string;
  description: string;
  tasks: string[];
  output: string;
};

export type IntroCopy = {
  index: string;
  label: string;
  header: string;
  caption: string;
  tasksLabel: string;
  outputLabel: string;
  steps: IntroStep[];
  viewProjects: string;
  readOracle: string;
};

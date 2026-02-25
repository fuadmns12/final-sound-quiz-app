export type Category = 's_es' | 'd_ed';

export type FinalSoundClass = '/s/' | '/z/' | '/ɪz/' | '/t/' | '/d/' | '/ɪd/';

export type RuleKey =
  | 's_voiceless'
  | 'z_voiced_or_vowel'
  | 'iz_sibilant'
  | 't_after_voiceless'
  | 'd_after_voiced_or_vowel'
  | 'id_after_t_or_d';

export type WordItem = {
  id: string;
  category: Category;
  word: string;
  finalSound: FinalSoundClass;
  ruleKey: RuleKey;
};

export type FinalSoundBank = {
  s_es: WordItem[];
  d_ed: WordItem[];
};

export type UserConfig = {
  username: string;
  categories: Category[];
  timerEnabled: boolean;
  secondsPerQuestion: number;
};

export type Question = {
  id: string;
  category: Category;
  word: string;
  correctSound: FinalSoundClass;
  choices: [FinalSoundClass, FinalSoundClass, FinalSoundClass];
  ruleKey: RuleKey;
};

export type AnswerRecord = {
  questionId: string;
  word: string;
  selectedSound: FinalSoundClass | null;
  correctSound: FinalSoundClass;
  isCorrect: boolean;
  isTimeout: boolean;
  ruleKey: RuleKey;
};

export type QuizResult = {
  correct: number;
  total: number;
  percentage: number;
  wrongItems: AnswerRecord[];
};

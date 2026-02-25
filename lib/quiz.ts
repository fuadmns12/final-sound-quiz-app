import type {
  AnswerRecord,
  Category,
  FinalSoundBank,
  FinalSoundClass,
  Question,
  QuizResult,
  UserConfig,
  WordItem,
} from '../types/quiz';

const QUESTIONS_PER_CATEGORY = 15;

const shuffle = <T>(arr: T[]): T[] => {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const pickByCategory = (category: Category, bank: FinalSoundBank): WordItem[] => {
  const pool = bank[category];
  if (pool.length < QUESTIONS_PER_CATEGORY) {
    throw new Error(`Bank data kategori ${category} kurang dari ${QUESTIONS_PER_CATEGORY} item.`);
  }
  return shuffle(pool).slice(0, QUESTIONS_PER_CATEGORY);
};

export const buildChoicesByCategory = (
  category: Category,
  _correctSound: FinalSoundClass,
): [FinalSoundClass, FinalSoundClass, FinalSoundClass] => {
  const choices: [FinalSoundClass, FinalSoundClass, FinalSoundClass] =
    category === 's_es' ? ['/s/', '/z/', '/ɪz/'] : ['/t/', '/d/', '/ɪd/'];

  return shuffle(choices) as [FinalSoundClass, FinalSoundClass, FinalSoundClass];
};

export const buildQuestions = (config: UserConfig, bank: FinalSoundBank): Question[] => {
  const selectedCategories = Array.from(new Set(config.categories));

  const questions = selectedCategories.flatMap((category) =>
    pickByCategory(category, bank).map((item) => ({
      id: `${item.id}_q`,
      category: item.category,
      word: item.word,
      correctSound: item.finalSound,
      choices: buildChoicesByCategory(item.category, item.finalSound),
      ruleKey: item.ruleKey,
    })),
  );

  return shuffle(questions);
};

export const scoreAnswers = (answers: AnswerRecord[]): QuizResult => {
  const total = answers.length;
  const correct = answers.filter((answer) => answer.isCorrect).length;
  const wrongItems = answers.filter((answer) => !answer.isCorrect);
  const percentage = total === 0 ? 0 : Math.round((correct / total) * 100);

  return { correct, total, percentage, wrongItems };
};

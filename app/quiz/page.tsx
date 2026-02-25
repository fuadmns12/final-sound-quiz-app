'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { scoreAnswers } from '../../lib/quiz';
import { speak, stopSpeaking, toTtsWord } from '../../lib/tts';
import type { AnswerRecord, Question, UserConfig } from '../../types/quiz';

type FeedbackState = {
  kind: 'correct' | 'wrong';
  label: 'Benar' | 'Salah' | 'Timeout';
};

const FEEDBACK_DELAY_MS = 650;

export default function QuizPage() {
  const router = useRouter();
  const [config, setConfig] = useState<UserConfig | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [isSpeakingNow, setIsSpeakingNow] = useState(false);
  const [selectedChoice, setSelectedChoice] = useState<Question['correctSound'] | null>(null);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [isAnswering, setIsAnswering] = useState(false);
  const [isSfxEnabled, setIsSfxEnabled] = useState(true);
  const feedbackTimeoutRef = useRef<number | null>(null);
  const answerLockRef = useRef(false);
  const correctSfxRef = useRef<HTMLAudioElement | null>(null);
  const wrongSfxRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const storedSfx = localStorage.getItem('fsq_sfx_enabled');
    if (storedSfx !== null) {
      setIsSfxEnabled(storedSfx === '1');
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('fsq_sfx_enabled', isSfxEnabled ? '1' : '0');
  }, [isSfxEnabled]);

  useEffect(() => {
    const rawConfig = sessionStorage.getItem('fsq_config');
    const rawQuestions = sessionStorage.getItem('fsq_questions');

    if (!rawConfig || !rawQuestions) {
      router.replace('/');
      return;
    }

    const parsedConfig = JSON.parse(rawConfig) as UserConfig;
    const parsedQuestions = JSON.parse(rawQuestions) as Question[];

    if (!Array.isArray(parsedQuestions) || parsedQuestions.length === 0) {
      router.replace('/');
      return;
    }

    setConfig(parsedConfig);
    setQuestions(parsedQuestions);
    setTimeLeft(parsedConfig.secondsPerQuestion);

    return () => {
      stopSpeaking();
      if (feedbackTimeoutRef.current !== null) {
        window.clearTimeout(feedbackTimeoutRef.current);
        feedbackTimeoutRef.current = null;
      }
      answerLockRef.current = false;
    };
  }, [router]);

  useEffect(() => {
    correctSfxRef.current = new Audio('/sfx/correct.ogg');
    correctSfxRef.current.preload = 'auto';

    wrongSfxRef.current = new Audio('/sfx/wrong.ogg');
    wrongSfxRef.current.preload = 'auto';

    return () => {
      correctSfxRef.current?.pause();
      wrongSfxRef.current?.pause();
      correctSfxRef.current = null;
      wrongSfxRef.current = null;
    };
  }, []);

  const currentQuestion = questions[index];

  useEffect(() => {
    if (!config || !currentQuestion || !config.timerEnabled || isAnswering) {
      return;
    }

    setTimeLeft(config.secondsPerQuestion);

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleAnswer(null, true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, config?.timerEnabled, config?.secondsPerQuestion, isAnswering]);

  const progressText = useMemo(
    () => `${index + 1} / ${questions.length}`,
    [index, questions.length],
  );

  const playAnswerSfx = (kind: 'correct' | 'wrong') => {
    if (!isSfxEnabled) return;

    const audio = kind === 'correct' ? correctSfxRef.current : wrongSfxRef.current;
    if (!audio) return;

    audio.currentTime = 0;
    void audio.play().catch(() => {
      // Ignore autoplay or decode issues and continue quiz flow.
    });
  };

  const handleAnswer = (selected: Question['correctSound'] | null, isTimeout = false) => {
    if (!currentQuestion || answerLockRef.current) {
      return;
    }

    answerLockRef.current = true;
    setIsAnswering(true);

    stopSpeaking();
    setIsSpeakingNow(false);

    const isCorrect = selected === currentQuestion.correctSound;
    const shouldShowFeedback = selected !== null || isTimeout;

    setSelectedChoice(selected);
    if (shouldShowFeedback) {
      if (isCorrect) {
        setFeedback({ kind: 'correct', label: 'Benar' });
      } else if (isTimeout) {
        setFeedback({ kind: 'wrong', label: 'Timeout' });
      } else {
        setFeedback({ kind: 'wrong', label: 'Salah' });
      }
    }

    if (selected !== null) {
      playAnswerSfx(isCorrect ? 'correct' : 'wrong');
    }

    if (!isCorrect && selected !== null && typeof navigator.vibrate === 'function') {
      navigator.vibrate([120, 60, 120]);
    }

    const record: AnswerRecord = {
      questionId: currentQuestion.id,
      word: currentQuestion.word,
      selectedSound: selected,
      correctSound: currentQuestion.correctSound,
      isCorrect,
      isTimeout,
      ruleKey: currentQuestion.ruleKey,
    };

    const nextAnswers = [...answers, record];
    setAnswers(nextAnswers);

    const isLast = index >= questions.length - 1;
    const delayMs = shouldShowFeedback ? FEEDBACK_DELAY_MS : 0;

    if (feedbackTimeoutRef.current !== null) {
      window.clearTimeout(feedbackTimeoutRef.current);
    }

    feedbackTimeoutRef.current = window.setTimeout(() => {
      feedbackTimeoutRef.current = null;
      setFeedback(null);
      setSelectedChoice(null);
      setIsAnswering(false);
      answerLockRef.current = false;

      if (!isLast) {
        setIndex((value) => value + 1);
        return;
      }

      const result = scoreAnswers(nextAnswers);
      sessionStorage.setItem('fsq_answers', JSON.stringify(nextAnswers));
      sessionStorage.setItem('fsq_result', JSON.stringify(result));
      router.push('/result');
    }, delayMs);
  };

  const handleSpeak = () => {
    if (!currentQuestion || isAnswering) {
      return;
    }

    if (isSpeakingNow) {
      stopSpeaking();
      setIsSpeakingNow(false);
      return;
    }

    const ttsWord = toTtsWord(currentQuestion.word, currentQuestion.category);
    const ok = speak(ttsWord, () => setIsSpeakingNow(false));
    if (ok) {
      setIsSpeakingNow(true);
    }
  };

  if (!config || !currentQuestion) {
    return (
      <main className="ps-app">
        <section className="ps-panel">Loading quiz...</section>
      </main>
    );
  }

  return (
    <main className="ps-app">
      <div className="cyber-grid" />
      <section className="ps-panel">
        <div className="ps-quiz-top">
          <strong>{config.username}</strong>
          <span>Question {progressText}</span>
          {config.timerEnabled ? <span>Time: {timeLeft}s</span> : <span>Timer OFF</span>}
        </div>

        <h2 className="ps-word">{currentQuestion.word}</h2>

        <button
          type="button"
          className="ps-btn ps-btn-small"
          onClick={handleSpeak}
          disabled={isAnswering}
          aria-label={isSpeakingNow ? 'Stop TTS' : 'Play TTS'}
          title={isSpeakingNow ? 'Stop TTS' : 'Play TTS'}
        >
          <span aria-hidden="true">{isSpeakingNow ? 'Stop' : 'Play'}</span>
        </button>

        <div className="ps-choices">
          {currentQuestion.choices.map((choice) => (
            <button
              key={choice}
              type="button"
              className={`ps-choice ${
                feedback && selectedChoice === choice
                  ? feedback.kind === 'correct'
                    ? 'is-correct'
                    : 'is-wrong'
                  : ''
              }`}
              disabled={isAnswering}
              onClick={() => handleAnswer(choice)}
            >
              {choice}
            </button>
          ))}
        </div>

        {feedback ? (
          <div
            className={`ps-answer-feedback ${feedback.kind === 'correct' ? 'is-correct' : 'is-wrong'}`}
            role="status"
            aria-live="polite"
          >
            <span className="ps-answer-feedback-icon" aria-hidden="true">
              {feedback.kind === 'correct' ? '\u2714' : '\u2716'}
            </span>
            <span>{feedback.label}</span>
          </div>
        ) : null}

        <button
          type="button"
          className="ps-btn ps-btn-ghost"
          disabled={isAnswering}
          onClick={() => handleAnswer(null)}
        >
          Skip
        </button>
      </section>

      <button
        type="button"
        className={`ps-sfx-fab ${isSfxEnabled ? 'is-on' : 'is-off'}`}
        onClick={() => setIsSfxEnabled((value) => !value)}
        aria-label={isSfxEnabled ? 'Turn off SFX' : 'Turn on SFX'}
        title={isSfxEnabled ? 'SFX ON' : 'SFX OFF'}
      >
        {isSfxEnabled ? (
          <svg viewBox="0 0 24 24" aria-hidden="true" className="ps-sfx-icon">
            <path
              d="M14 5.23v13.54a1 1 0 0 1-1.64.77L7.6 15.5H4a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3.6l4.76-4.04A1 1 0 0 1 14 5.23Z"
              fill="currentColor"
            />
            <path
              d="M17.8 8.4a1 1 0 0 1 1.4 0 5 5 0 0 1 0 7.2 1 1 0 1 1-1.4-1.42 3 3 0 0 0 0-4.36 1 1 0 0 1 0-1.42Z"
              fill="currentColor"
            />
            <path
              d="M20.63 5.58a1 1 0 0 1 1.4 0 9 9 0 0 1 0 12.84 1 1 0 1 1-1.4-1.42 7 7 0 0 0 0-10 1 1 0 0 1 0-1.42Z"
              fill="currentColor"
            />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden="true" className="ps-sfx-icon">
            <path
              d="M14 5.23v13.54a1 1 0 0 1-1.64.77L7.6 15.5H4a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3.6l4.76-4.04A1 1 0 0 1 14 5.23Z"
              fill="currentColor"
            />
            <path
              d="m18.3 9.7 3 3m0-3-3 3"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        )}
      </button>
    </main>
  );
}

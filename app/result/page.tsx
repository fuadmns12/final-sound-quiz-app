'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { FINAL_SOUND_BANK } from '../../data/finalSoundBank';
import { RULES_MAP } from '../../data/rules';
import { buildQuestions } from '../../lib/quiz';
import { speak, stopSpeaking, toTtsWord } from '../../lib/tts';
import type { Category, QuizResult, UserConfig } from '../../types/quiz';

type WrongItem = QuizResult['wrongItems'][number];
type TtsMode = 'before' | 'after';
type ResultData = {
  config: UserConfig;
  result: QuizResult;
  wrongItems: WrongItem[];
};

const S_ES_RULES = new Set<WrongItem['ruleKey']>([
  's_voiceless',
  'z_voiced_or_vowel',
  'iz_sibilant',
]);

const getCategoryFromRule = (ruleKey: WrongItem['ruleKey']): Category =>
  S_ES_RULES.has(ruleKey) ? 's_es' : 'd_ed';

const getTtsKey = (item: WrongItem, mode: TtsMode): string =>
  `${item.questionId}-${item.word}-${mode}`;

export default function ResultPage() {
  const router = useRouter();
  const [activeTtsKey, setActiveTtsKey] = useState<string | null>(null);
  const [data, setData] = useState<ResultData | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  useEffect(() => {
    try {
      const rawConfig = sessionStorage.getItem('fsq_config');
      const rawResult = sessionStorage.getItem('fsq_result');

      if (!rawConfig || !rawResult) {
        setData(null);
        return;
      }

      const parsedConfig = JSON.parse(rawConfig) as UserConfig;
      const parsedResult = JSON.parse(rawResult) as QuizResult;

      setData({
        config: parsedConfig,
        result: parsedResult,
        wrongItems: parsedResult.wrongItems || [],
      });
    } catch {
      setData(null);
    } finally {
      setIsReady(true);
    }
  }, []);

  const handleRetry = () => {
    if (!data?.config) {
      return;
    }

    stopSpeaking();
    setActiveTtsKey(null);

    const questions = buildQuestions(data.config, FINAL_SOUND_BANK);
    sessionStorage.setItem('fsq_questions', JSON.stringify(questions));
    sessionStorage.removeItem('fsq_answers');
    sessionStorage.removeItem('fsq_result');
    router.push('/quiz');
  };

  const handleSpeakWrongItem = (item: WrongItem, mode: TtsMode) => {
    const ttsKey = getTtsKey(item, mode);

    if (activeTtsKey === ttsKey) {
      stopSpeaking();
      setActiveTtsKey(null);
      return;
    }

    const category = getCategoryFromRule(item.ruleKey);
    const textToSpeak = mode === 'before' ? toTtsWord(item.word, category) : item.word;

    const ok = speak(textToSpeak, () => {
      setActiveTtsKey((current) => (current === ttsKey ? null : current));
    });

    if (ok) {
      setActiveTtsKey(ttsKey);
    }
  };

  if (!isReady) {
    return (
      <main className="ps-app">
        <div className="cyber-grid" />
        <section className="ps-panel">
          <p>Loading result...</p>
        </section>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="ps-app">
        <div className="cyber-grid" />
        <section className="ps-panel">
          <p>Data hasil tidak ditemukan.</p>
          <button
            type="button"
            className="ps-btn"
            onClick={() => {
              stopSpeaking();
              setActiveTtsKey(null);
              router.push('/');
            }}
          >
            Back to Setup
          </button>
        </section>
      </main>
    );
  }

  const { config, result, wrongItems } = data;
  const issuedDate = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const renderWrongRows = () =>
    wrongItems.map((item, idx) => {
      const category = getCategoryFromRule(item.ruleKey);
      const beforeWord = toTtsWord(item.word, category);
      const afterWord = item.word;
      const beforeKey = getTtsKey(item, 'before');
      const afterKey = getTtsKey(item, 'after');

      return (
        <tr key={`${item.questionId}-${item.word}`}>
          <td data-label="No">{idx + 1}</td>
          <td data-label="Word">{item.word}</td>
          <td data-label="Your Answer">
            {item.selectedSound ?? (item.isTimeout ? 'Timeout' : '-')}
          </td>
          <td data-label="Correct Sound">{item.correctSound}</td>
          <td data-label="Rule">{RULES_MAP[item.ruleKey]}</td>
          <td data-label="Before">
            <button
              type="button"
              className={`ps-tts-text ${activeTtsKey === beforeKey ? 'is-active' : ''}`}
              onClick={() => handleSpeakWrongItem(item, 'before')}
              aria-label={`Putar kata sebelum akhiran ${beforeWord}`}
              title={activeTtsKey === beforeKey ? 'Hentikan audio' : 'Putar audio'}
            >
              {beforeWord}
            </button>
          </td>
          <td data-label="After">
            <button
              type="button"
              className={`ps-tts-text ${activeTtsKey === afterKey ? 'is-active' : ''}`}
              onClick={() => handleSpeakWrongItem(item, 'after')}
              aria-label={`Putar kata sesudah akhiran ${afterWord}`}
              title={activeTtsKey === afterKey ? 'Hentikan audio' : 'Putar audio'}
            >
              {afterWord}
            </button>
          </td>
        </tr>
      );
    });

  return (
    <main className="ps-app">
      <div className="cyber-grid" />
      <div className="ps-result-stack">
        <section className="ps-panel ps-result-panel">
          <article className="ps-certificate">
            <span className="ps-cert-kicker">Final Sound Performance</span>
            <h1 className="ps-cert-title">Final Sound Quiz</h1>
            <p className="ps-cert-copy">Certificate of completion</p>
            <p className="ps-cert-copy">Diberikan kepada</p>
            <h2 className="ps-cert-recipient">{config.username}</h2>
            <p className="ps-cert-copy">Kamu sudah menyelesaikan Final Sound Quiz (S/ES & D/ED).</p>

            <div className="ps-cert-score">
              <div className="ps-cert-score-item">
                <span>Jumlah Benar</span>
                <strong>
                  {result.correct} / {result.total}
                </strong>
              </div>
              <div className="ps-cert-score-item">
                <span>Akurasi</span>
                <strong>{result.percentage}%</strong>
              </div>
            </div>

            <div className="ps-cert-footer">
              <div className="ps-cert-date">
                <span>Tanggal</span>
                <strong>{issuedDate}</strong>
              </div>
              <div className="ps-cert-seal" aria-hidden="true">
                <Image
                  src="/learning_english_geuwat_rb_3d.png"
                  alt=""
                  width={52}
                  height={52}
                  className="ps-cert-seal-logo"
                />
              </div>
            </div>
          </article>
        </section>

        <section className="ps-panel ps-result-panel">
          <h3 className="ps-result-subtitle">Wrong answers and correction</h3>
          {wrongItems.length === 0 ? (
            <div className="ps-correct-all">
              Tidak ada kesalahan. MANTAP. Emang keren murid AA Puat 😊
            </div>
          ) : (
            <div className="ps-wrong-table-set">
              <div className="ps-wrong-table-wrap ps-wrong-table-wrap-desktop">
                <table className="ps-wrong-table">
                  <thead>
                    <tr>
                      <th>No</th>
                      <th>Word</th>
                      <th>Your Answer</th>
                      <th>Correct Sound</th>
                      <th>Rule</th>
                      <th>Before</th>
                      <th>After</th>
                    </tr>
                  </thead>
                  <tbody>{renderWrongRows()}</tbody>
                </table>
              </div>

              <div className="ps-wrong-table-wrap ps-wrong-table-wrap-mobile">
                <table className="ps-wrong-table ps-wrong-table-mobile">
                  <thead>
                    <tr>
                      <th>No</th>
                      <th>Word</th>
                      <th>Your Answer</th>
                      <th>Correct Sound</th>
                      <th>Rule</th>
                      <th>Before</th>
                      <th>After</th>
                    </tr>
                  </thead>
                  <tbody>{renderWrongRows()}</tbody>
                </table>
              </div>
            </div>
          )}

          <div className="ps-actions ps-result-actions">
            <button type="button" className="ps-btn" onClick={handleRetry}>
              Retry Quiz
            </button>
            <button
              type="button"
              className="ps-btn ps-btn-ghost"
              onClick={() => {
                stopSpeaking();
                setActiveTtsKey(null);
                router.push('/');
              }}
            >
              Back to Setup
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}

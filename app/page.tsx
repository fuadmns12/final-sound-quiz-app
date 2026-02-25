'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FINAL_SOUND_BANK } from '../data/finalSoundBank';
import { buildQuestions } from '../lib/quiz';
import type { Category, UserConfig } from '../types/quiz';

const QUESTION_COUNT_PER_CATEGORY = 15;

const CATEGORIES: { key: Category; label: string; hint: string }[] = [
  {
    key: 's_es',
    label: 'Final Sound S/ES',
    hint: 'Pilih /s/, /z/, atau /ɪz/.',
  },
  {
    key: 'd_ed',
    label: 'Final Sound D/ED',
    hint: 'Pilih /t/, /d/, atau /ɪd/.',
  },
];

const TIMER_OPTIONS = [10, 12, 15, 20, 30, 45, 60] as const;

export default function HomePage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<Category[]>(['s_es']);
  const [timerEnabled, setTimerEnabled] = useState(false);
  const [secondsPerQuestion, setSecondsPerQuestion] = useState(20);
  const [error, setError] = useState('');
  const [isTutorialOpen, setIsTutorialOpen] = useState(false);

  useEffect(() => {
    if (!isTutorialOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsTutorialOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isTutorialOpen]);

  const totalQuestions = useMemo(
    () => selectedCategories.length * QUESTION_COUNT_PER_CATEGORY,
    [selectedCategories],
  );

  const toggleCategory = (category: Category) => {
    setSelectedCategories((prev) =>
      prev.includes(category) ? prev.filter((item) => item !== category) : [...prev, category],
    );
  };

  const handleStart = () => {
    if (!username.trim()) {
      setError('Username wajib diisi.');
      return;
    }

    if (selectedCategories.length === 0) {
      setError('Pilih minimal satu kategori.');
      return;
    }

    const config: UserConfig = {
      username: username.trim(),
      categories: selectedCategories,
      timerEnabled,
      secondsPerQuestion,
    };

    try {
      const questions = buildQuestions(config, FINAL_SOUND_BANK);

      sessionStorage.setItem('fsq_config', JSON.stringify(config));
      sessionStorage.setItem('fsq_questions', JSON.stringify(questions));
      sessionStorage.removeItem('fsq_answers');
      sessionStorage.removeItem('fsq_result');

      router.push('/quiz');
    } catch {
      setError('Bank soal belum siap.');
    }
  };

  return (
    <main className="ps-app">
      <div className="cyber-grid" />
      <section className="ps-panel ps-setup-panel">
        <div className="ps-setup-head">
          <h1>Final Sound Quiz</h1>
          <p>Setup dulu, lalu mulai tebak bunyi akhir kata untuk S/ES dan D/ED.</p>
          <div className="ps-setup-head-actions">
            <button
              type="button"
              className="ps-btn ps-btn-ghost ps-btn-tutorial"
              onClick={() => setIsTutorialOpen(true)}
            >
              Tutorial
            </button>
          </div>
        </div>

        <div className="ps-setup-grid">
          <div className="ps-setup-block">
            <label className="ps-field">
              Username
              <input
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="Type your name"
              />
            </label>
          </div>

          <div className="ps-setup-block">
            <h3 className="ps-block-title">Categories</h3>
            <div className="ps-checks">
              {CATEGORIES.map((item) => (
                <label key={item.key} className="ps-check-item" title={item.hint}>
                  <input
                    type="checkbox"
                    checked={selectedCategories.includes(item.key)}
                    onChange={() => toggleCategory(item.key)}
                  />
                  {item.label}
                </label>
              ))}
            </div>
          </div>

          <div className="ps-setup-block">
            <div className="ps-toggle-row">
              <h3 className="ps-block-title">Timer</h3>
              <button
                type="button"
                className={`ps-switch ${timerEnabled ? 'is-on' : ''}`}
                onClick={() => setTimerEnabled((value) => !value)}
              >
                {timerEnabled ? 'ON' : 'OFF'}
              </button>
            </div>

            {timerEnabled ? (
              <label className="ps-field">
                Seconds per question
                <select
                  value={secondsPerQuestion}
                  onChange={(event) => setSecondsPerQuestion(Number(event.target.value))}
                >
                  {TIMER_OPTIONS.map((seconds) => (
                    <option key={seconds} value={seconds}>
                      {seconds === 60 ? '60 sec (1 minute)' : `${seconds} sec`}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
          </div>

          <div className="ps-setup-block ps-setup-summary">
            <div className="ps-meta">Total soal: {totalQuestions}</div>
            {error ? <div className="ps-error">{error}</div> : null}
            <button type="button" className="ps-btn" onClick={handleStart}>
              Start Quiz
            </button>
          </div>
        </div>
      </section>

      {isTutorialOpen ? (
        <div
          className="ps-tutorial-overlay"
          role="presentation"
          onClick={() => setIsTutorialOpen(false)}
        >
          <section
            className="ps-tutorial-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="setup-tutorial-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="ps-tutorial-head">
              <h2 id="setup-tutorial-title">Tutorial Final Sound Quiz</h2>
              <button
                type="button"
                className="ps-btn ps-btn-ghost ps-tutorial-close"
                onClick={() => setIsTutorialOpen(false)}
              >
                Close
              </button>
            </div>

            <div className="ps-tutorial-content">
              <article className="ps-tutorial-block">
                <h3>1. Setup</h3>
                <ul className="ps-tutorial-list">
                  <li>Isi username.</li>
                  <li>Pilih kategori S/ES, D/ED, atau keduanya.</li>
                  <li>Aktifkan timer jika dibutuhkan lalu pilih detik per soal.</li>
                  <li>Klik Start Quiz untuk memulai.</li>
                </ul>
              </article>

              <article className="ps-tutorial-block">
                <h3>2. Kuis Berjalan (Cara Mengerjakan)</h3>
                <ol className="ps-tutorial-list ps-tutorial-steps">
                  <li>Baca kata yang muncul di layar.</li>
                  <li>Tekan tombol Play untuk mendengar audio kata.</li>
                  <li>Identifikasi kategori bunyi akhir yang sedang diuji.</li>
                  <li>Jika kategori S/ES, pilih /s/, /z/, atau /ɪz/.</li>
                  <li>Jika kategori D/ED, pilih /t/, /d/, atau /ɪd/.</li>
                  <li>Setelah memilih jawaban, quiz otomatis lanjut ke soal berikutnya.</li>
                  <li>Jika ragu, gunakan tombol Skip untuk melewati soal.</li>
                  <li>Jika timer aktif dan waktu habis, jawaban tercatat timeout.</li>
                </ol>
                <p className="ps-tutorial-note">
                  <strong>Catatan audio:</strong> Audio yang dimainkan adalah bentuk dasar kata,
                  yaitu sebelum ketambahan akhiran <strong>s/es</strong> atau <strong>d/ed</strong>,
                  supaya kamu fokus menebak bunyi akhir dengan benar.
                </p>
              </article>

              <article className="ps-tutorial-block">
                <h3>3. Hasil Akhir</h3>
                <ul className="ps-tutorial-list">
                  <li>Halaman hasil menampilkan jumlah benar dan persentase.</li>
                  <li>Bagian Wrong answers and correction menampilkan koreksi detail.</li>
                  <li>Teks Before dan After bisa diklik untuk audio.</li>
                  <li>Kamu bisa Retry Quiz atau kembali ke Setup.</li>
                </ul>
              </article>
            </div>
          </section>
        </div>
      ) : null}
    </main>
  );
}

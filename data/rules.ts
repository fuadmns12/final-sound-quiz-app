import type { RuleKey } from '../types/quiz';

export const RULES_MAP: Record<RuleKey, string> = {
  s_voiceless: 'Use /s/ after voiceless non-sibilant sounds (p, t, k, f, th).',
  z_voiced_or_vowel: 'Use /z/ after voiced sounds or vowels.',
  iz_sibilant: 'Use /ɪz/ after sibilant sounds (s, z, sh, zh, ch, j).',
  t_after_voiceless: 'Use /t/ for -ed after voiceless sounds (except /t/).',
  d_after_voiced_or_vowel: 'Use /d/ for -ed after voiced sounds or vowels (except /d/).',
  id_after_t_or_d: 'Use /ɪd/ for -ed after /t/ or /d/.',
};

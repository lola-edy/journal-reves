// src/lib/text.ts
// Petites fonctions utilitaires sur les textes saisis par l'utilisateur.

/**
 * Normalise un libellé pour pouvoir le comparer :
 * « #Rêve  Lucide » → « reve lucide »
 * - supprime le # initial et les espaces en trop
 * - met en minuscules
 * - retire les accents
 */
export function normalizeLabel(label: string): string {
  return label
    .trim()
    .replace(/^#+/, '')
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .replace(/œ/g, 'oe') // « sœur » → « soeur » (œ n'est pas décomposé par NFD)
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

/**
 * Transforme « vol, ville , ,nuit » en ['vol', 'ville', 'nuit'] :
 * découpe sur les virgules, retire les éléments vides et les doublons.
 */
export function splitList(input: string): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  for (const raw of input.split(',')) {
    const label = raw.trim().replace(/^#+/, '');
    const key = normalizeLabel(label);
    if (key && !seen.has(key)) {
      seen.add(key);
      result.push(label);
    }
  }
  return result;
}

/** Affiche une date ISO au format français : « 2 déc. 2026 ». */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** Transforme « 2026-12 » en « déc. 2026 » (utilisé par l'écran de statistiques). */
export function formatMonth(yearMonth: string): string {
  const [year, month] = yearMonth.split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString('fr-FR', {
    month: 'short',
    year: 'numeric',
  });
}
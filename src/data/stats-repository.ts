// src/data/stats-repository.ts
// Bonus « Statistiques » : requêtes d'agrégation (COUNT, AVG, GROUP BY) utilisées
// par l'onglet Statistiques. Comme le repository des rêves, aucun SQL n'est écrit dans les écrans.

import type { SQLiteDatabase } from 'expo-sqlite';

import type { DreamType, Tone } from '@/types/dream';

export type DreamStats = {
  total: number;
  averageClarity: number; // 0 s'il n'y a aucun rêve
  byType: { type: DreamType; count: number }[];
  byTone: { tone: Tone; count: number }[];
  topTags: { label: string; count: number }[];
  /** Nombre de rêves lucides par mois, du plus ancien au plus récent (6 derniers mois renseignés). */
  lucidByMonth: { month: string; count: number }[]; // month au format « 2026-12 »
};

export async function getDreamStats(db: SQLiteDatabase): Promise<DreamStats> {
  const summary = await db.getFirstAsync<{ total: number; avg_clarity: number | null }>(
    'SELECT COUNT(*) AS total, AVG(clarity) AS avg_clarity FROM dreams',
  );

  const byType = await db.getAllAsync<{ type: DreamType; count: number }>(
    'SELECT type, COUNT(*) AS count FROM dreams GROUP BY type ORDER BY count DESC',
  );

  const byTone = await db.getAllAsync<{ tone: Tone; count: number }>(
    'SELECT tone, COUNT(*) AS count FROM dreams GROUP BY tone ORDER BY count DESC',
  );

  // Jointure dream_tags ↔ tags, puis regroupement par tag : les 5 plus fréquents.
  const topTags = await db.getAllAsync<{ label: string; count: number }>(
    `SELECT t.label AS label, COUNT(*) AS count
     FROM dream_tags dt
     JOIN tags t ON t.id = dt.tag_id
     GROUP BY t.id
     ORDER BY count DESC, t.label ASC
     LIMIT 5`,
  );

  // substr(dream_date, 1, 7) extrait « AAAA-MM » d'une date ISO.
  const lucid = await db.getAllAsync<{ month: string; count: number }>(
    `SELECT substr(dream_date, 1, 7) AS month, COUNT(*) AS count
     FROM dreams
     WHERE type = 'lucide'
     GROUP BY month
     ORDER BY month DESC
     LIMIT 6`,
  );

  return {
    total: summary?.total ?? 0,
    averageClarity: summary?.avg_clarity ?? 0,
    byType,
    byTone,
    topTags,
    lucidByMonth: lucid.reverse(), // on remet l'ordre chronologique pour l'affichage
  };
}
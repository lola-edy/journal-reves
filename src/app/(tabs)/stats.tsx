// src/app/(tabs)/stats.tsx
// Bonus « Statistiques » : récapitulatif du journal.
// Les chiffres viennent de requêtes SQL d'agrégation (voir data/stats-repository.ts) ;
// les « graphiques » sont de simples <View> dont la largeur est proportionnelle à la valeur.

import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { type DreamStats, getDreamStats } from '@/data/stats-repository';
import { useTheme } from '@/hooks/use-theme';
import { formatMonth } from '@/lib/text';
import { DREAM_TYPE_LABELS, TONE_LABELS } from '@/types/dream';

/** Une ligne de graphique en barres : libellé, barre proportionnelle, valeur. */
function BarRow({ label, count, max }: { label: string; count: number; max: number }) {
  const theme = useTheme();
  const ratio = max > 0 ? count / max : 0;

  return (
    <View style={styles.barRow} accessible accessibilityLabel={`${label} : ${count}`}>
      <Text style={[styles.barLabel, { color: theme.text }]} numberOfLines={1}>
        {label}
      </Text>
      <View style={[styles.barTrack, { backgroundColor: theme.backgroundSelected }]}>
        {/* width en pourcentage : la barre occupe la part « count / max » de la piste */}
        <View style={[styles.barFill, { width: `${ratio * 100}%`, backgroundColor: theme.accent }]} />
      </View>
      <Text style={[styles.barValue, { color: theme.textSecondary }]}>{count}</Text>
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
      <Text style={[styles.cardTitle, { color: theme.text }]} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

export default function StatsScreen() {
  const db = useSQLiteContext();
  const theme = useTheme();
  const [stats, setStats] = useState<DreamStats | null>(null);

  // Recalcule les statistiques chaque fois que l'onglet redevient visible.
  useFocusEffect(
    useCallback(() => {
      getDreamStats(db).then(setStats).catch(console.error);
    }, [db]),
  );

  if (!stats) {
    return (
      <Screen>
        <Text style={[styles.empty, { color: theme.textSecondary }]}>Chargement…</Text>
      </Screen>
    );
  }

  if (stats.total === 0) {
    return (
      <Screen>
        <Text style={[styles.empty, { color: theme.textSecondary }]}>
          Aucune statistique pour le moment : enregistre ton premier rêve.
        </Text>
      </Screen>
    );
  }

  const maxLucid = Math.max(...stats.lucidByMonth.map((row) => row.count));

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.kpis}>
          <View style={[styles.kpi, { backgroundColor: theme.backgroundElement }]}>
            <Text style={[styles.kpiValue, { color: theme.text }]}>{stats.total}</Text>
            <Text style={{ color: theme.textSecondary }}>
              {stats.total > 1 ? 'rêves enregistrés' : 'rêve enregistré'}
            </Text>
          </View>
          <View style={[styles.kpi, { backgroundColor: theme.backgroundElement }]}>
            <Text style={[styles.kpiValue, { color: theme.text }]}>
              {stats.averageClarity.toFixed(1)}
            </Text>
            <Text style={{ color: theme.textSecondary }}>clarté moyenne (sur 5)</Text>
          </View>
        </View>

        <Section title="Répartition par type">
          {stats.byType.map((row) => (
            <BarRow
              key={row.type}
              label={DREAM_TYPE_LABELS[row.type]}
              count={row.count}
              max={stats.total}
            />
          ))}
        </Section>

        <Section title="Répartition par tonalité">
          {stats.byTone.map((row) => (
            <BarRow
              key={row.tone}
              label={TONE_LABELS[row.tone]}
              count={row.count}
              max={stats.total}
            />
          ))}
        </Section>

        <Section title="Tags les plus fréquents">
          {stats.topTags.length === 0 ? (
            <Text style={{ color: theme.textSecondary }}>Aucun tag.</Text>
          ) : (
            stats.topTags.map((row) => (
              <BarRow
                key={row.label}
                label={`#${row.label}`}
                count={row.count}
                max={stats.topTags[0].count}
              />
            ))
          )}
        </Section>

        <Section title="Rêves lucides par mois">
          {stats.lucidByMonth.length === 0 ? (
            <Text style={{ color: theme.textSecondary }}>Aucun rêve lucide enregistré.</Text>
          ) : (
            stats.lucidByMonth.map((row) => (
              <BarRow key={row.month} label={formatMonth(row.month)} count={row.count} max={maxLucid} />
            ))
          )}
        </Section>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 16 },
  empty: { textAlign: 'center', marginTop: 32, paddingHorizontal: 16, fontSize: 16 },
  kpis: { flexDirection: 'row', gap: 12 },
  kpi: { flex: 1, padding: 16, borderRadius: 12, gap: 4 },
  kpiValue: { fontSize: 32, fontWeight: '700' },
  card: { padding: 16, borderRadius: 12, gap: 10 },
  cardTitle: { fontSize: 16, fontWeight: '600' },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  barLabel: { width: 96, fontSize: 14 },
  barTrack: { flex: 1, height: 12, borderRadius: 6, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 6 },
  barValue: { width: 28, textAlign: 'right', fontSize: 14 },
});
// Onglet « Journal » : la liste des rêves, lue depuis la base SQLite.

import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import DreamList from '@/components/DreamList';
import { Screen } from '@/components/Screen';
import { searchDreams } from '@/data/dream-repository';
import type { Dream } from '@/types/dream';

export default function JournalScreen() {
  const db = useSQLiteContext();
  const [dreams, setDreams] = useState<Dream[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setDreams(await searchDreams(db));
    } catch (error) {
      console.error(error);
    }
  }, [db]);

  // Recharge la liste à chaque fois que l'onglet redevient visible
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <Screen>
      <DreamList
        dreams={dreams}
        refreshing={refreshing}
        onRefresh={async () => {
          setRefreshing(true);
          await load();
          setRefreshing(false);
        }}
        onPressDream={(dream) => router.push({ pathname: '/dream/[id]', params: { id: dream.id } })}
      />
    </Screen>
  );
}
// Onglet « Journal » : recherche, filtres et liste des rêves enregistrés.
// Toucher un rêve ouvre l'écran de modification /dream/<id>.

import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import DreamFilters from '@/components/DreamFilters';
import DreamList from '@/components/DreamList';
import { Screen } from '@/components/Screen';
import {
  type DreamFilters as Filters,
  listPlaces,
  listTags,
  searchDreams,
} from '@/data/dream-repository';
import type { Dream, Tag } from '@/types/dream';

export default function JournalScreen() {
  const db = useSQLiteContext();
  const [dreams, setDreams] = useState<Dream[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [places, setPlaces] = useState<string[]>([]);
  const [filters, setFilters] = useState<Filters>({});
  const [refreshing, setRefreshing] = useState(false);

  const hasFilters = Boolean(
    filters.query || filters.type || filters.tone || filters.tagId || filters.place,
  );

  // `filters` fait partie des dépendances : quand un filtre change, la fonction change,
  // et useFocusEffect relance automatiquement la recherche.
  const load = useCallback(async () => {
    try {
      const [foundDreams, foundTags, foundPlaces] = await Promise.all([
        searchDreams(db, filters),
        listTags(db),
        listPlaces(db),
      ]);
      setDreams(foundDreams);
      setTags(foundTags);
      setPlaces(foundPlaces);
      // Si le tag ou le lieu filtré n'existe plus (rêve supprimé ou modifié), on retire ce filtre
      if (filters.tagId && !foundTags.some((tag) => tag.id === filters.tagId)) {
        setFilters((current) => ({ ...current, tagId: undefined }));
      }
      if (
        filters.place &&
        !foundPlaces.some((place) => place.toLowerCase() === filters.place?.toLowerCase())
      ) {
        setFilters((current) => ({ ...current, place: undefined }));
      }
    } catch (error) {
      console.error(error);
    }
  }, [db, filters]);

  // Recharge la liste quand l'onglet redevient visible et quand les filtres changent
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <Screen>
      <DreamList
        dreams={dreams}
        header={<DreamFilters value={filters} onChange={setFilters} tags={tags} places={places} />}
        emptyText={
          hasFilters ? 'Aucun rêve ne correspond à ta recherche.' : 'Aucun rêve pour le moment.'
        }
        onPressDream={(dream) => router.push({ pathname: '/dream/[id]', params: { id: dream.id } })}
        refreshing={refreshing}
        onRefresh={async () => {
          setRefreshing(true);
          await load();
          setRefreshing(false);
        }}
      />
    </Screen>
  );
}
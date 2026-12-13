// Onglet « Journal » : recherche, filtres et liste des rêves enregistrés.
// Toucher un rêve ouvre l'écran de modification /dream/<id>.
// Les filtres sont remis à zéro quand on quitte l'onglet (sauf pour ouvrir un rêve).

import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useRef, useState } from 'react';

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

  // Vrai quand on ouvre un rêve : l'écran de modification passe par-dessus le Journal,
  // et on veut retrouver les mêmes résultats au retour.
  const keepFilters = useRef(false);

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

  // Remise à zéro des filtres quand on quitte l'onglet.
  // Cette fonction ne dépend de rien : elle reste la même d'un rendu à l'autre, donc la
  // fonction de nettoyage ne s'exécute qu'au moment de quitter l'écran (et pas à chaque
  // changement de filtre, contrairement à l'effet de chargement ci-dessus).
  useFocusEffect(
    useCallback(() => {
      return () => {
        if (keepFilters.current) {
          keepFilters.current = false; // on part vers un rêve : on garde les filtres
          return;
        }
        setFilters({});
      };
    }, []),
  );

  return (
    <Screen>
      <DreamList
        dreams={dreams}
        header={<DreamFilters value={filters} onChange={setFilters} tags={tags} places={places} />}
        emptyText={
          hasFilters ? 'Aucun rêve ne correspond à ta recherche.' : 'Aucun rêve pour le moment.'
        }
        onPressDream={(dream) => {
          keepFilters.current = true;
          router.push({ pathname: '/dream/[id]', params: { id: dream.id } });
        }}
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
// Écran de modification d'un rêve. [id].tsx est une route dynamique :
// il répond à /dream/<identifiant>, lu avec useLocalSearchParams().
// Le formulaire est le même que pour la création, mais pré-rempli.

import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import DreamForm from '@/components/DreamForm';
import { Screen } from '@/components/Screen';
import { deleteDream, dreamToInput, getDream, updateDream } from '@/data/dream-repository';
import { useTheme } from '@/hooks/use-theme';
import type { Dream } from '@/types/dream';

export default function EditDreamScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const theme = useTheme();

  // undefined = chargement en cours ; null = rêve introuvable
  const [dream, setDream] = useState<Dream | null | undefined>(undefined);
  // Confirmation affichée dans l'écran (Alert.alert ne fonctionne pas sur le web)
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getDream(db, id)
      .then((found) => !cancelled && setDream(found))
      .catch((error) => {
        console.error(error);
        if (!cancelled) setDream(null);
      });
    return () => {
      cancelled = true;
    };
  }, [db, id]);

  const handleDelete = async () => {
    try {
      await deleteDream(db, id);
      router.back(); // le Journal se recharge tout seul en redevenant visible
    } catch (error) {
      console.error(error);
      setDeleteError('La suppression a échoué. Réessaie.');
    }
  };

  if (dream === undefined) {
    return (
      <Screen hasHeader>
        <ActivityIndicator style={styles.centered} />
      </Screen>
    );
  }

  if (dream === null) {
    return (
      <Screen hasHeader>
        <Text style={[styles.message, { color: theme.textSecondary }]}>Ce rêve est introuvable.</Text>
      </Screen>
    );
  }

  return (
    <Screen hasHeader>
      <DreamForm
        initialValue={dreamToInput(dream)}
        submitLabel="Enregistrer les modifications"
        onSubmit={async (input) => {
          await updateDream(db, dream.id, input);
          router.back();
        }}
      />

      <View style={styles.deleteZone}>
        {deleteError ? <Text style={{ color: theme.error }}>{deleteError}</Text> : null}
        {confirmingDelete ? (
          <>
            <Text style={{ color: theme.text }}>
              Supprimer définitivement ce rêve ? Cette action est irréversible.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={handleDelete}
              style={[styles.button, { backgroundColor: theme.error }]}>
              <Text style={styles.buttonTextOnError}>Confirmer la suppression</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => setConfirmingDelete(false)}
              style={[styles.button, { backgroundColor: theme.backgroundElement }]}>
              <Text style={{ color: theme.text }}>Annuler</Text>
            </Pressable>
          </>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={() => setConfirmingDelete(true)}
            style={[styles.button, { borderColor: theme.error, borderWidth: 1 }]}>
            <Text style={{ color: theme.error }}>Supprimer ce rêve</Text>
          </Pressable>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  centered: { marginTop: 32 },
  message: { textAlign: 'center', marginTop: 32, fontSize: 16 },
  deleteZone: { gap: 12, padding: 16 },
  button: { minHeight: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  buttonTextOnError: { color: '#ffffff', fontWeight: '600' },
});
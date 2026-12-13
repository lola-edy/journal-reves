// Barre de recherche et filtres du Journal : mots-clés, type, tonalité, tag et lieu.
// Chaque filtre propose « Tous », qui le désactive (valeur undefined).
// Le composant n'interroge pas la base : il appelle `onChange` avec les nouveaux filtres,
// et c'est le Journal qui relance la recherche.

import { Column, Host, Picker, Row, Text, TextInput, useNativeState } from '@expo/ui';

import type { DreamFilters as Filters } from '@/data/dream-repository';
import { useTheme } from '@/hooks/use-theme';
import {
  DREAM_TYPE_LABELS,
  DREAM_TYPES,
  type DreamType,
  type Tag,
  TONE_LABELS,
  TONES,
  type Tone,
} from '@/types/dream';
import { useEffect } from 'react';

type Props = {
  value: Filters;
  onChange: (filters: Filters) => void;
  /** Tags proposés dans le filtre (ceux utilisés par au moins un rêve). */
  tags: Tag[];
  /** Lieux proposés dans le filtre (ceux déjà saisis). */
  places: string[];
};

/** Valeur du Picker qui correspond à « Tous » (pas de filtre). */
const ALL = '__all__';

export default function DreamFilters({ value, onChange, tags, places }: Props) {
  const theme = useTheme();
  const query = useNativeState(value.query ?? '');
    // Quand les filtres sont remis à zéro depuis l'extérieur (changement d'onglet),
  // le champ de recherche natif doit être vidé lui aussi. On ne touche pas au champ
  // pendant la saisie : dans ce cas sa valeur est déjà celle des filtres.
  useEffect(() => {
    const expected = value.query ?? '';
    if (query.get() !== expected) query.set(expected);
  }, [value.query, query]);

  return (
    <Host
      matchContents={{ vertical: true }}
      colorScheme={theme.scheme}
      style={{ width: '100%', padding: 16 }}>
      <Column spacing={8} style={{ width: '100%' }}>
        {/* Chaque frappe met à jour les filtres : le Journal relance alors la recherche. */}
        <TextInput
          value={query}
          onChangeText={(text) => onChange({ ...value, query: text })}
          placeholder="Rechercher : mot-clé, personnage, lieu, tag…"
          accessibilityLabel="Rechercher"
          autoCapitalize="none"
          style={{ width: '100%' }}
        />

        <Row alignment="center" spacing={12}>
          <Text>Type</Text>
          <Picker
            selectedValue={value.type ?? ALL}
            onValueChange={(selected) =>
              onChange({ ...value, type: selected === ALL ? undefined : (selected as DreamType) })
            }
            accessibilityLabel="Filtrer par type">
            <Picker.Item label="Tous" value={ALL} />
            {DREAM_TYPES.map((type) => (
              <Picker.Item key={type} label={DREAM_TYPE_LABELS[type]} value={type} />
            ))}
          </Picker>
        </Row>

        <Row alignment="center" spacing={12}>
          <Text>Tonalité</Text>
          <Picker
            selectedValue={value.tone ?? ALL}
            onValueChange={(selected) =>
              onChange({ ...value, tone: selected === ALL ? undefined : (selected as Tone) })
            }
            accessibilityLabel="Filtrer par tonalité">
            <Picker.Item label="Tous" value={ALL} />
            {TONES.map((tone) => (
              <Picker.Item key={tone} label={TONE_LABELS[tone]} value={tone} />
            ))}
          </Picker>
        </Row>

        <Row alignment="center" spacing={12}>
          <Text>Tag</Text>
          <Picker
            selectedValue={value.tagId ?? ALL}
            onValueChange={(selected) =>
              onChange({ ...value, tagId: selected === ALL ? undefined : String(selected) })
            }
            accessibilityLabel="Filtrer par tag">
            <Picker.Item label="Tous" value={ALL} />
            {tags.map((tag) => (
              <Picker.Item key={tag.id} label={`#${tag.label}`} value={tag.id} />
            ))}
          </Picker>
        </Row>

        <Row alignment="center" spacing={12}>
          <Text>Lieu</Text>
          <Picker
            selectedValue={value.place ?? ALL}
            onValueChange={(selected) =>
              onChange({ ...value, place: selected === ALL ? undefined : String(selected) })
            }
            accessibilityLabel="Filtrer par lieu">
            <Picker.Item label="Tous" value={ALL} />
            {places.map((place) => (
              <Picker.Item key={place} label={place} value={place} />
            ))}
          </Picker>
        </Row>
      </Column>
    </Host>
  );
}
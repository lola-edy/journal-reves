// Conteneur commun aux écrans.
// - Mobile : respecte la zone sûre (encoche, barre d'état).
// - Web : la barre d'onglets flotte en haut, on laisse de la place.
// - hasHeader : pour les écrans de la pile qui ont déjà un en-tête de navigation.

import type { ReactNode } from 'react';
import { Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/hooks/use-theme';

type Props = {
  children: ReactNode;
  hasHeader?: boolean;
};

export function Screen({ children, hasHeader = false }: Props) {
  const theme = useTheme();

  return (
    <SafeAreaView
      edges={hasHeader ? [] : ['top']}
      style={{
        flex: 1,
        backgroundColor: theme.background,
        paddingTop: Platform.OS === 'web' && !hasHeader ? 72 : 0,
      }}>
      {children}
    </SafeAreaView>
  );
}
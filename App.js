import React, { useCallback, useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, StyleSheet } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  Fredoka_400Regular,
  Fredoka_500Medium,
  Fredoka_600SemiBold,
  Fredoka_700Bold,
} from '@expo-google-fonts/fredoka';
import AppNavigator from './src/navigation/AppNavigator';
import { palette } from './src/theme/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function App() {
  const [fontsLoaded] = useFonts({
    Fredoka_400Regular,
    Fredoka_500Medium,
    Fredoka_600SemiBold,
    Fredoka_700Bold,
  });
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (fontsLoaded) setIsReady(true);
  }, [fontsLoaded]);

  const onLayoutRootView = useCallback(async () => {
    if (isReady) {
      try {
        await SplashScreen.hideAsync();
      } catch (_) {
        // ignore
      }
    }
  }, [isReady]);

  if (!isReady) return null;

  return (
    <SafeAreaProvider>
      <View style={styles.root} onLayout={onLayoutRootView}>
        <StatusBar style="dark" />
        <NavigationContainer
          theme={{
            dark: false,
            colors: {
              primary: palette.ink,
              background: palette.bgBottom,
              card: palette.white,
              text: palette.ink,
              border: palette.outline,
              notification: palette.pink,
            },
            fonts: {
              regular: { fontFamily: 'Fredoka_400Regular', fontWeight: '400' },
              medium: { fontFamily: 'Fredoka_500Medium', fontWeight: '500' },
              bold: { fontFamily: 'Fredoka_700Bold', fontWeight: '700' },
              heavy: { fontFamily: 'Fredoka_700Bold', fontWeight: '900' },
            },
          }}
        >
          <AppNavigator />
        </NavigationContainer>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.bgBottom },
});

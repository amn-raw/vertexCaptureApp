import React from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { palette } from '../theme/theme';

export default function ScreenBackground({ children, colors }) {
  const gradient = colors || [palette.bgTop, palette.bgBottom];
  return (
    <LinearGradient colors={gradient} style={StyleSheet.absoluteFill}>
      <View style={styles.cloudsTop} />
      <View style={styles.cloudsBottom} />
      <View style={styles.content}>{children}</View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1 },
  cloudsTop: {
    position: 'absolute',
    top: -40,
    left: -40,
    width: 220,
    height: 220,
    borderRadius: 180,
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  cloudsBottom: {
    position: 'absolute',
    bottom: -60,
    right: -60,
    width: 260,
    height: 260,
    borderRadius: 200,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
});

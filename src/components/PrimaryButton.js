import React from 'react';
import { Pressable, Text, StyleSheet, View } from 'react-native';
import { palette, fonts, radii, shadows } from '../theme/theme';

export default function PrimaryButton({
  label,
  onPress,
  color = palette.yellow,
  textColor = palette.ink,
  disabled = false,
  size = 'lg',
  style,
}) {
  const padV = size === 'sm' ? 10 : size === 'md' ? 14 : 18;
  const padH = size === 'sm' ? 18 : size === 'md' ? 24 : 32;
  const fontSize = size === 'sm' ? 14 : size === 'md' ? 17 : 22;

  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      style={({ pressed }) => [
        styles.shadow,
        {
          opacity: disabled ? 0.45 : 1,
          transform: [{ translateY: pressed && !disabled ? 2 : 0 }],
        },
        style,
      ]}
    >
      <View
        style={[
          styles.button,
          {
            backgroundColor: color,
            paddingVertical: padV,
            paddingHorizontal: padH,
          },
        ]}
      >
        <Text
          allowFontScaling={false}
          style={[styles.label, { color: textColor, fontSize }]}
        >
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shadow: {
    ...shadows.button,
    borderRadius: radii.pill,
  },
  button: {
    borderRadius: radii.pill,
    borderWidth: 3,
    borderColor: palette.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: fonts.display,
    letterSpacing: 0.5,
  },
});

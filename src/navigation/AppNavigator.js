import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import TitleScreen from '../screens/TitleScreen';
import SetupScreen from '../screens/SetupScreen';
import GameScreen from '../screens/GameScreen';
import ResultsScreen from '../screens/ResultsScreen';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Title"
      screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }}
    >
      <Stack.Screen name="Title" component={TitleScreen} />
      <Stack.Screen name="Setup" component={SetupScreen} />
      <Stack.Screen name="Game" component={GameScreen} />
      <Stack.Screen name="Results" component={ResultsScreen} />
    </Stack.Navigator>
  );
}

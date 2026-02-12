import React from 'react';
import { View } from 'react-native';
import { ErrorBoundary } from './components/ErrorBoundary';
import PlayScreen from './screens/play';
import { GameProvider } from './src/context/GameContext';
import { StatusBar } from 'expo-status-bar';
import {
  SafeAreaView,
  SafeAreaProvider,
} from 'react-native-safe-area-context';

export default function App() {
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <GameProvider>
          <SafeAreaView 
            style={{ flex: 1 }} 
            edges={['top', 'bottom']}
          >
            <StatusBar style="auto" />
            <PlayScreen />
          </SafeAreaView>
        </GameProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}
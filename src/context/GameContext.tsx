// src/context/GameContext.tsx (updated version)
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { GameEngine } from '../engine/GameEngine';
import { 
  GameState, 
  PlayerProgress, 
  GameSettings, 
  Level, 
  Pack, 
  Emoji,
  CombinationResult,
  HintResult
} from '../types/game';

// Define the context value type
interface GameContextType {
  // Engine instance
  engine: GameEngine;
  
  // State
  gameState: GameState;
  playerProgress: PlayerProgress;
  settings: GameSettings;
  
  // Current level info
  currentLevel: Level | null;
  availableEmojis: Emoji[];
  selectedEmojis: Emoji[];
  
  // Game methods
  selectEmoji: (emojiId: string) => boolean;
  deselectEmoji: (emojiId: string) => void;
  clearSelection: () => void;
  attemptCombination: () => CombinationResult;
  useHint: () => Promise<HintResult>;
  loadLevel: (levelId: string) => boolean;
  unlockPack: (packId: string) => boolean;
  
  // NEW METHODS NEEDED FOR GameplayScreen
  resetLevel: () => void; // Reset current level
  exitLevel: () => void; // NEW: Completely exit level (go back to level select)
  getAvailableEmojis: () => Emoji[]; // Get available emojis for current level
  getEmojiById: (emojiId: string) => Emoji | undefined; // Get emoji by ID
  
  // Progress methods
  getLevel: (levelId: string) => Level | undefined;
  getPack: (packId: string) => Pack | undefined;
  getAllPacks: () => Pack[];
  getLevelsByPack: (packId: string) => Level[];
  
  // Settings methods
  updateSettings: (settings: Partial<GameSettings>) => void;
  
  // Utility methods
  isEmojiUnlocked: (emojiId: string) => boolean;
  calculateScore: (level: Level) => { score: number; stars: number };
  getCurrentGameState: () => {
    currentLevel: Level | null;
    selectedEmojis: Emoji[];
    availableEmojis: Emoji[];
    isComplete: boolean;
    attempts: number;
    usedHints: number;
  };
  
  // Reset
  resetProgress: () => Promise<void>;
  
  // Loading state
  isLoading: boolean;
}

// Create the context
const GameContext = createContext<GameContextType | undefined>(undefined);

// Props for provider
interface GameProviderProps {
  children: ReactNode;
}

// Create the provider component
export const GameProvider: React.FC<GameProviderProps> = ({ children }) => {
  const [engine] = useState(() => new GameEngine());
  const [isLoading, setIsLoading] = useState(true);
  
  
  // State that will trigger re-renders
  const [gameState, setGameState] = useState<GameState>(engine.getGameState());
  const [playerProgress, setPlayerProgress] = useState<PlayerProgress>(engine.getPlayerProgress());
  const [settings, setSettings] = useState<GameSettings>(engine.getSettings());
  const [currentLevel, setCurrentLevel] = useState<Level | null>(engine.getCurrentLevel());
  const [availableEmojis, setAvailableEmojis] = useState<Emoji[]>(engine.getAvailableEmojis());
  const [selectedEmojis, setSelectedEmojis] = useState<Emoji[]>([]);

  // Initialize and load progress
  useEffect(() => {
    const initialize = async () => {
      setIsLoading(true);
      try {
        // The engine loads progress in its constructor
        // Wait a moment to ensure loading is complete
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // Update state from engine
        updateStateFromEngine();
      } catch (error) {
        console.error('Failed to initialize game:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initialize();
  }, []);

  // Helper to update all state from engine
  const updateStateFromEngine = () => {
    console.log('Updating state from engine...');
    const newGameState = engine.getGameState();
    const newCurrentLevel = engine.getCurrentLevel();
    
    console.log('Current level in engine:', newCurrentLevel?.id);
    console.log('Current level in state:', currentLevel?.id);
    
    setGameState(newGameState);
    setPlayerProgress(engine.getPlayerProgress());
    setSettings(engine.getSettings());
    setCurrentLevel(newCurrentLevel);
    setAvailableEmojis(engine.getAvailableEmojis());
    
    // Update selected emojis
    const selectedIds = newGameState.selectedEmojiIds;
    const selected = selectedIds
      .map(id => getEmojiById(id))
      .filter((emoji): emoji is Emoji => emoji !== undefined);
    setSelectedEmojis(selected);
    
    console.log('State update complete. Current level is now:', newCurrentLevel?.id);
  };

  // NEW METHODS FOR GameplayScreen
  const getAvailableEmojis = (): Emoji[] => {
    return engine.getAvailableEmojis();
  };

  const getEmojiById = (emojiId: string): Emoji | undefined => {
    // Access the private emojis map through the engine
    const emojiMap = (engine as any).emojis as Map<string, Emoji>;
    return emojiMap.get(emojiId);
  };

  const resetLevel = (): void => {
    console.log('Resetting level...');
    const currentLevelId = engine.getGameState().currentLevelId;
    if (currentLevelId) {
      console.log('Reloading level:', currentLevelId);
      engine.loadLevel(currentLevelId);
      updateStateFromEngine();
    } else {
      console.log('No current level to reset');
    }
  };

  // NEW: Exit level completely (go back to level select)
  const exitLevel = (): void => {
    console.log('Exiting level...');
    
    // Method 1: Try to clear current level in engine
    try {
      // We need to access engine's private method or add one
      // For now, let's try to set currentLevelId to null/undefined
      (engine as any).currentLevel = null;
      (engine as any).gameState.currentLevelId = null;
      (engine as any).gameState.selectedEmojiIds = [];
      (engine as any).gameState.isComplete = false;
    } catch (error) {
      console.log('Could not directly modify engine state:', error);
    }
    
    // Force update state to reflect no current level
    setCurrentLevel(null);
    setGameState(prev => ({
      ...prev,
      currentLevelId: null,
      selectedEmojiIds: [],
      isComplete: false
    }));
    
    // Save the change
    engine.saveProgress().catch(console.error);
    
    console.log('Level exited. Current level should be null');
  };

  // Existing wrapped methods that update state
  const selectEmoji = (emojiId: string): boolean => {
    const result = engine.selectEmoji(emojiId);
    if (result) {
      updateStateFromEngine();
    }
    return result;
  };

  const deselectEmoji = (emojiId: string): void => {
    engine.deselectEmoji(emojiId);
    updateStateFromEngine();
  };

  const clearSelection = (): void => {
    engine.clearSelection();
    updateStateFromEngine();
  };

  const attemptCombination = (): CombinationResult => {
    const result = engine.attemptCombination();
    updateStateFromEngine();
    return result;
  };

  const useHint = async (): Promise<HintResult> => {
    const result = await engine.useHint();
    updateStateFromEngine();
    return result;
  };

  const loadLevel = (levelId: string): boolean => {
    console.log('Loading level:', levelId);
    const result = engine.loadLevel(levelId);
    if (result) {
      updateStateFromEngine();
    }
    return result;
  };

  const unlockPack = (packId: string): boolean => {
    const result = engine.unlockPack(packId);
    if (result) {
      updateStateFromEngine();
    }
    return result;
  };

  const updateSettings = (newSettings: Partial<GameSettings>) => {
    engine.updateSettings(newSettings);
    setSettings(engine.getSettings());
  };

  const resetProgress = async (): Promise<void> => {
    await engine.resetProgress();
    updateStateFromEngine();
  };

  // Pass-through methods
  const getLevel = (levelId: string) => engine.getLevel(levelId);
  const getPack = (packId: string) => engine.getPack(packId);
  const getAllPacks = () => engine.getAllPacks();
  const getLevelsByPack = (packId: string) => engine.getLevelsByPack(packId);
  const isEmojiUnlocked = (emojiId: string) => engine.isEmojiUnlocked(emojiId);
  const calculateScore = (level: Level) => engine.calculateScore(level);
  const getCurrentGameState = () => engine.getCurrentGameState();

  // Context value
  const contextValue: GameContextType = {
    engine,
    gameState,
    playerProgress,
    settings,
    currentLevel,
    availableEmojis,
    selectedEmojis,
    selectEmoji,
    deselectEmoji,
    clearSelection,
    attemptCombination,
    useHint,
    loadLevel,
    unlockPack,
    // NEW METHODS
    resetLevel,
    exitLevel, // Added
    getAvailableEmojis,
    getEmojiById,
    // Existing methods
    getLevel,
    getPack,
    getAllPacks,
    getLevelsByPack,
    updateSettings,
    isEmojiUnlocked,
    calculateScore,
    getCurrentGameState,
    resetProgress,
    isLoading
  };

  return (
    <GameContext.Provider value={contextValue}>
      {children}
    </GameContext.Provider>
  );
};

// Custom hook to use the game context
export const useGame = (): GameContextType => {
  const context = useContext(GameContext);
  if (context === undefined) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
};
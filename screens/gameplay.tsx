// src/screens/GameplayScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Alert,
} from 'react-native';
import { useGame } from '../src/context/GameContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LevelCompleteModal } from '../components/LevelComplete';
import type { LevelCompleteData } from '../src/types/game';

interface GameplayScreenProps {
  onExit?: () => void;
}

const GameplayScreen: React.FC<GameplayScreenProps> = ({ onExit }) => {
  const {
    currentLevel,
    gameState,
    selectEmoji,
    deselectEmoji,
    attemptCombination,
    useHint,
    resetLevel,
    loadLevel,
    getAvailableEmojis,
    clearSelection,
    getEmojiById,
    getLevelsByPack,
    playerProgress,
  } = useGame();

  const availableEmojis = getAvailableEmojis();
  const maxLinks = currentLevel?.maxIngredients || 3;

  const [message, setMessage] = useState('');
  const [isChaining, setIsChaining] = useState(false);
  const [showLevelComplete, setShowLevelComplete] = useState(false);
  const [levelCompleteData, setLevelCompleteData] = useState<LevelCompleteData | null>(null);
  const hasShownCompletion = React.useRef(false);

  useEffect(() => {
    hasShownCompletion.current = false;
  }, [currentLevel?.id]);

  useEffect(() => {
    if (Boolean(gameState.isComplete) && currentLevel && !hasShownCompletion.current) {
      hasShownCompletion.current = true;
      
      const baseScore = currentLevel.baseScore || 100;
      const chainBonus = Math.max(0, (gameState.attempts - 5) * -15);
      const efficiencyBonus = maxLinks <= 2 ? 30 : maxLinks === 3 ? 20 : maxLinks === 4 ? 10 : 0;
      const finalScore = Math.max(50, baseScore + chainBonus + efficiencyBonus);
      
      let stars = 3;
      if (gameState.attempts > 8) stars = 2;
      if (gameState.attempts > 15 || gameState.usedHints > 2) stars = 1;
      if (currentLevel.maxIngredients >= 4 && gameState.attempts <= 5) stars = 3;
      
      const completeData: LevelCompleteData = {
        levelId: currentLevel.id,
        levelName: `Chain ${currentLevel.order}`,
        score: finalScore,
        stars: stars,
        attempts: gameState.attempts,
        hintsUsed: gameState.usedHints,
        newCombinations: gameState.discoveredCombinations.length,
        complexity: currentLevel.maxIngredients >= 4 ? 'Complex' : 'Normal'
      };
      
      setLevelCompleteData(completeData);
      setShowLevelComplete(true);
    }
  }, [gameState.isComplete, currentLevel, gameState.attempts, gameState.usedHints, gameState.discoveredCombinations, maxLinks]);

  const handleExitToLevelSelect = () => {
    if (onExit) onExit();
  };

  const handleNextLevel = () => {
    if (!currentLevel) return;
    
    const levels = getLevelsByPack(currentLevel.packId);
    const currentIndex = levels.findIndex(level => level.id === currentLevel.id);
    
    if (currentIndex < levels.length - 1) {
      const nextLevel = levels[currentIndex + 1];
      
      setTimeout(() => {
        if (nextLevel.isLocked) {
          const canUnlock = !nextLevel.dependencies || 
            nextLevel.dependencies.every(depId => 
              playerProgress.completedLevels[depId]
            );
          
          if (canUnlock) {
            loadLevel(nextLevel.id);
            setShowLevelComplete(false);
            hasShownCompletion.current = false;
          } else {
            Alert.alert('Locked', 'Complete previous chains', [{ text: 'OK', onPress: handleExitToLevelSelect }]);
          }
        } else {
          loadLevel(nextLevel.id);
          setShowLevelComplete(false);
          hasShownCompletion.current = false;
        }
      }, 100);
    } else {
      handleExitToLevelSelect();
    }
  };

  const handleChain = async () => {
    if (gameState.selectedEmojiIds.length < 2) {
      setMessage('Select at least 2 symbols');
      setTimeout(() => setMessage(''), 1500);
      return;
    }

    if (isChaining) return;
    
    setIsChaining(true);
    const result = attemptCombination();
    
    if (result.success && result.resultEmoji) {
      const emojiName = result.resultEmoji.name || 'symbol';
      const emojiSymbol = result.resultEmoji.symbol || '🔗';
      
      if (result.isTargetReached) {
        setMessage(`✓ Chain complete! Created ${emojiSymbol} ${emojiName}`);
      } else {
        setMessage(`✓ Created ${emojiSymbol} ${emojiName}`);
      }
    } else {
      if (gameState.selectedEmojiIds.length < 2) {
        setMessage('Need 2+ symbols');
      } else if (gameState.selectedEmojiIds.length > maxLinks) {
        setMessage(`Max ${maxLinks} links`);
      } else {
        setMessage('Invalid chain');
      }
    }
    
    setTimeout(() => {
      setMessage('');
      setIsChaining(false);
    }, 1500);
  };

  const handleHint = async () => {
    const hint = await useHint();
    if (hint.type === 'ingredient' && hint.data?.emoji) {
      const emojiName = hint.data.emoji.name || 'symbol';
      setMessage(`Try ${hint.data.emoji.symbol} ${emojiName}`);
    } else {
      setMessage('No hints');
    }
    setTimeout(() => setMessage(''), 2000);
  };

  const handleClearSelection = () => {
    clearSelection();
  };

  const targetEmoji = currentLevel ? getEmojiById(currentLevel.targetEmojiId) : null;
  const targetSymbol = targetEmoji?.symbol || '🎯';
  const targetName = targetEmoji?.name || 'Target';

  const attempts = Number(gameState.attempts) || 0;
  const usedHints = Number(gameState.usedHints) || 0;
  const maxHints = currentLevel ? Number(currentLevel.maxHints) || 0 : 0;
  const remainingHints = Math.max(0, maxHints - usedHints);

  if (!currentLevel) {
    return (
      <View style={styles.noLevelContainer}>
        <Text style={styles.noLevelText}>Select a chain</Text>
        <TouchableOpacity style={styles.loadLevelButton} onPress={onExit}>
          <Text style={styles.loadLevelButtonText}>Continue</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <LevelCompleteModal
        visible={showLevelComplete}
        data={levelCompleteData}
        onNextLevel={handleNextLevel}
        onLevelSelect={handleExitToLevelSelect}
      />

      <ScrollView 
        style={styles.scrollView} 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Top Bar */}
        <View style={styles.topBar}>
          <TouchableOpacity onPress={handleExitToLevelSelect} style={styles.backButton}>
            <Text style={styles.backButtonIcon}>‹</Text>
          </TouchableOpacity>
          
          <View style={styles.levelInfo}>
            <Text style={styles.levelNumber}>#{currentLevel.order}</Text>
            <View style={styles.difficultyIndicator}>
              {Array.from({ length: 3 }).map((_, i) => (
                <View 
                  key={i} 
                  style={[
                    styles.difficultyDot,
                    i < (maxLinks <= 2 ? 1 : maxLinks === 3 ? 2 : 3) && styles.difficultyDotActive
                  ]} 
                />
              ))}
            </View>
          </View>
          
          <TouchableOpacity onPress={resetLevel} style={styles.restartButton}>
            <Text style={styles.restartButtonIcon}>↻</Text>
          </TouchableOpacity>
        </View>

        {/* Target Section - With Name */}
        <View style={styles.targetSection}>
          <View style={styles.targetContainer}>
            <Text style={styles.targetLabel}>CREATE</Text>
            <View style={styles.targetSymbolContainer}>
              <Text style={styles.targetSymbol}>{targetSymbol}</Text>
            </View>
            <Text style={styles.targetName}>{targetName}</Text>
          </View>
          
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{attempts}</Text>
              <Text style={styles.statLabel}>ATTEMPTS</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{gameState.discoveredCombinations.length}</Text>
              <Text style={styles.statLabel}>FOUND</Text>
            </View>
            <View style={styles.statDivider} />
            <TouchableOpacity 
              onPress={handleHint} 
              style={[styles.hintButton, remainingHints <= 0 && styles.hintButtonDisabled]} 
              disabled={remainingHints <= 0}
            >
              <Text style={styles.hintButtonIcon}>💡</Text>
              <Text style={styles.hintButtonText}>{remainingHints}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Selected Chain - With Names */}
        <View style={styles.chainSection}>
          <View style={styles.chainHeader}>
            <Text style={styles.chainTitle}>CHAIN</Text>
            <Text style={styles.chainCounter}>
              {gameState.selectedEmojiIds.length}/{maxLinks}
            </Text>
          </View>
          
          <View style={styles.chainLinks}>
            {gameState.selectedEmojiIds.map((emojiId, index) => {
              const emoji = getEmojiById(emojiId);
              return (
                <View key={`${emojiId}-${index}`} style={styles.chainLinkContainer}>
                  <TouchableOpacity 
                    style={styles.chainLink}
                    onPress={() => deselectEmoji(emojiId)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.chainLinkEmoji}>{emoji?.symbol || '○'}</Text>
                    <Text style={styles.chainLinkName} numberOfLines={1}>
                      {emoji?.name || 'Symbol'}
                    </Text>
                  </TouchableOpacity>
                  
                  {index < gameState.selectedEmojiIds.length - 1 && (
                    <View style={styles.chainConnector}>
                      <View style={styles.chainLine} />
                      <Text style={styles.chainArrow}>→</Text>
                    </View>
                  )}
                </View>
              );
            })}
            
            {Array.from({ length: Math.max(0, maxLinks - gameState.selectedEmojiIds.length) }).map((_, index) => (
              <View key={`empty-${index}`} style={styles.chainLinkContainer}>
                <View style={styles.emptyLink}>
                  <View style={styles.emptyLinkCircle}>
                    <Text style={styles.emptyLinkText}>+</Text>
                  </View>
                  <Text style={styles.emptyLinkLabel}>Link {index + 1}</Text>
                </View>
                
                {index < maxLinks - gameState.selectedEmojiIds.length - 1 && (
                  <View style={styles.chainConnector}>
                    <View style={styles.chainLine} />
                    <Text style={styles.chainArrow}>→</Text>
                  </View>
                )}
              </View>
            ))}
          </View>
          
          {message ? (
            <View style={styles.messageContainer}>
              <Text style={styles.messageText}>{message}</Text>
            </View>
          ) : null}
        </View>

        {/* Chain Button */}
        <TouchableOpacity
          style={[
            styles.chainButton,
            gameState.selectedEmojiIds.length >= 2 && styles.chainButtonActive,
            isChaining && styles.chainButtonDisabled,
          ]}
          onPress={handleChain}
          disabled={gameState.selectedEmojiIds.length < 2 || gameState.selectedEmojiIds.length > maxLinks || isChaining}
          activeOpacity={0.9}
        >
          <Text style={styles.chainButtonIcon}>⚡</Text>
          <Text style={styles.chainButtonText}>
            {isChaining ? 'CHAINING...' : 'COMBINE CHAIN'}
          </Text>
        </TouchableOpacity>

        {/* Symbol Bank - With Names */}
        <View style={styles.bankSection}>
          <View style={styles.bankHeader}>
            <Text style={styles.bankTitle}>SYMBOLS</Text>
            <TouchableOpacity onPress={handleClearSelection} style={styles.clearButton}>
              <Text style={styles.clearButtonText}>CLEAR</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.symbolGrid}>
            {availableEmojis.slice(0, 12).map((emoji) => {
              const isSelected = gameState.selectedEmojiIds.includes(emoji.id);
              const isDisabled = gameState.selectedEmojiIds.length >= maxLinks && !isSelected;
              
              return (
                <TouchableOpacity
                  key={emoji.id}
                  style={[
                    styles.symbolCard,
                    isSelected && styles.symbolCardSelected,
                    isDisabled && styles.symbolCardDisabled,
                  ]}
                  onPress={() => isSelected ? deselectEmoji(emoji.id) : selectEmoji(emoji.id)}
                  disabled={isDisabled}
                  activeOpacity={0.7}
                >
                  <Text style={[
                    styles.symbolEmoji,
                    isDisabled && styles.symbolEmojiDisabled
                  ]}>{emoji.symbol}</Text>
                  
                  <Text style={[
                    styles.symbolName,
                    isDisabled && styles.symbolNameDisabled
                  ]} numberOfLines={1}>
                    {emoji.name}
                  </Text>
                  
                  {isSelected && <View style={styles.selectedIndicator} />}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const { width } = Dimensions.get('window');
const isSmallScreen = width < 375;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFF',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 20,
    minHeight: '100%',
  },
  noLevelContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFF',
    paddingHorizontal: 20,
  },
  noLevelText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 20,
  },
  loadLevelButton: {
    backgroundColor: '#6366F1',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
  },
  loadLevelButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
  },
  backButtonIcon: {
    fontSize: 28,
    color: '#6366F1',
    fontWeight: '300',
  },
  levelInfo: {
    alignItems: 'center',
  },
  levelNumber: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1E293B',
    marginBottom: 6,
  },
  difficultyIndicator: {
    flexDirection: 'row',
    gap: 4,
  },
  difficultyDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#E2E8F0',
  },
  difficultyDotActive: {
    backgroundColor: '#6366F1',
  },
  restartButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
  },
  restartButtonIcon: {
    fontSize: 22,
    color: '#6366F1',
  },
  targetSection: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  targetContainer: {
    alignItems: 'center',
    flex: 1,
  },
  targetLabel: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 8,
  },
  targetSymbolContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 3,
    borderWidth: 2,
    borderColor: '#6366F1',
    marginBottom: 8,
  },
  targetSymbol: {
    fontSize: 36,
  },
  targetName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
    textAlign: 'center',
    maxWidth: 120,
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  statItem: {
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  statNumber: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 10,
    color: '#94A3B8',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#F1F5F9',
    marginHorizontal: 8,
  },
  hintButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 215, 0, 0.15)',
  },
  hintButtonDisabled: {
    backgroundColor: '#F1F5F9',
    opacity: 0.6,
  },
  hintButtonIcon: {
    fontSize: 14,
    marginRight: 4,
  },
  hintButtonText: {
    fontSize: 14,
    color: '#1E293B',
    fontWeight: '700',
  },
  chainSection: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 20,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
  chainHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  chainTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    letterSpacing: 0.5,
  },
  chainCounter: {
    fontSize: 16,
    color: '#6366F1',
    fontWeight: '700',
  },
  chainLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  chainLinkContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chainLink: {
    alignItems: 'center',
    minWidth: 80,
  },
  chainLinkEmoji: {
    fontSize: 32,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F8FAFF',
    textAlign: 'center',
    lineHeight: 56,
    borderWidth: 2,
    borderColor: '#6366F1',
    marginBottom: 6,
  },
  chainLinkName: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    maxWidth: 80,
    fontWeight: '500',
  },
  emptyLink: {
    alignItems: 'center',
    minWidth: 80,
  },
  emptyLinkCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F8FAFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
    marginBottom: 6,
  },
  emptyLinkText: {
    fontSize: 20,
    color: '#94A3B8',
  },
  emptyLinkLabel: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    maxWidth: 80,
    fontStyle: 'italic',
  },
  chainConnector: {
    alignItems: 'center',
    marginHorizontal: 8,
  },
  chainLine: {
    width: 20,
    height: 2,
    backgroundColor: '#E2E8F0',
    marginBottom: 2,
  },
  chainArrow: {
    fontSize: 12,
    color: '#94A3B8',
  },
  messageContainer: {
    backgroundColor: '#F1F5F9',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  messageText: {
    fontSize: 14,
    color: '#1E293B',
    fontWeight: '500',
  },
  chainButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E2E8F0',
    marginHorizontal: 20,
    marginBottom: 20,
    paddingVertical: 18,
    borderRadius: 16,
  },
  chainButtonActive: {
    backgroundColor: '#6366F1',
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 3,
  },
  chainButtonDisabled: {
    backgroundColor: '#F1F5F9',
    opacity: 0.7,
  },
  chainButtonIcon: {
    fontSize: 20,
    color: '#FFFFFF',
    marginRight: 12,
  },
  chainButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  bankSection: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
  bankHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  bankTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    letterSpacing: 0.5,
  },
  clearButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
  },
  clearButtonText: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: '700',
  },
  symbolGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  symbolCard: {
    width: (width - 80) / 4 - 12,
    backgroundColor: '#F8FAFF',
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    position: 'relative',
  },
  symbolCardSelected: {
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
    borderWidth: 2,
    borderColor: '#6366F1',
    transform: [{ scale: 1.05 }],
  },
  symbolCardDisabled: {
    opacity: 0.4,
  },
  symbolEmoji: {
    fontSize: 28,
    marginBottom: 8,
  },
  symbolEmojiDisabled: {
    opacity: 0.5,
  },
  symbolName: {
    fontSize: 10,
    color: '#64748B',
    textAlign: 'center',
    fontWeight: '500',
    maxWidth: (width - 80) / 4 - 24,
  },
  symbolNameDisabled: {
    color: '#94A3B8',
  },
  selectedIndicator: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#6366F1',
  },
});

export default GameplayScreen;
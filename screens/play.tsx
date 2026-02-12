// src/screens/PlayScreen.tsx
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useGame } from '../src/context/GameContext';
import GameplayScreen from './gameplay';
import HelpScreen from './help';

export default function PlayScreen() {
  const [showHelp, setShowHelp] = useState(false);
  const { 
    currentLevel, 
    playerProgress, 
    getAllPacks,
    getLevelsByPack,
    loadLevel,
    getEmojiById,
    getPack,
    exitLevel,
    isLoading
  } = useGame();
  
  const [selectedPack, setSelectedPack] = useState('beginner');

  const handleOpenHelp = useCallback(() => setShowHelp(true), []);
  const handleCloseHelp = useCallback(() => setShowHelp(false), []);

  const levels = getLevelsByPack(selectedPack);
  const currentPack = getPack(selectedPack);

  const handleSelectLevel = useCallback((levelId: string) => {
    loadLevel(levelId);
  }, [loadLevel]);

  const handleBackToLevelSelect = useCallback(() => {
    exitLevel();
  }, [exitLevel]);

  const getStarsForLevel = (levelId: string) => {
    const progress = playerProgress.completedLevels[levelId];
    return progress?.stars || 0;
  };

  const isLevelLocked = (level: any) => {
    if (!level.isLocked) return false;
    
    if (!playerProgress.unlockedPacks.includes(level.packId)) {
      return true;
    }
    
    if (level.dependencies && level.dependencies.length > 0) {
      return level.dependencies.some((depId: string) => 
        !playerProgress.completedLevels[depId]
      );
    }
    
    return false;
  };

  // Show loading screen
  if (isLoading) {
    return (
      <LinearGradient
        colors={['#667EEA', '#764BA2']}
        style={styles.loadingContainer}
      >
        <View style={styles.loadingContent}>
          <Text style={styles.loadingEmoji}>🔗</Text>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </LinearGradient>
    );
  }

  // Only show gameplay if we have a level loaded
  if (currentLevel) {
    return <GameplayScreen onExit={handleBackToLevelSelect} />;
  }

  // Calculate progress
  const completedCount = levels.filter(l => getStarsForLevel(l.id) > 0).length;
  const totalStars = levels.reduce((sum, level) => sum + (getStarsForLevel(level.id) || 0), 0);

  return (
    <LinearGradient
      colors={['#F8FAFF', '#F1F5F9']}
      style={styles.fullContainer}
    >
      {/* Modal for Help Screen */}
      <Modal
        visible={showHelp}
        animationType="slide"
        onRequestClose={handleCloseHelp}
      >
        <HelpScreen onClose={handleCloseHelp} />
      </Modal>

      {/* Main Content */}
      <ScrollView 
        style={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <LinearGradient
          colors={['#6366F1', '#8B5CF6']}
          style={styles.header}
        >
          <View style={styles.headerContent}>
            <View>
              <Text style={styles.title}>CHAINMOJI</Text>
              <Text style={styles.subtitle}>Link symbols to create chains</Text>
            </View>
            
            <View style={styles.headerRight}>
              <TouchableOpacity
                style={styles.helpButton}
                onPress={handleOpenHelp}
                activeOpacity={0.7}
              >
                <Text style={styles.helpIcon}>?</Text>
              </TouchableOpacity>
              
              <View style={styles.starsBadge}>
                <Text style={styles.starsIcon}>★</Text>
                <Text style={styles.starsCount}>{playerProgress.totalStars}</Text>
              </View>
            </View>
          </View>
        </LinearGradient>

        {/* Progress Summary */}
        <View style={styles.progressSection}>
          <View style={styles.progressCard}>
            <View style={styles.progressRow}>
              <View style={styles.progressItem}>
                <Text style={styles.progressNumber}>{completedCount}</Text>
                <Text style={styles.progressLabel}>COMPLETE</Text>
              </View>
              <View style={styles.progressDivider} />
              <View style={styles.progressItem}>
                <Text style={styles.progressNumber}>{levels.length}</Text>
                <Text style={styles.progressLabel}>TOTAL</Text>
              </View>
              <View style={styles.progressDivider} />
              <View style={styles.progressItem}>
                <Text style={styles.progressNumber}>{totalStars}</Text>
                <Text style={styles.progressLabel}>STARS</Text>
              </View>
            </View>
            
            <View style={styles.progressBar}>
              <View 
                style={[
                  styles.progressFill, 
                  { width: `${(completedCount / levels.length) * 100}%` }
                ]} 
              />
            </View>
          </View>
        </View>

        {/* Pack Selection */}
        <View style={styles.packsSection}>
          <Text style={styles.sectionTitle}>PACKS</Text>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.packsScrollContent}
          >
            {getAllPacks().map((pack) => (
              <TouchableOpacity
                key={pack.id}
                style={[
                  styles.packCard,
                  selectedPack === pack.id && styles.packCardActive,
                  !pack.isUnlocked && styles.packCardLocked
                ]}
                onPress={() => pack.isUnlocked && setSelectedPack(pack.id)}
                disabled={!pack.isUnlocked}
                activeOpacity={0.8}
              >
                <View style={[
                  styles.packIconWrapper,
                  selectedPack === pack.id && styles.packIconWrapperActive
                ]}>
                  <Text style={styles.packIcon}>{pack.icon}</Text>
                </View>
                <Text style={[
                  styles.packName,
                  selectedPack === pack.id && styles.packNameActive
                ]}>
                  {pack.name}
                </Text>
                {!pack.isUnlocked && (
                  <View style={styles.lockOverlay}>
                    <Text style={styles.lockIcon}>🔒</Text>
                    <Text style={styles.unlockCost}>{pack.unlockCost}★</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Pack Info */}
        {currentPack && (
          <View style={styles.packInfo}>
            <Text style={styles.packTitle}>{currentPack.name}</Text>
            <Text style={styles.packDescription}>{currentPack.description}</Text>
          </View>
        )}

        {/* Levels */}
        <View style={styles.levelsSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>CHAINS</Text>
            <Text style={styles.sectionSubtitle}>Tap to start linking</Text>
          </View>
          
          <View style={styles.levelsGrid}>
            {levels.map((level) => {
              const stars = getStarsForLevel(level.id);
              const locked = isLevelLocked(level);
              const targetEmoji = getEmojiById(level.targetEmojiId);
              
              return (
                <TouchableOpacity
                  key={level.id}
                  style={[
                    styles.levelCard,
                    stars > 0 && styles.levelCardCompleted,
                    locked && styles.levelCardLocked,
                  ]}
                  onPress={() => !locked && handleSelectLevel(level.id)}
                  disabled={locked}
                  activeOpacity={0.7}
                >
                  {/* Level Number */}
                  <View style={styles.levelNumberContainer}>
                    <Text style={styles.levelNumber}>#{level.order}</Text>
                  </View>
                  
                  {/* Target Emoji */}
                  <View style={styles.levelEmojiContainer}>
                    <Text style={styles.targetEmoji}>
                      {targetEmoji?.symbol || '🔗'}
                    </Text>
                  </View>
                  
                  {/* Level Name */}
                  <Text style={styles.levelName} numberOfLines={1}>
                    {targetEmoji?.name || 'Chain'}
                  </Text>
                  
                  {/* Difficulty & Status */}
                  <View style={styles.levelFooter}>
                    <View style={styles.difficultyIndicator}>
                      <View style={[
                        styles.difficultyDot,
                        { backgroundColor: level.maxIngredients <= 2 ? '#10B981' : 
                                        level.maxIngredients === 3 ? '#F59E0B' : '#EF4444' }
                      ]} />
                      <Text style={styles.difficultyText}>
                        {level.maxIngredients} links
                      </Text>
                    </View>
                    
                    {stars > 0 ? (
                      <View style={styles.starsContainer}>
                        {[1, 2, 3].map((star) => (
                          <Text
                            key={star}
                            style={[
                              styles.star,
                              star <= stars ? styles.starFilled : styles.starEmpty,
                            ]}
                          >
                            ★
                          </Text>
                        ))}
                      </View>
                    ) : locked ? (
                      <Text style={styles.lockedText}>Locked</Text>
                    ) : (
                      <Text style={styles.playText}>Play</Text>
                    )}
                  </View>
                  
                  {locked && (
                    <View style={styles.lockOverlaySmall}>
                      <Text style={styles.lockIconSmall}>🔒</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
          
          {levels.length === 0 && (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No chains in this pack</Text>
            </View>
          )}
        </View>
        
        {/* Bottom Spacing */}
        <View style={styles.bottomSpacing} />
      </ScrollView>

      {/* Start Button */}
      {completedCount < levels.length && (
        <TouchableOpacity
          style={styles.startButton}
          onPress={() => {
            const nextLevel = levels.find((_, index) => index === completedCount);
            if (nextLevel) handleSelectLevel(nextLevel.id);
          }}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={['#6366F1', '#8B5CF6']}
            style={styles.startButtonGradient}
          >
            <Text style={styles.startButtonIcon}>⚡</Text>
            <Text style={styles.startButtonText}>
              {completedCount === 0 ? 'START CHAINING' : 'CONTINUE'}
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      )}
    </LinearGradient>
  );
}

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  fullContainer: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingContent: {
    alignItems: 'center',
  },
  loadingEmoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  loadingText: {
    fontSize: 18,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 30,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 1,
    textShadowColor: 'rgba(0, 0, 0, 0.1)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 4,
    fontWeight: '500',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  helpButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  helpIcon: {
    fontSize: 20,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  starsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    gap: 4,
  },
  starsIcon: {
    fontSize: 14,
    color: '#FFD700',
  },
  starsCount: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  progressSection: {
    paddingHorizontal: 24,
    marginTop: -16,
  },
  progressCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 3,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  progressItem: {
    alignItems: 'center',
    flex: 1,
  },
  progressNumber: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 4,
  },
  progressLabel: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '600',
    letterSpacing: 1,
  },
  progressDivider: {
    width: 1,
    height: 30,
    backgroundColor: '#F1F5F9',
  },
  progressBar: {
    height: 6,
    backgroundColor: '#F1F5F9',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#6366F1',
    borderRadius: 3,
  },
  packsSection: {
    paddingHorizontal: 24,
    marginTop: 24,
  },
  packsScrollContent: {
    paddingRight: 24,
    gap: 12,
    padding:5
  },
  packCard: {
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    minWidth: 100,
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  packCardActive: {
    backgroundColor: '#6366F1',
    transform: [{ scale: 1.05 }],
  },
  packCardLocked: {
    opacity: 0.6,
  },
  packIconWrapper: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  packIconWrapperActive: {
    backgroundColor: '#FFFFFF',
  },
  packIcon: {
    fontSize: 24,
  },
  packName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  packNameActive: {
    color: '#FFFFFF',
  },
  lockOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lockIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  unlockCost: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '700',
  },
  packInfo: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 24,
    marginTop: 16,
    padding: 20,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  packTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 8,
  },
  packDescription: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 20,
  },
  levelsSection: {
    paddingHorizontal: 24,
    marginTop: 24,
  },
  sectionHeader: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#94A3B8',
  },
  levelsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 5,
  },
  levelCard: {
    width: (width - 60) / 3,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    position: 'relative',
  },
  levelCardCompleted: {
    backgroundColor: '#F8FAFF',
    borderWidth: 2,
    borderColor: '#E0E7FF',
  },
  levelCardLocked: {
    backgroundColor: '#F1F5F9',
  },
  levelNumberContainer: {
    alignItems: 'center',
    marginBottom: 12,
  },
  levelNumber: {
    fontSize: 14,
    color: '#94A3B8',
    fontWeight: '600',
  },
  levelEmojiContainer: {
    alignItems: 'center',
    marginBottom: 12,
  },
  targetEmoji: {
    fontSize: 40,
  },
  levelName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
    textAlign: 'center',
    marginBottom: 16,
  },
  levelFooter: {
    alignItems: 'center',
  },
  difficultyIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  difficultyDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  difficultyText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  starsContainer: {
    flexDirection: 'row',
    gap: 4,
  },
  star: {
    fontSize: 14,
  },
  starFilled: {
    color: '#FFD700',
  },
  starEmpty: {
    color: '#E2E8F0',
  },
  lockedText: {
    fontSize: 12,
    color: '#EF4444',
    fontWeight: '600',
  },
  playText: {
    fontSize: 12,
    color: '#6366F1',
    fontWeight: '600',
  },
  lockOverlaySmall: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(241, 245, 249, 0.8)',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lockIconSmall: {
    fontSize: 24,
    color: '#94A3B8',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#94A3B8',
    fontStyle: 'italic',
  },
  bottomSpacing: {
    height: 100,
  },
  startButton: {
    position: 'absolute',
    bottom: 24,
    left: 24,
    right: 24,
    borderRadius: 20,
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  startButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    borderRadius: 20,
  },
  startButtonIcon: {
    fontSize: 20,
    color: '#FFFFFF',
    marginRight: 12,
  },
  startButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
});
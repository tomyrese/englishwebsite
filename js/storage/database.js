class DatabaseManager {
  constructor() {
    this.USER_KEY = 'toeic_user_profile';
    this.VOCAB_KEY = 'toeic_vocabulary_list';
    this.HISTORY_KEY = 'toeic_learning_history';
    this.SETTINGS_KEY = 'toeic_app_settings';
    this.initDatabase();
  }

  initDatabase() {
    if (!localStorage.getItem(this.SETTINGS_KEY)) {
      const defaultSettings = {
        apiKey: '',
        model: 'deepseek/deepseek-v4-flash:free',
        theme: 'light',
        soundEnabled: true
      };
      localStorage.setItem(this.SETTINGS_KEY, JSON.stringify(defaultSettings));
    }

    if (!localStorage.getItem(this.USER_KEY)) {
      const defaultUser = {
        name: 'TOEIC Learner',
        xp: 0,
        level: 1,
        streak: 0,
        lastActiveDate: null,
        completedDays: [], // list of completed day indices (e.g. 1, 2, ...)
        currentActiveDay: 1,
        dailyRewardClaimedDate: null,
        achievements: [] // strings of unlocked badges
      };
      localStorage.setItem(this.USER_KEY, JSON.stringify(defaultUser));
    }

    if (!localStorage.getItem(this.VOCAB_KEY)) {
      const vocabMap = {};
      const words = window.SEED_VOCABULARY || [];
      words.forEach(w => {
        vocabMap[w.word] = {
          ...w,
          status: 'unlearned', // 'unlearned', 'learning', 'mastered', 'review'
          interval: 0,         // Spaced repetition interval (in days)
          easeFactor: 2.5,     // SuperMemo-2 ease factor
          repetitions: 0,     // Number of consecutive correct responses
          nextReviewTime: 0,   // Timestamp of next review
          failCount: 0,
          errorHistoryCount: 0
        };
      });
      localStorage.setItem(this.VOCAB_KEY, JSON.stringify(vocabMap));
    } else {
      // Smart Migration: Purge old hyphen-number filler words and merge the beautiful new 2000 professional compound terms!
      try {
        const vocabMap = JSON.parse(localStorage.getItem(this.VOCAB_KEY)) || {};
        const firstKeys = Object.keys(vocabMap).slice(0, 100);
        const hasOldFiller = firstKeys.some(k => k.includes('-specialist-') || k.includes('-analyst-') || k.includes('-advisor-'));
        
        if (hasOldFiller) {
          console.log("Old filler terms detected. Re-seeding clean business vocabulary database...");
          const newVocabMap = {};
          const seedWords = window.SEED_VOCABULARY || [];
          seedWords.forEach(w => {
            newVocabMap[w.word] = {
              ...w,
              status: 'unlearned',
              interval: 0,
              easeFactor: 2.5,
              repetitions: 0,
              nextReviewTime: 0,
              failCount: 0,
              errorHistoryCount: 0
            };
          });
          localStorage.setItem(this.VOCAB_KEY, JSON.stringify(newVocabMap));
          console.log("Database successfully upgraded to real professional TOEIC vocabulary!");
        } else {
          // Standard size checks
          const currentCount = Object.keys(vocabMap).length;
          const seedWords = window.SEED_VOCABULARY || [];
          if (currentCount !== 2000 && seedWords.length === 2000) {
            console.log("Upgrading database to exactly 2000 clean words...");
            const newVocabMap = {};
            seedWords.forEach(w => {
              const existing = vocabMap[w.word] || {};
              newVocabMap[w.word] = {
                ...w,
                status: existing.status || 'unlearned',
                interval: existing.interval !== undefined ? existing.interval : 0,
                easeFactor: existing.easeFactor !== undefined ? existing.easeFactor : 2.5,
                repetitions: existing.repetitions !== undefined ? existing.repetitions : 0,
                nextReviewTime: existing.nextReviewTime !== undefined ? existing.nextReviewTime : 0,
                failCount: existing.failCount !== undefined ? existing.failCount : 0,
                errorHistoryCount: existing.errorHistoryCount !== undefined ? existing.errorHistoryCount : 0
              };
            });
            localStorage.setItem(this.VOCAB_KEY, JSON.stringify(newVocabMap));
            console.log("Database successfully migrated to exactly 2000 terms while preserving learning progress!");
          }
        }
      } catch (e) {
        console.error("Migration error:", e);
      }
    }

    if (!localStorage.getItem(this.HISTORY_KEY)) {
      localStorage.setItem(this.HISTORY_KEY, JSON.stringify([]));
    }
  }

  getUser() {
    return JSON.parse(localStorage.getItem(this.USER_KEY)) || {};
  }

  saveUser(user) {
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    window.dispatchEvent(new CustomEvent('database-user-updated', { detail: user }));
  }

  getVocab() {
    return JSON.parse(localStorage.getItem(this.VOCAB_KEY)) || {};
  }

  saveVocab(vocab) {
    localStorage.setItem(this.VOCAB_KEY, JSON.stringify(vocab));
  }

  getHistory() {
    return JSON.parse(localStorage.getItem(this.HISTORY_KEY)) || [];
  }

  saveHistory(history) {
    localStorage.setItem(this.HISTORY_KEY, JSON.stringify(history));
  }

  getSettings() {
    return JSON.parse(localStorage.getItem(this.SETTINGS_KEY)) || {};
  }

  saveSettings(settings) {
    localStorage.setItem(this.SETTINGS_KEY, JSON.stringify(settings));
    window.dispatchEvent(new CustomEvent('database-settings-updated', { detail: settings }));
  }

  addXP(amount) {
    const user = this.getUser();
    user.xp += amount;
    
    // Level formula: Level = Math.floor(Math.sqrt(xp / 100)) + 1
    const newLevel = Math.floor(Math.sqrt(user.xp / 100)) + 1;
    let leveledUp = false;
    if (newLevel > user.level) {
      user.level = newLevel;
      leveledUp = true;
    }
    this.saveUser(user);
    
    if (leveledUp) {
      this.checkAchievements();
      window.dispatchEvent(new CustomEvent('user-level-up', { detail: user }));
    }
  }

  updateStreak() {
    const user = this.getUser();
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();

    if (user.lastActiveDate === today) {
      return; // Already active today
    }

    if (user.lastActiveDate === yesterday) {
      user.streak += 1;
    } else {
      user.streak = 1; // Streak broken or brand new
    }

    user.lastActiveDate = today;
    this.saveUser(user);
    this.checkAchievements();
  }

  checkAchievements() {
    const user = this.getUser();
    const vocab = this.getVocab();
    const history = this.getHistory();
    const activeAchievements = user.achievements || [];
    
    const countMastered = Object.values(vocab).filter(w => w.status === 'mastered').length;
    
    const newAchievements = [];
    
    // Level Up Badges
    if (user.level >= 5 && !activeAchievements.includes('level_5')) newAchievements.push('level_5');
    if (user.level >= 10 && !activeAchievements.includes('level_10')) newAchievements.push('level_10');
    
    // Streak Badges
    if (user.streak >= 3 && !activeAchievements.includes('streak_3')) newAchievements.push('streak_3');
    if (user.streak >= 7 && !activeAchievements.includes('streak_7')) newAchievements.push('streak_7');
    if (user.streak >= 14 && !activeAchievements.includes('streak_14')) newAchievements.push('streak_14');
    
    // Vocab master Badges
    if (countMastered >= 10 && !activeAchievements.includes('vocab_10')) newAchievements.push('vocab_10');
    if (countMastered >= 50 && !activeAchievements.includes('vocab_50')) newAchievements.push('vocab_50');
    if (countMastered >= 100 && !activeAchievements.includes('vocab_100')) newAchievements.push('vocab_100');
    if (countMastered >= 500 && !activeAchievements.includes('vocab_500')) newAchievements.push('vocab_500');
    if (countMastered >= 1000 && !activeAchievements.includes('vocab_1000')) newAchievements.push('vocab_1000');
    if (countMastered >= 2000 && !activeAchievements.includes('vocab_2000')) newAchievements.push('vocab_2000');

    // Exercise completion count
    if (history.length >= 5 && !activeAchievements.includes('exercises_5')) newAchievements.push('exercises_5');
    if (history.length >= 20 && !activeAchievements.includes('exercises_20')) newAchievements.push('exercises_20');

    if (newAchievements.length > 0) {
      user.achievements = [...activeAchievements, ...newAchievements];
      this.saveUser(user);
      newAchievements.forEach(badge => {
        window.dispatchEvent(new CustomEvent('achievement-unlocked', { detail: badge }));
      });
    }
  }

  logHistoryItem(type, score, total, durationSec, data = {}) {
    const history = this.getHistory();
    const newItem = {
      id: 'hist_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      date: new Date().toISOString(),
      type, // 'exercise', 'reading', 'test', 'review'
      score,
      total,
      duration: durationSec,
      accuracy: total > 0 ? Math.round((score / total) * 100) : 0,
      dayIndex: this.getUser().currentActiveDay,
      ...data
    };
    
    history.push(newItem);
    this.saveHistory(history);
    this.updateStreak();
    this.checkAchievements();
    return newItem;
  }

  exportData() {
    const data = {
      user: this.getUser(),
      vocab: this.getVocab(),
      history: this.getHistory(),
      settings: this.getSettings(),
      exportedAt: new Date().toISOString()
    };
    return JSON.stringify(data, null, 2);
  }

  importData(jsonString) {
    try {
      const parsed = JSON.parse(jsonString);
      if (parsed.user && parsed.vocab && parsed.history && parsed.settings) {
        localStorage.setItem(this.USER_KEY, JSON.stringify(parsed.user));
        localStorage.setItem(this.VOCAB_KEY, JSON.stringify(parsed.vocab));
        localStorage.setItem(this.HISTORY_KEY, JSON.stringify(parsed.history));
        localStorage.setItem(this.SETTINGS_KEY, JSON.stringify(parsed.settings));
        
        window.dispatchEvent(new CustomEvent('database-imported'));
        return { success: true };
      }
      return { success: false, error: 'Sai cấu trúc file sao lưu.' };
    } catch (e) {
      return { success: false, error: 'Dữ liệu JSON không hợp lệ.' };
    }
  }

  resetProgress() {
    localStorage.removeItem(this.USER_KEY);
    localStorage.removeItem(this.VOCAB_KEY);
    localStorage.removeItem(this.HISTORY_KEY);
    // Keep settings so API key is not lost
    this.initDatabase();
    window.dispatchEvent(new CustomEvent('database-reset'));
  }
}

window.db = new DatabaseManager();

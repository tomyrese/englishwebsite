class CurriculumScheduler {
  constructor() {
    this.totalDays = 60;
    this.initializeScheduleState();
  }

  initializeScheduleState() {
    // Verifies locks and initializes day structures
    const user = window.db.getUser();
    if (!user.completedDays) {
      user.completedDays = [];
      window.db.saveUser(user);
    }
  }

  // SM-2 Spaced Repetition implementation
  calculateSM2(wordObj, quality) {
    let { interval, easeFactor, repetitions } = wordObj;

    // Quality: 0 to 5 scale
    // 5 - perfect response
    // 4 - correct response after a hesitation
    // 3 - correct response with serious difficulty
    // 2 - incorrect response; where the correct one seemed easy to recall
    // 1 - incorrect response; the correct one remembered
    // 0 - complete blackout

    if (quality >= 3) {
      if (repetitions === 0) {
        interval = 1; // 1 day
      } else if (repetitions === 1) {
        interval = 3; // 3 days
      } else {
        interval = Math.round(interval * easeFactor);
      }
      repetitions += 1;
    } else {
      repetitions = 0;
      interval = 1; // reset to 1 day review
    }

    // Adjust ease factor
    easeFactor = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
    if (easeFactor < 1.3) {
      easeFactor = 1.3;
    }

    const nextReviewTime = Date.now() + interval * 86400000; // in milliseconds

    return {
      interval,
      easeFactor,
      repetitions,
      nextReviewTime
    };
  }

  updateWordRepetition(word, quality) {
    const vocab = window.db.getVocab();
    if (!vocab[word]) return;

    const wordObj = vocab[word];
    const sm2Result = this.calculateSM2(wordObj, quality);

    wordObj.interval = sm2Result.interval;
    wordObj.easeFactor = sm2Result.easeFactor;
    wordObj.repetitions = sm2Result.repetitions;
    wordObj.nextReviewTime = sm2Result.nextReviewTime;

    if (quality >= 3) {
      wordObj.status = 'mastered';
    } else {
      wordObj.status = 'review';
      wordObj.failCount = (wordObj.failCount || 0) + 1;
      wordObj.errorHistoryCount = (wordObj.errorHistoryCount || 0) + 1;
    }

    vocab[word] = wordObj;
    window.db.saveVocab(vocab);
    window.db.checkAchievements();
  }

  getWordsForDay(dayIndex) {
    const vocab = window.db.getVocab();
    const prefix = `Day ${dayIndex}:`;
    const difficultyOrder = { 'easy': 1, 'medium': 2, 'hard': 3 };
    return Object.values(vocab)
      .filter(w => w.category.startsWith(prefix))
      .sort((a, b) => (difficultyOrder[a.difficulty] || 2) - (difficultyOrder[b.difficulty] || 2));
  }

  getDueReviewWords() {
    const vocab = window.db.getVocab();
    const now = Date.now();
    return Object.values(vocab).filter(w => {
      return (w.status === 'review' || (w.status === 'mastered' && w.nextReviewTime <= now));
    });
  }

  getDayCurriculum(dayIndex) {
    const words = this.getWordsForDay(dayIndex);
    const completedDays = window.db.getUser().completedDays || [];
    const isCompleted = completedDays.includes(dayIndex);
    const isLocked = dayIndex > 1 && !completedDays.includes(dayIndex - 1);

    // Dynamic tasks for each day
    return {
      dayIndex,
      theme: words.length > 0 ? words[0].category.split(': ')[1] : 'TOEIC Theme',
      words,
      isCompleted,
      isLocked,
      tasks: [
        { id: 'review_due', label: 'Ôn tập từ cũ (Spaced Repetition)', weight: 15 },
        { id: 'vocab_study', label: 'Học từ vựng mới (' + words.length + ' từ)', weight: 30 },
        { id: 'exercises', label: 'Luyện tập 10 dạng bài tập AI', weight: 25 },
        { id: 'reading', label: 'Luyện đọc hiểu TOEIC', weight: 20 },
        { id: 'mini_test', label: 'Kiểm tra tổng hợp ngày ' + dayIndex, weight: 10 }
      ]
    };
  }

  getOverallProgress() {
    const completedDays = window.db.getUser().completedDays || [];
    const percent = Math.round((completedDays.length / this.totalDays) * 100);
    return {
      completedCount: completedDays.length,
      totalDays: this.totalDays,
      percent
    };
  }

  completeDay(dayIndex) {
    const user = window.db.getUser();
    if (!user.completedDays.includes(dayIndex)) {
      user.completedDays.push(dayIndex);
      // Automatically advance to the next day
      if (dayIndex < this.totalDays) {
        user.currentActiveDay = dayIndex + 1;
      }
      window.db.saveUser(user);
      window.db.addXP(100); // 100 XP for finishing a whole day
      window.db.checkAchievements();
      return true;
    }
    return false;
  }
}

window.scheduler = new CurriculumScheduler();

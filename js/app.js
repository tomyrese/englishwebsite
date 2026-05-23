class AppRouter {
  constructor() {
    this.routes = {
      '': () => this.renderHome(),
      '#home': () => this.renderHome(),
      '#dashboard': () => this.renderDashboard(),
      '#vocabulary': () => this.renderVocabulary(),
      '#exercises': () => this.renderExercises(),
      '#reading': () => this.renderReading(),
      '#review': () => this.renderReview(),
      '#vocab-list': () => this.renderVocabList(),
      '#statistics': () => this.renderStatistics(),
      '#settings': () => this.renderSettings(),
      '#schedule': () => this.renderSchedule()
    };

    window.addEventListener('hashchange', () => this.renderCurrentRoute());
    window.addEventListener('load', () => {
      this.initGlobalEvents();
      this.renderCurrentRoute();
    });
  }

  initGlobalEvents() {
    // Level Up handler
    window.addEventListener('user-level-up', (e) => {
      window.themeController.showToast(`Chúc mừng! Bạn đã tăng lên cấp ${e.detail.level}! 🎉`, 'success');
      window.themeController.triggerConfetti();
    });

    // Achievement handler
    window.addEventListener('achievement-unlocked', (e) => {
      const badgeTitles = {
        'level_5': '🎖️ Cấp 5 Đạt Được',
        'level_10': '👑 Đỉnh Cao Cấp 10',
        'streak_3': '🔥 Học Tập Bền Bỉ (3 Ngày)',
        'streak_7': '⚡ Siêu Cấp Chiến Binh (7 Ngày)',
        'streak_14': '🌌 Chinh Phục 14 Ngày',
        'vocab_10': '📚 Vốn Từ Cơ Bản (10 Từ)',
        'vocab_50': '📘 Chuyên Gia Từ Vựng (50 Từ)',
        'vocab_100': '🎓 Bậc Thầy TOEIC (100 Từ)',
        'vocab_500': '📕 Bậc Thầy Từ Vựng (500 Từ)',
        'vocab_1000': '📙 Học Giả TOEIC (1000 Từ)',
        'vocab_2000': '👑 Bậc Thầy Ngôn Ngữ (2000 Từ)',
        'exercises_5': '💪 Luyện Tập Chăm Chỉ',
        'exercises_20': '🤖 Chiến Thần Bài Tập AI'
      };
      window.themeController.showToast(`Mở khóa danh hiệu: ${badgeTitles[e.detail] || e.detail}! 🏆`, 'info');
    });

    // Clean listeners for sidebar toggles
    document.addEventListener('click', (e) => {
      const toggle = e.target.closest('#theme-toggle-btn');
      if (toggle) {
        window.themeController.toggleTheme();
        this.updateHeaderUI();
      }
    });
  }

  renderCurrentRoute() {
    const hash = window.location.hash || '';
    const viewFn = this.routes[hash];
    
    // Close sidebar on mobile
    const sidebar = document.querySelector('.sidebar');
    if (sidebar) sidebar.classList.remove('active');

    this.updateHeaderUI();

    if (viewFn) {
      viewFn();
    } else {
      this.renderHome();
    }
  }

  updateHeaderUI() {
    const user = window.db.getUser();
    
    // Set level and XP bar
    const lvlElement = document.getElementById('header-level-val');
    if (lvlElement) lvlElement.innerText = user.level;

    const streakElement = document.getElementById('header-streak-val');
    if (streakElement) streakElement.innerText = user.streak;

    const xpProgress = document.getElementById('header-xp-bar-progress');
    if (xpProgress) {
      // Calculate progress percentage inside current level
      // Current level minimum XP: (lvl-1)^2 * 100
      // Next level minimum XP: lvl^2 * 100
      const prevLvlXP = Math.pow(user.level - 1, 2) * 100;
      const nextLvlXP = Math.pow(user.level, 2) * 100;
      const currentProgress = user.xp - prevLvlXP;
      const totalRequired = nextLvlXP - prevLvlXP;
      const percent = Math.min(100, Math.max(0, Math.round((currentProgress / totalRequired) * 100)));
      
      xpProgress.style.width = `${percent}%`;
      const xpText = document.getElementById('header-xp-text');
      if (xpText) xpText.innerText = `${user.xp}/${nextLvlXP} XP`;
    }

    // Active Navigation highlight
    document.querySelectorAll('.nav-link').forEach(link => {
      link.classList.remove('active');
      if (link.getAttribute('href') === (window.location.hash || '#home')) {
        link.classList.add('active');
      }
    });
  }

  renderHome() {
    const content = document.getElementById('app-content');
    content.innerHTML = `
      <div class="home-hero-panel">
        <div class="hero-left">
          <span class="hero-tag">🎯 Lộ Trình TOEIC Cá Nhân Hóa 60 Ngày</span>
          <h1 class="hero-title">Chinh phục 2000+ Từ Vựng TOEIC<br>Bứt Phá <span class="accent-gradient">650+ Điểm</span></h1>
          <p class="hero-desc">Website tự học tiếng Anh TOEIC thông minh sử dụng thuật toán Spaced Repetition (lặp lại ngắt quãng) SM-2 kết hợp trí tuệ nhân tạo AI tạo bài tập cá nhân hóa.</p>
          <div class="hero-actions-row">
            <button class="btn btn-primary btn-large" onclick="window.location.hash = '#dashboard'">Bắt đầu học ngay</button>
            <button class="btn btn-secondary btn-large" onclick="window.location.hash = '#settings'">Cài đặt API AI</button>
          </div>
        </div>
        <div class="hero-right">
          <div class="feature-highlights-card">
            <div class="highlight-item">
              <span class="hl-icon">⚡</span>
              <div>
                <h4>Gamified Level System</h4>
                <p>Level up, tích lũy XP, duy trì streak học tập mỗi ngày.</p>
              </div>
            </div>
            <div class="highlight-item">
              <span class="hl-icon">🧠</span>
              <div>
                <h4>Spaced Repetition</h4>
                <p>Hệ thống tự động lên lịch nhắc nhở từ vựng khó quên.</p>
              </div>
            </div>
            <div class="highlight-item">
              <span class="hl-icon">🤖</span>
              <div>
                <h4>AI Exercise Suite</h4>
                <p>Tự động sinh 10 dạng bài tập TOEIC từ AI OpenRouter.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  renderDashboard() {
    const user = window.db.getUser();
    const activeDay = user.currentActiveDay;
    const curriculum = window.scheduler.getDayCurriculum(activeDay);
    const vocab = window.db.getVocab();
    const history = window.db.getHistory();

    const dueCount = window.scheduler.getDueReviewWords().length;

    // Check vocabulary study completion (all words of the day have repetitions > 0 or are mastered)
    const isVocabCompleted = curriculum.words.length > 0 && curriculum.words.every(w => {
      const dbWord = vocab[w.word];
      return dbWord && (dbWord.repetitions > 0 || dbWord.status === 'mastered');
    });

    // Check exercises completion for this active day in history
    const today = new Date().toDateString();
    const isExerciseCompleted = history.some(h => {
      return h.type === 'exercise' && h.dayIndex === activeDay && new Date(h.date).toDateString() === today;
    });

    // Check reading completion for this active day in history
    const isReadingCompleted = history.some(h => {
      return h.type === 'reading' && h.dayIndex === activeDay && new Date(h.date).toDateString() === today;
    });

    const content = document.getElementById('app-content');
    content.innerHTML = `
      <div class="dashboard-panel">
        <div class="dashboard-welcome">
          <div>
            <h1>Chào mừng trở lại, ${user.name}! 👋</h1>
            <p>Hôm nay bạn có lộ trình học chi tiết cho <strong>Ngày ${activeDay}: ${curriculum.theme}</strong></p>
          </div>
          <button class="btn btn-primary claim-reward-btn" id="btn-claim-daily">
            🎁 Nhận Quà Hàng Ngày (+50 XP)
          </button>
        </div>

        <div class="dashboard-grid">
          <!-- Left: Day Checklist -->
          <div class="dashboard-card checklist-card">
            <div class="card-header-row">
              <h3>Nhiệm vụ Ngày ${activeDay}</h3>
              <span class="day-theme-badge">${curriculum.theme}</span>
            </div>
            
            <div class="checklist-items">
              <div class="task-item ${dueCount === 0 ? 'completed' : ''}" onclick="window.location.hash = '#review'">
                <span class="task-check">${dueCount === 0 ? '✓' : '⚡'}</span>
                <div class="task-info">
                  <h4>Ôn từ cũ Spaced Repetition</h4>
                  <p>Có ${dueCount} từ cần ôn tập định kỳ để không bị quên.</p>
                </div>
                <span class="task-xp">+15 XP</span>
              </div>

              <div class="task-item ${isVocabCompleted ? 'completed' : ''}" onclick="window.location.hash = '#vocabulary'">
                <span class="task-check">${isVocabCompleted ? '✓' : '○'}</span>
                <div class="task-info">
                  <h4>Học từ vựng mới</h4>
                  <p>Học nghĩa, phiên âm và ví dụ của ${curriculum.words.length} từ chủ đề ${curriculum.theme}.</p>
                </div>
                <span class="task-xp">+30 XP</span>
              </div>

              <div class="task-item ${isExerciseCompleted ? 'completed' : ''}" onclick="window.location.hash = '#exercises'">
                <span class="task-check">${isExerciseCompleted ? '✓' : '○'}</span>
                <div class="task-info">
                  <h4>Luyện tập bài tập AI</h4>
                  <p>Luyện tập trắc nghiệm, điền từ, và ghép từ vựng từ đề bài sinh bởi AI.</p>
                </div>
                <span class="task-xp">+25 XP</span>
              </div>

              <div class="task-item ${isReadingCompleted ? 'completed' : ''}" onclick="window.location.hash = '#reading'">
                <span class="task-check">${isReadingCompleted ? '✓' : '○'}</span>
                <div class="task-info">
                  <h4>Luyện đọc hiểu TOEIC</h4>
                  <p>Đoạn văn ngắn, highlight từ vựng, chấm điểm tự động.</p>
                </div>
                <span class="task-xp">+20 XP</span>
              </div>
            </div>

            <div class="checklist-footer">
              <button class="btn btn-success" id="btn-complete-day">Hoàn thành Ngày ${activeDay}</button>
            </div>
          </div>

          <!-- Right: Daily Stats & Streaks -->
          <div class="dashboard-right-col">
            <!-- XP & Streak Status -->
            <div class="dashboard-card status-card">
              <div class="status-metric-row">
                <div class="metric-item">
                  <span class="metric-icon">🔥</span>
                  <div>
                    <h3>${user.streak} Ngày</h3>
                    <p>Streak Học Tập</p>
                  </div>
                </div>
                <div class="metric-item">
                  <span class="metric-icon">⚡</span>
                  <div>
                    <h3>${user.xp} XP</h3>
                    <p>Tổng Điểm Tích Lũy</p>
                  </div>
                </div>
              </div>
            </div>

            <!-- Achievement list -->
            <div class="dashboard-card achievements-card">
              <h3>Thành tích của bạn</h3>
              <div class="achievements-mini-grid">
                ${this.renderAchievementsMiniHTML(user.achievements)}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    // Claim daily reward action
    const btnClaim = document.getElementById('btn-claim-daily');
    if (user.dailyRewardClaimedDate === today) {
      btnClaim.disabled = true;
      btnClaim.innerText = 'Đã nhận quà hôm nay';
    } else {
      btnClaim.onclick = () => {
        user.dailyRewardClaimedDate = today;
        window.db.saveUser(user);
        window.db.addXP(50);
        window.themeController.showToast('Chúc mừng! Bạn nhận được 50 XP quà hàng ngày! 🎁', 'success');
        btnClaim.disabled = true;
        btnClaim.innerText = 'Đã nhận quà hôm nay';
        this.updateHeaderUI();
      };
    }

    // Complete Day Action
    const btnCompDay = document.getElementById('btn-complete-day');
    btnCompDay.onclick = () => {
      const success = window.scheduler.completeDay(activeDay);
      if (success) {
        window.themeController.showToast(`Tuyệt vời! Bạn đã hoàn thành Ngày ${activeDay}! 🎉`, 'success');
        window.themeController.triggerConfetti();
        setTimeout(() => {
          this.renderDashboard();
        }, 1500);
      } else {
        window.themeController.showToast(`Bạn đã hoàn thành Ngày ${activeDay} trước đó rồi.`, 'info');
      }
    };
  }

  renderAchievementsMiniHTML(achievements) {
    const list = achievements || [];
    const allBadges = {
      'level_5': { icon: '🎖️', title: 'Cấp 5' },
      'level_10': { icon: '👑', title: 'Cấp 10' },
      'streak_3': { icon: '🔥', title: 'Streak 3' },
      'streak_7': { icon: '⚡', title: 'Streak 7' },
      'streak_14': { icon: '🌌', title: '14 Ngày' },
      'vocab_10': { icon: '📚', title: '10 Từ' },
      'vocab_50': { icon: '📘', title: '50 Từ' },
      'vocab_100': { icon: '🎓', title: '100 Từ' },
      'exercises_5': { icon: '💪', title: 'Chăm Chỉ' },
      'exercises_20': { icon: '🤖', title: 'Chiến Thần AI' }
    };

    return Object.keys(allBadges).map(key => {
      const active = list.includes(key);
      const badge = allBadges[key];
      return `
        <div class="achievement-badge-card ${active ? 'active' : 'locked'}" title="${badge.title}">
          <span class="badge-icon">${badge.icon}</span>
          <span class="badge-lbl">${badge.title}</span>
        </div>
      `;
    }).join('');
  }

  renderVocabulary() {
    const user = window.db.getUser();
    const words = window.scheduler.getWordsForDay(user.currentActiveDay);

    if (words.length === 0) {
      const content = document.getElementById('app-content');
      content.innerHTML = `
        <div class="empty-state-panel">
          <h2>Không tìm thấy từ vựng cho Ngày ${user.currentActiveDay}</h2>
          <button class="btn btn-primary" onclick="window.location.hash = '#dashboard'">Quay lại Dashboard</button>
        </div>
      `;
      return;
    }

    // Check if vocabulary was already fully studied before this session started
    const vocab = window.db.getVocab();
    const wasAlreadyCompleted = words.every(w => {
      const dbWord = vocab[w.word];
      return dbWord && (dbWord.repetitions > 0 || dbWord.status === 'mastered');
    });

    window.vocabEngine.initStudySession(words);

    const renderCard = () => {
      const wObj = window.vocabEngine.getCurrentWord();
      const content = document.getElementById('app-content');
      
      content.innerHTML = `
        <div class="study-session-panel">
          <div class="study-header">
            <h2>Học Từ Vựng Mới (Ngày ${user.currentActiveDay})</h2>
            <span class="due-counter-badge">Tiến độ: ${window.vocabEngine.currentIndex + 1}/${words.length}</span>
          </div>

          <div class="study-card-scroller">
            ${window.vocabEngine.renderFlashcardHTML(wObj)}
          </div>

          <!-- Flip control -->
          <div class="study-card-actions">
            <button class="btn btn-secondary" id="btn-prev-word">Từ trước</button>
            <button class="btn btn-accent" id="btn-flip-card">Lật thẻ (Flip)</button>
            <button class="btn btn-primary" id="btn-next-word">Từ tiếp theo</button>
          </div>
        </div>
      `;

      // Event binds
      const card = document.getElementById('study-flashcard');
      card.onclick = (e) => {
        if (e.target.closest('button') || e.target.closest('.btn-tts') || e.target.closest('.btn-tts-sentence') || e.target.closest('svg') || e.target.closest('path')) {
          return;
        }
        card.classList.toggle('flipped');
      };

      document.getElementById('btn-flip-card').onclick = () => {
        card.classList.toggle('flipped');
      };

      const btnPrev = document.getElementById('btn-prev-word');
      btnPrev.disabled = window.vocabEngine.currentIndex === 0;
      btnPrev.onclick = () => {
        if (window.vocabEngine.prevWord()) renderCard();
      };

      const btnNext = document.getElementById('btn-next-word');
      if (window.vocabEngine.currentIndex === words.length - 1) {
        btnNext.innerText = 'Hoàn thành học';
      }
      btnNext.onclick = () => {
        // Mark learned as simple mastered
        window.scheduler.updateWordRepetition(wObj.word, 4); // Quality 4: good response
        
        if (window.vocabEngine.nextWord()) {
          renderCard();
        } else {
          // Finish Session: only award XP if not already completed!
          if (!wasAlreadyCompleted) {
            window.db.addXP(words.length * 5 + 20); // studied XP
          }
          
          content.innerHTML = `
            <div class="celebration-panel">
              <h1 class="celebration-title">Học xong từ vựng! 📚</h1>
              <p class="celebration-subtitle">Bạn đã hoàn tất học ${words.length} từ vựng mới của hôm nay.</p>
              
              <div class="xp-gain-card">
                <span class="xp-icon">⚡</span>
                <span class="xp-val">${wasAlreadyCompleted ? 'Đã nhận thưởng trước đó (Xem lại)' : `+${words.length * 5 + 20} XP`}</span>
              </div>

              <div class="celebration-actions">
                <button class="btn btn-primary" onclick="window.location.hash = '#dashboard'">Về Dashboard</button>
              </div>
            </div>
          `;
          window.themeController.triggerConfetti();
        }
      };
    };

    renderCard();
  }

  renderVocabList() {
    const content = document.getElementById('app-content');
    const vocab = window.db.getVocab();
    const allWords = Object.values(vocab);

    // Initial search and filter state
    if (this.vocabListState === undefined) {
      this.vocabListState = {
        page: 1,
        pageSize: 40,
        search: '',
        status: 'all',
        day: 'all',
        difficulty: 'all'
      };
    }

    const state = this.vocabListState;

    // Gather unique days for filter dropdown
    const daysSet = new Set();
    allWords.forEach(w => {
      if (w.category) {
        const dayMatch = w.category.match(/Day \d+/);
        if (dayMatch) daysSet.add(dayMatch[0]);
      }
    });
    const uniqueDays = Array.from(daysSet).sort((a, b) => {
      const numA = parseInt(a.replace('Day ', ''));
      const numB = parseInt(b.replace('Day ', ''));
      return numA - numB;
    });

    const getFilteredWords = () => {
      let filtered = allWords;

      // 1. Search filter (English word or Vietnamese meaning)
      if (state.search.trim()) {
        const q = state.search.toLowerCase().trim();
        filtered = filtered.filter(w => 
          w.word.toLowerCase().includes(q) || 
          w.vietnamese.toLowerCase().includes(q)
        );
      }

      // 2. Status filter
      if (state.status !== 'all') {
        filtered = filtered.filter(w => w.status === state.status);
      }

      // 3. Day filter
      if (state.day !== 'all') {
        filtered = filtered.filter(w => w.category && w.category.startsWith(state.day + ':'));
      }

      // 4. Difficulty filter
      if (state.difficulty !== 'all') {
        filtered = filtered.filter(w => w.difficulty === state.difficulty);
      }

      return filtered;
    };

    const updateListUI = () => {
      const filtered = getFilteredWords();
      const totalItems = filtered.length;
      const totalPages = Math.ceil(totalItems / state.pageSize) || 1;
      
      if (state.page > totalPages) state.page = totalPages;
      if (state.page < 1) state.page = 1;

      const startIndex = (state.page - 1) * state.pageSize;
      const pageWords = filtered.slice(startIndex, startIndex + state.pageSize);

      // Render actual word cards
      const container = document.getElementById('vocab-list-results');
      if (!container) return;

      if (pageWords.length === 0) {
        container.innerHTML = `
          <div class="empty-state-panel" style="grid-column: 1 / -1; padding: 3rem; text-align: center; background: none; border: none; box-shadow: none;">
            <span style="font-size: 3rem;">🔍</span>
            <h3 style="margin-top: 1rem; color: var(--text-main);">Không tìm thấy từ vựng nào phù hợp</h3>
            <p style="color: var(--text-muted);">Hãy thử thay đổi điều kiện tìm kiếm hoặc bộ lọc.</p>
          </div>
        `;
        document.getElementById('vocab-pagination').innerHTML = '';
        return;
      }

      const statusBadges = {
        unlearned: '<span class="status-dot status-unlearned">⚪ Chưa học</span>',
        learning: '<span class="status-dot status-learning">🟡 Đang học</span>',
        mastered: '<span class="status-dot status-mastered">🟢 Đã thuộc</span>'
      };

      const difficultyBadges = {
        easy: '<span class="diff-badge diff-easy">Dễ</span>',
        medium: '<span class="diff-badge diff-medium">Vừa</span>',
        hard: '<span class="diff-badge diff-hard">Khó</span>'
      };

      const partColors = {
        noun: 'var(--primary-color)',
        verb: 'var(--success-color)',
        adjective: 'var(--accent-color)',
        adverb: '#eab308'
      };

      container.innerHTML = pageWords.map(w => {
        const partClean = (w.partOfSpeech || 'noun').split(' ')[0].replace(/[^a-zA-Z]/g, '');
        const pColor = partColors[partClean] || 'var(--text-muted)';
        
        return `
          <div class="vocab-dictionary-card glass-panel" id="dict-card-${w.word.replace(/\s+/g, '_')}">
            <div class="dict-card-header">
              <div class="dict-word-row">
                <h3 class="dict-word">${w.word}</h3>
                <span class="dict-part" style="background: ${pColor}15; color: ${pColor}; border: 1px solid ${pColor}30;">
                  ${w.partOfSpeech}
                </span>
              </div>
              <button class="btn-dict-audio" data-word="${w.word}" title="Phát âm chuẩn">🔊</button>
            </div>
            
            <div class="dict-phonetic">${w.phonetic || ''}</div>
            <div class="dict-vietnamese">${w.vietnamese}</div>
            
            <div class="dict-meta-row">
              <span class="dict-day" title="${w.category || ''}">📅 ${w.category ? w.category.split(': ')[0] : 'General'}</span>
              ${difficultyBadges[w.difficulty] || ''}
              ${statusBadges[w.status] || ''}
            </div>

            <div class="dict-expand-section">
              <button class="btn-dict-toggle-ex">Xem câu ví dụ 📝</button>
              <div class="dict-example-box hidden">
                <p class="dict-ex-en"><strong>Ex:</strong> ${w.example || ''}</p>
                <p class="dict-ex-vn"><strong>Dịch:</strong> ${w.exampleTranslation || ''}</p>
              </div>
            </div>
          </div>
        `;
      }).join('');

      // Event binding inside vocabulary list
      container.querySelectorAll('.btn-dict-audio').forEach(btn => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const word = btn.getAttribute('data-word');
          if ('speechSynthesis' in window) {
            const utterance = new SpeechSynthesisUtterance(word);
            utterance.lang = 'en-US';
            utterance.rate = 0.85;
            window.speechSynthesis.cancel();
            window.speechSynthesis.speak(utterance);
          } else {
            window.themeController.showToast('Trình duyệt của bạn không hỗ trợ TTS', 'warning');
          }
        };
      });

      container.querySelectorAll('.btn-dict-toggle-ex').forEach(btn => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const box = btn.nextElementSibling;
          box.classList.toggle('hidden');
          btn.innerText = box.classList.contains('hidden') ? 'Xem câu ví dụ 📝' : 'Ẩn câu ví dụ 🙈';
        };
      });

      // Pagination rendering
      const paginationContainer = document.getElementById('vocab-pagination');
      let pagHTML = '';
      if (totalPages > 1) {
        pagHTML += `
          <button class="btn btn-secondary btn-small" id="btn-pag-prev" ${state.page === 1 ? 'disabled' : ''}>◀ Trước</button>
          <span class="pag-info">Trang <strong>${state.page}</strong> / ${totalPages} (${totalItems} từ)</span>
          <button class="btn btn-secondary btn-small" id="btn-pag-next" ${state.page === totalPages ? 'disabled' : ''}>Sau ▶</button>
        `;
      } else {
        pagHTML = `<span class="pag-info">Tìm thấy <strong>${totalItems}</strong> từ vựng</span>`;
      }
      paginationContainer.innerHTML = pagHTML;

      const btnPagPrev = document.getElementById('btn-pag-prev');
      if (btnPagPrev) {
        btnPagPrev.onclick = () => {
          state.page--;
          updateListUI();
          document.getElementById('vocab-search-panel-anchor').scrollIntoView({ behavior: 'smooth' });
        };
      }

      const btnPagNext = document.getElementById('btn-pag-next');
      if (btnPagNext) {
        btnPagNext.onclick = () => {
          state.page++;
          updateListUI();
          document.getElementById('vocab-search-panel-anchor').scrollIntoView({ behavior: 'smooth' });
        };
      }
    };

    // Master Layout for Search Page
    content.innerHTML = `
      <div class="vocab-dictionary-panel">
        <div class="dict-welcome-header" id="vocab-search-panel-anchor">
          <h1>📖 Tra Cứu Từ Vựng TOEIC</h1>
          <p>Khám phá và tra cứu toàn bộ 2000 từ vựng cốt lõi và cụm từ tiếng Anh công sở trong cơ sở dữ liệu học tập của bạn.</p>
        </div>

        <!-- Glassmorphism Filter Controls -->
        <div class="dict-controls-card glass-panel">
          <div class="dict-search-row">
            <input type="text" class="form-control" id="inp-dict-search" placeholder="Nhập từ tiếng Anh hoặc nghĩa tiếng Việt cần tìm..." value="${state.search}">
            <button class="btn btn-primary" id="btn-dict-clear">Xóa bộ lọc</button>
          </div>

          <div class="dict-filters-grid">
            <div class="filter-group">
              <label for="sel-dict-status">Trạng thái học</label>
              <select class="form-control" id="sel-dict-status">
                <option value="all" ${state.status === 'all' ? 'selected' : ''}>Tất cả trạng thái</option>
                <option value="unlearned" ${state.status === 'unlearned' ? 'selected' : ''}>⚪ Chưa học</option>
                <option value="learning" ${state.status === 'learning' ? 'selected' : ''}>🟡 Đang học</option>
                <option value="mastered" ${state.status === 'mastered' ? 'selected' : ''}>🟢 Đã thuộc</option>
              </select>
            </div>

            <div class="filter-group">
              <label for="sel-dict-day">Ngày học (1-60)</label>
              <select class="form-control" id="sel-dict-day">
                <option value="all" ${state.day === 'all' ? 'selected' : ''}>Tất cả các ngày</option>
                ${uniqueDays.map(d => `<option value="${d}" ${state.day === d ? 'selected' : ''}>${d}</option>`).join('')}
              </select>
            </div>

            <div class="filter-group">
              <label for="sel-dict-diff">Độ khó từ vựng</label>
              <select class="form-control" id="sel-dict-diff">
                <option value="all" ${state.difficulty === 'all' ? 'selected' : ''}>Tất cả độ khó</option>
                <option value="easy" ${state.difficulty === 'easy' ? 'selected' : ''}>🟢 Dễ</option>
                <option value="medium" ${state.difficulty === 'medium' ? 'selected' : ''}>🟡 Vừa</option>
                <option value="hard" ${state.difficulty === 'hard' ? 'selected' : ''}>🔴 Khó</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Dictionary Cards Container -->
        <div class="vocab-dictionary-grid" id="vocab-list-results"></div>

        <!-- Modern Pagination Bar -->
        <div class="dict-pagination-bar glass-panel" id="vocab-pagination"></div>
      </div>
    `;

    // Dynamic Filter Event Listeners
    const inpSearch = document.getElementById('inp-dict-search');
    let searchDebounce;
    inpSearch.oninput = () => {
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(() => {
        state.search = inpSearch.value;
        state.page = 1;
        updateListUI();
      }, 300);
    };

    document.getElementById('sel-dict-status').onchange = (e) => {
      state.status = e.target.value;
      state.page = 1;
      updateListUI();
    };

    document.getElementById('sel-dict-day').onchange = (e) => {
      state.day = e.target.value;
      state.page = 1;
      updateListUI();
    };

    document.getElementById('sel-dict-diff').onchange = (e) => {
      state.difficulty = e.target.value;
      state.page = 1;
      updateListUI();
    };

    document.getElementById('btn-dict-clear').onclick = () => {
      state.search = '';
      state.status = 'all';
      state.day = 'all';
      state.difficulty = 'all';
      state.page = 1;

      // Sync form fields
      document.getElementById('inp-dict-search').value = '';
      document.getElementById('sel-dict-status').value = 'all';
      document.getElementById('sel-dict-day').value = 'all';
      document.getElementById('sel-dict-diff').value = 'all';

      updateListUI();
    };

    // First load execution
    updateListUI();
  }

  renderExercises() {
    const content = document.getElementById('app-content');
    const user = window.db.getUser();
    const words = window.scheduler.getWordsForDay(user.currentActiveDay);

    const renderEx = () => {
      content.innerHTML = window.exerciseEngine.renderExerciseHTML();
      
      // Focus input field if present
      setTimeout(() => {
        const inp = document.getElementById('typing-input') || document.getElementById('listening-input') || document.getElementById('fill-blank-input');
        if (inp) inp.focus();
      }, 150);
      
      // Bind skip
      const skipBtn = document.getElementById('btn-skip-exercise');
      if (skipBtn) {
        skipBtn.onclick = () => {
          window.exerciseEngine.next();
        };
      }

      // Bind submit
      const submitBtn = document.getElementById('btn-submit-exercise');
      if (submitBtn) {
        submitBtn.onclick = () => {
          window.exerciseEngine.submitCurrent();
        };
      }
    };

    if (window.exerciseEngine.currentExercises && window.exerciseEngine.currentExercises.length > 0 && window.exerciseEngine.currentIndex < window.exerciseEngine.currentExercises.length) {
      renderEx();
      return;
    }

    content.innerHTML = `
      <div class="celebration-panel" style="max-width: 480px; margin: 3rem auto;">
        <span class="xp-icon" style="font-size: 3rem;">🤖</span>
        <h2 style="font-size: 1.8rem; margin: 1rem 0;">Luyện Tập Bài Tập AI</h2>
        <p style="color: var(--text-muted); font-size: 0.95rem; margin-bottom: 2rem;">Hệ thống AI OpenRouter sẽ tự động đọc danh sách từ vựng Ngày ${user.currentActiveDay} để biên soạn bộ câu hỏi cá nhân hóa cho bạn.</p>
        
        <div class="form-group" style="width: 100%; text-align: left; margin-bottom: 1.5rem;">
          <label for="exercise-count-input" style="font-weight: 700; font-size: 0.9rem;">Số lượng câu hỏi muốn làm:</label>
          <input type="number" id="exercise-count-input" class="input-field" value="10" min="3" max="30" style="text-align: center; font-weight: 700; font-size: 1.1rem; margin-top: 0.5rem;">
        </div>
        
        <button class="btn btn-primary btn-large" id="btn-start-exercise-session" style="width: 100%;">Bắt đầu luyện tập</button>
      </div>
    `;

    document.getElementById('btn-start-exercise-session').onclick = async () => {
      const countInput = document.getElementById('exercise-count-input');
      const count = Math.min(30, Math.max(3, parseInt(countInput.value) || 10));

      await window.exerciseEngine.initSession(words, null, count);

      renderEx();
    };
  }

  renderReading() {
    const user = window.db.getUser();
    const words = window.scheduler.getWordsForDay(user.currentActiveDay);

    // Collect previously completed days' words for context
    const completedDays = user.completedDays || [];
    let previousWords = [];
    completedDays.forEach(day => {
      if (day !== user.currentActiveDay) {
        previousWords = previousWords.concat(window.scheduler.getWordsForDay(day));
      }
    });

    const content = document.getElementById('app-content');
    content.innerHTML = `
      <div class="celebration-panel" style="max-width: 480px; margin: 3rem auto;">
        <span class="xp-icon" style="font-size: 3rem;">📚</span>
        <h2 style="font-size: 1.8rem; margin: 1rem 0;">Luyện Đọc Hiểu TOEIC</h2>
        <p style="color: var(--text-muted); font-size: 0.95rem; margin-bottom: 2rem;">Hệ thống AI sẽ nhận đầu vào là các từ khóa đã học Ngày ${user.currentActiveDay} (và các từ cũ đã hoàn thành) để biên soạn các đoạn văn TOEIC hoàn toàn mới độc đáo.</p>
        
        <div class="form-group" style="width: 100%; text-align: left; margin-bottom: 1.5rem;">
          <label for="reading-passage-count-input" style="font-weight: 700; font-size: 0.9rem;">Số lượng đoạn văn muốn đọc:</label>
          <input type="number" id="reading-passage-count-input" class="input-field" value="1" min="1" max="5" style="text-align: center; font-weight: 700; font-size: 1.1rem; margin-top: 0.5rem;">
        </div>
        
        <button class="btn btn-primary btn-large" id="btn-start-reading-session" style="width: 100%;">Bắt đầu đọc</button>
      </div>
    `;

    document.getElementById('btn-start-reading-session').onclick = async () => {
      const countInput = document.getElementById('reading-passage-count-input');
      const count = Math.min(5, Math.max(1, parseInt(countInput.value) || 1));

      await window.readingEngine.initSession(words, previousWords, count);
      content.innerHTML = window.readingEngine.renderReadingHTML();
    };
  }

  renderReview() {
    window.reviewEngine.initSession();
    const content = document.getElementById('app-content');
    content.innerHTML = window.reviewEngine.renderReviewHTML();
    
    // Bind click flip
    const card = document.getElementById('study-flashcard');
    if (card) {
      card.onclick = (e) => {
        if (e.target.closest('button') || e.target.closest('.btn-tts') || e.target.closest('.btn-tts-sentence') || e.target.closest('svg') || e.target.closest('path')) {
          return;
        }
        card.classList.toggle('flipped');
      };
    }
  }

  renderSchedule() {
    const content = document.getElementById('app-content');
    const user = window.db.getUser();
    const completedDays = user.completedDays || [];

    content.innerHTML = `
      <div class="schedule-panel">
        <h1 class="schedule-title">Lịch Trình Chi Tiết 60 Ngày</h1>
        <p class="schedule-subtitle">Tự động chia nội dung học cân đối. Hoàn thành ngày trước để mở khóa ngày sau.</p>
        
        <div class="schedule-grid">
          ${Array.from({ length: 60 }).map((_, idx) => {
            const dayNum = idx + 1;
            const isCompleted = completedDays.includes(dayNum);
            const isLocked = dayNum > 1 && !completedDays.includes(dayNum - 1) && dayNum !== user.currentActiveDay;
            const isActive = dayNum === user.currentActiveDay;
            const curriculum = window.scheduler.getDayCurriculum(dayNum);

            let statusClass = 'locked';
            if (isCompleted) statusClass = 'completed';
            else if (isActive) statusClass = 'active';
            else if (!isLocked) statusClass = 'unlocked';

            return `
              <div class="schedule-day-card ${statusClass}">
                <div class="schedule-day-header">
                  <span class="day-num-tag">Day ${dayNum}</span>
                  <span class="day-status-indicator">
                    ${isCompleted ? '✓ Đã xong' : (isLocked ? '🔒 Đang khóa' : (isActive ? '⚡ Hiện tại' : '🔓 Đã mở'))}
                  </span>
                </div>
                <h4 class="day-title">${curriculum.theme}</h4>
                <p class="day-words-meta">${curriculum.words.length} từ khóa TOEIC</p>
                <button class="btn btn-secondary btn-small ${isLocked ? 'disabled' : ''}" onclick="window.appRouter.launchSpecificDay(${dayNum})">
                  ${isCompleted ? 'Học lại' : 'Vào học'}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  launchSpecificDay(dayIndex) {
    const user = window.db.getUser();
    user.currentActiveDay = dayIndex;
    window.db.saveUser(user);
    window.themeController.showToast(`Đã chuyển đổi sang Ngày ${dayIndex}! ⚡`, 'info');
    window.location.hash = '#dashboard';
  }

  renderStatistics() {
    const history = window.db.getHistory();
    const vocab = window.db.getVocab();
    
    const countTotal = Object.keys(vocab).length;
    const countMastered = Object.values(vocab).filter(w => w.status === 'mastered').length;
    const countLearning = Object.values(vocab).filter(w => w.status === 'learning').length;
    const countReview = Object.values(vocab).filter(w => w.status === 'review').length;

    // Accuracy calculations
    const exercises = history.filter(h => h.type === 'exercise');
    const avgAccuracy = exercises.length > 0
      ? Math.round(exercises.reduce((sum, item) => sum + item.accuracy, 0) / exercises.length)
      : 0;

    // Finding weak words
    const weakWords = Object.values(vocab)
      .filter(w => w.failCount > 0)
      .sort((a, b) => b.failCount - a.failCount)
      .slice(0, 5);

    const content = document.getElementById('app-content');
    content.innerHTML = `
      <div class="statistics-panel">
        <h1 class="stats-title">Thống Kê Tiến Độ Học</h1>
        
        <div class="stats-metric-cards-grid">
          <div class="metric-card">
            <h4>Từ đã thuộc</h4>
            <h2>${countMastered}/${countTotal}</h2>
            <div class="metric-bar-outer"><div class="metric-bar-inner" style="width: ${Math.round((countMastered / countTotal) * 100)}%"></div></div>
          </div>
          <div class="metric-card">
            <h4>Đang luyện tập</h4>
            <h2>${countLearning}</h2>
            <div class="metric-bar-outer"><div class="metric-bar-inner" style="width: ${Math.round((countLearning / countTotal) * 100)}%; background: var(--accent-color);"></div></div>
          </div>
          <div class="metric-card">
            <h4>Tỉ lệ đúng trung bình</h4>
            <h2>${avgAccuracy}%</h2>
            <p>dựa trên các bài tập AI</p>
          </div>
        </div>

        <div class="charts-section-grid">
          <div class="dashboard-card chart-card">
            <h3>Tỉ lệ đúng 7 bài gần nhất</h3>
            <div class="chart-container-inner" style="height: 180px;">
              ${window.themeController.renderSVGAccuracyChart(history)}
            </div>
          </div>

          <div class="dashboard-card weak-words-card">
            <h3>5 từ vựng khó nhất (sai nhiều nhất)</h3>
            <div class="weak-words-list">
              ${weakWords.length > 0 ? weakWords.map(w => `
                <div class="weak-word-row">
                  <div>
                    <strong>${w.word}</strong> (${w.phonetic})
                    <p class="weak-word-mean">${w.vietnamese}</p>
                  </div>
                  <span class="fail-badge">Sai ${w.failCount} lần</span>
                </div>
              `).join('') : '<p class="no-data-txt">Tuyệt vời! Bạn chưa trả lời sai từ nào.</p>'}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  renderSettings() {
    const settings = window.db.getSettings();
    const user = window.db.getUser();

    const content = document.getElementById('app-content');
    content.innerHTML = `
      <div class="settings-panel">
        <h1 class="settings-title">Cài Đặt Hệ Thống</h1>
        
        <div class="settings-grid">
          <!-- API Keys and Models -->
          <div class="dashboard-card settings-card">
            <h3>Tích hợp AI OpenRouter <a href="https://openrouter.ai/workspaces/default/keys" target="_blank" style="color: var(--primary-color); font-size: 0.8rem; text-decoration: underline; margin-left: 10px;">Tạo API Key ở đây ↗</a></h3>
            <p class="settings-desc-text">Nhập API Key OpenRouter để kích hoạt chế độ tự động sinh bài tập và giải thích đáp án thông minh bằng AI thực tế.</p>
            
            <div class="form-group">
              <label for="settings-api-key">OpenRouter API Key:</label>
              <input type="password" id="settings-api-key" class="input-field" value="${settings.apiKey || ''}" placeholder="sk-or-v1-...">
            </div>

            <div class="form-group">
              <label for="settings-model">Chọn Model AI:</label>
              <select id="settings-model" class="input-field">
                ${(window.FREE_MODELS || []).map(m => `
                  <option value="${m.id}" ${settings.model === m.id ? 'selected' : ''}>${m.name} (Free)</option>
                `).join('')}
              </select>
            </div>

            <div class="form-group" style="flex-direction: row; align-items: center; gap: 10px;">
              <input type="checkbox" id="settings-sound" ${settings.soundEnabled ? 'checked' : ''}>
              <label for="settings-sound" style="margin-bottom: 0;">Bật hiệu ứng âm thanh game hóa</label>
            </div>

            <div style="display: flex; gap: 10px;">
              <button class="btn btn-primary" id="btn-save-settings">Lưu Cài Đặt</button>
              <button class="btn btn-secondary" id="btn-test-api">Kiểm tra kết nối (Test)</button>
            </div>
          </div>

          <!-- User Data Management -->
          <div class="dashboard-card settings-card">
            <h3>Quản lý dữ liệu học tập</h3>
            <p class="settings-desc-text">Xuất toàn bộ tiến độ học sang file JSON hoặc import để khôi phục tiến độ trên thiết bị khác.</p>
            
            <div class="form-group">
              <label for="settings-username">Tên người học:</label>
              <input type="text" id="settings-username" class="input-field" value="${user.name}">
            </div>
            
            <div class="settings-actions-buttons">
              <button class="btn btn-success" id="btn-export-data">Tải file sao lưu (JSON)</button>
              
              <div class="import-wrapper-btn">
                <button class="btn btn-secondary">Khôi phục sao lưu (Import)</button>
                <input type="file" id="input-import-data" accept=".json">
              </div>
            </div>

            <hr style="border: 0; border-top: 1px solid var(--border-color); margin: 1.5rem 0;">
            
            <div class="danger-zone">
              <h4>Vùng nguy hiểm</h4>
              <p class="danger-tip">Hành động này sẽ xóa hoàn toàn lịch sử làm bài, streak, từ vựng đã học và reset lộ trình về Ngày 1.</p>
              <button class="btn btn-danger" id="btn-reset-db">Xóa hết dữ liệu & Reset tiến độ</button>
            </div>
          </div>
        </div>
      </div>
    `;

    // Save settings binding
    document.getElementById('btn-save-settings').onclick = () => {
      const apiKeyVal = document.getElementById('settings-api-key').value;
      const modelVal = document.getElementById('settings-model').value;
      const soundVal = document.getElementById('settings-sound').checked;
      const nameVal = document.getElementById('settings-username').value;

      settings.apiKey = apiKeyVal;
      settings.model = modelVal;
      settings.soundEnabled = soundVal;
      window.db.saveSettings(settings);

      user.name = nameVal;
      window.db.saveUser(user);

      window.themeController.showToast('Đã lưu thành công cài đặt! ⚙️', 'success');
      this.updateHeaderUI();
    };

    // Test API key connection binding
    document.getElementById('btn-test-api').onclick = async () => {
      const apiKeyVal = document.getElementById('settings-api-key').value;
      const modelVal = document.getElementById('settings-model').value;
      if (!apiKeyVal) {
        window.themeController.showToast('Vui lòng nhập API Key trước khi kiểm tra!', 'danger');
        return;
      }
      
      if (window.themeController) {
        window.themeController.startLoading('Đang kiểm tra kết nối...', 'Đang gửi yêu cầu ping xác thực tới hệ thống OpenRouter...', 6);
      }

      try {
        const response = await window.aiEngine.callOpenRouter(
          apiKeyVal, 
          modelVal, 
          "You are a helpful assistant. Reply with only one word: OK", 
          "Test connection"
        );
        if (window.themeController) window.themeController.stopLoading();
        if (response && String(response).toLowerCase().includes('ok')) {
          window.themeController.showToast('Kết nối OpenRouter thành công! API hoạt động tốt. ✔️', 'success');
        } else {
          window.themeController.showToast('Kết nối thành công nhưng phản hồi không đúng cấu trúc mong muốn hoặc trống.', 'warning');
        }
      } catch (err) {
        if (window.themeController) window.themeController.stopLoading();
        let errorMsg = err.message;
        let details = '';
        if (errorMsg.includes(': ')) {
          details = errorMsg.split(': ').slice(1).join(': ');
        }
        if (errorMsg.includes('402')) {
          errorMsg = 'Lỗi 402 (Payment Required): Số dư tài khoản OpenRouter của bạn đang bằng 0$. OpenRouter yêu cầu tài khoản phải có số dư tối thiểu (ví dụ nạp $1) hoặc liên kết thẻ để chống spam ngay cả khi dùng model Free.';
        } else if (errorMsg.includes('401')) {
          errorMsg = 'Lỗi 401 (Unauthorized): API Key không hợp lệ hoặc đã hết hạn. Vui lòng kiểm tra lại Key trên OpenRouter hoặc xem có copy thừa khoảng trắng không.';
        }
        if (details) {
          errorMsg += `<br><br><strong>Chi tiết lỗi từ OpenRouter:</strong><br><code style="font-size:0.8rem; background:rgba(0,0,0,0.2); padding:2px 4px; border-radius:3px;">${details}</code>`;
        }
        window.themeController.showToast(errorMsg, 'danger');
      }
    };

    // Export progress data binding
    document.getElementById('btn-export-data').onclick = () => {
      const dataStr = window.db.exportData();
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = `toeic_study_backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      window.themeController.showToast('Xuất sao lưu dữ liệu thành công! 📤', 'success');
    };

    // Import progress data binding
    document.getElementById('input-import-data').onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        const res = window.db.importData(event.target.result);
        if (res.success) {
          window.themeController.showToast('Khôi phục tiến độ học tập thành công! 📥', 'success');
          setTimeout(() => {
            window.location.reload();
          }, 1500);
        } else {
          window.themeController.showToast(`Lỗi import: ${res.error}`, 'danger');
        }
      };
      reader.readAsText(file);
    };

    // Reset progress binding
    document.getElementById('btn-reset-db').onclick = () => {
      if (confirm('Bạn có chắc chắn muốn xóa toàn bộ tiến trình học tập? Hành động này không thể hoàn tác.')) {
        window.db.resetProgress();
        window.themeController.showToast('Đã reset toàn bộ hệ thống! ♻️', 'info');
        setTimeout(() => {
          window.location.hash = '#home';
          window.location.reload();
        }, 1500);
      }
    };
  }
}

window.appRouter = new AppRouter();

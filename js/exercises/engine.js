class ExerciseEngine {
  constructor() {
    this.currentExercises = [];
    this.currentIndex = 0;
    this.score = 0;
    this.startTime = 0;
    this.selectedOption = null;
    this.matchingLeftSelected = null;
    this.matchingRightSelected = null;
    this.reorderWords = [];
    this.reorderAnswer = [];
  }

  handleTextInput(element) {
    const btnSubmit = document.getElementById('btn-submit-exercise');
    if (btnSubmit) {
      if (element.value.trim().length > 0) {
        btnSubmit.classList.remove('disabled');
      } else {
        btnSubmit.classList.add('disabled');
      }
    }
  }

  async initSession(words, customSource = null, count = 10) {
    this.currentIndex = 0;
    this.score = 0;
    this.startTime = Date.now();
    this.selectedOption = null;
    
    if (customSource) {
      this.currentExercises = customSource.slice(0, count);
    } else {
      if (window.themeController) {
        window.themeController.startLoading('Đang biên soạn câu hỏi AI...', 'Hệ thống đang thu thập dữ liệu và thiết lập các câu hỏi cá nhân hóa.', 12);
      }
      
      try {
        const errorHistory = Object.values(window.db.getVocab()).filter(w => w.failCount > 0);
        this.currentExercises = await window.aiEngine.generateExercises(words, errorHistory, count);
      } catch (err) {
        console.error("Failed to generate exercises, using fallback:", err);
        this.currentExercises = window.aiEngine.getLocalMockExercises(words, count);
      } finally {
        if (window.themeController) {
          window.themeController.stopLoading();
        }
      }
    }

    this.totalUniqueQuestions = this.currentExercises.length;
    this.correctOnFirstAttempt = 0;
    this.answeredQuestions = new Set();
  }

  getCurrentExercise() {
    return this.currentExercises[this.currentIndex];
  }

  submitAnswer(userAnswer) {
    const ex = this.getCurrentExercise();
    const isCorrect = userAnswer.trim().toLowerCase() === ex.answer.trim().toLowerCase();
    
    if (!this.answeredQuestions.has(ex.question)) {
      this.answeredQuestions.add(ex.question);
      if (isCorrect) {
        this.correctOnFirstAttempt++;
      }
    }
    
    if (isCorrect) {
      this.score++;
      if (window.themeController) window.themeController.playCorrectSound();
    } else {
      if (window.themeController) window.themeController.playIncorrectSound();
      // Record failure on database for spaced repetition/weak word tracking
      const vocab = window.db.getVocab();
      // Find which word matches this question context if possible
      const matchingWord = Object.keys(vocab).find(word => ex.question.toLowerCase().includes(word) || ex.answer.toLowerCase() === word);
      if (matchingWord) {
        vocab[matchingWord].failCount = (vocab[matchingWord].failCount || 0) + 1;
        vocab[matchingWord].status = 'review';
        window.db.saveVocab(vocab);
      }
    }

    return {
      isCorrect,
      correctAnswer: ex.answer,
      explanation: ex.explanation,
      translation: ex.translation
    };
  }

  renderExerciseHTML() {
    const ex = this.getCurrentExercise();
    if (!ex) return `<p>Không có bài tập nào khả dụng.</p>`;

    const progressPercent = Math.round((this.currentIndex / this.currentExercises.length) * 100);

    let contentHTML = '';

    switch (ex.type) {
      case 'multiple_choice':
      case 'synonym':
      case 'antonym':
      case 'error_correction':
        contentHTML = this.renderMCQ(ex);
        break;
      case 'fill_blank':
        contentHTML = this.renderFillBlank(ex);
        break;
      case 'matching':
        contentHTML = this.renderMatching(ex);
        break;
      case 'reorder':
        contentHTML = this.renderReorder(ex);
        break;
      case 'typing':
        contentHTML = this.renderTyping(ex);
        break;
      case 'listening':
        contentHTML = this.renderListening(ex);
        break;
      default:
        contentHTML = this.renderMCQ(ex);
    }

    return `
      <div class="exercise-panel">
        <div class="exercise-header">
          <div class="exercise-progress">
            <span class="progress-label">Câu ${this.currentIndex + 1}/${this.currentExercises.length}</span>
            <div class="progress-bar-outer">
              <div class="progress-bar-inner" style="width: ${progressPercent}%"></div>
            </div>
            <span class="score-badge">Đúng: ${this.score}</span>
          </div>
        </div>

        <div class="exercise-card">
          <span class="exercise-type-tag">${this.getExerciseTypeLabel(ex.type)}</span>
          <div class="question-container">
            <h2 class="question-text">${ex.question}</h2>
          </div>
          
          <div class="exercise-body">
            ${contentHTML}
          </div>
        </div>

        <div class="feedback-panel hidden" id="exercise-feedback">
          <div class="feedback-status-banner">
            <span class="feedback-status-text">Chính xác!</span>
          </div>
          <div class="feedback-details">
            <p><strong>Nghĩa:</strong> <span id="feedback-translation"></span></p>
            <p><strong>Giải thích:</strong> <span id="feedback-explanation"></span></p>
          </div>
        </div>

        <div class="exercise-actions">
          <button class="btn btn-secondary" id="btn-skip-exercise">Bỏ qua</button>
          <button class="btn btn-primary disabled" id="btn-submit-exercise">Kiểm tra</button>
        </div>
      </div>
    `;
  }

  getExerciseTypeLabel(type) {
    const labels = {
      'fill_blank': 'Điền từ vào chỗ trống (Fill in the blank)',
      'multiple_choice': 'Chọn đáp án đúng (Multiple choice)',
      'matching': 'Nối nghĩa từ vựng (Word matching)',
      'reorder': 'Sắp xếp lại câu (Sentence reorder)',
      'listening': 'Luyện nghe viết từ (Listening practice)',
      'error_correction': 'Sửa lỗi ngữ pháp (Error correction)',
      'typing': 'Luyện viết từ vựng (Typing practice)',
      'synonym': 'Tìm từ đồng nghĩa (Synonym)',
      'antonym': 'Tìm từ trái nghĩa (Antonym)'
    };
    return labels[type] || 'Bài tập tổng hợp';
  }

  renderMCQ(ex) {
    return `
      <div class="options-grid">
        ${ex.options.map((opt, idx) => `
          <button class="option-btn" data-value="${opt}" onclick="window.exerciseEngine.selectOption(this)">
            <span class="option-marker">${String.fromCharCode(65 + idx)}</span>
            <span class="option-text">${opt}</span>
          </button>
        `).join('')}
      </div>
    `;
  }

  renderFillBlank(ex) {
    if (!ex.options || ex.options.length === 0) {
      const allWords = Object.values(window.db.getVocab()).map(w => w.word);
      const wrong = allWords.filter(w => w !== ex.answer).sort(() => Math.random() - 0.5).slice(0, 3);
      ex.options = [ex.answer, ...wrong].sort(() => Math.random() - 0.5);
    }
    return this.renderMCQ(ex);
  }

  renderTyping(ex) {
    return `
      <div class="input-form">
        <input type="text" class="input-field" id="typing-input" placeholder="Gõ chính xác từ tiếng Anh..." autocomplete="off" oninput="window.exerciseEngine.handleTextInput(this)" onkeydown="if(event.key === 'Enter' && this.value.trim().length > 0) { window.exerciseEngine.submitCurrent(); }">
        <p class="typing-tip">Nhập đầy đủ từ khóa dựa trên nghĩa đã cho.</p>
      </div>
    `;
  }

  renderListening(ex) {
    setTimeout(() => {
      window.vocabEngine.speak(ex.answer);
    }, 500);

    return `
      <div class="listening-box">
        <button class="btn btn-secondary btn-audio-repeat" onclick="window.vocabEngine.speak('${ex.answer.replace(/'/g, "\\'")}')">
          <svg class="speaker-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
            <path d="M13.5 4.06c0-1.336-1.616-2.005-2.56-1.06l-4.5 4.5H4.508c-1.141 0-2.063.922-2.063 2.063v4.874c0 1.141.922 2.063 2.063 2.063h1.932l4.5 4.5c.944.945 2.56.276 2.56-1.06V4.06z" />
          </svg>
          Phát lại âm thanh
        </button>
        <div class="input-form" style="margin-top: 1.5rem;">
          <input type="text" class="input-field" id="listening-input" placeholder="Nghe và gõ lại từ..." autocomplete="off" oninput="window.exerciseEngine.handleTextInput(this)" onkeydown="if(event.key === 'Enter' && this.value.trim().length > 0) { window.exerciseEngine.submitCurrent(); }">
        </div>
      </div>
    `;
  }

  renderMatching(ex) {
    // We match word to definition
    // For single MCQ style, options contains definitions, question has the word.
    return this.renderMCQ(ex);
  }

  renderReorder(ex) {
    // Split the question into words (shuffled)
    const rawWords = ex.question.split(' / ');
    this.reorderWords = [...rawWords].sort(() => Math.random() - 0.5);
    this.reorderAnswer = [];

    setTimeout(() => {
      this.bindReorderEvents();
    }, 100);

    return `
      <div class="reorder-zone">
        <div class="reorder-result-box" id="reorder-result">
          <span class="placeholder-text">Nhấp vào các từ bên dưới để ghép thành câu hoàn chỉnh...</span>
        </div>
        <div class="reorder-words-box" id="reorder-pool">
          ${this.reorderWords.map(w => `<button class="word-pill" data-word="${w}">${w}</button>`).join('')}
        </div>
      </div>
    `;
  }

  bindReorderEvents() {
    const pool = document.getElementById('reorder-pool');
    const result = document.getElementById('reorder-result');
    if (!pool || !result) return;

    pool.addEventListener('click', (e) => {
      const btn = e.target.closest('.word-pill');
      if (!btn) return;

      const word = btn.getAttribute('data-word');
      this.reorderAnswer.push(word);
      btn.style.display = 'none';

      this.updateReorderResult();
    });

    result.addEventListener('click', (e) => {
      const pill = e.target.closest('.word-pill-active');
      if (!pill) return;

      const word = pill.getAttribute('data-word');
      const idx = this.reorderAnswer.indexOf(word);
      if (idx !== -1) {
        this.reorderAnswer.splice(idx, 1);
      }

      // Restore in pool
      const poolBtn = pool.querySelector(`.word-pill[data-word="${word}"][style*="display: none"]`);
      if (poolBtn) poolBtn.style.display = 'inline-block';

      this.updateReorderResult();
    });
  }

  updateReorderResult() {
    const result = document.getElementById('reorder-result');
    const btnSubmit = document.getElementById('btn-submit-exercise');
    if (!result) return;

    if (this.reorderAnswer.length === 0) {
      result.innerHTML = `<span class="placeholder-text">Nhấp vào các từ bên dưới để ghép thành câu hoàn chỉnh...</span>`;
      btnSubmit.classList.add('disabled');
    } else {
      result.innerHTML = this.reorderAnswer.map(w => `<button class="word-pill-active" data-word="${w}">${w}</button>`).join(' ');
      
      if (this.reorderAnswer.length === this.reorderWords.length) {
        btnSubmit.classList.remove('disabled');
      } else {
        btnSubmit.classList.add('disabled');
      }
    }
  }

  selectOption(element) {
    // Clear other options
    const container = element.parentElement;
    container.querySelectorAll('.option-btn').forEach(btn => btn.classList.remove('selected'));
    
    element.classList.add('selected');
    this.selectedOption = element.getAttribute('data-value');

    const btnSubmit = document.getElementById('btn-submit-exercise');
    if (btnSubmit) btnSubmit.classList.remove('disabled');
  }

  submitCurrent() {
    const ex = this.getCurrentExercise();
    let answer = '';

    if (ex.type === 'multiple_choice' || ex.type === 'matching' || ex.type === 'synonym' || ex.type === 'antonym' || ex.type === 'error_correction' || ex.type === 'fill_blank') {
      answer = this.selectedOption || '';
    } else if (ex.type === 'typing') {
      const input = document.getElementById('typing-input');
      answer = input ? input.value : '';
    } else if (ex.type === 'listening') {
      const input = document.getElementById('listening-input');
      answer = input ? input.value : '';
    } else if (ex.type === 'reorder') {
      answer = this.reorderAnswer.join(' ');
    }

    const res = this.submitAnswer(answer);
    
    // Render feedback
    const fb = document.getElementById('exercise-feedback');
    const statusBanner = fb.querySelector('.feedback-status-banner');
    const statusText = fb.querySelector('.feedback-status-text');
    const translation = document.getElementById('feedback-translation');
    const explanation = document.getElementById('feedback-explanation');

    translation.innerText = res.translation;
    explanation.innerText = res.explanation;

    fb.classList.remove('hidden');

    if (res.isCorrect) {
      statusBanner.style.backgroundColor = 'var(--success-color)';
      statusText.innerText = 'Chính xác! (+10 XP)';
    } else {
      statusBanner.style.backgroundColor = 'var(--danger-color)';
      statusText.innerText = `Sai rồi! (Đã đưa câu này xuống cuối) - Đáp án là: ${res.correctAnswer}`;
      
      // Dynamic queue re-insertion
      this.currentExercises.push({
        ...ex
      });
    }

    // Toggle button to "Tiếp tục"
    const btnSubmit = document.getElementById('btn-submit-exercise');
    btnSubmit.innerText = 'Tiếp tục';
    btnSubmit.classList.remove('disabled');
    btnSubmit.onclick = () => {
      this.next();
    };

    // Disable input actions
    const optionsGrid = document.querySelector('.options-grid');
    if (optionsGrid) {
      optionsGrid.querySelectorAll('.option-btn').forEach(btn => {
        btn.disabled = true;
        if (btn.getAttribute('data-value') === res.correctAnswer) {
          btn.style.borderColor = 'var(--success-color)';
          btn.style.backgroundColor = 'rgba(76, 175, 80, 0.1)';
        } else if (btn.classList.contains('selected') && !res.isCorrect) {
          btn.style.borderColor = 'var(--danger-color)';
          btn.style.backgroundColor = 'rgba(244, 67, 54, 0.1)';
        }
      });
    }

    const typingInput = document.getElementById('typing-input');
    if (typingInput) typingInput.disabled = true;
    const listeningInput = document.getElementById('listening-input');
    if (listeningInput) listeningInput.disabled = true;
    const fillInput = document.getElementById('fill-blank-input');
    if (fillInput) fillInput.disabled = true;
  }

  next() {
    if (this.currentIndex < this.currentExercises.length - 1) {
      this.currentIndex++;
      this.selectedOption = null;
      // Refresh active page content
      if (window.appRouter) window.appRouter.renderCurrentRoute();
    } else {
      this.endSession();
    }
  }

  endSession() {
    const duration = Math.round((Date.now() - this.startTime) / 1000);
    const hist = window.db.logHistoryItem('exercise', this.score, this.currentExercises.length, duration);
    
    const accuracy = this.totalUniqueQuestions > 0 ? (this.correctOnFirstAttempt / this.totalUniqueQuestions) : 0;
    const isXPAwarded = accuracy >= 0.5;
    const earnedXP = isXPAwarded ? (this.correctOnFirstAttempt * 10 + 30) : 0;

    if (isXPAwarded) {
      window.db.addXP(earnedXP);
    }

    // Render summary UI in main container
    const content = document.getElementById('app-content');
    content.innerHTML = `
      <div class="celebration-panel">
        <h1 class="celebration-title">${isXPAwarded ? 'Hoàn thành bài tập! 🎉' : 'Cần cố gắng thêm! 🎯'}</h1>
        <p class="celebration-subtitle">Bạn đã luyện tập các bài tập hôm nay.</p>
        
        <div class="result-stats-card">
          <div class="result-stat-item">
            <span class="stat-val">${this.correctOnFirstAttempt}/${this.totalUniqueQuestions}</span>
            <span class="stat-lbl">Đúng (Lần đầu)</span>
          </div>
          <div class="result-stat-item">
            <span class="stat-val">${Math.round(accuracy * 100)}%</span>
            <span class="stat-lbl">Chính xác</span>
          </div>
          <div class="result-stat-item">
            <span class="stat-val">${duration}s</span>
            <span class="stat-lbl">Thời gian</span>
          </div>
        </div>

        <div class="xp-gain-card" style="${!isXPAwarded ? 'background: linear-gradient(135deg, #718096, #4a5568); color: #fff;' : ''}">
          <span class="xp-icon">⚡</span>
          <span class="xp-val">+${earnedXP} XP</span>
        </div>
        ${!isXPAwarded ? `<p style="color: var(--danger-color); font-weight: bold; margin-top: 0.5rem; text-align: center;">⚠️ Đạt tỷ lệ chính xác từ 50% trở lên để nhận XP!</p>` : ''}

        <div class="celebration-actions">
          <button class="btn btn-primary" onclick="window.location.hash = '#dashboard'">Về Dashboard</button>
        </div>
      </div>
    `;

    // Trigger dynamic confetti celebration if active
    if (isXPAwarded && window.themeController) window.themeController.triggerConfetti();

    // Reset session states
    this.currentExercises = [];
    this.currentIndex = 0;
  }
}

window.exerciseEngine = new ExerciseEngine();

class ReviewEngine {
  constructor() {
    this.dueWords = [];
    this.currentIndex = 0;
    this.currentQuestion = null;
    this.selectedOption = null;
    this.isAnswered = false;
  }

  initSession() {
    this.dueWords = window.scheduler.getDueReviewWords();
    this.currentIndex = 0;
    this.currentQuestion = null;
    this.selectedOption = null;
    this.isAnswered = false;
    this.loadNextQuestion();
  }

  getCurrentWord() {
    return this.dueWords[this.currentIndex];
  }

  loadNextQuestion() {
    const wordObj = this.getCurrentWord();
    if (!wordObj) {
      this.currentQuestion = null;
      return;
    }
    this.isAnswered = false;
    this.selectedOption = null;
    this.currentQuestion = this.generateReviewQuestion(wordObj);
  }

  generateReviewQuestion(wordObj) {
    const allWords = Object.values(window.db.getVocab());
    // 5 review types: EN to VN (MCQ), VN to EN (MCQ), VN to EN (Spelling Write), Part of Speech (MCQ), EN to VN (Write)
    const types = ['en_to_vn_mcq', 'vn_to_en_mcq', 'vn_to_en_write', 'pos_mcq', 'en_to_vn_write'];
    const type = types[Math.floor(Math.random() * types.length)];
    
    let questionText = '';
    let options = [];
    let answer = '';
    let promptLabel = '';

    const getWrongOptions = (correctVal, field = 'word') => {
      const list = allWords
        .filter(item => item[field] !== correctVal)
        .map(item => item[field])
        .sort(() => Math.random() - 0.5);
      return [...new Set(list)].slice(0, 3);
    };

    if (type === 'en_to_vn_mcq') {
      questionText = wordObj.word;
      promptLabel = 'Chọn nghĩa tiếng Việt chính xác của từ:';
      answer = wordObj.vietnamese;
      options = [wordObj.vietnamese, ...getWrongOptions(wordObj.vietnamese, 'vietnamese')];
      options.sort(() => Math.random() - 0.5);
    } else if (type === 'vn_to_en_mcq') {
      questionText = wordObj.vietnamese;
      promptLabel = 'Chọn từ tiếng Anh chính xác cho nghĩa trên:';
      answer = wordObj.word;
      options = [wordObj.word, ...getWrongOptions(wordObj.word, 'word')];
      options.sort(() => Math.random() - 0.5);
    } else if (type === 'vn_to_en_write') {
      questionText = wordObj.vietnamese;
      promptLabel = 'Nhập chính xác spelling từ tiếng Anh có nghĩa trên:';
      answer = wordObj.word;
      options = [wordObj.word];
    } else if (type === 'en_to_vn_write') {
      questionText = wordObj.word;
      promptLabel = 'Nhập nghĩa tiếng Việt chính xác của từ tiếng Anh trên:';
      answer = wordObj.vietnamese;
      options = [wordObj.vietnamese];
    } else { // pos_mcq
      questionText = wordObj.word;
      promptLabel = `Chọn từ loại (Part of Speech) chính xác của từ "${wordObj.word}":`;
      answer = wordObj.partOfSpeech;
      options = ['noun', 'verb', 'adjective', 'adverb'];
    }

    return {
      type,
      questionText,
      promptLabel,
      options,
      answer,
      wordObj
    };
  }

  submitAnswer() {
    if (this.isAnswered) return;

    const q = this.currentQuestion;
    let userAns = '';

    if (q.type === 'vn_to_en_write' || q.type === 'en_to_vn_write') {
      const input = document.getElementById('review-write-input');
      userAns = input ? input.value : '';
    } else {
      userAns = this.selectedOption || '';
    }

    this.isAnswered = true;
    let isCorrect = false;
    if (q.type === 'en_to_vn_write') {
      const cleanInput = userAns.trim().toLowerCase().normalize("NFC");
      const cleanCorrect = q.answer.trim().toLowerCase().normalize("NFC");
      isCorrect = cleanInput.length >= 2 && (cleanCorrect.includes(cleanInput) || cleanInput.includes(cleanCorrect));
    } else {
      isCorrect = userAns.trim().toLowerCase() === q.answer.trim().toLowerCase();
    }

    // Grade quality for SM-2 scheduler:
    // Quality 4 (Good) if correct, Quality 1 (Forgot) if wrong
    const quality = isCorrect ? 4 : 1;
    window.scheduler.updateWordRepetition(q.wordObj.word, quality);

    if (isCorrect) {
      if (window.themeController) window.themeController.playCorrectSound();
      window.db.addXP(8); // +8 XP
    } else {
      if (window.themeController) window.themeController.playIncorrectSound();
      // Re-insert failed word at the end of the review queue so they repeat it!
      this.dueWords.push(q.wordObj);
    }

    // Render feedback overlays
    const fb = document.getElementById('review-feedback');
    const statusBanner = fb.querySelector('.feedback-status-banner');
    const statusText = fb.querySelector('.feedback-status-text');
    const explanation = document.getElementById('review-explanation');

    explanation.innerText = `Nghĩa: ${q.wordObj.vietnamese}\nPhiên âm: ${q.wordObj.phonetic}\nVí dụ: ${q.wordObj.example}`;
    fb.classList.remove('hidden');

    if (isCorrect) {
      statusBanner.style.backgroundColor = 'var(--success-color)';
      statusText.innerText = 'Chính xác! (+8 XP)';
    } else {
      statusBanner.style.backgroundColor = 'var(--danger-color)';
      statusText.innerText = `Sai rồi! (Sẽ được ôn lại cuối buổi) - Đáp án: ${q.answer}`;
    }

    // Toggle button to "Tiếp tục"
    const btnSubmit = document.getElementById('btn-submit-review');
    btnSubmit.innerText = 'Tiếp tục';
    btnSubmit.classList.remove('disabled');
    btnSubmit.onclick = () => {
      this.next();
    };

    // Disable choices
    const optionsGrid = document.querySelector('.options-grid');
    if (optionsGrid) {
      optionsGrid.querySelectorAll('.option-btn').forEach(btn => {
        btn.disabled = true;
        const btnVal = btn.getAttribute('data-value').trim().toLowerCase();
        if (btnVal === q.answer.trim().toLowerCase()) {
          btn.style.borderColor = 'var(--success-color)';
          btn.style.backgroundColor = 'rgba(76, 175, 80, 0.1)';
        } else if (btn.classList.contains('selected') && !isCorrect) {
          btn.style.borderColor = 'var(--danger-color)';
          btn.style.backgroundColor = 'rgba(244, 67, 54, 0.1)';
        }
      });
    }

    const writeInput = document.getElementById('review-write-input');
    if (writeInput) writeInput.disabled = true;
  }

  next() {
    if (this.currentIndex < this.dueWords.length - 1) {
      this.currentIndex++;
      this.loadNextQuestion();
      if (window.appRouter) window.appRouter.renderCurrentRoute();
    } else {
      this.endSession();
    }
  }

  endSession() {
    window.db.logHistoryItem('review', this.dueWords.length, this.dueWords.length, 0);
    window.db.addXP(30);

    const content = document.getElementById('app-content');
    content.innerHTML = `
      <div class="celebration-panel">
        <h1 class="celebration-title">Ôn tập hoàn tất! 🧠</h1>
        <p class="celebration-subtitle">Hệ thống Spaced Repetition thông minh đã sắp xếp chu kỳ ôn tập tiếp theo cho bạn.</p>

        <div class="xp-gain-card">
          <span class="xp-icon">⚡</span>
          <span class="xp-val">+30 XP (Hoàn tất ôn tập)</span>
        </div>

        <div class="celebration-actions">
          <button class="btn btn-primary" onclick="window.location.hash = '#dashboard'">Về Dashboard</button>
        </div>
      </div>
    `;

    if (window.themeController) window.themeController.triggerConfetti();
  }

  selectOption(element) {
    if (this.isAnswered) return;
    
    const container = element.parentElement;
    container.querySelectorAll('.option-btn').forEach(btn => btn.classList.remove('selected'));
    
    element.classList.add('selected');
    this.selectedOption = element.getAttribute('data-value');

    const btnSubmit = document.getElementById('btn-submit-review');
    if (btnSubmit) btnSubmit.classList.remove('disabled');
  }

  renderReviewHTML() {
    const q = this.currentQuestion;
    if (!q) {
      return `
        <div class="empty-state-panel">
          <div class="empty-state-icon">🎉</div>
          <h2>Tuyệt vời! Không có từ nào cần ôn tập hôm nay.</h2>
          <p>Tất cả từ vựng đều được ghi nhớ tốt trong bộ não của bạn.</p>
          <button class="btn btn-primary" onclick="window.location.hash = '#dashboard'">Về Dashboard</button>
        </div>
      `;
    }

    const progressPercent = Math.round((this.currentIndex / this.dueWords.length) * 100);

    let contentHTML = '';
    if (q.type === 'vn_to_en_write' || q.type === 'en_to_vn_write') {
      contentHTML = `
        <div class="input-form">
          <input type="text" class="input-field" id="review-write-input" placeholder="${q.type === 'vn_to_en_write' ? 'Gõ từ tiếng Anh...' : 'Gõ nghĩa tiếng Việt...'}" autocomplete="off">
        </div>
      `;
      // Allow enter to check
      setTimeout(() => {
        const inp = document.getElementById('review-write-input');
        if (inp) {
          inp.focus();
          inp.oninput = () => {
            const btn = document.getElementById('btn-submit-review');
            if (inp.value.trim().length > 0) btn.classList.remove('disabled');
            else btn.classList.add('disabled');
          };
          inp.onkeydown = (e) => {
            if (e.key === 'Enter' && inp.value.trim().length > 0) {
              this.submitAnswer();
            }
          };
        }
      }, 100);
    } else {
      contentHTML = `
        <div class="options-grid">
          ${q.options.map((opt, idx) => `
            <button class="option-btn" data-value="${opt}" onclick="window.reviewEngine.selectOption(this)">
              <span class="option-marker">${String.fromCharCode(65 + idx)}</span>
              <span class="option-text">${opt}</span>
            </button>
          `).join('')}
        </div>
      `;
    }

    return `
      <div class="exercise-panel">
        <div class="exercise-header">
          <div class="exercise-progress">
            <span class="progress-label">Từ ôn tập ${this.currentIndex + 1}/${this.dueWords.length}</span>
            <div class="progress-bar-outer">
              <div class="progress-bar-inner" style="width: ${progressPercent}%"></div>
            </div>
          </div>
        </div>

        <div class="exercise-card">
          <span class="exercise-type-tag">SPACED REPETITION QUIZ</span>
          <p class="rating-instruction" style="margin-bottom: 0.5rem; font-weight: 700; color: var(--text-muted);">${q.promptLabel}</p>
          <div class="question-container">
            <h2 class="question-text" style="font-size: 2.2rem; text-align: center; color: var(--primary-color);">${q.questionText}</h2>
          </div>
          
          <div class="exercise-body">
            ${contentHTML}
          </div>
        </div>

        <div class="feedback-panel hidden" id="review-feedback">
          <div class="feedback-status-banner">
            <span class="feedback-status-text">Chính xác!</span>
          </div>
          <div class="feedback-details">
            <p style="white-space: pre-line;" id="review-explanation"></p>
          </div>
        </div>

        <div class="exercise-actions" style="margin-top: 1.5rem;">
          <button class="btn btn-secondary" onclick="window.location.hash = '#dashboard'">Thoát</button>
          <button class="btn btn-primary disabled" id="btn-submit-review" onclick="window.reviewEngine.submitAnswer()">Kiểm tra</button>
        </div>
      </div>
    `;
  }
}

window.reviewEngine = new ReviewEngine();

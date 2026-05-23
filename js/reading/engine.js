class ReadingEngine {
  constructor() {
    this.passages = [];
    this.currentPassageIndex = 0;
    this.currentPassage = null;
    this.questions = [];
    this.currentIndex = 0; // Question index for active passage
    this.score = 0;        // Score of the active passage
    this.totalScore = 0;   // Cumulative correct answers
    this.totalQuestionsCount = 0; // Cumulative questions
    this.timerInterval = null;
    this.elapsedSeconds = 0;
    this.startTime = 0;
    this.userAnswers = {}; // map of questionIdx => selectedOption
  }

  async initSession(words, previousWords = [], passageCount = 1) {
    this.passages = [];
    this.currentPassageIndex = 0;
    this.totalScore = 0;
    this.totalQuestionsCount = 0;
    this.currentPassage = null;
    this.questions = [];
    this.currentIndex = 0;
    this.score = 0;
    this.elapsedSeconds = 0;
    this.userAnswers = {};

    if (window.themeController) {
      window.themeController.startLoading(
        'Đang biên soạn đoạn văn...', 
        `AI đang sáng tác ${passageCount} đoạn văn TOEIC mới độc lập dựa trên từ vựng của bạn.`, 
        15
      );
    }

    try {
      for (let i = 0; i < passageCount; i++) {
        // Distribute words across multiple passages so each passage uses different keywords!
        const wordsSubset = words.slice(i * 5, (i + 1) * 5);
        const finalActiveWords = wordsSubset.length > 0 ? wordsSubset : words;
        
        const p = await window.aiEngine.generateReadingPassage(finalActiveWords, previousWords);
        this.passages.push(p);
      }
    } catch (err) {
      console.error("Failed to generate reading passages, using fallbacks:", err);
      // Fallback
      for (let i = 0; i < passageCount; i++) {
        const wordsSubset = words.slice(i * 5, (i + 1) * 5);
        const finalActiveWords = wordsSubset.length > 0 ? wordsSubset : words;
        this.passages.push(window.aiEngine.getLocalMockReading(finalActiveWords));
      }
    } finally {
      if (window.themeController) {
        window.themeController.stopLoading();
      }
    }

    if (this.passages.length > 0) {
      this.currentPassage = this.passages[0];
      this.questions = this.currentPassage.questions;
    }

    this.startTime = Date.now();
    this.startTimer();
  }

  startTimer() {
    if (this.timerInterval) clearInterval(this.timerInterval);
    this.elapsedSeconds = 0;
    
    this.timerInterval = setInterval(() => {
      this.elapsedSeconds++;
      const timerDisplay = document.getElementById('reading-timer-val');
      if (timerDisplay) {
        const mins = Math.floor(this.elapsedSeconds / 60);
        const secs = this.elapsedSeconds % 60;
        timerDisplay.innerText = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
      }
    }, 1000);
  }

  stopTimer() {
    if (this.timerInterval) clearInterval(this.timerInterval);
  }

  renderReadingHTML() {
    if (!this.currentPassage) return `<p>Không có bài đọc nào hôm nay.</p>`;

    // Format passage to bind popups to the bold focus words
    let formattedPassage = this.currentPassage.passage;
    const vocab = window.db.getVocab();
    
    // Replace <b>word</b> with interactive popups
    const parser = new RegExp('<b>(.*?)</b>', 'gi');
    formattedPassage = formattedPassage.replace(parser, (match, word) => {
      const cleanWord = word.trim().toLowerCase();
      const details = vocab[cleanWord] || { vietnamese: 'Từ vựng trọng tâm', phonetic: '/.../' };
      return `<span class="interactive-keyword" onclick="event.stopPropagation(); window.readingEngine.showKeywordPopup('${cleanWord}', this)">${word}<span class="keyword-tooltip"><strong>${cleanWord}</strong> ${details.phonetic}<br><em>${details.vietnamese}</em></span></span>`;
    });

    // Format passage: split into paragraphs by double newlines, clean internal single newlines, and wrap in <p>
    const paragraphs = formattedPassage.split(/\r?\n\r?\n/);
    const cleanedPassage = paragraphs.map(p => {
      const cleanP = p.replace(/\s+/g, ' ').trim();
      return `<p style="margin-bottom: 1.25rem; text-align: justify; line-height: 1.8;">${cleanP}</p>`;
    }).join('');

    // Render current progress banner if multiple passages
    const progressBanner = this.passages.length > 1 
      ? `<div class="reading-progress-tag" style="margin-bottom: 1rem; font-weight: 700; color: var(--primary-color);">Bài đọc ${this.currentPassageIndex + 1}/${this.passages.length}</div>`
      : '';

    return `
      <div class="reading-grid">
        <div class="reading-left-panel">
          <div class="reading-header-toolbar">
            <div>
              ${progressBanner}
              <h1 class="reading-title">${this.currentPassage.title}</h1>
            </div>
            <div class="reading-timer-badge">
              <span class="timer-icon">⏱️</span>
              <span id="reading-timer-val">00:00</span>
            </div>
          </div>
          <div class="reading-passage-card">
            <div class="passage-text-scroller">
              ${cleanedPassage}
            </div>
          </div>
          <p class="reading-instruction-tip">💡 Di chuột hoặc chạm vào các từ được highlight để tra nghĩa nhanh.</p>
        </div>

        <div class="reading-right-panel">
          <div class="reading-questions-scroller">
            <h2 class="questions-panel-header">Câu hỏi đọc hiểu</h2>
            ${this.questions.map((q, qIdx) => `
              <div class="reading-q-card" id="q-card-${qIdx}">
                <div class="q-card-title">
                  <span class="q-num-marker">Q${qIdx + 1}</span>
                  <span class="q-text">${q.question}</span>
                </div>
                <div class="reading-q-options">
                  ${q.options.map(opt => `
                    <button class="reading-opt-btn" data-qidx="${qIdx}" data-val="${opt}" onclick="window.readingEngine.selectQuestionOption(${qIdx}, '${opt.replace(/'/g, "\\'")}', this)">
                      ${opt}
                    </button>
                  `).join('')}
                </div>
                <div class="reading-q-explanation hidden" id="q-explanation-${qIdx}">
                  <div class="explanation-box-header">
                    <span class="status-indicator"></span>
                  </div>
                  <p class="explanation-desc"><strong>Giải thích:</strong> ${q.explanation}</p>
                </div>
              </div>
            `).join('')}
          </div>

          <div class="reading-actions">
            <button class="btn btn-primary" id="btn-submit-reading" onclick="window.readingEngine.submitReadingAnswers()">Nộp bài đọc</button>
          </div>
        </div>
      </div>
    `;
  }

  showKeywordPopup(word, element) {
    if (window.vocabEngine) {
      window.vocabEngine.speak(word);
    }
  }

  selectQuestionOption(qIdx, option, element) {
    // Clear other options in the same card
    const card = document.getElementById(`q-card-${qIdx}`);
    card.querySelectorAll('.reading-opt-btn').forEach(btn => btn.classList.remove('selected'));
    
    element.classList.add('selected');
    this.userAnswers[qIdx] = option;
  }

  submitReadingAnswers() {
    this.stopTimer();

    // Check answers
    let correctCount = 0;
    this.questions.forEach((q, idx) => {
      const userAns = this.userAnswers[idx] || '';
      const isCorrect = userAns.trim().toLowerCase() === q.answer.trim().toLowerCase();
      
      const card = document.getElementById(`q-card-${idx}`);
      const expl = document.getElementById(`q-explanation-${idx}`);
      const statusIndicator = expl.querySelector('.status-indicator');

      expl.classList.remove('hidden');

      if (isCorrect) {
        correctCount++;
        statusIndicator.innerText = '✅ Chính xác!';
        statusIndicator.style.color = 'var(--success-color)';
      } else {
        statusIndicator.innerText = `❌ Sai rồi! Đáp án: ${q.answer}`;
        statusIndicator.style.color = 'var(--danger-color)';
      }

      // Highlight options
      card.querySelectorAll('.reading-opt-btn').forEach(btn => {
        btn.disabled = true;
        const optVal = btn.getAttribute('data-val').trim().toLowerCase();
        if (optVal === q.answer.trim().toLowerCase()) {
          btn.style.borderColor = 'var(--success-color)';
          btn.style.backgroundColor = 'rgba(76, 175, 80, 0.1)';
        } else if (btn.classList.contains('selected') && !isCorrect) {
          btn.style.borderColor = 'var(--danger-color)';
          btn.style.backgroundColor = 'rgba(244, 67, 54, 0.1)';
        }
      });
    });

    // Render Vietnamese Translation below English passage
    const translationText = this.currentPassage.translation || 'Bản dịch đang được cập nhật...';
    const transParagraphs = translationText.split(/\r?\n\r?\n/);
    const cleanedTranslation = transParagraphs.map(p => {
      const cleanP = p.replace(/\s+/g, ' ').trim();
      return `<p style="margin-bottom: 1.0rem; text-align: justify; line-height: 1.8;">${cleanP}</p>`;
    }).join('');

    const leftPanel = document.querySelector('.reading-left-panel');
    if (leftPanel) {
      if (!document.getElementById('reading-translation-card')) {
        const transCard = document.createElement('div');
        transCard.id = 'reading-translation-card';
        transCard.className = 'reading-passage-card';
        transCard.style.marginTop = '1.5rem';
        transCard.style.borderLeft = '4px solid var(--primary-color)';
        transCard.style.animation = 'slideDown 0.4s ease';
        
        transCard.innerHTML = `
          <h3 style="font-size: 1.05rem; font-family: var(--font-display); margin-bottom: 0.75rem; color: var(--primary-color);">🇻🇳 Bản dịch Tiếng Việt (Vietnamese Translation)</h3>
          <div class="passage-text-scroller" style="max-height: 250px;">
            ${cleanedTranslation}
          </div>
        `;
        
        const tip = leftPanel.querySelector('.reading-instruction-tip');
        if (tip) {
          leftPanel.insertBefore(transCard, tip);
        } else {
          leftPanel.appendChild(transCard);
        }
      }
    }

    this.score = correctCount;
    this.totalScore += correctCount;
    this.totalQuestionsCount += this.questions.length;

    // Change action button to "Đoạn văn tiếp theo" or "Hoàn thành"
    const actionBtn = document.getElementById('btn-submit-reading');
    const isLastPassage = this.currentPassageIndex === this.passages.length - 1;

    if (!isLastPassage) {
      actionBtn.innerText = 'Đoạn văn tiếp theo';
      actionBtn.onclick = () => {
        this.loadNextPassage();
      };
    } else {
      actionBtn.innerText = 'Hoàn thành tất cả bài đọc';
      actionBtn.onclick = () => {
        this.endSession();
      };
    }
  }

  loadNextPassage() {
    this.currentPassageIndex++;
    this.currentPassage = this.passages[this.currentPassageIndex];
    this.questions = this.currentPassage.questions;
    this.currentIndex = 0;
    this.score = 0;
    this.userAnswers = {};

    const content = document.getElementById('app-content');
    content.innerHTML = this.renderReadingHTML();
    this.startTimer();
  }

  endSession() {
    const duration = Math.round((Date.now() - this.startTime) / 1000);
    window.db.logHistoryItem('reading', this.totalScore, this.totalQuestionsCount, duration, {
      passageCount: this.passages.length
    });

    const accuracy = this.totalQuestionsCount > 0 ? (this.totalScore / this.totalQuestionsCount) : 0;
    const isXPAwarded = accuracy >= 0.5;
    const earnedXP = isXPAwarded ? (this.totalScore * 20 + 40) : 0;

    if (isXPAwarded) {
      window.db.addXP(earnedXP);
    }

    // Summary screen
    const content = document.getElementById('app-content');
    content.innerHTML = `
      <div class="celebration-panel">
        <h1 class="celebration-title">${isXPAwarded ? 'Luyện đọc thành công! 📚' : 'Cần cố gắng thêm! 📚'}</h1>
        <p class="celebration-subtitle">Bạn đã hoàn tất lộ trình đọc hiểu TOEIC hôm nay.</p>
        
        <div class="result-stats-card">
          <div class="result-stat-item">
            <span class="stat-val">${this.totalScore}/${this.totalQuestionsCount}</span>
            <span class="stat-lbl">Câu đúng</span>
          </div>
          <div class="result-stat-item">
            <span class="stat-val">${Math.round(accuracy * 100)}%</span>
            <span class="stat-lbl">Chính xác</span>
          </div>
          <div class="result-stat-item">
            <span class="stat-val">${Math.floor(duration / 60)}m ${duration % 60}s</span>
            <span class="stat-lbl">Tổng thời gian</span>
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

    if (isXPAwarded && window.themeController) window.themeController.triggerConfetti();
  }
}

window.readingEngine = new ReadingEngine();

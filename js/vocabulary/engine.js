class VocabularyEngine {
  constructor() {
    this.currentWords = [];
    this.currentIndex = 0;
  }

  speak(word) {
    if (!window.speechSynthesis) {
      console.warn("TTS is not supported in this browser.");
      return;
    }
    window.speechSynthesis.cancel(); // cancel any active speeches
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = 'en-US';
    utterance.rate = 0.9; // slightly slower for clear pronunciation
    window.speechSynthesis.speak(utterance);
  }

  initStudySession(words) {
    const isSameSession = this.currentWords && this.currentWords.length === words.length && this.currentWords.every((w, i) => w.word === words[i].word);
    this.currentWords = words;
    if (!isSameSession || this.currentIndex >= words.length) {
      this.currentIndex = 0;
    }
    
    // Set words as 'learning' status initially if 'unlearned'
    const vocab = window.db.getVocab();
    let updated = false;
    words.forEach(w => {
      if (vocab[w.word] && vocab[w.word].status === 'unlearned') {
        vocab[w.word].status = 'learning';
        updated = true;
      }
    });
    if (updated) {
      window.db.saveVocab(vocab);
    }
  }

  getCurrentWord() {
    return this.currentWords[this.currentIndex];
  }

  nextWord() {
    if (this.currentIndex < this.currentWords.length - 1) {
      this.currentIndex++;
      return true;
    }
    return false; // ended
  }

  prevWord() {
    if (this.currentIndex > 0) {
      this.currentIndex--;
      return true;
    }
    return false;
  }

  markWordState(word, quality) {
    // Quality 4-5 is marked correct (mastered/interval updated)
    // Quality 0-2 is marked incorrect (requires review)
    window.scheduler.updateWordRepetition(word, quality);
    window.db.addXP(5); // 5 XP per word rated
  }

  renderFlashcardHTML(wordObj) {
    return `
      <div class="card-container" id="study-flashcard">
        <div class="flashcard-inner">
          <!-- Front -->
          <div class="flashcard-front">
            <span class="badge difficulty-${wordObj.difficulty}">${wordObj.difficulty.toUpperCase()}</span>
            <h1 class="vocab-word">${wordObj.word}</h1>
            <div class="phonetic-container">
              <span class="phonetic">${wordObj.phonetic}</span>
              <button class="btn-tts" onclick="event.stopPropagation(); window.vocabEngine.speak('${wordObj.word.replace(/'/g, "\\'")}')" aria-label="Speak word">
                <svg class="speaker-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M13.5 4.06c0-1.336-1.616-2.005-2.56-1.06l-4.5 4.5H4.508c-1.141 0-2.063.922-2.063 2.063v4.874c0 1.141.922 2.063 2.063 2.063h1.932l4.5 4.5c.944.945 2.56.276 2.56-1.06V4.06zM17.78 7.72a.75.75 0 011.06 0 8.25 8.25 0 010 11.66.75.75 0 11-1.06-1.06 6.75 6.75 0 000-9.54.75.75 0 010-1.06z" />
                  <path d="M15.66 10.16a.75.75 0 011.06 0 4.25 4.25 0 010 6.01.75.75 0 11-1.06-1.06 2.75 2.75 0 000-3.89.75.75 0 010-1.06z" />
                </svg>
              </button>
            </div>
            <span class="part-of-speech">${wordObj.partOfSpeech}</span>
            <p class="flip-tip">Chạm hoặc click để lật thẻ xem nghĩa</p>
          </div>
          <!-- Back -->
          <div class="flashcard-back">
            <span class="badge status-${wordObj.status}">${wordObj.status.toUpperCase()}</span>
            <h2 class="vietnamese-definition">${wordObj.vietnamese}</h2>
            <div class="details-section">
              <p class="detail-item"><strong>Ví dụ:</strong> <span class="english-example">${wordObj.example}</span></p>
              <p class="detail-item"><strong>Đồng nghĩa:</strong> ${wordObj.synonym}</p>
              <p class="detail-item"><strong>Trái nghĩa:</strong> ${wordObj.antonym}</p>
            </div>
            <button class="btn-tts-sentence" onclick="event.stopPropagation(); window.vocabEngine.speak('${wordObj.example.replace(/'/g, "\\'")}')">
              Nghe câu ví dụ
            </button>
            <p class="flip-tip">Click để lật lại mặt trước</p>
          </div>
        </div>
      </div>
    `;
  }
}

window.vocabEngine = new VocabularyEngine();

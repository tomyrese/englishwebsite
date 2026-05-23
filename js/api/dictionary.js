class DictionaryAPI {
  constructor() {
    this.CACHE_KEY = 'toeic_dictionary_cache';
    if (!localStorage.getItem(this.CACHE_KEY)) {
      localStorage.setItem(this.CACHE_KEY, JSON.stringify({}));
    }
  }

  getCache() {
    return JSON.parse(localStorage.getItem(this.CACHE_KEY)) || {};
  }

  saveCache(cache) {
    localStorage.setItem(this.CACHE_KEY, JSON.stringify(cache));
  }

  async fetchWordDefinition(word) {
    const cleanWord = word.trim().toLowerCase();
    const cache = this.getCache();

    if (cache[cleanWord]) {
      return cache[cleanWord];
    }

    try {
      const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${cleanWord}`);
      if (!response.ok) {
        throw new Error('Word not found in online dictionary API');
      }
      const data = await response.json();
      const parsed = this.parseAPIResponse(cleanWord, data);
      
      // Cache the result
      cache[cleanWord] = parsed;
      this.saveCache(cache);
      return parsed;
    } catch (error) {
      console.warn(`Dictionary API fallback for word "${word}":`, error.message);
      return this.getLocalFallback(cleanWord);
    }
  }

  parseAPIResponse(word, data) {
    const entry = data[0] || {};
    
    // Find phonetics
    let phonetic = '';
    if (entry.phonetic) {
      phonetic = entry.phonetic;
    } else if (entry.phonetics && entry.phonetics.length > 0) {
      const ph = entry.phonetics.find(p => p.text);
      phonetic = ph ? ph.text : '';
    }

    // Find audio
    let audio = '';
    if (entry.phonetics && entry.phonetics.length > 0) {
      const audObj = entry.phonetics.find(p => p.audio && p.audio.trim() !== '');
      if (audObj) {
        audio = audObj.audio;
      }
    }

    // Find meanings
    let partOfSpeech = 'noun';
    let definition = '';
    let example = '';
    let synonyms = [];
    let antonyms = [];

    if (entry.meanings && entry.meanings.length > 0) {
      const meaning = entry.meanings[0];
      partOfSpeech = meaning.partOfSpeech || 'noun';
      
      if (meaning.definitions && meaning.definitions.length > 0) {
        definition = meaning.definitions[0].definition || '';
        example = meaning.definitions[0].example || '';
      }

      if (meaning.synonyms) synonyms = meaning.synonyms.slice(0, 5);
      if (meaning.antonyms) antonyms = meaning.antonyms.slice(0, 5);
    }

    // Lookup translation in local seed data if available
    let vietnamese = 'Nghĩa của từ';
    const seeded = (window.SEED_VOCABULARY || []).find(w => w.word.toLowerCase() === word);
    if (seeded) {
      vietnamese = seeded.vietnamese;
    }

    return {
      word,
      phonetic: phonetic || '/.../',
      partOfSpeech,
      vietnamese,
      definition,
      example: example || `No example available for the word: ${word}.`,
      audio,
      synonym: synonyms.join(', ') || 'None',
      antonym: antonyms.join(', ') || 'None',
      difficulty: seeded ? seeded.difficulty : 'medium'
    };
  }

  getLocalFallback(word) {
    const seeded = (window.SEED_VOCABULARY || []).find(w => w.word.toLowerCase() === word);
    if (seeded) {
      return {
        word: seeded.word,
        phonetic: seeded.phonetic,
        partOfSpeech: seeded.partOfSpeech,
        vietnamese: seeded.vietnamese,
        definition: `Vietnamese meaning: ${seeded.vietnamese}`,
        example: seeded.example,
        audio: '',
        synonym: seeded.synonym || 'None',
        antonym: seeded.antonym || 'None',
        difficulty: seeded.difficulty
      };
    }
    
    // Total fallback if not even in seed
    return {
      word,
      phonetic: '/.../',
      partOfSpeech: 'noun',
      vietnamese: `Từ mới: ${word}`,
      definition: 'Chưa có định nghĩa chi tiết.',
      example: `Hãy dùng chức năng AI để tìm hiểu sâu về từ: ${word}.`,
      audio: '',
      synonym: 'None',
      antonym: 'None',
      difficulty: 'medium'
    };
  }
}

window.dictionaryApi = new DictionaryAPI();

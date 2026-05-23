// TOEIC AI Assistant Module using OpenRouter API
const FREE_MODELS = [
  { id: 'openrouter/free', name: 'OpenRouter Free Auto-Router' },
  { id: 'google/gemma-4-31b-it:free', name: 'Gemma 4 31B' },
  { id: 'deepseek/deepseek-v4-flash:free', name: 'DeepSeek V4 Flash' },
  { id: 'nvidia/nemotron-3-super-120b-a12b:free', name: 'Nemotron 3 Super 120B' },
  { id: 'openai/gpt-oss-120b:free', name: 'GPT OSS 120B' },
  { id: 'arcee-ai/trinity-large-thinking:free', name: 'Trinity Large Thinking' },
  { id: 'nvidia/nemotron-3-nano-30b-a3b:free', name: 'Nemotron 3 Nano 30B' },
  { id: 'minimax/minimax-m2.5:free', name: 'MiniMax M2.5' }
];

window.FREE_MODELS = FREE_MODELS;

class OpenRouterAI {
  constructor() {
    this.apiUrl = 'https://openrouter.ai/api/v1/chat/completions';
    this.fallbackData = {
      exercises: [
        {
          type: "fill_blank",
          question: "The research department will _______ with the marketing team on the new campaign.",
          options: ["collaborate", "postpone", "terminate", "evict"],
          answer: "collaborate",
          explanation: "Collaborate means to work together with others on a common project.",
          translation: "Bộ phận nghiên cứu sẽ hợp tác với đội ngũ marketing trong chiến dịch mới."
        }
      ],
      reading: {
        title: "Strategic Corporate Expansion Plan",
        passage: "To: All Operations Staff\nFrom: Executive Committee\nSubject: Office Consolidation and Strategy\n\nFollowing the annual performance <b>evaluation</b> of all departments, the leadership has decided to <b>implement</b> several structural adjustments starting next quarter. Our primary goal is to <b>optimize</b> our workflow and increase general <b>productivity</b>.",
        translation: "Gửi tới: Toàn bộ nhân viên vận hành\nTừ: Ban giám đốc điều hành\nChủ đề: Hợp nhất văn phòng và chiến lược\n\nSau đợt đánh giá hiệu suất hàng năm của tất cả các bộ phận, ban lãnh đạo đã quyết định thực hiện một số điều chỉnh cấu trúc bắt đầu từ quý tới. Mục tiêu chính của chúng tôi là tối ưu hóa quy trình làm việc và tăng năng suất chung.",
        keywords: ["evaluation", "implement", "optimize", "productivity"],
        questions: [
          {
            question: "What is the primary objective of the corporate adjustments?",
            options: ["To optimize workflow and boost productivity", "To expand the executive board"],
            answer: "To optimize workflow and boost productivity",
            explanation: "The text states: 'Our primary goal is to optimize our workflow and increase general productivity.'"
          }
        ]
      }
    };
  }

  getModels() {
    return FREE_MODELS;
  }

  // Unified callAI helper incorporating AbortController 30s timeout and a 3-retry attempt loop
  async callOpenRouter(apiKey, model, systemPrompt, userPrompt) {
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey.trim()}`
    };

    const body = JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.7
    });

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout limit

        const res = await fetch(this.apiUrl, {
          method: 'POST',
          headers,
          body,
          signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (!res.ok) {
          let errorText = '';
          try {
            const errData = await res.json();
            errorText = errData.error?.message || JSON.stringify(errData);
          } catch {
            try {
              errorText = await res.text();
            } catch { }
          }
          const detailSuffix = errorText ? `: ${errorText}` : '';
          if (res.status === 402 || res.status === 401) {
            throw new Error(`OpenRouter API responded with HTTP ${res.status}${detailSuffix}`);
          }
          continue;
        }

        const data = await res.json();
        const content = data.choices?.[0]?.message?.content;
        if (!content) continue;

        try {
          return JSON.parse(this.extractJSON(content));
        } catch {
          return content;
        }
      } catch (err) {
        if (err.message.includes('HTTP 402') || err.message.includes('HTTP 401')) {
          throw err;
        }
        if (attempt === 2) {
          throw new Error(`Yêu cầu AI thất bại sau 3 lần thử lại: ${err.message}`);
        }
      }
    }
    throw new Error('Yêu cầu AI thất bại hoặc phản hồi trống sau 3 lần thử lại (AI request failed or returned empty response after 3 retries)');
  }

  async generateExercises(learnedWords, errorWords = [], count = 10) {
    const settings = window.db.getSettings();
    if (!settings.apiKey) {
      console.log("No API Key configured. Generating offline mock exercises.");
      return this.getLocalMockExercises(learnedWords, count);
    }

    const wordsText = learnedWords.slice(0, 15).map(w => `- ${w.word}: ${w.vietnamese}`).join('\n');
    const errorText = errorWords.slice(0, 5).map(w => w.word).join(', ');

    const systemPrompt = `Bạn là giảng viên bản xứ luyện thi TOEIC chuyên nghiệp. Hãy SÁNG TÁC HOÀN TOÀN MỚI chính xác ${count} bài tập trắc nghiệm và câu hỏi từ vựng tự nhiên, bám sát cấu trúc đề thi TOEIC Part 5 thực tế.
Tuyệt đối KHÔNG viết các câu bị lỗi ngữ pháp hay chắp vá cơ học. Các câu hỏi trắc nghiệm phải rõ ràng, phân biệt được phương án đúng/sai một cách rõ rệt.
Các loại bài tập được phép thiết kế:
1. "fill_blank": Điền từ phù hợp nhất vào chỗ trống trong câu công sở (chỗ trống kí hiệu là _______).
2. "multiple_choice": Chọn từ tiếng Anh đúng dựa trên ngữ cảnh hoặc định nghĩa tiếng Việt.
3. "matching": Chọn nghĩa tiếng Việt chính xác của từ tiếng Anh.
4. "typing": Gõ từ tiếng Anh chuẩn xác dựa trên định nghĩa tiếng Việt và ngữ cảnh.

Trả về định dạng JSON hợp lệ hoàn chỉnh, tuyệt đối KHÔNG có văn bản giải thích nào khác ngoài JSON, cấu trúc mảng JSON chính xác như sau:
[
  {
    "type": "fill_blank | multiple_choice | matching | typing",
    "question": "Nội dung câu hỏi tiếng Anh tự nhiên",
    "options": ["Đáp án A", "Đáp án B", "Đáp án C", "Đáp án D"],
    "answer": "Đáp án đúng chính xác nhất (phải trùng khớp hoàn toàn với một trong các options)",
    "explanation": "Giải thích ngắn gọn tại sao đúng bằng tiếng Việt",
    "translation": "Bản dịch tiếng Việt hoàn chỉnh của toàn bộ câu hỏi và câu ví dụ"
  }
]`;

    const userPrompt = `Hãy sáng tác ${count} bài tập TOEIC tự nhiên từ các từ vựng này:\n${wordsText}\n\nCác từ hay làm sai cần chú ý:\n${errorText || 'Không có'}\n\nChỉ trả về JSON.`;

    try {
      const response = await this.callOpenRouter(settings.apiKey, settings.model, systemPrompt, userPrompt);
      if (typeof response === 'string') {
        return JSON.parse(this.extractJSON(response));
      }
      return response;
    } catch (e) {
      console.warn("OpenRouter API error. Using offline fallback:", e.message);
      return this.getLocalMockExercises(learnedWords, count);
    }
  }

  async generateReadingPassage(activeWords, previousWords = []) {
    const settings = window.db.getSettings();
    if (!settings.apiKey) {
      console.log("No API Key configured. Generating offline mock reading passage.");
      return this.getLocalMockReading(activeWords);
    }

    const activeText = activeWords.slice(0, 8).map(w => `- ${w.word} (${w.partOfSpeech}): ${w.vietnamese}`).join('\n');
    const previousText = previousWords.slice(0, 10).map(w => w.word).join(', ');

    const systemPrompt = `Bạn là chuyên gia thiết kế đề thi TOEIC bản xứ xuất sắc. Hãy SÁNG TÁC HOÀN TOÀN MỚI một đoạn văn tiếng Anh công sở thực tế (ví dụ: email nội bộ, thông báo chính thức, ghi nhớ memo, bản tin công ty, quảng cáo, báo cáo tài chính) khoảng 150-250 từ.
Nhiệm vụ của bạn là NHẬN ĐẦU VÀO là các từ khóa đã học dưới đây, sau đó tự do sáng tạo ra một cốt truyện, tình huống thực tế hoàn toàn mới và viết một văn bản sinh động, tự nhiên nhất.
Tuyệt đối KHÔNG sử dụng lại bất kỳ cấu trúc rập khuôn nào từ trước (như "Dear All Department Members," hay "Strategic Corporate Expansion Plan" hay "Following the annual performance..."). Hãy nghĩ ra những tình huống ngẫu nhiên, phong phú (ví dụ: email mời ăn trưa, xử lý sự cố thiết bị văn phòng, thư cảm ơn đối tác, giới thiệu sản phẩm mới, thông báo về cuộc khảo sát,...).
Đoạn văn bắt buộc phải lồng ghép và bôi đậm các từ khóa trọng tâm của ngày hôm nay bằng thẻ <b>từ_khóa</b> (viết liền trong dòng chữ, không được xuống hàng):
${activeWords.slice(0, 8).map(w => w.word).join(', ')}

Ngoài ra, hãy lồng ghép một cách tự nhiên (không bắt buộc bôi đậm) một số từ khóa đã học từ các ngày trước để giúp người học ôn tập lại:
${previousText || 'Không có'}

Sau đó, hãy dịch toàn bộ đoạn văn đã sáng tác sang tiếng Việt mượt mà, tự nhiên và chuyên nghiệp nhất.
Cuối cùng, hãy thiết kế đúng 3 câu hỏi đọc hiểu trắc nghiệm bằng tiếng Anh dựa sát trên nội dung đoạn văn, kèm theo 4 phương án lựa chọn (A, B, C, D) thông minh và giải thích chi tiết đáp án bằng tiếng Việt.
Trả về định dạng JSON hợp lệ hoàn chỉnh, tuyệt đối KHÔNG có văn bản giải thích nào khác ngoài JSON, cấu trúc chính xác như sau:
{
  "title": "Tiêu đề đoạn văn tự do sáng tạo độc đáo",
  "passage": "Nội dung đoạn văn dạng văn bản, bôi đậm từ khóa trọng tâm bằng <b>keyword</b>",
  "translation": "Bản dịch nghĩa tiếng Việt hoàn chỉnh của đoạn văn trên",
  "keywords": ["keyword1", "keyword2"],
  "questions": [
    {
      "question": "Nội dung câu hỏi đọc hiểu thông minh bằng tiếng Anh",
      "options": ["A", "B", "C", "D"],
      "answer": "Đáp án chính xác nhất",
      "explanation": "Giải thích chi tiết tại sao đúng bằng tiếng Việt"
    }
  ]
}`;

    const userPrompt = `Hãy sáng tác đoạn văn TOEIC mới độc đáo và câu hỏi đọc hiểu dựa trên các từ vựng sau:\n\nTừ vựng hôm nay:\n${activeText}\n\nTừ vựng cũ ôn tập:\n${previousText || 'Không có'}\n\nChỉ trả về JSON.`;

    try {
      const response = await this.callOpenRouter(settings.apiKey, settings.model, systemPrompt, userPrompt);
      if (typeof response === 'string') {
        return JSON.parse(this.extractJSON(response));
      }
      return response;
    } catch (e) {
      console.warn("OpenRouter API error. Using offline fallback:", e.message);
      return this.getLocalMockReading(activeWords);
    }
  }

  extractJSON(str) {
    const firstBracket = str.indexOf('{');
    const firstSquare = str.indexOf('[');
    let startIdx = -1;
    let endIdx = -1;

    if (firstBracket !== -1 && (firstSquare === -1 || firstBracket < firstSquare)) {
      startIdx = firstBracket;
      endIdx = str.lastIndexOf('}');
    } else if (firstSquare !== -1) {
      startIdx = firstSquare;
      endIdx = str.lastIndexOf(']');
    }

    if (startIdx !== -1 && endIdx !== -1) {
      return str.substring(startIdx, endIdx + 1);
    }
    return str;
  }

  getLocalMockExercises(learnedWords, count = 10) {
    if (!learnedWords || learnedWords.length === 0) {
      return this.fallbackData.exercises.slice(0, count);
    }

    const mocks = [];
    const pool = [...learnedWords].sort(() => Math.random() - 0.5);
    const allWords = Object.values(window.db.getVocab());

    for (let i = 0; i < count; i++) {
      const w = pool[i % pool.length];
      const type = ['fill_blank', 'multiple_choice', 'matching', 'typing', 'listening'][i % 5];

      let question = '';
      let options = [];
      let answer = '';
      let explanation = '';
      let translation = '';

      const getWrongOptions = (correctVal, field = 'word') => {
        const list = allWords
          .filter(item => item[field] !== correctVal)
          .map(item => item[field])
          .sort(() => Math.random() - 0.5);
        return [...new Set(list)].slice(0, 3);
      };

      if (type === 'fill_blank') {
        const blankedSentence = w.example.replace(new RegExp('\\b' + w.word + '\\b', 'gi'), '_______');
        question = blankedSentence;
        answer = w.word;
        options = [w.word, ...getWrongOptions(w.word)];
        options.sort(() => Math.random() - 0.5);
        explanation = `Trong ngữ cảnh câu này, từ '${w.word}' (${w.partOfSpeech}) mang ý nghĩa '${w.vietnamese}' là phù hợp nhất.`;
        translation = w.exampleTranslation ? `Dịch nghĩa câu ví dụ: ${w.exampleTranslation}` : `Dịch nghĩa: ${w.example}`;
      } else if (type === 'multiple_choice') {
        question = `Which English word matches the meaning: "${w.vietnamese}"?`;
        answer = w.word;
        options = [w.word, ...getWrongOptions(w.word)];
        options.sort(() => Math.random() - 0.5);
        explanation = `'${w.word}' có nghĩa chính xác là '${w.vietnamese}'.`;
        translation = `Tìm từ tiếng Anh thích hợp cho nghĩa tiếng Việt: "${w.vietnamese}"`;
      } else if (type === 'matching') {
        question = `Chọn nghĩa tiếng Việt đúng cho từ vựng: "${w.word}" (${w.partOfSpeech})`;
        answer = w.vietnamese;
        options = [w.vietnamese, ...getWrongOptions(w.vietnamese, 'vietnamese')];
        options.sort(() => Math.random() - 0.5);
        explanation = `'${w.word}' có nghĩa tiếng Việt chính xác là '${w.vietnamese}'.`;
        translation = `Nghĩa của từ: ${w.word} = ${w.vietnamese}`;
      } else if (type === 'typing') {
        question = `Hãy gõ lại spelling chính xác của từ có nghĩa: "${w.vietnamese}"`;
        options = [w.word];
        answer = w.word;
        explanation = `Spelling chuẩn xác: '${w.word}' (Phiên âm: ${w.phonetic}).`;
        translation = w.exampleTranslation ? `Câu ví dụ minh họa: ${w.example}\n(Dịch nghĩa: ${w.exampleTranslation})` : `Kiểm tra từ vựng.`;
      } else {
        question = `Nghe phát âm từ vựng và gõ lại từ chính xác:`;
        options = [w.word];
        answer = w.word;
        explanation = `Phát âm chuẩn xác của từ khóa '${w.word}'.`;
        translation = w.exampleTranslation ? `Câu ví dụ minh họa: ${w.example}\n(Dịch nghĩa: ${w.exampleTranslation})` : `Luyện nghe phát âm.`;
      }

      mocks.push({ type, question, options, answer, explanation, translation });
    }

    return mocks;
  }

  getLocalMockReading(learnedWords) {
    const pool = (learnedWords && learnedWords.length >= 3)
      ? learnedWords.slice(0, 5)
      : Object.values(window.db.getVocab()).slice(0, 5);

    if (pool.length === 0) {
      return this.fallbackData.reading;
    }

    const title = "Daily Office Operations Update";
    const passageParts = ["Dear Team,\n\n"];
    const translationParts = ["Kính gửi cả đội,\n\n"];
    const keywords = [];

    pool.forEach((w) => {
      keywords.push(w.word);
      let cleanSentence = w.example.trim();
      if (!cleanSentence.endsWith('.')) cleanSentence += '.';
      
      const wordRegex = new RegExp(`\\b(${w.word}|${w.word}s|${w.word}ed|${w.word}ing)\\b`, 'gi');
      const boldedSentence = cleanSentence.replace(wordRegex, '<b>$1</b>');
      passageParts.push(boldedSentence);

      let trans = w.exampleTranslation || w.example;
      if (!trans.endsWith('.')) trans += '.';
      translationParts.push(trans);
    });

    passageParts.push("\n\nPlease review these guidelines carefully.\n\nBest regards,\nOperations Director.");
    translationParts.push("\n\nVui lòng xem xét kỹ các hướng dẫn này.\n\nTrân trọng,\nGiám đốc Vận hành.");

    const passage = passageParts.join(' ');
    const translation = translationParts.join(' ');

    const questions = pool.slice(0, 3).map((w) => {
      const vocabList = Object.values(window.db.getVocab());
      const wrongOptions = vocabList
        .filter(item => item.word !== w.word)
        .map(item => item.vietnamese)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);
      
      const options = [w.vietnamese, ...wrongOptions].sort(() => Math.random() - 0.5);

      return {
        question: `According to the memo, what is the contextual definition of "${w.word}"?`,
        options: options,
        answer: w.vietnamese,
        explanation: `Trong ngữ cảnh đoạn thông báo trên, từ '${w.word}' biểu thị nghĩa: '${w.vietnamese}'.`
      };
    });

    return {
      title,
      passage,
      translation,
      keywords,
      questions
    };
  }
}

window.aiEngine = new OpenRouterAI();

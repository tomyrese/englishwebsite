class ThemeUIController {
  constructor() {
    this.initTheme();
    this.audioContext = null;
  }

  initTheme() {
    const settings = window.db.getSettings();
    document.documentElement.setAttribute('data-theme', settings.theme || 'light');
    this.loadingInterval = null;
  }

  startLoading(title = 'Đang xử lý...', desc = 'Hệ thống đang chuẩn bị dữ liệu...', duration = 8) {
    const overlay = document.getElementById('loading-overlay');
    const titleEl = document.getElementById('loader-title');
    const descEl = document.getElementById('loader-desc');
    const barEl = document.getElementById('loader-progress-bar');
    const percentEl = document.getElementById('loader-percent');

    if (!overlay) return;

    if (titleEl) titleEl.innerText = title;
    if (descEl) descEl.innerText = desc;
    if (barEl) barEl.style.width = '0%';
    if (percentEl) percentEl.innerText = '0%';

    overlay.classList.add('active');

    if (this.loadingInterval) clearInterval(this.loadingInterval);

    let progress = 0;
    const totalSteps = duration * 10;
    const stepTime = 100;
    
    this.loadingInterval = setInterval(() => {
      progress += (95 / totalSteps);
      if (progress > 95) progress = 95;
      
      const rounded = Math.round(progress);
      if (barEl) barEl.style.width = `${rounded}%`;
      if (percentEl) percentEl.innerText = `${rounded}%`;
      
      if (descEl) {
        if (rounded > 75) {
          descEl.innerText = 'Đang tối ưu cấu trúc dữ liệu câu hỏi...';
        } else if (rounded > 50) {
          descEl.innerText = 'Đang phân tích chuyên sâu các từ vựng TOEIC...';
        } else if (rounded > 25) {
          descEl.innerText = 'Đang kết nối OpenRouter API để tạo đề bài...';
        }
      }
    }, stepTime);
  }

  stopLoading() {
    if (this.loadingInterval) {
      clearInterval(this.loadingInterval);
      this.loadingInterval = null;
    }

    const overlay = document.getElementById('loading-overlay');
    const barEl = document.getElementById('loader-progress-bar');
    const percentEl = document.getElementById('loader-percent');

    if (!overlay) return;

    if (barEl) barEl.style.width = '100%';
    if (percentEl) percentEl.innerText = '100%';

    setTimeout(() => {
      overlay.classList.remove('active');
    }, 450);
  }

  toggleTheme() {
    const settings = window.db.getSettings();
    settings.theme = settings.theme === 'dark' ? 'light' : 'dark';
    window.db.saveSettings(settings);
    document.documentElement.setAttribute('data-theme', settings.theme);
  }

  initAudio() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
  }

  playCorrectSound() {
    const settings = window.db.getSettings();
    if (!settings.soundEnabled) return;
    
    try {
      this.initAudio();
      const ctx = this.audioContext;
      
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      // Rising pleasant chord arpeggio
      const now = ctx.currentTime;
      osc.type = 'triangle';
      
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.setValueAtTime(659.25, now + 0.08); // E5
      osc.frequency.setValueAtTime(783.99, now + 0.16); // G5
      osc.frequency.setValueAtTime(1046.50, now + 0.24); // C6
      
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.15, now + 0.05);
      gain.gain.setValueAtTime(0.15, now + 0.3);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      
      osc.start(now);
      osc.stop(now + 0.45);
    } catch (e) {
      console.warn("Failed to play synthesized audio:", e);
    }
  }

  playIncorrectSound() {
    const settings = window.db.getSettings();
    if (!settings.soundEnabled) return;

    try {
      this.initAudio();
      const ctx = this.audioContext;
      
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      const now = ctx.currentTime;
      osc.type = 'sawtooth';
      
      osc.frequency.setValueAtTime(220, now); // A3
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.25); // slide down to A2
      
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      
      osc.start(now);
      osc.stop(now + 0.35);
    } catch (e) {
      console.warn("Failed to play synthesized audio:", e);
    }
  }

  triggerConfetti() {
    // Beautiful particles burst
    const container = document.body;
    const colors = ['#4CAF50', '#2196F3', '#9C27B0', '#FFEB3B', '#FF5722', '#FF4081'];
    
    for (let i = 0; i < 60; i++) {
      const p = document.createElement('div');
      p.className = 'confetti-particle';
      
      const x = Math.random() * 100; // viewport width %
      const size = Math.random() * 8 + 6;
      const col = colors[Math.floor(Math.random() * colors.length)];
      
      p.style.left = `${x}%`;
      p.style.width = `${size}px`;
      p.style.height = `${size}px`;
      p.style.backgroundColor = col;
      p.style.animationDelay = `${Math.random() * 0.5}s`;
      p.style.animationDuration = `${Math.random() * 1.5 + 1.5}s`;
      
      container.appendChild(p);
      
      setTimeout(() => {
        p.remove();
      }, 3000);
    }
  }

  showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <span class="toast-text">${message}</span>
    `;
    document.body.appendChild(toast);
    
    setTimeout(() => {
      toast.classList.add('active');
    }, 50);

    setTimeout(() => {
      toast.classList.remove('active');
      setTimeout(() => {
        toast.remove();
      }, 300);
    }, 3000);
  }

  renderSVGAccuracyChart(history) {
    if (!history || history.length === 0) {
      return `<p class="no-data-txt">Chưa có đủ lịch sử hoạt động để vẽ biểu đồ.</p>`;
    }

    const recent = history.slice(-7); // show last 7 attempts
    const width = 450;
    const height = 180;
    const padding = 30;

    const points = recent.map((item, idx) => {
      const x = padding + (idx * (width - padding * 2)) / Math.max(1, recent.length - 1);
      const y = height - padding - (item.accuracy * (height - padding * 2)) / 100;
      return { x, y, ...item };
    });

    const dStr = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

    return `
      <svg viewBox="0 0 ${width} ${height}" class="native-svg-chart">
        <!-- Grid lines -->
        <line x1="${padding}" y1="${padding}" x2="${width - padding}" y2="${padding}" stroke="var(--border-color)" stroke-dasharray="4" />
        <line x1="${padding}" y1="${(height - padding * 2) / 2 + padding}" x2="${width - padding}" y2="${(height - padding * 2) / 2 + padding}" stroke="var(--border-color)" stroke-dasharray="4" />
        <line x1="${padding}" y1="${height - padding}" x2="${width - padding}" y2="${height - padding}" stroke="var(--border-color)" />
        
        <!-- Y-Axis labels -->
        <text x="5" y="${padding + 5}" class="svg-axis-lbl">100%</text>
        <text x="5" y="${(height - padding * 2) / 2 + padding + 5}" class="svg-axis-lbl">50%</text>
        <text x="5" y="${height - padding + 5}" class="svg-axis-lbl">0%</text>
        
        <!-- Graph Path -->
        ${points.length > 1 ? `<path d="${dStr}" fill="none" stroke="var(--primary-color)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />` : ''}
        
        <!-- Target Points -->
        ${points.map(p => `
          <circle cx="${p.x}" cy="${p.y}" r="5" fill="var(--accent-color)" stroke="var(--card-bg)" stroke-width="2" class="chart-point">
            <title>${p.type.toUpperCase()}: ${p.accuracy}%</title>
          </circle>
        `).join('')}

        <!-- X-Axis Labels -->
        ${points.map((p, idx) => `
          <text x="${p.x}" y="${height - 10}" text-anchor="middle" class="svg-axis-lbl">${p.type.substr(0, 4)}</text>
        `).join('')}
      </svg>
    `;
  }
}

window.themeController = new ThemeUIController();

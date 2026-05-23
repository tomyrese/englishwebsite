# 🎓 TOEIC 60-Day Study Companion: Gamified & AI-Powered

Ứng dụng học tiếng Anh TOEIC cá nhân hóa **60 ngày**, hoàn toàn chạy offline trong trình duyệt của bạn (local-first) với dữ liệu cơ sở lên tới **2000+ từ vựng** chuyên nghiệp. Ứng dụng sử dụng **LocalStorage** làm cơ sở dữ liệu chính và kết hợp trí tuệ nhân tạo **AI (OpenRouter)** để tự động sáng tạo đề đọc hiểu thực tế và 10 loại bài tập luyện đa dạng kèm giải thích chi tiết đáp án.

---

## ⚡ Các Tính Năng Nổi Bật

1. **Lộ Trình Tự Động 60 Ngày**:
   - Phân chia cân đối **2000+ từ khóa TOEIC chuyên nghiệp** (gồm từ khóa cốt lõi và các cụm từ ghép công sở thực tế) theo 60 ngày học với các chủ đề phong phú (Office Operations, Business Meetings, Corporate Finance, Logistics, HR, IT...).
   - Mỗi ngày học đi kèm chuỗi nhiệm vụ toàn diện: Ôn tập từ cũ (Spaced Repetition), Học từ vựng mới, Luyện bài tập AI, Luyện đọc hiểu TOEIC đa đoạn và làm Mini Test cuối ngày.
2. **Luyện Đọc Hiểu AI Đa Đoạn (Multi-Passage AI Reading)**:
   - Cho phép người dùng tùy chọn số lượng đoạn văn muốn sinh ra để đọc hiểu (từ 1 đến 5 đoạn văn).
   - AI được cung cấp raw-inputs gồm từ vựng hôm nay và các từ vựng cũ đã hoàn thành để **tự do sáng tác bối cảnh hoàn toàn mới** (email nội bộ, thông báo chính thức, ghi nhớ memo, bản tin công ty...) mà không rập khuôn hay lặp lại tiêu đề cũ.
   - Bản dịch tiếng Việt song song hiển thị ngay bên dưới sau khi nộp bài để tra cứu đối chiếu.
3. **Bài Tập Trắc Nghiệm & Luyện Viết AI Tương Tác**:
   - Tự động biên soạn các dạng câu hỏi TOEIC Part 5 chuyên nghiệp: Điền từ vào chỗ trống (chọn A B C D), Chọn từ theo nghĩa, Nối từ vựng, Luyện viết (Typing) và Nghe viết chính tả (Listening).
   - Tích hợp tính năng **bấm kiểm tra tức thì** cho các bài nhập từ vựng ngay khi người học gõ ký tự, kèm tự động autofocus cursor nâng cao trải nghiệm gõ.
4. **Spaced Repetition (Thuật Thuật SM-2)**:
   - Tự động theo dõi chất lượng ghi nhớ từng từ vựng và tự động lên lịch nhắc nhở ôn từ cũ sau các chu kỳ tối ưu: 1 ngày, 3 ngày, 7 ngày, 14 ngày.
5. **Gamification Game Hóa Hấp Dẫn**:
   - Tích lũy điểm kinh nghiệm (XP) nâng cấp level và duy trì Streak học tập mỗi ngày.
   - XP chỉ được cộng khi hoàn thành bài đọc/bài tập đạt tỉ lệ chính xác từ **50% trở lên** để đảm bảo động lực thực tế.
   - Hệ thống **Achievements (Huy hiệu vinh danh)** mở rộng lên tới 500, 1000 và 2000 từ vựng đã thuộc.
6. **Bộ Khởi Chạy Tự Động (Continuous Windows Launcher)**:
   - File khởi động nhanh `run.bat` tự động phát hiện, giải phóng các tiến trình chiếm dụng cổng 3000 và chạy server liên tục.
   - Tích hợp bộ log HTTP GET/POST theo thời gian thực và mã màu trực quan trong console.

---

## 📁 Cấu Trúc Thư Mục Dự Án

```
/
├── index.html               # Khung ứng dụng SPA & Quản lý PWA
├── run.bat                  # Bộ khởi chạy tự động port-kill & chạy server
├── server.js                # Static Web Server tích hợp real-time HTTP Logger
├── manifest.json            # Cấu hình PWA cài đặt ứng dụng
├── sw.js                    # Service Worker quản lý bộ nhớ đệm Offline
├── README.md                # Hướng dẫn sử dụng dự án
├── css/
│   └── styles.css           # CSS giao diện Glassmorphism hiện đại (Light/Dark themes)
└── js/
    ├── app.js               # SPA Router điều hướng và logic hiển thị các màn hình
    ├── data/
    │   └── vocabulary.js    # Bộ từ vựng 2000 từ TOEIC chuyên nghiệp & generator
    ├── storage/
    │   └── database.js      # Hệ quản trị localStorage (XP, Streak, Lịch sử, Achievements)
    ├── api/
    │   └── dictionary.js    # Tra từ từ điển API Dictionary & Caching local
    ├── ai/
    │   └── openrouter.js    # Tích hợp AI OpenRouter & Fallback offline generator
    ├── schedule/
    │   └── scheduler.js     # Thuật toán Spaced Repetition SM-2 & Quản lý lộ trình 60 ngày
    ├── vocabulary/
    │   └── engine.js        # Engine học từ vựng (Flashcard, 3D flip card, TTS phát âm)
    ├── exercises/
    │   └── engine.js        # Engine quản lý bài tập tương tác & kiểm tra tức thì
    ├── reading/
    │   └── engine.js        # Engine đọc hiểu đa đoạn, timer, chấm điểm & bản dịch
    ├── review/
    │   └── engine.js        # Giao diện ôn tập lặp lại ngắt quãng
    └── ui/
        └── theme.js         # Quản lý giao diện, đổi theme, tạo âm thanh & vẽ đồ thị SVG
```

---

## 🚀 Hướng Dẫn Sử Dụng

### Khởi chạy bằng Bộ khởi động nhanh `run.bat` (Windows)
1. Click đúp chuột trực tiếp vào file **`run.bat`** ở thư mục dự án.
2. File script sẽ tự động kiểm tra cổng 3000, đóng các tiến trình chiếm dụng nếu có và khởi động server.
3. Mở trình duyệt và truy cập: **`http://localhost:3000`**
4. Giữ nguyên cửa sổ console để theo dõi các log HTTP GET/POST được in ra theo thời gian thực mỗi khi bạn thao tác học tập.

### Cài đặt PWA lên màn hình điện thoại / máy tính
- **Trên Google Chrome (Desktop)**: Nhìn lên thanh địa chỉ, click vào biểu tượng cài đặt (icon màn hình tải xuống) để cài đặt ứng dụng.
- **Trên iOS Safari**: Mở trang web, nhấn nút Share ➡️ Chọn **Thêm vào màn hình chính (Add to Home Screen)**.

---

## 🛠️ Hướng Dẫn Kích Hoạt Tính Năng AI Thực Tế (Tùy chọn)
1. Đăng ký tài khoản miễn phí và lấy khóa API tại [OpenRouter](https://openrouter.ai/).
2. Mở ứng dụng TOEIC 60D ➡️ Chọn mục **Cài đặt hệ thống**.
3. Nhập khóa API của bạn vào ô **OpenRouter API Key** và chọn mô hình AI (Khuyên dùng `Gemma 4` hoặc `DeepSeek V4 Flash` để đạt chất lượng và tốc độ tối ưu).
4. Nhấn **Lưu cài đặt** là bạn đã kích hoạt hệ thống sinh đề đọc hiểu và bài tập trắc nghiệm bằng AI thực tế!

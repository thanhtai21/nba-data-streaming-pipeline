# 🏀 NBA Reddit Analytics - Big Data Streaming Pipeline

Dự án phân tích tương tác cộng đồng NBA trên Reddit sử dụng Big Data streaming với **Redpanda Kafka**, **Apache Spark**, **Machine Learning**, và **React Dashboard**.

## 📋 Mục Lục

- [Tổng Quan](#tổng-quan)
- [Kiến Trúc Hệ Thống](#kiến-trúc-hệ-thống)
- [Công Nghệ Sử Dụng](#công-nghệ-sử-dụng)
- [Yêu Cầu Hệ Thống](#yêu-cầu-hệ-thống)
- [Cài Đặt và Cấu Hình](#cài-đặt-và-cấu-hình)
- [Hướng Dẫn Chạy Manual](#hướng-dẫn-chạy-manual)
- [API Documentation](#api-documentation)
- [Cấu Trúc Dự Án](#cấu-trúc-dự-án)
- [Troubleshooting](#troubleshooting)

---

## 🎯 Tổng Quan

Hệ thống phân tích real-time các bài viết và bình luận từ các subreddit NBA (r/NBA, r/Basketball) để:

- **Thu thập dữ liệu streaming** từ Reddit API
- **Xử lý Big Data** với Spark Structured Streaming
- **Phân tích sentiment** bằng NLP (Natural Language Processing)
- **Dự đoán viral trends** sử dụng Machine Learning
- **Trực quan hóa** qua Dashboard web hiện đại

---

## 🏗️ Kiến Trúc Hệ Thống

```
┌─────────────────┐
│  Reddit API     │
│  (r/NBA, etc)   │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Reddit Collector│ (Python Producer)
│   PRAW + Kafka  │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   Redpanda      │ (Kafka-compatible Streaming)
│   (Topics)      │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Spark Streaming │ (Processing + NLP)
│  - Sentiment    │
│  - Aggregation  │
│  - ML Prediction│
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│    Storage      │ (Distributed File System)
│   (JSON/Parquet)│
└────────┬────────┘
         │
         ▼
┌─────────────────┐        ┌──────────────┐
│   Backend API   │◄───────│   Frontend   │
│    (FastAPI)    │        │   (React)    │
└─────────────────┘        └──────────────┘
```

---

## 🛠️ Công Nghệ Sử Dụng

### Backend & Processing
- **Redpanda**: Kafka-compatible streaming platform
- **Apache Spark 3.5**: Structured Streaming + MLlib
- **Python 3.11**: Core language
- **PRAW**: Python Reddit API Wrapper
- **NLTK & TextBlob**: NLP và Sentiment Analysis
- **scikit-learn**: Machine Learning models

### API & Frontend
- **FastAPI**: High-performance REST API
- **React 18**: Modern frontend framework
- **Recharts**: Data visualization
- **Docker & Docker Compose**: Containerization

---

## 💻 Yêu Cầu Hệ Thống

### Phần Cứng (Tối Thiểu)
- **CPU**: 4 cores
- **RAM**: 8GB (khuyến nghị 16GB)
- **Disk**: 20GB free space
- **Network**: Stable internet connection

### Phần Mềm
- **Docker Desktop**: v4.0+ ([Download](https://www.docker.com/products/docker-desktop))
- **Git**: Latest version
- **WSL2** (nếu dùng Windows): Enabled

---

## 📦 Cài Đặt và Cấu Hình

### 1. Clone Repository

```bash
git clone <repository-url>
cd Kafka_Stream_NBA_Data
```

### 2. Cấu Hình Reddit API

#### Bước 1: Tạo Reddit App
1. Truy cập: https://www.reddit.com/prefs/apps
2. Click **"Create App"** hoặc **"Create Another App"**
3. Điền thông tin:
   - **Name**: `NBA_Analytics_Bot`
   - **App type**: Chọn **"script"**
   - **Description**: `NBA Reddit Analytics`
   - **About URL**: Để trống
   - **Redirect URI**: `http://localhost:8080`
4. Click **"Create app"**

#### Bước 2: Lấy Credentials
Sau khi tạo, bạn sẽ thấy:
- **Client ID**: Dòng text ngắn ngay dưới "personal use script"
- **Client Secret**: Dòng "secret"

#### Bước 3: Tạo File .env

Tạo file `.env` trong thư mục gốc:

```bash
# Windows PowerShell
New-Item -ItemType File -Path .env

# Linux/Mac
touch .env
```

Nội dung file `.env`:

```env
# Reddit API Credentials
REDDIT_CLIENT_ID=your_client_id_here
REDDIT_CLIENT_SECRET=your_client_secret_here
REDDIT_USER_AGENT=NBA_Analytics_Bot/1.0 by YourRedditUsername

# Subreddits to monitor
REDDIT_SUBREDDITS=nba,Basketball,nbadiscussion

# Kafka Configuration
KAFKA_BOOTSTRAP_SERVERS=redpanda:29092
KAFKA_TOPIC_POSTS=nba-posts
KAFKA_TOPIC_COMMENTS=nba-comments

# Storage
STORAGE_PATH=/storage
```

**⚠️ LƯU Ý**: Thay thế `your_client_id_here`, `your_client_secret_here`, và `YourRedditUsername` bằng thông tin thực của bạn!

---

## 🚀 Hướng Dẫn Chạy Manual

### Bước 1: Build Docker Images

```bash
docker-compose build
```

**Thời gian**: ~10-15 phút (lần đầu tiên)

### Bước 2: Khởi Động Hệ Thống

```bash
docker-compose up
```

**Hoặc chạy background:**

```bash
docker-compose up -d
```

### Bước 3: Kiểm Tra Services

Đợi khoảng 30-60 giây để các services khởi động hoàn toàn.

#### Kiểm tra logs:

```bash
# Xem tất cả logs
docker-compose logs -f

# Xem logs của service cụ thể
docker-compose logs -f reddit-collector
docker-compose logs -f spark-worker
docker-compose logs -f backend-api
docker-compose logs -f frontend
```

#### Kiểm tra containers:

```bash
docker ps
```

Bạn sẽ thấy 7 containers đang chạy:
- `redpanda`
- `redpanda-console`
- `reddit-collector`
- `spark-master`
- `spark-worker`
- `backend-api`
- `frontend`

### Bước 4: Truy Cập Ứng Dụng

#### 🎨 Frontend Dashboard (Main App)
- URL: http://localhost:3000
- Mô tả: Dashboard chính với visualizations

#### 🔧 Backend API
- URL: http://localhost:8000
- Docs: http://localhost:8000/docs (Swagger UI)

#### 📊 Redpanda Console (Kafka UI)
- URL: http://localhost:8080
- Xem topics, messages, consumer groups

#### ⚡ Spark Master UI
- URL: http://localhost:8081
- Monitor Spark jobs và workers

---

## 🎯 Workflow Hoạt Động

### 1. Reddit Collector (Realtime)
- Thu thập posts và comments từ r/NBA, r/Basketball
- Producer data vào Redpanda topics
- Log: `docker-compose logs reddit-collector`

### 2. Spark Processing (Batch 30s)
- Consumer data từ Kafka
- Phân tích sentiment (positive/negative/neutral)
- Extract entities (teams, players)
- Tính engagement scores
- Lưu kết quả vào `/storage`

### 3. ML Prediction (Every 5 mins)
- Đọc historical data
- Predict viral potential
- Generate trending reports
- Output: `/storage/results/viral_predictions.json`

### 4. API + Dashboard
- Backend đọc data từ storage
- Frontend fetch và hiển thị realtime
- Auto-refresh every 30s

---

## 📡 API Documentation

### Health Check
```bash
GET /api/health
```

### Get Recent Posts
```bash
GET /api/posts?limit=50&sentiment_filter=positive
```

Parameters:
- `limit`: Number of posts (default: 50, max: 500)
- `sentiment_filter`: `positive`, `negative`, or `neutral` (optional)

### Get Comments
```bash
GET /api/comments?limit=50
```

### Get Trending Topics
```bash
GET /api/trending?limit=10
```

### Get Viral Predictions
```bash
GET /api/predictions
```

### Get Dashboard Stats
```bash
GET /api/stats
```

### Get Sentiment Distribution
```bash
GET /api/sentiment-distribution
```

**Example với curl:**

```bash
# Get health status
curl http://localhost:8000/api/health

# Get positive sentiment posts
curl "http://localhost:8000/api/posts?limit=10&sentiment_filter=positive"

# Get stats
curl http://localhost:8000/api/stats
```

---

## 📁 Cấu Trúc Dự Án

```
Kafka_Stream_NBA_Data/
├── docker-compose.yml           # Docker orchestration
├── .env                         # Environment variables
├── .gitignore
├── README.md
│
├── reddit_collector/            # Reddit Data Producer
│   ├── Dockerfile
│   ├── requirements.txt
│   └── collector.py             # Main collector script
│
├── spark_processor/             # Spark Streaming Processing
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── streaming_processor.py   # Spark structured streaming
│   └── ml_predictor.py          # ML viral prediction
│
├── backend_api/                 # FastAPI Backend
│   ├── Dockerfile
│   ├── requirements.txt
│   └── main.py                  # API endpoints
│
├── frontend/                    # React Dashboard
│   ├── Dockerfile
│   ├── package.json
│   ├── public/
│   │   └── index.html
│   └── src/
│       ├── App.js
│       ├── services/
│       │   └── api.js           # API client
│       └── components/          # React components
│           ├── Dashboard.js
│           ├── StatsOverview.js
│           ├── SentimentChart.js
│           ├── TrendingTopics.js
│           ├── RecentPosts.js
│           ├── ViralPredictions.js
│           └── TopEntities.js
│
└── storage/                     # Data Storage
    ├── data/                    # Processed posts & comments
    │   ├── posts/
    │   └── comments/
    ├── models/                  # ML models
    └── results/                 # Analysis results
        ├── trending/
        └── viral_predictions.json
```

---

## 🛑 Dừng Hệ Thống

### Dừng tạm thời (có thể restart)
```bash
docker-compose stop
```

### Dừng và xóa containers
```bash
docker-compose down
```

### Dừng và xóa cả volumes (reset data)
```bash
docker-compose down -v
```

---

## 🔧 Troubleshooting

### 1. Reddit Collector không thu thập data

**Kiểm tra:**
```bash
docker-compose logs reddit-collector
```

**Nguyên nhân thường gặp:**
- Reddit credentials sai → Kiểm tra lại `.env`
- Rate limit → Reddit API có giới hạn requests
- Network issue → Kiểm tra internet connection

**Giải pháp:**
```bash
# Restart collector
docker-compose restart reddit-collector
```

### 2. Spark Worker không chạy

**Kiểm tra:**
```bash
docker-compose logs spark-worker
```

**Nguyên nhân:**
- Thiếu RAM → Giảm memory config trong docker-compose.yml
- Kafka không ready → Đợi Redpanda khởi động xong

**Giải pháp:**
```bash
# Restart Spark services
docker-compose restart spark-master spark-worker
```

### 3. Frontend không kết nối được Backend

**Kiểm tra:**
```bash
# Test API
curl http://localhost:8000/api/health

# Xem logs
docker-compose logs backend-api
```

**Giải pháp:**
- Chắc chắn backend đã chạy: `docker ps | grep backend-api`
- Kiểm tra port 8000 không bị chiếm: `netstat -ano | findstr :8000`

### 4. "Port already in use" error

**Ports sử dụng:**
- 3000: Frontend
- 8000: Backend API
- 8080: Redpanda Console
- 8081: Spark Master UI
- 9092: Redpanda Kafka
- 7077: Spark Master

**Giải pháp:**
```bash
# Windows: Kill process on port
# Example for port 3000
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Hoặc thay đổi port trong docker-compose.yml
```

### 5. Out of Memory

**Giải pháp:**

Giảm resource trong `docker-compose.yml`:

```yaml
spark-worker:
  environment:
    - SPARK_WORKER_MEMORY=1g  # Giảm từ 2g xuống 1g
```

Sau đó:
```bash
docker-compose down
docker-compose up -d
```

### 6. No Data in Dashboard

**Nguyên nhân:**
- Reddit collector chưa thu thập đủ data (cần 2-5 phút)
- Spark chưa process data

**Kiểm tra:**
```bash
# Xem data trong storage
ls -la storage/data/posts/
ls -la storage/data/comments/

# Windows
dir storage\data\posts\
```

**Giải pháp:**
Đợi thêm 5-10 phút để data được thu thập và xử lý.

---

## 📊 Data Flow & Performance

### Throughput Ước Tính
- **Reddit Collector**: ~10-50 posts/min
- **Comments**: ~50-200 comments/min
- **Spark Processing**: Batch mỗi 30s
- **ML Prediction**: Update mỗi 5 phút

### Storage
- **Posts**: ~1-5 MB/hour
- **Comments**: ~5-20 MB/hour
- **Total**: ~50-100 MB/day

---

## 🌟 Features Highlights

### 1. Real-time Streaming
- Thu thập data liên tục từ Reddit
- Processing gần real-time (30s latency)

### 2. NLP & Sentiment Analysis
- TextBlob sentiment (polarity & subjectivity)
- Entity extraction (teams, players)

### 3. ML Viral Prediction
- Random Forest model
- Dự đoán trending topics
- Engagement score calculation

### 4. Beautiful Dashboard
- Modern UI/UX
- Auto-refresh data
- Interactive charts (Recharts)
- Responsive design

---

## 🎓 Học Hỏi & Mở Rộng

### Improvements Ideas
1. **Thêm data sources**: Twitter, Instagram
2. **Advanced ML**: LSTM, Transformer models
3. **Real-time alerts**: Discord/Slack notifications
4. **Player performance correlation**: Kết hợp NBA stats
5. **Multi-language support**: Internationalization

### Learning Resources
- [Apache Spark Streaming](https://spark.apache.org/streaming/)
- [Redpanda Docs](https://docs.redpanda.com/)
- [PRAW Documentation](https://praw.readthedocs.io/)
- [FastAPI Docs](https://fastapi.tiangolo.com/)
- [React Official](https://react.dev/)

---

## 📝 License & Credits

Dự án này được phát triển cho mục đích học tập và nghiên cứu.

**Technologies & Credits:**
- Reddit API via PRAW
- Redpanda (Kafka alternative)
- Apache Spark
- FastAPI
- React & Recharts

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit issues and pull requests.

---

## 📧 Contact

For questions or support, please open an issue on GitHub.

---

**Happy Coding! 🏀🚀**

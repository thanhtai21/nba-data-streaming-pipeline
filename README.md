# 🏀 NBA Reddit Analytics - Big Data Streaming Pipeline

[![Big Data](https://img.shields.io/badge/Big%20Data-Apache%20Spark-orange?style=flat&logo=apachespark)](https://spark.apache.org/)
[![Streaming](https://img.shields.io/badge/Streaming-Redpanda%20Kafka-red?style=flat&logo=redpanda)](https://redpanda.com/)
[![NLP](https://img.shields.io/badge/NLP-Sentiment%20Analysis-blue?style=flat)](https://www.nltk.org/)
[![React](https://img.shields.io/badge/Frontend-React%2018-61DAFB?style=flat&logo=react)](https://reactjs.org/)
[![Docker](https://img.shields.io/badge/Infrastructure-Docker-2496ED?style=flat&logo=docker)](https://www.docker.com/)

**NBA Reddit Analytics** là một hệ thống Pipeline Big Data thời gian thực, thu thập và phân tích tương tác của cộng đồng NBA trên Reddit. Hệ thống sử dụng kiến trúc hiện đại với **Redpanda (Kafka)** để streaming, **Apache Spark** để xử lý dữ liệu lớn, và **Machine Learning** để dự đoán xu hướng.

## 🚀 Tính năng chính

- **Real-time Ingestion:** Thu thập bài viết và bình luận từ các Subreddit (/NBA, /Basketball) qua Reddit API.
- **Stream Processing:** Xử lý dữ liệu quy mô lớn bằng Spark Structured Streaming.
- **Sentiment Analysis:** Phân tích sắc thái cảm xúc của người hâm mộ đối với các đội bóng và cầu thủ.
- **Viral Prediction:** Sử dụng Machine Learning (Random Forest/XGBoost) để dự đoán khả năng lan truyền của bài viết.
- **Interactive Dashboard:** Hiển thị biểu đồ thống kê, xu hướng và dự đoán thời gian thực.

## 🏗️ Kiến trúc hệ thống

`mermaid
graph TD
    A[Reddit API] -->|PRAW| B(Reddit Collector - Producer)
    B -->|Streaming| C{Redpanda Kafka}
    C -->|Consume| D[Spark Structured Streaming]
    D -->|NLP & ML| E[(Storage - JSON/Parquet)]
    E -->|Fetch| F[Backend API - FastAPI]
    F -->|Display| G[React Dashboard]
`

## 📂 Cấu trúc dự án

`	ext
nba-data-streaming-pipeline/
├── reddit_collector/   # Python script thu thập dữ liệu từ Reddit API
├── spark_processor/    # Spark Streaming jobs (Xử lý & ML)
├── backend_api/        # FastAPI cung cấp dữ liệu cho Dashboard
├── frontend/           # React App hiển thị biểu đồ & thống kê
├── storage/            # Nơi lưu trữ checkpoints và kết quả (Data Lake)
└── docker-compose.yml  # Orchestration cho toàn bộ hệ thống
`

## 🛠️ Công nghệ sử dụng

- **Data Streaming:** Redpanda (Kafka-compatible).
- **Processing Engine:** Apache Spark 3.5.
- **Languages:** Python 3.11, JavaScript.
- **Libraries:** PRAW, NLTK, Scikit-learn, Recharts.
- **Infrastructure:** Docker & Docker Compose.

## 📊 Kết quả dự án

Hệ thống cho phép:
- Theo dõi mức độ quan tâm của cộng đồng đối với các sự kiện NBA.
- Nhận diện các cầu thủ/đội bóng đang được thảo luận nhiều nhất (Trending).
- Cảnh báo các xu hướng tiêu cực hoặc tích cực đột biến.

---
**Tác giả:** [thanhtai21](https://github.com/thanhtai21)
**Đồ án Big Data & Streaming**

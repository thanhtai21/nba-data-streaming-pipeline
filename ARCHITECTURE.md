# 🏗️ Kiến Trúc Hệ Thống - NBA Reddit Analytics

## 📊 Tổng Quan Kiến Trúc

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          REDDIT DATA SOURCE                             │
│                    r/NBA | r/Basketball | r/NBADiscussion               │
└────────────────────────────┬────────────────────────────────────────────┘
                             │
                             │ PRAW API
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                       REDDIT COLLECTOR                                  │
│  ┌─────────────────────────────────────────────────────────┐           │
│  │  Python Producer (PRAW + Kafka-Python)                  │           │
│  │  - Stream posts continuously                            │           │
│  │  - Stream comments continuously                         │           │
│  │  - Extract metadata & content                           │           │
│  └─────────────────────────────────────────────────────────┘           │
└────────────────────────────┬────────────────────────────────────────────┘
                             │
                             │ Kafka Protocol
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                        REDPANDA CLUSTER                                 │
│  ┌──────────────────┐         ┌──────────────────┐                     │
│  │  nba-posts       │         │  nba-comments    │                     │
│  │  (3 partitions)  │         │  (3 partitions)  │                     │
│  └──────────────────┘         └──────────────────┘                     │
│                                                                         │
│  Features:                                                              │
│  - High throughput streaming                                           │
│  - Data replication & durability                                       │
│  - Consumer group management                                           │
└────────────────────────────┬────────────────────────────────────────────┘
                             │
                             │ Spark Kafka Connector
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    SPARK STREAMING CLUSTER                              │
│  ┌──────────────┐                                                       │
│  │ Spark Master │                                                       │
│  └──────┬───────┘                                                       │
│         │                                                               │
│         ▼                                                               │
│  ┌──────────────┐                                                       │
│  │ Spark Worker │                                                       │
│  │              │                                                       │
│  │ ┌────────────────────────────────────────────────────┐             │
│  │ │  STRUCTURED STREAMING PIPELINE                     │             │
│  │ │                                                    │             │
│  │ │  1. Data Ingestion                                 │             │
│  │ │     - Read from Kafka topics                       │             │
│  │ │     - Parse JSON schemas                           │             │
│  │ │                                                    │             │
│  │ │  2. NLP Processing                                 │             │
│  │ │     - Sentiment Analysis (TextBlob)                │             │
│  │ │     - Entity Extraction (Teams/Players)            │             │
│  │ │     - Text Cleaning & Normalization                │             │
│  │ │                                                    │             │
│  │ │  3. Feature Engineering                            │             │
│  │ │     - Engagement Score Calculation                 │             │
│  │ │     - Time-based Features                          │             │
│  │ │     - Aggregations                                 │             │
│  │ │                                                    │             │
│  │ │  4. Windowed Aggregations                          │             │
│  │ │     - 5-minute sliding windows                     │             │
│  │ │     - Trending topic detection                     │             │
│  │ │     - Activity patterns                            │             │
│  │ └────────────────────────────────────────────────────┘             │
│  └──────────────┘                                                       │
│                                                                         │
│  Processing Mode: Micro-batch (30 seconds)                             │
│  Checkpointing: Enabled                                                │
└────────────────────────────┬────────────────────────────────────────────┘
                             │
                             │ Write JSON
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                      DISTRIBUTED STORAGE                                │
│  ┌─────────────────────────────────────────────────────────┐           │
│  │  /storage/                                              │           │
│  │    ├── data/                                            │           │
│  │    │   ├── posts/        (Processed posts w/ NLP)      │           │
│  │    │   └── comments/     (Processed comments w/ NLP)   │           │
│  │    ├── results/                                         │           │
│  │    │   ├── trending/     (Aggregated trends)           │           │
│  │    │   └── viral_predictions.json                      │           │
│  │    └── models/                                          │           │
│  │        ├── viral_predictor.pkl                          │           │
│  │        └── scaler.pkl                                   │           │
│  └─────────────────────────────────────────────────────────┘           │
│                                                                         │
│  Format: JSON Lines (newline-delimited)                                │
│  Access: Shared volume across containers                               │
└──────────────┬──────────────────────────┬───────────────────────────────┘
               │                          │
               │                          │ Read periodically
               │                          │
               │                          ▼
               │              ┌─────────────────────────────┐
               │              │   ML PREDICTION ENGINE      │
               │              │                             │
               │              │  - Random Forest Model      │
               │              │  - Viral Score Prediction   │
               │              │  - Trend Forecasting        │
               │              │  - Update every 5 mins      │
               │              └─────────────────────────────┘
               │
               │ Read on-demand
               │
               ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                         BACKEND API                                     │
│  ┌─────────────────────────────────────────────────────────┐           │
│  │  FastAPI REST API                                       │           │
│  │                                                          │           │
│  │  Endpoints:                                              │           │
│  │  - GET /api/health                                       │           │
│  │  - GET /api/posts                                        │           │
│  │  - GET /api/comments                                     │           │
│  │  - GET /api/trending                                     │           │
│  │  - GET /api/predictions                                  │           │
│  │  - GET /api/stats                                        │           │
│  │  - GET /api/sentiment-distribution                       │           │
│  │                                                          │           │
│  │  Features:                                               │           │
│  │  - CORS enabled                                          │           │
│  │  - Auto-generated docs (Swagger)                         │           │
│  │  - Pydantic data validation                              │           │
│  └─────────────────────────────────────────────────────────┘           │
└────────────────────────────┬────────────────────────────────────────────┘
                             │
                             │ HTTP/REST
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                        FRONTEND DASHBOARD                               │
│  ┌─────────────────────────────────────────────────────────┐           │
│  │  React 18 SPA                                           │           │
│  │                                                          │           │
│  │  Components:                                             │           │
│  │  ┌────────────────────────────────────────────┐         │           │
│  │  │  StatsOverview                             │         │           │
│  │  │  - Total posts/comments                    │         │           │
│  │  │  - Average sentiment                        │         │           │
│  │  │  - Activity metrics                         │         │           │
│  │  └────────────────────────────────────────────┘         │           │
│  │                                                          │           │
│  │  ┌────────────────────────────────────────────┐         │           │
│  │  │  SentimentChart (Recharts)                 │         │           │
│  │  │  - Pie chart distribution                  │         │           │
│  │  │  - Positive/Neutral/Negative               │         │           │
│  │  └────────────────────────────────────────────┘         │           │
│  │                                                          │           │
│  │  ┌────────────────────────────────────────────┐         │           │
│  │  │  TrendingTopics                            │         │           │
│  │  │  - Top subreddits by engagement            │         │           │
│  │  │  - Real-time trending                      │         │           │
│  │  └────────────────────────────────────────────┘         │           │
│  │                                                          │           │
│  │  ┌────────────────────────────────────────────┐         │           │
│  │  │  RecentPosts                               │         │           │
│  │  │  - Latest posts with metadata              │         │           │
│  │  │  - Sentiment badges                        │         │           │
│  │  │  - Engagement scores                       │         │           │
│  │  └────────────────────────────────────────────┘         │           │
│  │                                                          │           │
│  │  ┌────────────────────────────────────────────┐         │           │
│  │  │  ViralPredictions                          │         │           │
│  │  │  - ML-powered predictions                  │         │           │
│  │  │  - Viral potential scores                  │         │           │
│  │  │  - Trending teams/players                  │         │           │
│  │  └────────────────────────────────────────────┘         │           │
│  │                                                          │           │
│  │  Features:                                               │           │
│  │  - Auto-refresh (30s)                                   │           │
│  │  - Responsive design                                     │           │
│  │  - Modern gradient UI                                    │           │
│  └─────────────────────────────────────────────────────────┘           │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 🔄 Data Flow

### 1. Data Ingestion Flow

```
Reddit API
    │
    │ (Real-time polling)
    │
    ▼
PRAW Client
    │
    │ (Parse & Extract)
    │
    ▼
Kafka Producer
    │
    │ (Serialize to JSON)
    │
    ▼
Redpanda Topic (nba-posts / nba-comments)
    │
    │ (Buffered streaming)
    │
    ▼
Spark Kafka Consumer
```

**Throughput:** ~10-50 posts/min, ~50-200 comments/min

---

### 2. Processing Flow

```
Spark Structured Streaming
    │
    ├─► Read Stream (Kafka Source)
    │
    ├─► Parse JSON Schema
    │
    ├─► Apply Transformations
    │   │
    │   ├─► Sentiment Analysis (TextBlob)
    │   │   - Polarity: -1 to +1
    │   │   - Subjectivity: 0 to 1
    │   │
    │   ├─► Entity Extraction (Regex)
    │   │   - NBA Teams (30 teams)
    │   │   - NBA Players (top players)
    │   │
    │   └─► Feature Engineering
    │       - Engagement score
    │       - Time features
    │
    ├─► Windowed Aggregations
    │   - 5-minute windows
    │   - 1-minute slide
    │
    └─► Write Stream (JSON Sink)
        - Append mode
        - 30-second trigger
```

**Latency:** ~30-60 seconds from ingestion to storage

---

### 3. ML Pipeline Flow

```
Historical Data (JSON files)
    │
    │ (Read batch)
    │
    ▼
Feature Extraction
    │
    ├─► Time features (hour, day_of_week, is_weekend)
    ├─► Engagement metrics (score, comments, upvote_ratio)
    ├─► Sentiment polarity
    └─► Entity counts (teams, players)
    │
    │ (StandardScaler)
    │
    ▼
Random Forest Regressor
    │
    ├─► n_estimators: 100
    ├─► max_depth: 10
    └─► Target: Engagement score
    │
    │ (Predict)
    │
    ▼
Viral Score & Classification
    │
    ├─► Low: 0-10
    ├─► Medium: 10-50
    └─► High: 50+
    │
    │ (Export)
    │
    ▼
viral_predictions.json
```

**Update Frequency:** Every 5 minutes

---

## 🧩 Component Interactions

### Reddit Collector ↔ Redpanda

```python
# Producer configuration
producer = KafkaProducer(
    bootstrap_servers=['redpanda:29092'],
    value_serializer=lambda v: json.dumps(v).encode('utf-8'),
    acks='all',  # Wait for all replicas
    retries=3
)

# Send message
producer.send(
    topic='nba-posts',
    key=post_id,
    value=post_data
)
```

**Reliability:**
- `acks='all'`: Ensures message is replicated
- `retries=3`: Automatic retry on failure
- At-least-once delivery semantics

---

### Spark ↔ Redpanda

```python
# Kafka source
df = spark \
    .readStream \
    .format("kafka") \
    .option("kafka.bootstrap.servers", "redpanda:29092") \
    .option("subscribe", "nba-posts") \
    .option("startingOffsets", "latest") \
    .load()

# Process and write
query = df.writeStream \
    .outputMode("append") \
    .format("json") \
    .option("path", "/storage/data/posts") \
    .option("checkpointLocation", "/storage/checkpoints/posts") \
    .trigger(processingTime='30 seconds') \
    .start()
```

**Guarantees:**
- Exactly-once processing with checkpointing
- Fault-tolerant state management
- Automatic offset management

---

### Backend API ↔ Storage

```python
def read_json_files(path: str, limit: int):
    files = sorted(glob.glob(f"{path}/*.json"))[-20:]
    data = []
    for file_path in files:
        with open(file_path, 'r') as f:
            for line in f:
                data.append(json.loads(line))
    return data[-limit:]
```

**Performance:**
- Reads only recent files (last 20)
- Limits data returned per request
- In-memory aggregation for fast response

---

### Frontend ↔ Backend API

```javascript
// API client with auto-retry
const apiClient = axios.create({
  baseURL: 'http://localhost:8000',
  timeout: 10000
});

// Auto-refresh
useEffect(() => {
  fetchData();
  const interval = setInterval(fetchData, 30000);
  return () => clearInterval(interval);
}, []);
```

**Features:**
- 30-second auto-refresh
- Graceful error handling
- Loading states

---

## 📦 Technology Stack Details

### Backend

| Component | Technology | Version | Purpose |
|-----------|-----------|---------|---------|
| Streaming | Redpanda | v23.3.1 | Kafka-compatible message broker |
| Processing | Apache Spark | 3.5.0 | Distributed stream processing |
| NLP | TextBlob | 0.17.1 | Sentiment analysis |
| NLP | NLTK | 3.8.1 | Text processing |
| ML | scikit-learn | 1.3.2 | Machine learning models |
| API | FastAPI | 0.109.0 | REST API framework |
| Data | Pandas | 2.1.4 | Data manipulation |
| Reddit | PRAW | 7.7.1 | Reddit API wrapper |
| Kafka Client | kafka-python | 2.0.2 | Kafka producer/consumer |

### Frontend

| Component | Technology | Version | Purpose |
|-----------|-----------|---------|---------|
| Framework | React | 18.2.0 | UI library |
| Charts | Recharts | 2.10.3 | Data visualization |
| HTTP | Axios | 1.6.5 | API client |
| Routing | React Router | 6.21.1 | Client-side routing |
| Date Utils | date-fns | 3.0.6 | Date formatting |

### Infrastructure

| Component | Technology | Purpose |
|-----------|-----------|---------|
| Containerization | Docker | Application packaging |
| Orchestration | Docker Compose | Multi-container management |
| Storage | Volume Mounts | Shared data persistence |
| Networking | Bridge Network | Inter-container communication |

---

## 🔒 Security Considerations

### Current Implementation

1. **API Keys:**
   - Reddit credentials in `.env` (not committed)
   - Environment variable injection

2. **CORS:**
   - Enabled for development
   - ⚠️ Should be restricted in production

3. **Data Privacy:**
   - No personal data storage beyond Reddit usernames
   - Public Reddit data only

### Production Recommendations

```yaml
# Recommended improvements for production:

1. Secret Management:
   - Use Docker secrets or vault
   - Rotate API keys regularly

2. CORS Configuration:
   - Restrict origins to specific domains
   - Remove wildcard "*"

3. API Security:
   - Add rate limiting
   - Implement authentication
   - Use HTTPS/TLS

4. Data Encryption:
   - Encrypt sensitive data at rest
   - Use TLS for data in transit

5. Network Security:
   - Use private networks
   - Firewall rules
   - VPN for admin access
```

---

## 📈 Performance Characteristics

### Throughput

| Component | Metric | Value |
|-----------|--------|-------|
| Reddit Collector | Posts/min | 10-50 |
| Reddit Collector | Comments/min | 50-200 |
| Kafka | Messages/sec | 1000+ |
| Spark | Processing latency | 30-60s |
| API | Response time | <100ms |
| Frontend | Update frequency | 30s |

### Resource Usage (Typical)

| Container | CPU | Memory | Disk I/O |
|-----------|-----|--------|----------|
| Redpanda | 10-20% | 500MB | Medium |
| Spark Master | 5-10% | 1GB | Low |
| Spark Worker | 20-40% | 2GB | High |
| Reddit Collector | 5-10% | 200MB | Low |
| Backend API | 5-10% | 300MB | Medium |
| Frontend | 5% | 200MB | Low |

**Total:** ~4GB RAM, 2 CPU cores (minimum)

### Scalability

**Horizontal Scaling:**
- Add more Spark workers for higher throughput
- Multiple Redpanda brokers for replication
- Load-balanced API instances

**Vertical Scaling:**
- Increase Spark worker memory for larger batches
- More CPU cores for parallel processing

---

## 🔄 Data Lifecycle

```
Ingestion (Real-time)
    │
    │ Retention: Indefinite in Kafka
    │
    ▼
Processing (Batch: 30s)
    │
    │ Retention: All processed data
    │
    ▼
Storage (Persistent)
    │
    │ JSON files: ~50-100MB/day
    │
    ▼
Aggregation (Batch: 5min)
    │
    │ Retention: Latest 1000 aggregates
    │
    ▼
Presentation (On-demand)
    │
    │ Cache: None (reads from disk)
    │
    ▼
User Interface
```

**Data Retention Policy:**
- Raw Kafka data: 7 days (configurable)
- Processed JSON: Indefinite
- ML models: Latest version only
- Aggregates: Latest 1000 entries

---

## 🎯 Design Decisions

### Why Redpanda instead of Kafka?

1. **Simpler deployment** - Single binary, no ZooKeeper
2. **Lower resource usage** - C++ implementation
3. **Kafka-compatible** - Drop-in replacement
4. **Better for development** - Faster startup

### Why Spark for streaming?

1. **Unified API** - Same code for batch and streaming
2. **Rich ecosystem** - MLlib for ML, SQL for analytics
3. **Fault tolerance** - Checkpoint-based recovery
4. **Scalability** - Proven at scale

### Why FastAPI for backend?

1. **High performance** - Async support
2. **Auto-generated docs** - Swagger/OpenAPI
3. **Type safety** - Pydantic validation
4. **Modern Python** - Python 3.7+ features

### Why React for frontend?

1. **Component-based** - Reusable UI components
2. **Large ecosystem** - Many libraries available
3. **Virtual DOM** - Efficient updates
4. **Popular** - Easy to find developers

---

## 🚀 Future Enhancements

### Phase 2
- [ ] PostgreSQL for structured data
- [ ] Redis for caching
- [ ] WebSocket for real-time updates
- [ ] User authentication

### Phase 3
- [ ] Advanced ML models (LSTM, Transformers)
- [ ] Multiple data sources (Twitter, Instagram)
- [ ] Historical analysis dashboards
- [ ] Alerting system (Discord/Slack)

### Phase 4
- [ ] Kubernetes deployment
- [ ] Multi-region support
- [ ] Advanced analytics (player performance correlation)
- [ ] Mobile app

---

**Architecture Version:** 1.0  
**Last Updated:** 2025-01-09

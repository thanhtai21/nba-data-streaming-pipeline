"""
Backend API for NBA Reddit Analytics Dashboard
FastAPI service to serve processed data from storage
"""

import os
import json
import glob
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pandas as pd

# Initialize FastAPI app
app = FastAPI(
    title="NBA Reddit Analytics API",
    description="API for NBA community interaction analysis on Reddit",
    version="1.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify exact origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Storage configuration
STORAGE_PATH = os.getenv('STORAGE_PATH', '/storage')
POSTS_PATH = f"{STORAGE_PATH}/data/posts"
COMMENTS_PATH = f"{STORAGE_PATH}/data/comments"
TRENDING_PATH = f"{STORAGE_PATH}/results/trending"
PREDICTIONS_PATH = f"{STORAGE_PATH}/results/viral_predictions.json"


# Pydantic models
class Post(BaseModel):
    id: str
    title: str
    author: str
    score: int
    num_comments: int
    sentiment: Optional[str] = None
    engagement_score: Optional[float] = None
    timestamp: str


class Comment(BaseModel):
    id: str
    body: str
    author: str
    score: int
    sentiment: Optional[str] = None
    timestamp: str


class TrendingTopic(BaseModel):
    subreddit: str
    post_count: int
    avg_engagement: float
    total_score: int
    window_start: str
    window_end: str


class ViralPrediction(BaseModel):
    title: str
    viral_score: float
    viral_prediction: str
    author: str
    score: int


class DashboardStats(BaseModel):
    total_posts: int
    total_comments: int
    avg_sentiment: float
    top_teams: List[Dict[str, Any]]
    top_players: List[Dict[str, Any]]
    recent_activity: List[Dict[str, Any]]


# Helper functions
def read_json_files(path: str, limit: int = 100) -> List[Dict]:
    """Read JSON files from storage with deduplication"""
    try:
        files = sorted(glob.glob(f"{path}/*.json"))  # ALL files
        data = []
        seen_ids = set()  # Track unique IDs
        
        for file_path in files:
            try:
                with open(file_path, 'r', encoding='utf-8') as f:
                    for line in f:
                        try:
                            item = json.loads(line.strip())
                            item_id = item.get('id')
                            # Deduplicate by ID
                            if item_id and item_id not in seen_ids:
                                data.append(item)
                                seen_ids.add(item_id)
                        except json.JSONDecodeError:
                            continue
            except Exception as e:
                print(f"Error reading file {file_path}: {e}")
                continue
        
        # Sort by timestamp and return most recent
        data.sort(key=lambda x: x.get('timestamp', ''), reverse=True)
        return data[:limit]  # Return top N most recent
    except Exception as e:
        print(f"Error reading from {path}: {e}")
        return []


def parse_sentiment(sentiment_json: str) -> str:
    """Parse sentiment JSON string"""
    try:
        if isinstance(sentiment_json, str):
            sentiment_data = json.loads(sentiment_json)
            return sentiment_data.get('sentiment', 'neutral')
        return 'neutral'
    except:
        return 'neutral'


# API Endpoints
@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "message": "NBA Reddit Analytics API",
        "version": "1.0.0",
        "endpoints": {
            "posts": "/api/posts",
            "comments": "/api/comments",
            "trending": "/api/trending",
            "predictions": "/api/predictions",
            "stats": "/api/stats"
        }
    }


@app.get("/api/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "storage_accessible": os.path.exists(STORAGE_PATH)
    }


@app.get("/api/posts", response_model=List[Post])
async def get_posts(
    limit: int = Query(50, ge=1, le=500),
    sentiment_filter: Optional[str] = Query(None, regex="^(positive|negative|neutral)$")
):
    """Get recent posts with optional sentiment filter"""
    try:
        posts_data = read_json_files(POSTS_PATH, limit=limit * 2)
        
        posts = []
        for post in posts_data:
            sentiment = parse_sentiment(post.get('sentiment_json', '{}'))
            
            # Apply sentiment filter if provided
            if sentiment_filter and sentiment != sentiment_filter:
                continue
            
            posts.append(Post(
                id=post.get('id', ''),
                title=post.get('title', ''),
                author=post.get('author', 'unknown'),
                score=post.get('score', 0),
                num_comments=post.get('num_comments', 0),
                sentiment=sentiment,
                engagement_score=post.get('engagement_score'),
                timestamp=post.get('timestamp', '')
            ))
            
            if len(posts) >= limit:
                break
        
        return posts
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching posts: {str(e)}")


@app.get("/api/comments", response_model=List[Comment])
async def get_comments(limit: int = Query(50, ge=1, le=500)):
    """Get recent comments"""
    try:
        comments_data = read_json_files(COMMENTS_PATH, limit=limit)
        
        comments = []
        for comment in comments_data:
            sentiment = parse_sentiment(comment.get('sentiment_json', '{}'))
            
            comments.append(Comment(
                id=comment.get('id', ''),
                body=comment.get('body', '')[:500],  # Limit body length
                author=comment.get('author', 'unknown'),
                score=comment.get('score', 0),
                sentiment=sentiment,
                timestamp=comment.get('timestamp', '')
            ))
        
        return comments
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching comments: {str(e)}")


@app.get("/api/trending", response_model=List[TrendingTopic])
async def get_trending(limit: int = Query(10, ge=1, le=50)):
    """Get trending topics"""
    try:
        trending_data = read_json_files(TRENDING_PATH, limit=limit)
        
        trending = []
        for item in trending_data:
            window = item.get('window', {})
            
            trending.append(TrendingTopic(
                subreddit=item.get('subreddit', 'unknown'),
                post_count=item.get('post_count', 0),
                avg_engagement=item.get('avg_engagement', 0.0),
                total_score=item.get('total_score', 0),
                window_start=window.get('start', ''),
                window_end=window.get('end', '')
            ))
        
        return trending
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching trending: {str(e)}")


@app.get("/api/predictions")
async def get_viral_predictions():
    """Get viral trend predictions"""
    try:
        if os.path.exists(PREDICTIONS_PATH):
            with open(PREDICTIONS_PATH, 'r') as f:
                predictions = json.load(f)
            return predictions
        else:
            return {
                "timestamp": datetime.now().isoformat(),
                "message": "No predictions available yet",
                "top_viral_predictions": [],
                "trending_teams": [],
                "trending_players": []
            }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching predictions: {str(e)}")


@app.get("/api/stats", response_model=DashboardStats)
async def get_dashboard_stats():
    """Get overall dashboard statistics"""
    try:
        # Get ALL posts and comments (deduplicated)
        posts_data = read_json_files(POSTS_PATH, limit=1000)
        comments_data = read_json_files(COMMENTS_PATH, limit=1000)
        
        # Calculate sentiment distribution
        sentiments = []
        for post in posts_data:
            sentiment_json = post.get('sentiment_json', '{}')
            try:
                if isinstance(sentiment_json, str):
                    sentiment_data = json.loads(sentiment_json)
                    sentiments.append(sentiment_data.get('polarity', 0))
            except:
                pass
        
        avg_sentiment = sum(sentiments) / len(sentiments) if sentiments else 0
        
        # Extract entities
        teams_count = {}
        players_count = {}
        
        for post in posts_data:
            entities_json = post.get('entities_json', '{}')
            try:
                if isinstance(entities_json, str):
                    entities = json.loads(entities_json)
                    for team in entities.get('teams', []):
                        teams_count[team] = teams_count.get(team, 0) + 1
                    for player in entities.get('players', []):
                        players_count[player] = players_count.get(player, 0) + 1
            except:
                pass
        
        # Top teams and players
        top_teams = [{"name": k, "mentions": v} for k, v in 
                    sorted(teams_count.items(), key=lambda x: x[1], reverse=True)[:10]]
        top_players = [{"name": k, "mentions": v} for k, v in 
                      sorted(players_count.items(), key=lambda x: x[1], reverse=True)[:10]]
        
        # Recent activity timeline
        recent_activity = []
        for post in posts_data[-20:]:
            recent_activity.append({
                "timestamp": post.get('timestamp', ''),
                "type": "post",
                "title": post.get('title', ''),
                "score": post.get('score', 0)
            })
        
        return DashboardStats(
            total_posts=len(posts_data),
            total_comments=len(comments_data),
            avg_sentiment=round(avg_sentiment, 3),
            top_teams=top_teams,
            top_players=top_players,
            recent_activity=recent_activity
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching stats: {str(e)}")


@app.get("/api/sentiment-distribution")
async def get_sentiment_distribution():
    """Get sentiment distribution over time"""
    try:
        posts_data = read_json_files(POSTS_PATH, limit=500)
        
        distribution = {
            "positive": 0,
            "neutral": 0,
            "negative": 0
        }
        
        sentiment_timeline = []
        
        for post in posts_data:
            sentiment = parse_sentiment(post.get('sentiment_json', '{}'))
            distribution[sentiment] = distribution.get(sentiment, 0) + 1
            
            sentiment_timeline.append({
                "timestamp": post.get('timestamp', ''),
                "sentiment": sentiment,
                "score": post.get('score', 0)
            })
        
        return {
            "distribution": distribution,
            "timeline": sentiment_timeline[-100:]  # Last 100 items
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching sentiment distribution: {str(e)}")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

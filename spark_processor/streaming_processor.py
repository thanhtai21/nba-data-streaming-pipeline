"""
Spark Structured Streaming Processor for NBA Reddit Data
Performs NLP, Sentiment Analysis, and Viral Trend Prediction
"""

import os
import json
import logging
from datetime import datetime
from typing import Dict, Any

from pyspark.sql import SparkSession
from pyspark.sql.functions import (
    from_json, col, udf, window, count, avg, sum as spark_sum,
    current_timestamp, expr, lit
)
from pyspark.sql.types import (
    StructType, StructField, StringType, IntegerType, 
    FloatType, BooleanType, TimestampType
)

# NLP imports
import nltk
from textblob import TextBlob
import re

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class NBASentimentAnalyzer:
    """NBA-specific sentiment analysis"""
    
    # NBA teams for entity extraction
    NBA_TEAMS = [
        'lakers', 'celtics', 'warriors', 'nets', 'bucks', 'heat', 'clippers',
        'nuggets', 'suns', 'mavericks', 'grizzlies', 'timberwolves', 'pelicans',
        'kings', 'knicks', '76ers', 'cavaliers', 'bulls', 'raptors', 'hawks',
        'hornets', 'magic', 'wizards', 'pacers', 'pistons', 'rockets', 'spurs',
        'thunder', 'jazz', 'trail blazers', 'blazers'
    ]
    
    # Popular NBA players (sample - can be expanded)
    NBA_PLAYERS = [
        'lebron', 'curry', 'durant', 'giannis', 'jokic', 'embiid', 'tatum',
        'luka', 'doncic', 'booker', 'mitchell', 'young', 'morant', 'harden',
        'kawhi', 'leonard', 'davis', 'anthony', 'westbrook', 'paul', 'butler',
        'towns', 'randle', 'beal', 'lillard', 'klay', 'thompson'
    ]
    
    @staticmethod
    def analyze_sentiment(text: str) -> Dict[str, float]:
        """Analyze sentiment using TextBlob"""
        if not text or len(text.strip()) == 0:
            return {
                'polarity': 0.0,
                'subjectivity': 0.0,
                'sentiment': 'neutral'
            }
        
        try:
            blob = TextBlob(text)
            polarity = blob.sentiment.polarity
            subjectivity = blob.sentiment.subjectivity
            
            # Classify sentiment
            if polarity > 0.1:
                sentiment = 'positive'
            elif polarity < -0.1:
                sentiment = 'negative'
            else:
                sentiment = 'neutral'
            
            return {
                'polarity': float(polarity),
                'subjectivity': float(subjectivity),
                'sentiment': sentiment
            }
        except Exception as e:
            logger.error(f"Sentiment analysis error: {e}")
            return {
                'polarity': 0.0,
                'subjectivity': 0.0,
                'sentiment': 'neutral'
            }
    
    @staticmethod
    def extract_entities(text: str) -> Dict[str, Any]:
        """Extract NBA teams and players mentioned"""
        if not text:
            return {'teams': [], 'players': []}
        
        text_lower = text.lower()
        
        teams = [team for team in NBASentimentAnalyzer.NBA_TEAMS 
                if team in text_lower]
        players = [player for player in NBASentimentAnalyzer.NBA_PLAYERS 
                  if player in text_lower]
        
        return {
            'teams': teams,
            'players': players
        }
    
    @staticmethod
    def calculate_engagement_score(score: int, num_comments: int, upvote_ratio: float) -> float:
        """Calculate engagement score for posts"""
        try:
            # Weighted formula
            engagement = (score * 0.5) + (num_comments * 0.3) + (upvote_ratio * 20 * 0.2)
            return float(engagement)
        except:
            return 0.0


def process_nba_data():
    """Main Spark Structured Streaming job"""
    
    # Initialize Spark Session
    spark = SparkSession.builder \
        .appName("NBA_Reddit_Analytics") \
        .config("spark.sql.streaming.checkpointLocation", "/storage/checkpoints") \
        .config("spark.sql.shuffle.partitions", "3") \
        .getOrCreate()
    
    spark.sparkContext.setLogLevel("WARN")
    logger.info("Spark session initialized")
    
    # Kafka configuration
    kafka_bootstrap = os.getenv('KAFKA_BOOTSTRAP_SERVERS', 'redpanda:29092')
    
    # Define schemas
    post_schema = StructType([
        StructField("id", StringType(), True),
        StructField("type", StringType(), True),
        StructField("created_utc", FloatType(), True),
        StructField("timestamp", StringType(), True),
        StructField("title", StringType(), True),
        StructField("selftext", StringType(), True),
        StructField("author", StringType(), True),
        StructField("subreddit", StringType(), True),
        StructField("score", IntegerType(), True),
        StructField("upvote_ratio", FloatType(), True),
        StructField("num_comments", IntegerType(), True),
        StructField("url", StringType(), True),
        StructField("is_self", BooleanType(), True),
        StructField("link_flair_text", StringType(), True),
        StructField("permalink", StringType(), True)
    ])
    
    comment_schema = StructType([
        StructField("id", StringType(), True),
        StructField("type", StringType(), True),
        StructField("created_utc", FloatType(), True),
        StructField("timestamp", StringType(), True),
        StructField("body", StringType(), True),
        StructField("author", StringType(), True),
        StructField("subreddit", StringType(), True),
        StructField("score", IntegerType(), True),
        StructField("submission_id", StringType(), True),
        StructField("parent_id", StringType(), True),
        StructField("permalink", StringType(), True)
    ])
    
    # UDFs for sentiment analysis
    def sentiment_udf_func(text):
        result = NBASentimentAnalyzer.analyze_sentiment(text)
        return json.dumps(result)
    
    def entities_udf_func(text):
        result = NBASentimentAnalyzer.extract_entities(text)
        return json.dumps(result)
    
    def engagement_udf_func(score, num_comments, upvote_ratio):
        return NBASentimentAnalyzer.calculate_engagement_score(
            score or 0, num_comments or 0, upvote_ratio or 0.5
        )
    
    sentiment_udf = udf(sentiment_udf_func, StringType())
    entities_udf = udf(entities_udf_func, StringType())
    engagement_udf = udf(engagement_udf_func, FloatType())
    
    # Read from Kafka - Posts
    posts_df = spark \
        .readStream \
        .format("kafka") \
        .option("kafka.bootstrap.servers", kafka_bootstrap) \
        .option("subscribe", "nba-posts") \
        .option("startingOffsets", "earliest") \
        .option("failOnDataLoss", "false") \
        .load()
    
    # Parse JSON and apply transformations for posts
    posts_parsed = posts_df \
        .selectExpr("CAST(value AS STRING) as json_str") \
        .select(from_json(col("json_str"), post_schema).alias("data")) \
        .select("data.*") \
        .withColumn("content", expr("concat(title, ' ', selftext)")) \
        .withColumn("sentiment_json", sentiment_udf(col("content"))) \
        .withColumn("entities_json", entities_udf(col("content"))) \
        .withColumn("engagement_score", engagement_udf(
            col("score"), col("num_comments"), col("upvote_ratio")
        )) \
        .withColumn("process_time", current_timestamp())
    
    # Read from Kafka - Comments
    comments_df = spark \
        .readStream \
        .format("kafka") \
        .option("kafka.bootstrap.servers", kafka_bootstrap) \
        .option("subscribe", "nba-comments") \
        .option("startingOffsets", "earliest") \
        .option("failOnDataLoss", "false") \
        .load()
    
    # Parse JSON and apply transformations for comments
    comments_parsed = comments_df \
        .selectExpr("CAST(value AS STRING) as json_str") \
        .select(from_json(col("json_str"), comment_schema).alias("data")) \
        .select("data.*") \
        .withColumn("sentiment_json", sentiment_udf(col("body"))) \
        .withColumn("entities_json", entities_udf(col("body"))) \
        .withColumn("process_time", current_timestamp())
    
    # Write processed posts to storage
    posts_query = posts_parsed \
        .writeStream \
        .outputMode("append") \
        .format("json") \
        .option("path", "/storage/data/posts") \
        .option("checkpointLocation", "/storage/checkpoints/posts") \
        .trigger(processingTime='30 seconds') \
        .start()
    
    # Write processed comments to storage
    comments_query = comments_parsed \
        .writeStream \
        .outputMode("append") \
        .format("json") \
        .option("path", "/storage/data/comments") \
        .option("checkpointLocation", "/storage/checkpoints/comments") \
        .trigger(processingTime='30 seconds') \
        .start()
    
    # Aggregation: Trending topics by engagement (5-minute windows)
    trending_query = posts_parsed \
        .withWatermark("process_time", "10 minutes") \
        .groupBy(
            window(col("process_time"), "5 minutes", "1 minute"),
            col("subreddit")
        ) \
        .agg(
            count("*").alias("post_count"),
            avg("engagement_score").alias("avg_engagement"),
            spark_sum("score").alias("total_score")
        ) \
        .writeStream \
        .outputMode("append") \
        .format("json") \
        .option("path", "/storage/results/trending") \
        .option("checkpointLocation", "/storage/checkpoints/trending") \
        .trigger(processingTime='1 minute') \
        .start()
    
    logger.info("All streaming queries started successfully")
    logger.info("Processing NBA Reddit data...")
    
    # Wait for termination
    spark.streams.awaitAnyTermination()


if __name__ == "__main__":
    try:
        process_nba_data()
    except Exception as e:
        logger.error(f"Error in Spark job: {e}", exc_info=True)
        raise

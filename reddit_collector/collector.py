"""
Reddit Data Collector - NBA Community Analytics
Streams posts and comments from NBA-related subreddits to Redpanda/Kafka
"""

import os
import json
import time
import logging
from datetime import datetime
from typing import Dict, Any

import praw
from kafka import KafkaProducer
from kafka.errors import KafkaError

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


class RedditNBACollector:
    """Collects NBA-related posts and comments from Reddit and streams to Kafka"""
    
    def __init__(self):
        """Initialize Reddit API and Kafka producer"""
        # Reddit API configuration
        self.reddit = praw.Reddit(
            client_id=os.getenv('REDDIT_CLIENT_ID'),
            client_secret=os.getenv('REDDIT_CLIENT_SECRET'),
            user_agent=os.getenv('REDDIT_USER_AGENT', 'NBA_Analytics_Bot/1.0')
        )
        
        # Kafka configuration
        kafka_servers = os.getenv('KAFKA_BOOTSTRAP_SERVERS', 'redpanda:29092')
        self.producer = KafkaProducer(
            bootstrap_servers=kafka_servers.split(','),
            value_serializer=lambda v: json.dumps(v).encode('utf-8'),
            key_serializer=lambda k: k.encode('utf-8') if k else None,
            acks='all',
            retries=3,
            max_in_flight_requests_per_connection=1
        )
        
        # Topics
        self.topic_posts = os.getenv('KAFKA_TOPIC_POSTS', 'nba-posts')
        self.topic_comments = os.getenv('KAFKA_TOPIC_COMMENTS', 'nba-comments')
        
        # Subreddits to monitor
        subreddits = os.getenv('REDDIT_SUBREDDITS', 'nba,Basketball')
        self.subreddit = self.reddit.subreddit('+'.join(subreddits.split(',')))
        
        logger.info(f"Initialized Reddit collector for subreddits: {subreddits}")
        logger.info(f"Connected to Kafka at: {kafka_servers}")
    
    def extract_post_data(self, submission) -> Dict[str, Any]:
        """Extract relevant data from a Reddit submission"""
        try:
            return {
                'id': submission.id,
                'type': 'post',
                'created_utc': submission.created_utc,
                'timestamp': datetime.utcfromtimestamp(submission.created_utc).isoformat(),
                'title': submission.title,
                'selftext': submission.selftext if submission.is_self else '',
                'author': str(submission.author) if submission.author else '[deleted]',
                'subreddit': str(submission.subreddit),
                'score': submission.score,
                'upvote_ratio': submission.upvote_ratio,
                'num_comments': submission.num_comments,
                'url': submission.url,
                'is_self': submission.is_self,
                'link_flair_text': submission.link_flair_text,
                'permalink': f"https://reddit.com{submission.permalink}"
            }
        except Exception as e:
            logger.error(f"Error extracting post data: {e}")
            return None
    
    def extract_comment_data(self, comment) -> Dict[str, Any]:
        """Extract relevant data from a Reddit comment"""
        try:
            return {
                'id': comment.id,
                'type': 'comment',
                'created_utc': comment.created_utc,
                'timestamp': datetime.utcfromtimestamp(comment.created_utc).isoformat(),
                'body': comment.body,
                'author': str(comment.author) if comment.author else '[deleted]',
                'subreddit': str(comment.subreddit),
                'score': comment.score,
                'submission_id': comment.submission.id if hasattr(comment, 'submission') else None,
                'parent_id': comment.parent_id,
                'permalink': f"https://reddit.com{comment.permalink}"
            }
        except Exception as e:
            logger.error(f"Error extracting comment data: {e}")
            return None
    
    def send_to_kafka(self, topic: str, key: str, data: Dict[str, Any]):
        """Send data to Kafka topic"""
        try:
            future = self.producer.send(topic, key=key, value=data)
            future.get(timeout=10)  # Wait for acknowledgment
        except KafkaError as e:
            logger.error(f"Failed to send to Kafka topic {topic}: {e}")
        except Exception as e:
            logger.error(f"Unexpected error sending to Kafka: {e}")
    
    def stream_posts(self):
        """Stream new posts from subreddit"""
        logger.info("Starting to stream posts...")
        
        try:
            for submission in self.subreddit.stream.submissions(skip_existing=True):
                post_data = self.extract_post_data(submission)
                
                if post_data:
                    self.send_to_kafka(
                        topic=self.topic_posts,
                        key=post_data['id'],
                        data=post_data
                    )
                    logger.info(f"Collected post: {post_data['id']} - {post_data['title'][:50]}")
                
                time.sleep(0.1)  # Rate limiting
                
        except Exception as e:
            logger.error(f"Error in post streaming: {e}")
            time.sleep(5)
    
    def stream_comments(self):
        """Stream new comments from subreddit"""
        logger.info("Starting to stream comments...")
        
        try:
            for comment in self.subreddit.stream.comments(skip_existing=True):
                comment_data = self.extract_comment_data(comment)
                
                if comment_data:
                    self.send_to_kafka(
                        topic=self.topic_comments,
                        key=comment_data['id'],
                        data=comment_data
                    )
                    logger.info(f"Collected comment: {comment_data['id']} - {comment_data['body'][:50]}")
                
                time.sleep(0.1)  # Rate limiting
                
        except Exception as e:
            logger.error(f"Error in comment streaming: {e}")
            time.sleep(5)
    
    def run(self):
        """Run the collector - streams both posts and comments"""
        logger.info("Starting NBA Reddit Data Collector...")
        
        # Create topics if they don't exist
        try:
            from kafka.admin import KafkaAdminClient, NewTopic
            admin_client = KafkaAdminClient(
                bootstrap_servers=os.getenv('KAFKA_BOOTSTRAP_SERVERS', 'redpanda:29092').split(',')
            )
            
            topics = [
                NewTopic(name=self.topic_posts, num_partitions=3, replication_factor=1),
                NewTopic(name=self.topic_comments, num_partitions=3, replication_factor=1)
            ]
            
            try:
                admin_client.create_topics(new_topics=topics, validate_only=False)
                logger.info(f"Created topics: {self.topic_posts}, {self.topic_comments}")
            except Exception as e:
                logger.info(f"Topics may already exist: {e}")
            
            admin_client.close()
        except Exception as e:
            logger.warning(f"Could not create topics: {e}")
        
        # First, collect some existing hot posts to have initial data
        logger.info("Collecting initial hot posts...")
        try:
            for i, submission in enumerate(self.subreddit.hot(limit=20)):
                if i >= 20:
                    break
                post_data = self.extract_post_data(submission)
                if post_data:
                    self.send_to_kafka(self.topic_posts, post_data['id'], post_data)
                    logger.info(f"✓ Hot Post: {post_data['title'][:60]}")
                time.sleep(0.5)
        except Exception as e:
            logger.error(f"Error collecting hot posts: {e}")
        
        # Collect some new posts
        logger.info("Collecting new posts...")
        try:
            for i, submission in enumerate(self.subreddit.new(limit=10)):
                if i >= 10:
                    break
                post_data = self.extract_post_data(submission)
                if post_data:
                    self.send_to_kafka(self.topic_posts, post_data['id'], post_data)
                    logger.info(f"✓ New Post: {post_data['title'][:60]}")
                time.sleep(0.5)
        except Exception as e:
            logger.error(f"Error collecting new posts: {e}")
        
        # Now start streaming - alternating between posts and comments
        logger.info("Starting real-time streaming...")
        while True:
            try:
                # Stream some comments
                for i, comment in enumerate(self.subreddit.stream.comments(skip_existing=True)):
                    if i >= 5:  # Process 5 comments
                        break
                    comment_data = self.extract_comment_data(comment)
                    if comment_data:
                        self.send_to_kafka(self.topic_comments, comment_data['id'], comment_data)
                        logger.info(f"✓ Comment: {comment_data['id']}")
                
                # Stream some new posts (don't skip existing to catch any we might have missed)
                for i, submission in enumerate(self.subreddit.stream.submissions(skip_existing=False, pause_after=2)):
                    if submission is None:
                        break
                    if i >= 3:  # Process up to 3 posts
                        break
                    post_data = self.extract_post_data(submission)
                    if post_data:
                        self.send_to_kafka(self.topic_posts, post_data['id'], post_data)
                        logger.info(f"✓ Stream Post: {post_data['title'][:60]}")
                
                time.sleep(5)  # Brief pause between cycles
                
            except Exception as e:
                logger.error(f"Error in main loop: {e}")
                time.sleep(10)
    
    def close(self):
        """Close connections"""
        self.producer.close()
        logger.info("Collector closed")


def main():
    """Main entry point"""
    collector = RedditNBACollector()
    
    try:
        collector.run()
    except KeyboardInterrupt:
        logger.info("Shutting down gracefully...")
    finally:
        collector.close()


if __name__ == "__main__":
    main()

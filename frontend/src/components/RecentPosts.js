import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './RecentPosts.css';

function RecentPosts({ posts }) {
  const [filter, setFilter] = useState('all');
  const [visibleCount, setVisibleCount] = useState(10);

  const getSentimentColor = (sentiment) => {
    switch(sentiment) {
      case 'positive': return '#4caf50';
      case 'negative': return '#f44336';
      default: return '#ff9800';
    }
  };

  const getSentimentEmoji = (sentiment) => {
    switch(sentiment) {
      case 'positive': return '😊';
      case 'negative': return '😔';
      default: return '😐';
    }
  };

  const getSentimentLabel = (sentiment) => {
    return sentiment ? sentiment.toUpperCase() : 'NEUTRAL';
  };

  const filteredPosts = filter === 'all' 
    ? posts 
    : posts.filter(post => post.sentiment === filter);

  const visiblePosts = filteredPosts.slice(0, visibleCount);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, x: -20 },
    visible: { 
      opacity: 1, 
      x: 0,
      transition: {
        type: "spring",
        stiffness: 100
      }
    }
  };

  return (
    <motion.div 
      className="card recent-posts-card"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.3 }}
    >
      <div className="card-header">
        <h2 className="card-title">📰 Recent Posts</h2>
        <div className="post-count-badge">
          {filteredPosts.length} posts
        </div>
      </div>

      {/* Sentiment Filter */}
      <div className="sentiment-filter">
        <motion.button
          className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          All
        </motion.button>
        <motion.button
          className={`filter-btn positive ${filter === 'positive' ? 'active' : ''}`}
          onClick={() => setFilter('positive')}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          😊 Positive
        </motion.button>
        <motion.button
          className={`filter-btn neutral ${filter === 'neutral' ? 'active' : ''}`}
          onClick={() => setFilter('neutral')}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          😐 Neutral
        </motion.button>
        <motion.button
          className={`filter-btn negative ${filter === 'negative' ? 'active' : ''}`}
          onClick={() => setFilter('negative')}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          😔 Negative
        </motion.button>
      </div>

      <motion.div 
        className="posts-list"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <AnimatePresence mode="popLayout">
          {visiblePosts.map((post, index) => (
            <motion.div
              key={post.id}
              className="post-item"
              variants={itemVariants}
              layout
              whileHover={{ 
                scale: 1.02,
                x: 5,
                transition: { duration: 0.2 }
              }}
            >
              <div className="post-header">
                <div className="post-meta">
                  <span className="post-author">👤 u/{post.author}</span>
                  <span className="post-time">
                    {new Date(post.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <motion.div 
                  className="sentiment-badge"
                  style={{ 
                    background: getSentimentColor(post.sentiment),
                    color: 'white'
                  }}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.1 + index * 0.02 }}
                >
                  {getSentimentEmoji(post.sentiment)}
                  <span>{getSentimentLabel(post.sentiment)}</span>
                </motion.div>
              </div>

              <h4 className="post-title">{post.title}</h4>

              <div className="post-stats">
                <div className="stat-group">
                  <span className="stat-icon">⬆️</span>
                  <span className="stat-value">{post.score}</span>
                </div>
                <div className="stat-group">
                  <span className="stat-icon">💬</span>
                  <span className="stat-value">{post.num_comments}</span>
                </div>
                {post.engagement_score && (
                  <div className="stat-group">
                    <span className="stat-icon">🔥</span>
                    <span className="stat-value">{post.engagement_score.toFixed(1)}</span>
                  </div>
                )}
              </div>

              {/* Progress bar based on engagement */}
              <motion.div 
                className="engagement-bar"
                initial={{ width: 0 }}
                animate={{ width: '100%' }}
                transition={{ delay: 0.2 + index * 0.02, duration: 0.5 }}
              >
                <motion.div
                  className="engagement-fill"
                  style={{ 
                    background: getSentimentColor(post.sentiment)
                  }}
                  initial={{ width: 0 }}
                  animate={{ 
                    width: `${Math.min(100, (post.engagement_score || post.score) / 2)}%` 
                  }}
                  transition={{ delay: 0.4 + index * 0.02, duration: 0.8 }}
                />
              </motion.div>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>

      {/* Load More Button */}
      {visibleCount < filteredPosts.length && (
        <motion.button
          className="load-more-btn"
          onClick={() => setVisibleCount(prev => prev + 10)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          Load More ({filteredPosts.length - visibleCount} remaining)
        </motion.button>
      )}
    </motion.div>
  );
}

export default RecentPosts;

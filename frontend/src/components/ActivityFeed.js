import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './ActivityFeed.css';

function ActivityFeed({ recentActivity }) {
  const [visibleItems, setVisibleItems] = useState([]);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (recentActivity && recentActivity.length > 0) {
      setVisibleItems(recentActivity.slice(-20).reverse());
    }
  }, [recentActivity]);

  const getActivityIcon = (type) => {
    switch(type) {
      case 'post': return '📝';
      case 'comment': return '💬';
      case 'trending': return '🔥';
      default: return '📊';
    }
  };

  const getActivityColor = (score) => {
    if (score > 100) return '#4caf50';
    if (score > 50) return '#ff9800';
    return '#2196f3';
  };

  const getRelativeTime = (timestamp) => {
    try {
      const date = new Date(timestamp);
      const now = new Date();
      const diffMs = now - date;
      const diffSec = Math.floor(diffMs / 1000);
      const diffMin = Math.floor(diffSec / 60);
      const diffHour = Math.floor(diffMin / 60);
      
      if (diffSec < 60) return `${diffSec}s ago`;
      if (diffMin < 60) return `${diffMin}m ago`;
      if (diffHour < 24) return `${diffHour}h ago`;
      return date.toLocaleDateString();
    } catch {
      return 'Just now';
    }
  };

  const filteredItems = filter === 'all' 
    ? visibleItems 
    : visibleItems.filter(item => item.type === filter);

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
    },
    exit: {
      opacity: 0,
      x: 20,
      transition: { duration: 0.2 }
    }
  };

  return (
    <motion.div 
      className="card activity-feed-card"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.4 }}
    >
      <div className="card-header">
        <div className="header-with-indicator">
          <h2 className="card-title">🎬 Live Activity Feed</h2>
          <motion.div 
            className="live-indicator"
            animate={{ 
              scale: [1, 1.2, 1],
              opacity: [1, 0.5, 1]
            }}
            transition={{ 
              duration: 2, 
              repeat: Infinity 
            }}
          >
            <span className="live-dot"></span>
            LIVE
          </motion.div>
        </div>
        
        <div className="activity-filters">
          <motion.button
            className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            All
          </motion.button>
          <motion.button
            className={`filter-btn ${filter === 'post' ? 'active' : ''}`}
            onClick={() => setFilter('post')}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            Posts
          </motion.button>
          <motion.button
            className={`filter-btn ${filter === 'comment' ? 'active' : ''}`}
            onClick={() => setFilter('comment')}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            Comments
          </motion.button>
        </div>
      </div>

      <motion.div 
        className="activity-list"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <AnimatePresence mode="popLayout">
          {filteredItems.length > 0 ? (
            filteredItems.map((item, index) => (
              <motion.div
                key={`${item.timestamp}-${index}`}
                className="activity-item"
                variants={itemVariants}
                layout
                whileHover={{ 
                  scale: 1.02,
                  x: 5,
                  transition: { duration: 0.2 }
                }}
              >
                <div 
                  className="activity-icon"
                  style={{ 
                    background: `linear-gradient(135deg, ${getActivityColor(item.score)} 0%, ${getActivityColor(item.score)}dd 100%)` 
                  }}
                >
                  {getActivityIcon(item.type)}
                </div>
                
                <div className="activity-content">
                  <div className="activity-header">
                    <span className="activity-type">{item.type?.toUpperCase()}</span>
                    <span className="activity-time">{getRelativeTime(item.timestamp)}</span>
                  </div>
                  
                  <p className="activity-title">{item.title || 'Activity update'}</p>
                  
                  <div className="activity-stats">
                    <span className="stat-item">
                      ⬆️ {item.score || 0}
                    </span>
                    {item.num_comments > 0 && (
                      <span className="stat-item">
                        💬 {item.num_comments}
                      </span>
                    )}
                  </div>
                </div>

                <motion.div 
                  className="activity-pulse"
                  animate={{
                    scale: [1, 1.5, 1],
                    opacity: [0.5, 0, 0.5]
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    delay: index * 0.2
                  }}
                />
              </motion.div>
            ))
          ) : (
            <motion.div 
              className="no-activity"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <div className="no-activity-icon">🔍</div>
              <p>No activity yet</p>
              <small>Activity will appear here as data is collected</small>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}

export default ActivityFeed;


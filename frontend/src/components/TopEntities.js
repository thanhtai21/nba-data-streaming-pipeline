import React from 'react';
import { motion } from 'framer-motion';
import './TopEntities.css';

function TopEntities({ title, data, color }) {
  const maxMentions = data && data.length > 0 ? Math.max(...data.map(d => d.mentions)) : 1;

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

  const getRankColor = (index) => {
    if (index === 0) return 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)'; // Gold
    if (index === 1) return 'linear-gradient(135deg, #C0C0C0 0%, #A8A8A8 100%)'; // Silver
    if (index === 2) return 'linear-gradient(135deg, #CD7F32 0%, #B8860B 100%)'; // Bronze
    return `linear-gradient(135deg, ${color} 0%, ${color}dd 100%)`;
  };

  const getRankEmoji = (index) => {
    if (index === 0) return '🥇';
    if (index === 1) return '🥈';
    if (index === 2) return '🥉';
    return '⭐';
  };

  if (!data || data.length === 0) {
    return (
      <motion.div 
        className="card top-entities-card"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="card-header">
          <h2 className="card-title">{title}</h2>
        </div>
        <div className="no-entities">
          <p>No data available yet</p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div 
      className="card top-entities-card"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.4 }}
    >
      <div className="card-header">
        <h2 className="card-title">{title}</h2>
        <div 
          className="entity-count-badge"
          style={{ background: color }}
        >
          {data.length}
        </div>
      </div>

      <motion.div 
        className="entities-list"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {data.map((entity, index) => {
          const percentage = (entity.mentions / maxMentions) * 100;
          return (
            <motion.div
              key={index}
              className="entity-item"
              variants={itemVariants}
              whileHover={{ 
                scale: 1.02,
                x: 5,
                transition: { duration: 0.2 }
              }}
            >
              <div 
                className="entity-rank-badge"
                style={{ background: getRankColor(index) }}
              >
                <span className="rank-emoji">{getRankEmoji(index)}</span>
                <span className="rank-position">#{index + 1}</span>
              </div>

              <div className="entity-details">
                <div className="entity-header">
                  <span className="entity-name">
                    {entity.name || entity.team || entity.player || 'Unknown'}
                  </span>
                  <motion.span 
                    className="entity-mentions"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.2 + index * 0.05 }}
                  >
                    {entity.mentions}
                  </motion.span>
                </div>

                <div className="entity-bar-container">
                  <motion.div 
                    className="entity-bar"
                    initial={{ width: 0 }}
                    animate={{ width: '100%' }}
                    transition={{ delay: 0.3 + index * 0.05 }}
                  >
                    <motion.div
                      className="entity-bar-fill"
                      style={{ background: color }}
                      initial={{ width: 0 }}
                      animate={{ width: `${percentage}%` }}
                      transition={{ delay: 0.5 + index * 0.05, duration: 0.8 }}
                    />
                  </motion.div>
                  <span className="percentage-label">{percentage.toFixed(0)}%</span>
                </div>
              </div>

              {/* Sparkle effect for top 3 */}
              {index < 3 && (
                <motion.div 
                  className="entity-sparkle"
                  animate={{
                    scale: [1, 1.5, 1],
                    opacity: [0.5, 1, 0.5],
                    rotate: [0, 180, 360]
                  }}
                  transition={{
                    duration: 3,
                    repeat: Infinity,
                    delay: index * 0.5
                  }}
                />
              )}
            </motion.div>
          );
        })}
      </motion.div>
    </motion.div>
  );
}

export default TopEntities;

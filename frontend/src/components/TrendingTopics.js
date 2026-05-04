import React from 'react';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import './TrendingTopics.css';

function TrendingTopics({ trending }) {
  const getIntensityColor = (value, max) => {
    const intensity = value / max;
    if (intensity > 0.7) return '#f44336';
    if (intensity > 0.4) return '#ff9800';
    return '#4caf50';
  };

  // Prepare data for chart
  const chartData = trending.slice(0, 8).map(item => ({
    name: item.subreddit || 'Unknown',
    posts: item.post_count || 0,
    engagement: item.avg_engagement ? parseFloat(item.avg_engagement.toFixed(1)) : 0,
    score: item.total_score || 0
  }));

  const maxEngagement = Math.max(...chartData.map(d => d.engagement), 1);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, scale: 0.8 },
    visible: { 
      opacity: 1, 
      scale: 1,
      transition: {
        type: "spring",
        stiffness: 100
      }
    }
  };

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="custom-tooltip-trending">
          <h4>{data.name}</h4>
          <p><strong>Posts:</strong> {data.posts}</p>
          <p><strong>Engagement:</strong> {data.engagement}</p>
          <p><strong>Total Score:</strong> {data.score}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <motion.div 
      className="card trending-topics-card"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
    >
      <div className="card-header">
        <h2 className="card-title">🔥 Trending Topics</h2>
        <div className="trending-indicator">
          <motion.span
            className="fire-emoji"
            animate={{
              scale: [1, 1.2, 1],
              rotate: [0, 10, -10, 0]
            }}
            transition={{
              duration: 2,
              repeat: Infinity
            }}
          >
            🔥
          </motion.span>
          <span className="trending-count">{trending.length}</span>
        </div>
      </div>

      {/* Chart Visualization */}
      <div className="trending-chart">
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.1)" />
            <XAxis 
              dataKey="name" 
              tick={{ fontSize: 10 }}
              angle={-45}
              textAnchor="end"
              height={60}
            />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="engagement" radius={[8, 8, 0, 0]}>
              {chartData.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={getIntensityColor(entry.engagement, maxEngagement)} 
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Trending List */}
      <motion.div 
        className="trending-list"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {trending.slice(0, 10).map((item, index) => {
          const intensity = item.avg_engagement / maxEngagement;
          return (
            <motion.div
              key={index}
              className="trending-item"
              variants={itemVariants}
              whileHover={{ 
                scale: 1.03,
                x: 5,
                transition: { duration: 0.2 }
              }}
            >
              <div className="trending-rank">
                <motion.span 
                  className="rank-number"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: index * 0.1 }}
                >
                  #{index + 1}
                </motion.span>
              </div>

              <div className="trending-info">
                <h4 className="trending-name">
                  r/{item.subreddit}
                  <motion.span 
                    className="trending-badge"
                    style={{ background: getIntensityColor(item.avg_engagement, maxEngagement) }}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.2 + index * 0.05 }}
                  >
                    HOT
                  </motion.span>
                </h4>
                
                <div className="trending-stats-row">
                  <span className="stat-mini">
                    📝 {item.post_count} posts
                  </span>
                  <span className="stat-mini">
                    ⬆️ {item.total_score}
                  </span>
                  <span className="stat-mini">
                    🔥 {item.avg_engagement?.toFixed(1) || 0}
                  </span>
                </div>

                {/* Progress Bar */}
                <motion.div 
                  className="intensity-bar"
                  initial={{ width: 0 }}
                  animate={{ width: '100%' }}
                  transition={{ delay: 0.3 + index * 0.05 }}
                >
                  <motion.div
                    className="intensity-fill"
                    style={{ background: getIntensityColor(item.avg_engagement, maxEngagement) }}
                    initial={{ width: 0 }}
                    animate={{ width: `${intensity * 100}%` }}
                    transition={{ delay: 0.5 + index * 0.05, duration: 0.8 }}
                  />
                </motion.div>
              </div>

              {/* Pulse effect */}
              <motion.div 
                className="trending-pulse"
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
          );
        })}
      </motion.div>
    </motion.div>
  );
}

export default TrendingTopics;

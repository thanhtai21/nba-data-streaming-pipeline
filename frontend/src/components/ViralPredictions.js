import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import './ViralPredictions.css';

function ViralPredictions({ predictions }) {
  const getViralColor = (prediction) => {
    switch(prediction) {
      case 'high': return '#f44336';
      case 'medium': return '#ff9800';
      default: return '#4caf50';
    }
  };

  const getViralIcon = (prediction) => {
    switch(prediction) {
      case 'high': return '🔥🔥🔥';
      case 'medium': return '🔥🔥';
      default: return '🔥';
    }
  };

  const getViralBadgeClass = (prediction) => {
    return `viral-badge viral-${prediction}`;
  };

  // Prepare forecast data for chart
  const forecastData = predictions?.time_series_forecast?.next_24h_forecast
    ? predictions.time_series_forecast.next_24h_forecast.map((value, index) => ({
        hour: `+${index + 1}h`,
        forecast: Math.max(0, value).toFixed(1)
      }))
    : [];

  const growthMetrics = predictions?.growth_metrics || {};
  const hasGrowthData = Object.keys(growthMetrics).length > 0;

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
      className="card viral-predictions-card"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, delay: 0.3 }}
    >
      <div className="card-header">
        <div className="header-title-group">
          <h2 className="card-title">🚀 Viral Predictions</h2>
          {predictions?.model_info && (
            <span className="model-badge">
              AI-Powered
            </span>
          )}
        </div>
        {predictions?.timestamp && (
          <span className="prediction-time">
            {new Date(predictions.timestamp).toLocaleTimeString()}
          </span>
        )}
      </div>
      
      {/* Growth Metrics Dashboard */}
      {hasGrowthData && (
        <motion.div 
          className="growth-metrics"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div className="metric-card">
            <div className="metric-icon">📈</div>
            <div className="metric-content">
              <div className="metric-label">Growth Rate</div>
              <div className="metric-value" style={{ 
                color: growthMetrics.growth_rate > 0 ? '#4caf50' : '#f44336' 
              }}>
                {growthMetrics.growth_rate > 0 ? '+' : ''}
                {(growthMetrics.growth_rate * 100).toFixed(1)}%
              </div>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-icon">⚡</div>
            <div className="metric-content">
              <div className="metric-label">Acceleration</div>
              <div className="metric-value" style={{ 
                color: growthMetrics.acceleration > 0 ? '#4caf50' : '#f44336' 
              }}>
                {growthMetrics.acceleration > 0 ? '+' : ''}
                {(growthMetrics.acceleration * 100).toFixed(2)}%
              </div>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-icon">🎯</div>
            <div className="metric-content">
              <div className="metric-label">Momentum</div>
              <div className="metric-value">
                {growthMetrics.momentum?.toFixed(0) || 0}
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Time Series Forecast Chart */}
      {forecastData.length > 0 && (
        <motion.div 
          className="forecast-section"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          transition={{ delay: 0.4 }}
        >
          <h3 className="section-title">
            📊 24-Hour Forecast
            {predictions?.time_series_forecast?.models_used && (
              <span className="models-info">
                {predictions.time_series_forecast.models_used.join(', ')}
              </span>
            )}
          </h3>
          <div className="forecast-chart">
            <ResponsiveContainer width="100%" height={150}>
              <LineChart data={forecastData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis 
                  dataKey="hour" 
                  tick={{ fontSize: 10, fill: '#999' }}
                  stroke="#999"
                />
                <YAxis 
                  tick={{ fontSize: 10, fill: '#999' }}
                  stroke="#999"
                />
                <Tooltip 
                  contentStyle={{ 
                    background: 'rgba(0,0,0,0.8)', 
                    border: 'none', 
                    borderRadius: '8px',
                    color: 'white'
                  }}
                />
                <Line 
                  type="monotone" 
                  dataKey="forecast" 
                  stroke="#667eea" 
                  strokeWidth={3}
                  dot={{ fill: '#667eea', r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      )}

      <div className="predictions-content">
        {predictions?.top_viral_predictions && predictions.top_viral_predictions.length > 0 ? (
          <>
            {/* Top Viral Predictions */}
            <motion.div 
              className="predictions-list"
              variants={containerVariants}
              initial="hidden"
              animate="visible"
            >
              <AnimatePresence>
                {predictions.top_viral_predictions.slice(0, 10).map((pred, index) => (
                  <motion.div
                    key={index}
                    className="prediction-item"
                    variants={itemVariants}
                    whileHover={{ 
                      scale: 1.02, 
                      x: 5,
                      transition: { duration: 0.2 }
                    }}
                    layout
                  >
                    <div className="prediction-rank">
                      <motion.span 
                        className="rank-number"
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: index * 0.1 }}
                      >
                        #{index + 1}
                      </motion.span>
                      <motion.span 
                        className="viral-icon"
                        animate={{ 
                          rotate: [0, 10, -10, 0],
                          scale: [1, 1.2, 1]
                        }}
                        transition={{ 
                          duration: 2, 
                          repeat: Infinity,
                          repeatDelay: 3,
                          delay: index * 0.2
                        }}
                      >
                        {getViralIcon(pred.viral_prediction)}
                      </motion.span>
                    </div>
                    
                    <div className="prediction-content">
                      <h4>{pred.title}</h4>
                      <div className="prediction-meta">
                        <span className="author">👤 u/{pred.author}</span>
                        <span className="reddit-score">⬆️ {pred.score}</span>
                        <span className="comments">💬 {pred.num_comments || 0}</span>
                      </div>
                      <div className="prediction-metrics">
                        <span 
                          className="viral-score"
                          style={{ color: getViralColor(pred.viral_prediction) }}
                        >
                          Viral Score: {pred.viral_score?.toFixed(1) || 'N/A'}
                        </span>
                        <motion.div 
                          className={getViralBadgeClass(pred.viral_prediction)}
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ delay: 0.3 + index * 0.1 }}
                        >
                          {pred.viral_prediction?.toUpperCase() || 'UNKNOWN'}
                        </motion.div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>

            {/* Trending Entities */}
            <div className="trending-entities">
              {predictions.trending_teams && predictions.trending_teams.length > 0 && (
                <motion.div 
                  className="entity-section"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 }}
                >
                  <h3>🏀 Trending Teams</h3>
                  <div className="entity-tags">
                    {predictions.trending_teams.slice(0, 8).map((team, idx) => (
                      <motion.span 
                        key={idx} 
                        className="entity-tag team-tag"
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: 0.7 + idx * 0.05 }}
                        whileHover={{ scale: 1.1, y: -2 }}
                      >
                        {team.entity || team.team} 
                        <span className="tag-count">
                          {team.mentions}
                        </span>
                      </motion.span>
                    ))}
                  </div>
                </motion.div>
              )}

              {predictions.trending_players && predictions.trending_players.length > 0 && (
                <motion.div 
                  className="entity-section"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.8 }}
                >
                  <h3>⭐ Trending Players</h3>
                  <div className="entity-tags">
                    {predictions.trending_players.slice(0, 10).map((player, idx) => (
                      <motion.span 
                        key={idx} 
                        className="entity-tag player-tag"
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: 0.9 + idx * 0.05 }}
                        whileHover={{ scale: 1.1, y: -2 }}
                      >
                        {player.entity || player.player}
                        <span className="tag-count">
                          {player.mentions}
                        </span>
                      </motion.span>
                    ))}
                  </div>
                </motion.div>
              )}
            </div>
          </>
        ) : (
          <motion.div 
            className="no-data"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div className="no-data-icon">🔮</div>
            <p>ML predictions will appear here once enough data is collected</p>
            <small>The model needs historical data to make accurate predictions</small>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}

export default ViralPredictions;

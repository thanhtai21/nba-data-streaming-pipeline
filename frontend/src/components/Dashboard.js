import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import './Dashboard.css';
import api from '../services/api';
import StatsOverview from './StatsOverview';
import SentimentChart from './SentimentChart';
import TrendingTopics from './TrendingTopics';
import RecentPosts from './RecentPosts';
import ViralPredictions from './ViralPredictions';
import TopEntities from './TopEntities';
import ActivityFeed from './ActivityFeed';

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [sentimentData, setSentimentData] = useState(null);
  const [trending, setTrending] = useState([]);
  const [posts, setPosts] = useState([]);
  const [predictions, setPredictions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(new Date());

  const fetchData = async () => {
    try {
      setRefreshing(true);
      
      const [statsData, sentimentDist, trendingData, postsData, predictionsData] = 
        await Promise.all([
          api.getStats(),
          api.getSentimentDistribution(),
          api.getTrending(10),
          api.getPosts(50),
          api.getPredictions()
        ]);

      setStats(statsData);
      setSentimentData(sentimentDist);
      setTrending(trendingData);
      setPosts(postsData);
      setPredictions(predictionsData);
      setLoading(false);
      setRefreshing(false);
      setLastUpdate(new Date());
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setRefreshing(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    
    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchData, 30000);
    
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="dashboard-loading">
        <motion.div 
          className="loading-content"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <motion.div 
            className="spinner-large"
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          />
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            Loading dashboard data...
          </motion.p>
          <motion.div 
            className="loading-bar"
            initial={{ width: 0 }}
            animate={{ width: "100%" }}
            transition={{ duration: 1.5, ease: "easeInOut" }}
          />
        </motion.div>
      </div>
    );
  }

  return (
    <motion.div 
      className="dashboard"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <div className="dashboard-container">
        
        {/* Refresh Controls */}
        <motion.div 
          className="dashboard-controls"
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          <div className="controls-left">
            <motion.button 
              className={`refresh-btn ${refreshing ? 'refreshing' : ''}`}
              onClick={fetchData}
              disabled={refreshing}
              whileHover={{ scale: refreshing ? 1 : 1.05 }}
              whileTap={{ scale: refreshing ? 1 : 0.95 }}
            >
              <motion.span
                animate={refreshing ? { rotate: 360 } : {}}
                transition={{ duration: 1, repeat: refreshing ? Infinity : 0, ease: "linear" }}
              >
                🔄
              </motion.span>
              {refreshing ? 'Refreshing...' : 'Refresh Data'}
            </motion.button>
            
            <div className="last-update-info">
              <span className="update-label">Last updated:</span>
              <span className="update-time">
                {lastUpdate.toLocaleTimeString()}
              </span>
            </div>
          </div>
          
          <div className="auto-refresh-indicator">
            <motion.div 
              className="indicator-dot"
              animate={{ 
                scale: [1, 1.2, 1],
                opacity: [0.5, 1, 0.5]
              }}
              transition={{ 
                duration: 2, 
                repeat: Infinity 
              }}
            />
            Auto-refresh: 30s
          </div>
        </motion.div>

        {/* Stats Overview */}
        {stats && <StatsOverview stats={stats} />}

        {/* Main Content Grid */}
        <div className="dashboard-grid">
          
          {/* Left Column - Full height */}
          <div className="dashboard-column left-column">
            {sentimentData && <SentimentChart data={sentimentData} />}
            {stats && stats.recent_activity && (
              <ActivityFeed recentActivity={stats.recent_activity} />
            )}
          </div>

          {/* Middle Column */}
          <div className="dashboard-column middle-column">
            {trending && trending.length > 0 && <TrendingTopics trending={trending} />}
            {posts && posts.length > 0 && <RecentPosts posts={posts} />}
          </div>

          {/* Right Column */}
          <div className="dashboard-column right-column">
            {predictions && <ViralPredictions predictions={predictions} />}
            {stats && (
              <>
                <TopEntities 
                  title="🏀 Top Teams" 
                  data={stats.top_teams} 
                  color="#667eea"
                />
                <TopEntities 
                  title="⭐ Top Players" 
                  data={stats.top_players} 
                  color="#764ba2"
                />
              </>
            )}
          </div>

        </div>
      </div>
      
      {/* Background decoration */}
      <div className="dashboard-decoration">
        <motion.div 
          className="decoration-circle circle-1"
          animate={{
            scale: [1, 1.2, 1],
            rotate: [0, 180, 360]
          }}
          transition={{
            duration: 20,
            repeat: Infinity,
            ease: "linear"
          }}
        />
        <motion.div 
          className="decoration-circle circle-2"
          animate={{
            scale: [1.2, 1, 1.2],
            rotate: [360, 180, 0]
          }}
          transition={{
            duration: 25,
            repeat: Infinity,
            ease: "linear"
          }}
        />
      </div>
    </motion.div>
  );
}

export default Dashboard;

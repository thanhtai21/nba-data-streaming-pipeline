import React from 'react';
import { motion } from 'framer-motion';
import CountUp from 'react-countup';
import { useInView } from 'react-intersection-observer';
import './StatsOverview.css';

function StatsOverview({ stats }) {
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.1
  });

  const getSentimentEmoji = (sentiment) => {
    if (sentiment > 0.1) return '😊';
    if (sentiment < -0.1) return '😔';
    return '😐';
  };

  const getSentimentColor = (sentiment) => {
    if (sentiment > 0.1) return '#4caf50';
    if (sentiment < -0.1) return '#f44336';
    return '#ff9800';
  };

  const statCards = [
    {
      id: 'posts',
      title: 'Total Posts',
      value: stats.total_posts || 0,
      icon: '📝',
      gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      suffix: '',
      description: 'Posts analyzed'
    },
    {
      id: 'comments',
      title: 'Total Comments',
      value: stats.total_comments || 0,
      icon: '💬',
      gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
      suffix: '',
      description: 'Comments processed'
    },
    {
      id: 'sentiment',
      title: 'Avg Sentiment',
      value: stats.avg_sentiment || 0,
      icon: getSentimentEmoji(stats.avg_sentiment),
      gradient: `linear-gradient(135deg, ${getSentimentColor(stats.avg_sentiment)} 0%, ${getSentimentColor(stats.avg_sentiment)}dd 100%)`,
      decimals: 3,
      suffix: '',
      description: 'Sentiment score'
    },
    {
      id: 'teams',
      title: 'Teams Mentioned',
      value: stats.top_teams?.length || 0,
      icon: '🏀',
      gradient: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
      suffix: '',
      description: 'Unique teams'
    },
    {
      id: 'players',
      title: 'Players Mentioned',
      value: stats.top_players?.length || 0,
      icon: '⭐',
      gradient: 'linear-gradient(135deg, #30cfd0 0%, #330867 100%)',
      suffix: '',
      description: 'Unique players'
    },
    {
      id: 'engagement',
      title: 'Engagement Rate',
      value: stats.total_comments && stats.total_posts 
        ? ((stats.total_comments / stats.total_posts) * 100) 
        : 0,
      icon: '📊',
      gradient: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
      decimals: 1,
      suffix: '%',
      description: 'Comments per post'
    }
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const cardVariants = {
    hidden: { 
      opacity: 0, 
      y: 20,
      scale: 0.9
    },
    visible: { 
      opacity: 1, 
      y: 0,
      scale: 1,
      transition: {
        type: "spring",
        stiffness: 100,
        damping: 12
      }
    }
  };

  return (
    <motion.div 
      className="stats-overview"
      ref={ref}
      variants={containerVariants}
      initial="hidden"
      animate={inView ? "visible" : "hidden"}
    >
      {statCards.map((stat) => (
        <motion.div
          key={stat.id}
          className="stat-card"
          variants={cardVariants}
          whileHover={{ 
            scale: 1.05, 
            y: -5,
            transition: { duration: 0.2 }
          }}
          whileTap={{ scale: 0.98 }}
        >
          <div 
            className="stat-card-gradient" 
            style={{ background: stat.gradient }}
          />
          
          <div className="stat-card-content">
            <div className="stat-icon-wrapper">
              <motion.div 
                className="stat-icon"
                animate={{ 
                  rotate: [0, 10, -10, 0],
                  scale: [1, 1.1, 1]
                }}
                transition={{ 
                  duration: 2, 
                  repeat: Infinity,
                  repeatDelay: 3
                }}
              >
                {stat.icon}
              </motion.div>
            </div>
            
            <div className="stat-details">
              <h3 className="stat-title">{stat.title}</h3>
              <div className="stat-value">
                {inView && (
                  <CountUp
                    start={0}
                    end={stat.value}
                    duration={2}
                    decimals={stat.decimals || 0}
                    suffix={stat.suffix}
                    separator=","
                  />
                )}
              </div>
              <p className="stat-description">{stat.description}</p>
            </div>
          </div>
          
          {/* Sparkle effect */}
          <motion.div 
            className="stat-sparkle"
            animate={{
              opacity: [0, 1, 0],
              scale: [0.5, 1, 0.5],
              rotate: [0, 180, 360]
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
              repeatDelay: 2
            }}
          />
        </motion.div>
      ))}
    </motion.div>
  );
}

export default StatsOverview;

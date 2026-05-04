import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import './SentimentChart.css';

function SentimentChart({ data }) {
  const [chartType, setChartType] = useState('pie');

  // Prepare distribution data
  const distribution = data?.distribution || { positive: 0, neutral: 0, negative: 0 };
  
  const pieData = [
    { name: 'Positive', value: distribution.positive, color: '#4caf50' },
    { name: 'Neutral', value: distribution.neutral, color: '#ff9800' },
    { name: 'Negative', value: distribution.negative, color: '#f44336' }
  ];

  // Prepare timeline data (last 50 items)
  const timelineData = (data?.timeline || [])
    .slice(-50)
    .map((item, index) => ({
      index,
      time: new Date(item.timestamp).toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
      }),
      sentiment: item.sentiment === 'positive' ? 1 : item.sentiment === 'negative' ? -1 : 0,
      score: item.score || 0,
      label: item.sentiment
    }));

  // Group timeline by time buckets for better visualization
  const aggregateTimeline = () => {
    const buckets = {};
    timelineData.forEach(item => {
      const bucket = item.time;
      if (!buckets[bucket]) {
        buckets[bucket] = { positive: 0, neutral: 0, negative: 0, time: bucket };
      }
      buckets[bucket][item.label]++;
    });
    return Object.values(buckets).slice(-20);
  };

  const aggregatedData = aggregateTimeline();

  const total = distribution.positive + distribution.neutral + distribution.negative;
  const positivePercent = total > 0 ? ((distribution.positive / total) * 100).toFixed(1) : 0;
  const neutralPercent = total > 0 ? ((distribution.neutral / total) * 100).toFixed(1) : 0;
  const negativePercent = total > 0 ? ((distribution.negative / total) * 100).toFixed(1) : 0;

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="custom-tooltip">
          <p className="tooltip-time">{payload[0].payload.time}</p>
          {payload.map((entry, index) => (
            <p key={index} style={{ color: entry.color }}>
              {entry.name}: {entry.value}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <motion.div 
      className="card sentiment-chart-card"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
    >
      <div className="card-header">
        <h2 className="card-title">😊 Sentiment Analysis</h2>
        <div className="chart-type-toggle">
          <motion.button
            className={`toggle-btn ${chartType === 'pie' ? 'active' : ''}`}
            onClick={() => setChartType('pie')}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            📊 Distribution
          </motion.button>
          <motion.button
            className={`toggle-btn ${chartType === 'timeline' ? 'active' : ''}`}
            onClick={() => setChartType('timeline')}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            📈 Timeline
          </motion.button>
          <motion.button
            className={`toggle-btn ${chartType === 'area' ? 'active' : ''}`}
            onClick={() => setChartType('area')}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            🌊 Flow
          </motion.button>
        </div>
      </div>

      <div className="sentiment-stats">
        <motion.div 
          className="sentiment-stat positive"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.3, type: "spring" }}
        >
          <div className="stat-icon">😊</div>
          <div className="stat-info">
            <div className="stat-value">{distribution.positive}</div>
            <div className="stat-label">Positive ({positivePercent}%)</div>
          </div>
          <div className="stat-bar">
            <motion.div 
              className="stat-bar-fill positive"
              initial={{ width: 0 }}
              animate={{ width: `${positivePercent}%` }}
              transition={{ duration: 1, delay: 0.5 }}
            />
          </div>
        </motion.div>

        <motion.div 
          className="sentiment-stat neutral"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.4, type: "spring" }}
        >
          <div className="stat-icon">😐</div>
          <div className="stat-info">
            <div className="stat-value">{distribution.neutral}</div>
            <div className="stat-label">Neutral ({neutralPercent}%)</div>
          </div>
          <div className="stat-bar">
            <motion.div 
              className="stat-bar-fill neutral"
              initial={{ width: 0 }}
              animate={{ width: `${neutralPercent}%` }}
              transition={{ duration: 1, delay: 0.6 }}
            />
          </div>
        </motion.div>

        <motion.div 
          className="sentiment-stat negative"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.5, type: "spring" }}
        >
          <div className="stat-icon">😔</div>
          <div className="stat-info">
            <div className="stat-value">{distribution.negative}</div>
            <div className="stat-label">Negative ({negativePercent}%)</div>
          </div>
          <div className="stat-bar">
            <motion.div 
              className="stat-bar-fill negative"
              initial={{ width: 0 }}
              animate={{ width: `${negativePercent}%` }}
              transition={{ duration: 1, delay: 0.7 }}
            />
          </div>
        </motion.div>
      </div>

      <div className="chart-container">
        {chartType === 'pie' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
          >
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                  animationBegin={0}
                  animationDuration={800}
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </motion.div>
        )}

        {chartType === 'timeline' && (
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
          >
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={aggregatedData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.1)" />
                <XAxis 
                  dataKey="time" 
                  tick={{ fontSize: 10 }}
                  angle={-45}
                  textAnchor="end"
                  height={60}
                />
                <YAxis />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Bar dataKey="positive" stackId="a" fill="#4caf50" name="Positive" />
                <Bar dataKey="neutral" stackId="a" fill="#ff9800" name="Neutral" />
                <Bar dataKey="negative" stackId="a" fill="#f44336" name="Negative" />
              </BarChart>
            </ResponsiveContainer>
          </motion.div>
        )}

        {chartType === 'area' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={aggregatedData}>
                <defs>
                  <linearGradient id="colorPositive" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4caf50" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#4caf50" stopOpacity={0.1}/>
                  </linearGradient>
                  <linearGradient id="colorNeutral" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ff9800" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#ff9800" stopOpacity={0.1}/>
                  </linearGradient>
                  <linearGradient id="colorNegative" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f44336" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#f44336" stopOpacity={0.1}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.1)" />
                <XAxis 
                  dataKey="time" 
                  tick={{ fontSize: 10 }}
                  angle={-45}
                  textAnchor="end"
                  height={60}
                />
                <YAxis />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Area 
                  type="monotone" 
                  dataKey="positive" 
                  stackId="1"
                  stroke="#4caf50" 
                  fillOpacity={1} 
                  fill="url(#colorPositive)"
                  name="Positive"
                />
                <Area 
                  type="monotone" 
                  dataKey="neutral" 
                  stackId="1"
                  stroke="#ff9800" 
                  fillOpacity={1} 
                  fill="url(#colorNeutral)"
                  name="Neutral"
                />
                <Area 
                  type="monotone" 
                  dataKey="negative" 
                  stackId="1"
                  stroke="#f44336" 
                  fillOpacity={1} 
                  fill="url(#colorNegative)"
                  name="Negative"
                />
              </AreaChart>
            </ResponsiveContainer>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}

export default SentimentChart;

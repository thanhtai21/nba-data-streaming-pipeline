import React, { useState, useEffect } from 'react';
import './App.css';
import Dashboard from './components/Dashboard';
import api from './services/api';

function App() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [apiStatus, setApiStatus] = useState(null);

  useEffect(() => {
    // Check API health on mount
    const checkAPI = async () => {
      try {
        const health = await api.getHealth();
        setApiStatus(health);
        setLoading(false);
      } catch (err) {
        setError('Failed to connect to API. Make sure backend is running.');
        setLoading(false);
      }
    };

    checkAPI();
  }, []);

  if (loading) {
    return (
      <div className="App loading-screen">
        <div className="spinner"></div>
        <h2>Loading NBA Reddit Analytics...</h2>
      </div>
    );
  }

  if (error) {
    return (
      <div className="App error-screen">
        <div className="error-box">
          <h2>⚠️ Connection Error</h2>
          <p>{error}</p>
          <button onClick={() => window.location.reload()}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="App">
      <header className="app-header">
        <div className="header-content">
          <h1>🏀 NBA Reddit Analytics</h1>
          <p>Real-time community interaction analysis powered by Big Data</p>
          <div className="header-stats">
            <span className={`status ${apiStatus?.status === 'healthy' ? 'online' : 'offline'}`}>
              {apiStatus?.status === 'healthy' ? '● Live' : '● Offline'}
            </span>
          </div>
        </div>
      </header>
      
      <Dashboard />
      
      <footer className="app-footer">
        <p>Powered by Redpanda, Spark, FastAPI & React | Data from Reddit NBA Community</p>
      </footer>
    </div>
  );
}

export default App;

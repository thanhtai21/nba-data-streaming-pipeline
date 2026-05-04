import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const api = {
  // Health check
  getHealth: async () => {
    const response = await apiClient.get('/api/health');
    return response.data;
  },

  // Get posts
  getPosts: async (limit = 50, sentimentFilter = null) => {
    const params = { limit };
    if (sentimentFilter) {
      params.sentiment_filter = sentimentFilter;
    }
    const response = await apiClient.get('/api/posts', { params });
    return response.data;
  },

  // Get comments
  getComments: async (limit = 50) => {
    const response = await apiClient.get('/api/comments', { params: { limit } });
    return response.data;
  },

  // Get trending topics
  getTrending: async (limit = 10) => {
    const response = await apiClient.get('/api/trending', { params: { limit } });
    return response.data;
  },

  // Get viral predictions
  getPredictions: async () => {
    const response = await apiClient.get('/api/predictions');
    return response.data;
  },

  // Get dashboard statistics
  getStats: async () => {
    const response = await apiClient.get('/api/stats');
    return response.data;
  },

  // Get sentiment distribution
  getSentimentDistribution: async () => {
    const response = await apiClient.get('/api/sentiment-distribution');
    return response.data;
  },
};

export default api;

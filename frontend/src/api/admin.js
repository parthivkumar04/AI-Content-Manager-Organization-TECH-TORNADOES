import axios from 'axios';

// Get API URL with environment compatibility
// - Browser (Vite): import.meta.env.VITE_API_URL
// - Tests (Jest): process.env.VITE_API_URL or globalThis.__TEST_API_URL__
// - Fallback: localhost

// Use eval to avoid Babel parsing issues with import.meta in tests
const getViteEnv = () => {
  try {
    // eslint-disable-next-line no-eval
    return eval('import.meta.env');
  } catch {
    return null;
  }
};

const API_URL =
  (typeof globalThis !== "undefined" && globalThis.__TEST_API_URL__) ||
  (getViteEnv()?.VITE_API_URL) ||
  (typeof process !== "undefined" && process.env?.VITE_API_URL) ||
  "http://localhost:5050/api";

const getAuthHeader = () => {
  const token = localStorage.getItem('authToken'); // FIXED: Changed from 'token' to 'authToken'
  console.log('[Admin API] 🔑 Getting auth header, token exists:', !!token);
  if (token) {
    console.log('[Admin API] Token length:', token.length);
    console.log('[Admin API] Token preview:', token.substring(0, 20) + '...');
    // Decode token to check role
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      console.log('[Admin API] 👤 Token payload:', { 
        username: payload.username, 
        role: payload.role,
        id: payload.id,
        exp: payload.exp ? new Date(payload.exp * 1000).toLocaleString() : 'N/A'
      });
    } catch (e) {
      console.error('[Admin API] ❌ Failed to decode token:', e);
    }
  } else {
    console.error('[Admin API] ❌ No token found in localStorage!');
    console.error('[Admin API] Available keys:', Object.keys(localStorage));
  }
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const adminAPI = {
  // Get system health overview
  getHealthOverview: async () => {
    console.log('[Admin API] 📡 API Request: GET /admin/health/overview');
    try {
      const response = await axios.get(`${API_URL}/admin/health/overview`, {
        headers: getAuthHeader()
      });
      console.log('[Admin API] ✅ API Response:', response.status, response.statusText);
      console.log('[Admin API] 📦 Response Data:', response.data);
      return response.data;
    } catch (error) {
      console.error('[Admin API] ❌ API Error:', error.message);
      console.error('[Admin API] Error Details:', {
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data
      });
      throw error;
    }
  },

  // Get connector health
  getConnectorHealth: async () => {
    console.log('[Admin API] 📡 API Request: GET /admin/health/connectors');
    try {
      const response = await axios.get(`${API_URL}/admin/health/connectors`, {
        headers: getAuthHeader()
      });
      console.log('[Admin API] ✅ API Response:', response.status, response.statusText);
      console.log('[Admin API] 📦 Connectors:', response.data.data?.length || 0, 'items');
      return response.data;
    } catch (error) {
      console.error('[Admin API] ❌ API Error:', error.message);
      console.error('[Admin API] Error Details:', error.response?.data);
      throw error;
    }
  },

  // Get model health
  getModelHealth: async () => {
    console.log('[Admin API] 📡 API Request: GET /admin/health/models');
    try {
      const response = await axios.get(`${API_URL}/admin/health/models`, {
        headers: getAuthHeader()
      });
      console.log('[Admin API] ✅ API Response:', response.status, response.statusText);
      console.log('[Admin API] 📦 Models:', response.data.data?.length || 0, 'items');
      return response.data;
    } catch (error) {
      console.error('[Admin API] ❌ API Error:', error.message);
      console.error('[Admin API] Error Details:', error.response?.data);
      throw error;
    }
  },

  // Get index health
  getIndexHealth: async () => {
    console.log('[Admin API] 📡 API Request: GET /admin/health/indexes');
    try {
      const response = await axios.get(`${API_URL}/admin/health/indexes`, {
        headers: getAuthHeader()
      });
      console.log('[Admin API] ✅ API Response:', response.status, response.statusText);
      console.log('[Admin API] 📦 Indexes:', response.data.data?.length || 0, 'items');
      return response.data;
    } catch (error) {
      console.error('[Admin API] ❌ API Error:', error.message);
      console.error('[Admin API] Error Details:', error.response?.data);
      throw error;
    }
  },

  // Test connector
  testConnector: async (connectorId) => {
    console.log('[Admin API] 📡 API Request: POST /admin/connectors/' + connectorId + '/test');
    try {
      const response = await axios.post(
        `${API_URL}/admin/connectors/${connectorId}/test`,
        {},
        { headers: getAuthHeader() }
      );
      console.log('[Admin API] ✅ Test Result:', response.data);
      return response.data;
    } catch (error) {
      console.error('[Admin API] ❌ Test Failed:', error.message);
      console.error('[Admin API] Error Details:', error.response?.data);
      throw error;
    }
  },

  // Restart connector
  restartConnector: async (connectorId) => {
    console.log('[Admin API] 📡 API Request: POST /admin/connectors/' + connectorId + '/restart');
    try {
      const response = await axios.post(
        `${API_URL}/admin/connectors/${connectorId}/restart`,
        {},
        { headers: getAuthHeader() }
      );
      console.log('[Admin API] ✅ Restart Result:', response.data);
      return response.data;
    } catch (error) {
      console.error('[Admin API] ❌ Restart Failed:', error.message);
      console.error('[Admin API] Error Details:', error.response?.data);
      throw error;
    }
  },

  // Reload model
  reloadModel: async (modelId) => {
    console.log('[Admin API] 📡 API Request: POST /admin/models/' + modelId + '/reload');
    try {
      const response = await axios.post(
        `${API_URL}/admin/models/${modelId}/reload`,
        {},
        { headers: getAuthHeader() }
      );
      console.log('[Admin API] ✅ Reload Result:', response.data);
      return response.data;
    } catch (error) {
      console.error('[Admin API] ❌ Reload Failed:', error.message);
      console.error('[Admin API] Error Details:', error.response?.data);
      throw error;
    }
  },

  // Rebuild index
  rebuildIndex: async (indexId) => {
    console.log('[Admin API] 📡 API Request: POST /admin/indexes/' + indexId + '/rebuild');
    try {
      const response = await axios.post(
        `${API_URL}/admin/indexes/${indexId}/rebuild`,
        {},
        { headers: getAuthHeader() }
      );
      console.log('[Admin API] ✅ Rebuild Result:', response.data);
      return response.data;
    } catch (error) {
      console.error('[Admin API] ❌ Rebuild Failed:', error.message);
      console.error('[Admin API] Error Details:', error.response?.data);
      throw error;
    }
  },

  // Refresh health data
  refreshHealth: async () => {
    console.log('[Admin API] 📡 API Request: POST /admin/health/refresh');
    try {
      const response = await axios.post(
        `${API_URL}/admin/health/refresh`,
        {},
        { headers: getAuthHeader() }
      );
      console.log('[Admin API] ✅ Refresh Result:', response.data);
      return response.data;
    } catch (error) {
      console.error('[Admin API] ❌ Refresh Failed:', error.message);
      console.error('[Admin API] Error Details:', error.response?.data);
      throw error;
    }
  }
};

import { BASE_URL, ENDPOINTS, TIMEOUT } from '../config/api';

class ApiService {
  constructor() {
    this.baseUrl = BASE_URL;
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    
    const config = {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    if (options.body) {
      config.body = JSON.stringify(options.body);
    }

    try {
      console.log(`🌐 API Request: ${url}`, config);
      
      const response = await fetch(url, config);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      console.log(`✅ API Response:`, data);
      return data;
      
    } catch (error) {
      console.error(`❌ API Request failed:`, error);
      throw new Error(this.getErrorMessage(error));
    }
  }

  getErrorMessage(error) {
    if (error.message.includes('Network request failed')) {
      return 'Cannot connect to server. Please check if backend is running.';
    }
    if (error.message.includes('Failed to connect')) {
      return 'Connection failed. Check backend is properly connected.';
    }
    if (error.message.includes('timeout')) {
      return 'Request timeout. Please check your connection.';
    }
    return error.message || 'Something went wrong. Please try again.';
  }

  // Health check
  async healthCheck() {
    return this.request(ENDPOINTS.HEALTH);
  }

  // Auth methods
  async login(username, password) {
    return this.request(ENDPOINTS.LOGIN, {
      method: 'POST',
      body: { username, password },
    });
  }

  // Water quality methods
  async getWaterQualityData() {
    return this.request(ENDPOINTS.WATER_QUALITY);
  }

  async addWaterQualityData(data) {
    return this.request(ENDPOINTS.WATER_QUALITY, {
      method: 'POST',
      body: data,
    });
  }

  // Reports methods
  async getReports() {
    return this.request(ENDPOINTS.REPORTS);
  }
}

export default new ApiService();
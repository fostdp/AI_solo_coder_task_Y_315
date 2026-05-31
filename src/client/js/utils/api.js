class ApiService {
  constructor(baseUrl = '') {
    this.baseUrl = baseUrl;
    this.cache = new Map();
    this.cacheTTL = 60000;
  }

  async request(endpoint, options = {}) {
    const url = this.baseUrl + endpoint;
    const cacheKey = `${options.method || 'GET'}:${url}:${JSON.stringify(options.body || {})}`;

    if ((!options.method || options.method === 'GET') && this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheTTL) {
        return cached.data;
      }
      this.cache.delete(cacheKey);
    }

    try {
      const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers
        },
        ...options
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: '请求失败' }));
        throw new Error(error.error || `HTTP ${response.status}`);
      }

      const data = await response.json();

      if (!options.method || options.method === 'GET') {
        this.cache.set(cacheKey, {
          data,
          timestamp: Date.now()
        });
      }

      return data;
    } catch (err) {
      console.error(`API请求失败 [${endpoint}]:`, err);
      throw err;
    }
  }

  clearCache() {
    this.cache.clear();
  }

  async getSnapshots(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/api/snapshots${query ? `?${query}` : ''}`);
  }

  async saveSnapshot(data) {
    const result = await this.request('/api/snapshots', {
      method: 'POST',
      body: JSON.stringify(data)
    });
    this.clearCache();
    return result;
  }

  async deleteSnapshot(id) {
    const result = await this.request(`/api/snapshots/${id}`, {
      method: 'DELETE'
    });
    this.clearCache();
    return result;
  }

  async getSnapshotsStatistics() {
    return this.request('/api/snapshots/statistics');
  }

  async getGypsumYieldMoisture(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/api/gypsum-yield-moisture${query ? `?${query}` : ''}`);
  }

  async getGypsumYieldCurve(temperature = 80, pressure = 5) {
    return this.request(`/api/gypsum-yield-moisture/curve?temperature=${temperature}&pressure=${pressure}`);
  }

  async getPressureCurve(gypsum = 2.8, temperature = 80) {
    return this.request(`/api/curves/pressure?gypsum=${gypsum}&temperature=${temperature}`);
  }

  async getTemperatureCurve(gypsum = 2.8, pressure = 5) {
    return this.request(`/api/curves/temperature?gypsum=${gypsum}&pressure=${pressure}`);
  }

  async getAncientKnowledge(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/api/ancient-knowledge${query ? `?${query}` : ''}`);
  }

  async getAncientKnowledgeDetail(id) {
    return this.request(`/api/ancient-knowledge/${id}`);
  }

  async getOptimalParameters() {
    return this.request('/api/optimal-parameters');
  }

  async getYieldTrendAnalysis() {
    return this.request('/api/yield-analysis/trend');
  }

  async getYieldByParameter(parameter) {
    return this.request(`/api/yield-analysis/by-parameter?parameter=${parameter}`);
  }

  async getQualityDistribution(temperature = 80, pressure = 5) {
    return this.request(`/api/quality-distribution?temperature=${temperature}&pressure=${pressure}`);
  }

  async compareHistorical(data) {
    return this.request('/api/compare-historical', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async getHealth() {
    return this.request('/health');
  }
}

const api = new ApiService('');

if (typeof window !== 'undefined') {
  window.ApiService = ApiService;
  window.api = api;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ApiService, api };
}

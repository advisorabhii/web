const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// API client with authentication
class ApiClient {
  private baseURL: string;
  private token: string | null;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
    this.token = localStorage.getItem('freeplix_token');
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    
    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...(this.token && { Authorization: `Bearer ${this.token}` }),
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Network error' }));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  // Authentication methods
  async login(email: string, password: string) {
    const response = await this.request<{
      user: { id: number; name: string; email: string };
      token: string;
      message: string;
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    this.token = response.token;
    localStorage.setItem('freeplix_token', response.token);
    localStorage.setItem('freeplix_user', JSON.stringify(response.user));
    
    return response;
  }

  async register(name: string, email: string, password: string) {
    const response = await this.request<{
      user: { id: number; name: string; email: string };
      token: string;
      message: string;
    }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });

    this.token = response.token;
    localStorage.setItem('freeplix_token', response.token);
    localStorage.setItem('freeplix_user', JSON.stringify(response.user));
    
    return response;
  }

  async getCurrentUser() {
    return this.request<{
      user: { id: number; name: string; email: string; avatar_url?: string; created_at: string };
    }>('/auth/me');
  }

  logout() {
    this.token = null;
    localStorage.removeItem('freeplix_token');
    localStorage.removeItem('freeplix_user');
  }

  // Analysis methods
  async analyzeContent(contentName: string, contentType: string) {
    return this.request<{
      success: boolean;
      analysis: {
        title: string;
        type: string;
        score: number;
        verdict: string;
        insights: {
          plot: string;
          characters: string;
          visuals: string;
          pacing: string;
          soundtrack: string;
          engagement: string;
        };
        highlights: string[];
      };
    }>('/analysis/analyze', {
      method: 'POST',
      body: JSON.stringify({ contentName, contentType }),
    });
  }

  async getAnalysisHistory(limit = 10) {
    return this.request<{
      success: boolean;
      history: Array<{
        id: number;
        content_name: string;
        content_type: string;
        analysis_result: any;
        gemini_score: number;
        created_at: string;
      }>;
    }>(`/analysis/history?limit=${limit}`);
  }

  // User methods
  async getUserStats() {
    return this.request<{
      success: boolean;
      stats: {
        totalAnalyzed: number;
        totalFavorites: number;
        averageScore: string;
      };
    }>('/user/stats');
  }

  async getUserFavorites() {
    return this.request<{
      success: boolean;
      favorites: Array<{
        id: number;
        content_name: string;
        content_type: string;
        analysis_id?: number;
        created_at: string;
      }>;
    }>('/user/favorites');
  }

  async addToFavorites(contentName: string, contentType: string, analysisId?: number) {
    return this.request<{
      success: boolean;
      message: string;
    }>('/user/favorites', {
      method: 'POST',
      body: JSON.stringify({ contentName, contentType, analysisId }),
    });
  }

  async updateProfile(name: string, avatar_url?: string) {
    return this.request<{
      success: boolean;
      message: string;
    }>('/user/profile', {
      method: 'PUT',
      body: JSON.stringify({ name, avatar_url }),
    });
  }
}

export const apiClient = new ApiClient(API_BASE_URL);
export default apiClient;
/// <reference types="vite/client" />
const API_URL = import.meta.env.VITE_API_URL || '/api';

export const setAuthToken = (token: string) => {
  localStorage.setItem('jwb_access_token', token);
};

export const getAuthToken = () => {
  return localStorage.getItem('jwb_access_token');
};

export const clearAuthToken = () => {
  localStorage.removeItem('jwb_access_token');
};

const defaultHeaders = () => {
  const token = getAuthToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
};

let isRefreshing = false;
let refreshSubscribers: ((token: string) => void)[] = [];

const subscribeTokenRefresh = (cb: (token: string) => void) => {
  refreshSubscribers.push(cb);
};

const onRefreshed = (token: string) => {
  refreshSubscribers.forEach(cb => cb(token));
  refreshSubscribers = [];
};

const fetchWithRefresh = async (url: string, options: any) => {
  const tryRequest = async () => {
    try {
      return await fetch(url, { ...options, headers: defaultHeaders(), credentials: 'include' });
    } catch (networkError: any) {
      // Handle network errors (like ECONNREFUSED when backend is down)
      if (networkError.name === 'AggregateError' || networkError.code === 'ECONNREFUSED' || networkError.message.includes('ECONNREFUSED')) {
        throw new Error('Backend server is not available. Using local storage fallback.');
      }
      throw networkError;
    }
  };

  let response = await tryRequest();

  // Only attempt token refresh if we have a token and it's not an auth endpoint
  const hasToken = !!getAuthToken();
  const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/refresh-token');

  if (response.status === 401 && hasToken && !isAuthEndpoint) {
    if (!isRefreshing) {
      isRefreshing = true;
      try {
        const refreshRes = await fetch(`${API_URL}/auth/refresh-token`, { method: 'POST', credentials: 'include' });
        if (refreshRes.ok) {
          const { accessToken } = await refreshRes.json();
          setAuthToken(accessToken);
          onRefreshed(accessToken);
        } else {
          clearAuthToken();
          window.location.href = '/login';
        }
      } catch (err) {
        clearAuthToken();
        window.location.href = '/login';
      } finally {
        isRefreshing = false;
      }
    }

    // Wait for the refresh token call to finish before retrying
    return new Promise((resolve) => {
      subscribeTokenRefresh(() => {
        resolve(tryRequest());
      });
    });
  }

  return response;
};

export const api = {
  post: async (endpoint: string, body?: any, options?: RequestInit) => {
    console.log('[API] POST request:', endpoint, body);
    const response: any = await fetchWithRefresh(`${API_URL}${endpoint}`, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
      ...options
    });
    
    console.log('[API] POST response status:', response.status);
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'An unknown error occurred' }));
      console.error('[API] POST error:', error);
      throw new Error(error.message || 'API request failed');
    }
    
    return response.json();
  },
  
  get: async (endpoint: string, options?: RequestInit) => {
    const response: any = await fetchWithRefresh(`${API_URL}${endpoint}`, {
      method: 'GET',
      ...options
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'An unknown error occurred' }));
      throw new Error(error.message || 'API request failed');
    }
    
    return response.json();
  },

  put: async (endpoint: string, body?: any) => {
    const response: any = await fetchWithRefresh(`${API_URL}${endpoint}`, {
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'An unknown error occurred' }));
      throw new Error(error.message || 'API request failed');
    }
    
    return response.json();
  },

  delete: async (endpoint: string) => {
    const response: any = await fetchWithRefresh(`${API_URL}${endpoint}`, {
      method: 'DELETE'
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'An unknown error occurred' }));
      throw new Error(error.message || 'API request failed');
    }
    
    return response.json();
  }
};

import { API_BASE_URL } from '../config.js';

async function request(path, { method = 'GET', body, headers = {}, auth = false, getAuthToken } = {}) {
  const config = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers
    }
  };

  if (body) {
    config.body = JSON.stringify(body);
  }

  if (auth) {
    if (!getAuthToken) {
      throw new Error('getAuthToken is required for authenticated requests');
    }
    // Try with template first, fallback to no template
    let token = null;
    try {
      token = await getAuthToken({ template: 'Joga-Bonito' });
    } catch (err) {
      console.warn('Failed to get token with template, trying without template:', err);
      token = await getAuthToken();
    }
    if (!token) {
      throw new Error('Not authenticated');
    }
    config.headers.Authorization = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, config);
    
    // Try to parse JSON response
    let data = {};
    try {
      const text = await response.text();
      if (text) {
        data = JSON.parse(text);
      }
    } catch (parseError) {
      console.warn('Failed to parse response as JSON:', parseError);
      // If response is not JSON, create a meaningful error
      if (!response.ok) {
        data = { detail: `Server error (${response.status}): ${response.statusText}` };
      }
    }
    
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    // Handle network errors (CORS, connection refused, etc.)
    console.error('Request failed:', error);
    
    // Check for specific error types
    let errorMessage = 'Network error: Could not connect to server.';
    if (error.message) {
      if (error.message.includes('Failed to fetch') || error.message.includes('Load failed')) {
        errorMessage = `Cannot connect to server at ${API_BASE_URL}. Make sure the backend server is running.`;
      } else if (error.message.includes('CORS')) {
        errorMessage = 'CORS error: Server may not be configured to allow requests from this origin.';
      } else {
        errorMessage = `Network error: ${error.message}`;
      }
    }
    
    return {
      ok: false,
      status: 0,
      data: {
        detail: errorMessage
      }
    };
  }
}

export async function saveNaukriCredentials(email, password, getAuthToken) {
  return request('/api/naukri-credentials', {
    method: 'POST',
    body: { email, password },
    auth: true,
    getAuthToken
  });
}

export async function getNaukriCredentials(getAuthToken) {
  return request('/api/naukri-credentials', {
    method: 'GET',
    auth: true,
    getAuthToken
  });
}

export async function saveProfileAnswers(body, getAuthToken) {
  return request('/api/profile-answers', {
    method: 'POST',
    body,
    auth: true,
    getAuthToken
  });
}

export async function getProfileAnswers(getAuthToken) {
  return request('/api/profile-answers', {
    method: 'GET',
    auth: true,
    getAuthToken
  });
}

export default request;


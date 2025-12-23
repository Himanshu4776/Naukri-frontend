import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, useUser } from '@clerk/clerk-react';
import { API_BASE_URL } from '../config.js';
import { saveNaukriCredentials, getNaukriCredentials } from '../services/api.js';

function ChatPage() {
  const navigate = useNavigate();
  const { getToken, signOut, isSignedIn } = useAuth();
  const { user } = useUser();
  const [status, setStatus] = useState({ type: 'disconnected', message: 'Disconnected' });
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [logs, setLogs] = useState([]);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef(null);
  const [hasCredentials, setHasCredentials] = useState(null); // null = checking, true = has, false = missing
  const [showCredentialsForm, setShowCredentialsForm] = useState(false);
  const [credentialsForm, setCredentialsForm] = useState({ email: '', password: '' });
  const [credentialsLoading, setCredentialsLoading] = useState(false);
  const [credentialsError, setCredentialsError] = useState('');

  const wsBaseUrl = useMemo(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';

    if (import.meta.env.DEV) {
      return `${API_BASE_URL.replace(/^http/, 'ws')}/ws`;
    }

    return `${protocol}//${window.location.host}/ws`;
  }, []);

  const addLog = (message, type = 'info') => {
    setLogs((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ${message}`]);
  };

  // Check for saved credentials
  useEffect(() => {
    if (!isSignedIn) return;

    const checkCredentials = async () => {
      try {
        // Try to get token - first with JWT template, then without template as fallback
        let token = null;
        try {
          token = await getToken({ template: 'Joga-Bonito' });
        } catch (err) {
          console.warn('Failed to get token with Joga-Bonito template, trying without template:', err);
          try {
            token = await getToken();
          } catch (noTemplateErr) {
            console.error('Failed to get token without template:', noTemplateErr);
            // On error, show credentials form as fallback
            setHasCredentials(false);
            setShowCredentialsForm(true);
            return;
          }
        }

        if (!token) {
          console.warn('No token available, showing credentials form as fallback');
          setHasCredentials(false);
          setShowCredentialsForm(true);
          return;
        }

        const { ok, data } = await getNaukriCredentials(async () => token);
        if (ok) {
          setHasCredentials(data.has_credentials);
          if (!data.has_credentials) {
            console.log('No credentials found, showing credentials form', data);
            setShowCredentialsForm(true);
          }
        } else {
          // API call failed but we got a response - assume no credentials
          console.warn('Failed to check credentials, showing form as fallback', data);
          setHasCredentials(false);
          setShowCredentialsForm(true);
        }
      } catch (err) {
        console.error('Failed to check credentials:', err);
        // On error, show credentials form as fallback
        // This handles cases where server is unreachable or API fails
        setHasCredentials(false);
        setShowCredentialsForm(true);
        addLog('Could not verify existing credentials. Please enter them below.', 'info');
      }
    };

    checkCredentials();
  }, [isSignedIn, getToken]);

  useEffect(() => {
    let active = true;

    const start = async () => {
      // Check if user is signed in first
      if (!isSignedIn) {
        console.log('User not signed in, redirecting to auth');
        navigate('/auth', { replace: true });
        return;
      }

      // Don't connect WebSocket if credentials are missing
      if (hasCredentials === false) {
        return;
      }

      try {
        // Try to get token - first with your JWT template, then without template as fallback
        let token = null;
        try {
          // Use your JWT template name "Joga-Bonito"
          token = await getToken({ template: 'Joga-Bonito' });
        } catch (err) {
          console.warn('Failed to get token with Joga-Bonito template, trying without template:', err);
          try {
            token = await getToken();
          } catch (noTemplateErr) {
            console.error('Failed to get token without template:', noTemplateErr);
            throw noTemplateErr;
          }
        }

        if (!token) {
          console.error('Token is null or undefined');
          addLog('Failed to get authentication token', 'error');
          return;
        }

        if (!active) {
          return;
        }

        console.log('Token retrieved successfully, connecting WebSocket...');
        connect(token);
      } catch (err) {
        console.error('Failed to get Clerk token:', err);
        addLog(`Authentication error: ${err.message || 'Failed to get token'}`, 'error');
        // Don't immediately sign out - let user see the error
        // They can manually logout if needed
      }
    };

    if (isSignedIn && hasCredentials !== false) {
      start();
    }

    return () => {
      active = false;
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [isSignedIn, getToken, navigate, hasCredentials]);

  const connect = (token) => {
    if (wsRef.current) {
      wsRef.current.close();
    }

    const wsUrl = `${wsBaseUrl}?token=${encodeURIComponent(token)}`;
    console.log('Connecting to WebSocket:', wsUrl.replace(/token=[^&]+/, 'token=***'));
    addLog('Attempting to connect to WebSocket server...', 'info');

    const socket = new WebSocket(wsUrl);
    wsRef.current = socket;

    socket.onopen = () => {
      console.log('WebSocket connection opened successfully');
      setConnected(true);
      setStatus({ type: 'connected', message: 'Connected to server' });
      addLog('Connected to WebSocket server', 'info');
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log('WebSocket message received:', data.type);
        
        if (data.type === 'question') {
          setQuestion(data.question);
          setStatus({ type: 'waiting', message: 'Waiting for your answer...' });
          addLog(`Question received: ${data.question}`, 'question');
        } else if (data.type === 'connected') {
          addLog(data.message, 'info');
        } else if (data.type === 'answer_received') {
          addLog(data.message, 'answer');
          setQuestion('');
          setStatus({ type: 'connected', message: 'Connected - Ready' });
          setAnswer('');
        }
      } catch (err) {
        console.error('Error parsing WebSocket message:', err);
        addLog('Error parsing server message', 'error');
      }
    };

    socket.onclose = (event) => {
      console.log('WebSocket closed:', { code: event.code, reason: event.reason, wasClean: event.wasClean });
      setConnected(false);
      
      let message = 'Disconnected from server';
      if (event.code === 4401) {
        message = 'Authentication failed - please login again';
        addLog('WebSocket authentication failed. Please logout and login again.', 'error');
      } else if (event.code === 1006) {
        message = 'Connection lost - server may be unreachable';
        addLog('WebSocket connection lost. Check if server is running.', 'error');
      } else {
        addLog(
          `WebSocket connection closed (code=${event.code}, reason=${event.reason || 'n/a'})`,
          'error'
        );
      }
      
      setStatus({ type: 'disconnected', message });
    };

    socket.onerror = (error) => {
      console.error('WebSocket error:', error);
      setConnected(false);
      setStatus({ type: 'disconnected', message: 'Connection error' });
      addLog('WebSocket error occurred. Check console for details.', 'error');
    };
  };

  const sendAnswer = () => {
    if (!answer.trim()) {
      alert('Please enter an answer');
      return;
    }
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      alert('Not connected to server');
      return;
    }
    wsRef.current.send(JSON.stringify({ type: 'answer', answer: answer.trim() }));
    addLog(`Answer sent: ${answer.trim()}`, 'answer');
  };

  const handleSaveCredentials = async (e) => {
    e.preventDefault();
    setCredentialsLoading(true);
    setCredentialsError('');

    try {
      // Try to get token - first with JWT template, then without template as fallback
      let token = null;
      try {
        token = await getToken({ template: 'Joga-Bonito' });
      } catch (err) {
        console.warn('Failed to get token with Joga-Bonito template, trying without template:', err);
        try {
          token = await getToken();
        } catch (noTemplateErr) {
          console.error('Failed to get token without template:', noTemplateErr);
          setCredentialsError('Authentication failed. Please try logging out and back in.');
          setCredentialsLoading(false);
          return;
        }
      }

      if (!token) {
        setCredentialsError('Not authenticated. Please try logging out and back in.');
        setCredentialsLoading(false);
        return;
      }

      console.log('Saving credentials to:', `${API_BASE_URL}/api/naukri-credentials`);
      const { ok, data, status } = await saveNaukriCredentials(
        credentialsForm.email,
        credentialsForm.password,
        async () => token
      );

      console.log('Save credentials response:', { ok, status, data });

      if (ok) {
        setHasCredentials(true);
        setShowCredentialsForm(false);
        setCredentialsForm({ email: '', password: '' });
        addLog('Naukri credentials saved successfully', 'info');
      } else {
        // Show detailed error message
        let errorMsg = data?.detail || data?.message || `Failed to save credentials (Status: ${status})`;
        
        // Handle common error messages and provide better context
        if (errorMsg.toLowerCase().includes('load failed') || errorMsg.toLowerCase().includes('failed to fetch')) {
          errorMsg = `Cannot connect to server at ${API_BASE_URL}. Please check:
1. Is the backend server running? (should be at http://localhost:8000)
2. Check browser console for CORS errors
3. Try refreshing the page`;
        } else if (errorMsg.includes('401') || errorMsg.includes('Unauthorized')) {
          errorMsg = 'Authentication failed. Please try logging out and back in.';
          await signOut();
          navigate('/auth', { replace: true });
        } else if (errorMsg.includes('500')) {
          errorMsg = 'Server error. Please check the backend server logs.';
        }
        
        setCredentialsError(errorMsg);
        console.error('Failed to save credentials:', { status, data, errorMsg });
        addLog(`Error saving credentials: ${errorMsg}`, 'error');
      }
    } catch (err) {
      console.error('Error saving credentials:', err);
      const errorMsg = err.message || 'Failed to save credentials. Check console for details.';
      setCredentialsError(errorMsg);
      addLog(`Error: ${errorMsg}`, 'error');
    } finally {
      setCredentialsLoading(false);
    }
  };

  return (
    <>
      {isSignedIn ? (
        <button
          className="logout-btn"
          onClick={async () => {
            await signOut();
            navigate('/auth', { replace: true });
          }}
        >
          Logout
        </button>
      ) : null}
      <div className="container">
        {showCredentialsForm && (
          <div className="credentials-form-overlay">
            <div className="credentials-form-card">
              <h2>Naukri.com Credentials Required</h2>
              <p>Please enter your Naukri.com login credentials to use the automation features.</p>
              <form onSubmit={handleSaveCredentials}>
                <div className="form-group">
                  <label htmlFor="naukri-email">Naukri Email/Username</label>
                  <input
                    id="naukri-email"
                    type="text"
                    required
                    value={credentialsForm.email}
                    onChange={(e) =>
                      setCredentialsForm({ ...credentialsForm, email: e.target.value })
                    }
                    placeholder="Enter your Naukri email or username"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="naukri-password">Naukri Password</label>
                  <input
                    id="naukri-password"
                    type="password"
                    required
                    value={credentialsForm.password}
                    onChange={(e) =>
                      setCredentialsForm({ ...credentialsForm, password: e.target.value })
                    }
                    placeholder="Enter your Naukri password"
                  />
                </div>
                {credentialsError && (
                  <div className="error-message" style={{ color: 'red', marginBottom: '1rem' }}>
                    {credentialsError}
                  </div>
                )}
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button type="submit" className="btn btn-primary" disabled={credentialsLoading}>
                    {credentialsLoading ? 'Saving...' : 'Save Credentials'}
                  </button>
                  {hasCredentials && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setShowCredentialsForm(false)}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        )}
        {hasCredentials && (
          <button
            className="btn btn-secondary"
            style={{ marginBottom: '1rem' }}
            onClick={() => setShowCredentialsForm(true)}
          >
            Update Naukri Credentials
          </button>
        )}
        <h1>🤖 Naukri Automation Interface</h1>
        {user ? <div className="status info">Signed in as {user.primaryEmailAddress?.emailAddress || user.username}</div> : null}
        <div className={`status ${status.type}`}>{status.message}</div>

        <div className={`question-container ${question ? 'active' : ''}`}>
          <div className="question-label">Question:</div>
          <div className="question-text">{question || 'Waiting for questions...'}</div>
          <div className="input-group">
            <input
              type="text"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Enter your answer here..."
              onKeyDown={(e) => {
                if (e.key === 'Enter') sendAnswer();
              }}
              disabled={!question}
            />
            <button onClick={sendAnswer} disabled={!question || !connected}>
              Submit Answer
            </button>
          </div>
        </div>

        <div className="log">
          <div className="log-title">Activity Log</div>
          <div id="logContainer" className="log-entries">
            {logs.map((entry, idx) => (
              <div key={idx} className="log-entry">
                {entry}
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

export default ChatPage;


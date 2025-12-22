import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../config.js';
import { me } from '../services/api.js';
import { clearToken, getToken } from '../utils/auth.js';

function ChatPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState({ type: 'disconnected', message: 'Disconnected' });
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [logs, setLogs] = useState([]);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef(null);

  const wsUrl = useMemo(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';

    // In dev (Vite on 5173), talk to the API_BASE_URL backend instead of the Vite dev host.
    if (import.meta.env.DEV) {
      return `${API_BASE_URL.replace(/^http/, 'ws')}/ws`;
    }

    // In production, assume same-origin hosting.
    return `${protocol}//${window.location.host}/ws`;
  }, []);

  useEffect(() => {
    // Allow unauthenticated access for testing ChatPage.
    const token = getToken();
    if (!token) {
      connect();
      return;
    }

    me()
      .then(({ ok }) => {
        if (!ok) throw new Error('Invalid token');
        connect();
      })
      .catch(() => {
        clearToken();
        connect();
      });

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);

  const addLog = (message, type = 'info') => {
    setLogs((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ${message}`]);
  };

  const connect = () => {
    if (wsRef.current) {
      wsRef.current.close();
    }
    const socket = new WebSocket(wsUrl);
    wsRef.current = socket;

    socket.onopen = () => {
      setConnected(true);
      setStatus({ type: 'connected', message: 'Connected to server' });
      addLog('Connected to WebSocket server', 'info');
    };

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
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
    };

    socket.onclose = (event) => {
      setConnected(false);
      setStatus({ type: 'disconnected', message: 'Disconnected from server' });
      addLog(
        `WebSocket connection closed (code=${event.code}, reason=${event.reason || 'n/a'})`,
        'error'
      );
    };

    socket.onerror = () => {
      setConnected(false);
      setStatus({ type: 'disconnected', message: 'Connection error' });
      addLog('WebSocket error occurred', 'error');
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

  const logout = () => {
    clearToken();
    navigate('/auth', { replace: true });
  };

  return (
    <>
      {getToken() ? (
        <button className="logout-btn" onClick={logout}>
          Logout
        </button>
      ) : null}
      <div className="container">
        <h1>🤖 Naukri Automation Interface</h1>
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


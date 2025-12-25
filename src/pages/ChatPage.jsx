import { useEffect, useMemo, useRef, useState } from 'react';
import { API_BASE_URL } from '../config.js';
import { useAuthToken } from '../contexts/AuthContext.jsx';

function ChatPage() {
  const [status, setStatus] = useState({ type: 'disconnected', message: 'Disconnected' });
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [logs, setLogs] = useState([]);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef(null);
  const connectingRef = useRef(false);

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

  const { token } = useAuthToken();

  useEffect(() => {
    if (!token) return;

    const ownerId = Symbol('wsOwner');

    const start = async () => {
      try {
        connect(token, ownerId);
      } catch (err) {
        console.error('Failed to connect WebSocket:', err);
        addLog(`Connection error: ${err.message || 'Failed to connect'}`, 'error');
      }
    };

    start();

    return () => {
      // Only close the socket if this effect instance owns it. This prevents
      // React.StrictMode's mount/unmount/mount behavior from closing a socket
      // created by a different effect instance which would cause "closed
      // before the connection is established" errors in dev.
      if (wsRef.current && wsRef.current._owner === ownerId) {
        try {
          wsRef.current.close();
        } catch (e) {
          // ignore
        }
      }
      connectingRef.current = false;
    };
  }, [token]);

  const connect = (token, ownerId) => {
    if (wsRef.current && (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING)) {
      console.log('WebSocket already open or connecting - skipping new connect');
      return;
    }

    if (connectingRef.current) {
      console.log('WebSocket connect already in progress - skipping');
      return;
    }

    const wsUrl = `${wsBaseUrl}?token=${encodeURIComponent(token)}`;
    console.log('Connecting to WebSocket:', wsUrl.replace(/token=[^&]+/, 'token=***'));
    addLog('Attempting to connect to WebSocket server...', 'info');

    connectingRef.current = true;
    const socket = new WebSocket(wsUrl);
    // mark which effect instance owns this socket so cleanup only closes its own
    // socket (avoids StrictMode double-mount unmount closing another instance's socket)
    socket._owner = ownerId;
    wsRef.current = socket;

    socket.onopen = () => {
      console.log('WebSocket connection opened successfully');
      setConnected(true);
      setStatus({ type: 'connected', message: 'Connected to server' });
      addLog('Connected to WebSocket server', 'info');
      connectingRef.current = false;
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
      connectingRef.current = false;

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
      connectingRef.current = false;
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

  return (
    <>
      {/* Debug banner to make Chat UI state visible during testing */}
      {connected && (
        <div style={{position: 'fixed', top: 8, right: 8, zIndex: 9999, background: '#0b74de', color: 'white', padding: '8px 12px', borderRadius: 6}}>
          Chat connected
          {question ? ` — Question: ${question}` : ''}
        </div>
      )}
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
    </>
  );
}

export default ChatPage;


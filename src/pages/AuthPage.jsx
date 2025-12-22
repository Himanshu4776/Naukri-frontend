import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login, me, registerUser } from '../services/api.js';
import { clearToken, setToken } from '../utils/auth.js';

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  useEffect(() => {
    // verify token if present
    me()
      .then(({ ok }) => {
        if (ok) navigate('/', { replace: true });
      })
      .catch(() => clearToken());
  }, [navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const resetMessages = () => {
    setError('');
    setSuccess('');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      const { ok, data } = await login({
        username: form.username,
        password: form.password
      });
      if (!ok) {
        setError(data?.detail || 'Login failed. Please try again.');
        return;
      }
      setToken(data.access_token);
      setSuccess('Login successful! Redirecting...');
      setTimeout(() => navigate('/', { replace: true }), 600);
    } catch (err) {
      console.error(err);
      setError('An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    resetMessages();

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }
    if (!/[a-zA-Z]/.test(form.password) || !/\d/.test(form.password)) {
      setError('Password must contain both letters and numbers');
      return;
    }

    setLoading(true);
    try {
      const { ok, data } = await registerUser({
        username: form.username,
        email: form.email,
        password: form.password
      });
      if (!ok) {
        setError(data?.detail || 'Registration failed. Please try again.');
        return;
      }
      setSuccess('Registration successful! Please login.');
      setMode('login');
      setForm({
        username: '',
        email: '',
        password: '',
        confirmPassword: ''
      });
    } catch (err) {
      console.error(err);
      setError('An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (next) => {
    resetMessages();
    setMode(next);
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1>Naukri Automation</h1>

        {mode === 'login' ? (
          <div className="auth-form">
            <h2>Login</h2>
            <form onSubmit={handleLogin}>
              <div className="form-group">
                <label htmlFor="login-username">Username</label>
                <input
                  id="login-username"
                  name="username"
                  type="text"
                  required
                  value={form.username}
                  onChange={handleChange}
                />
              </div>
              <div className="form-group">
                <label htmlFor="login-password">Password</label>
                <input
                  id="login-password"
                  name="password"
                  type="password"
                  required
                  value={form.password}
                  onChange={handleChange}
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Logging in...' : 'Login'}
              </button>
              {error && <div className="error-message">{error}</div>}
              {success && <div className="success-message">{success}</div>}
            </form>
            <p className="toggle-form">
              Don&apos;t have an account?{' '}
              <button type="button" onClick={() => switchMode('register')} className="link-btn">
                Register here
              </button>
            </p>
          </div>
        ) : (
          <div className="auth-form">
            <h2>Register</h2>
            <form onSubmit={handleRegister}>
              <div className="form-group">
                <label htmlFor="register-username">Username</label>
                <input
                  id="register-username"
                  name="username"
                  type="text"
                  required
                  minLength={3}
                  maxLength={50}
                  value={form.username}
                  onChange={handleChange}
                />
                <small>3-50 characters</small>
              </div>
              <div className="form-group">
                <label htmlFor="register-email">Email</label>
                <input
                  id="register-email"
                  name="email"
                  type="email"
                  required
                  value={form.email}
                  onChange={handleChange}
                />
              </div>
              <div className="form-group">
                <label htmlFor="register-password">Password</label>
                <input
                  id="register-password"
                  name="password"
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={handleChange}
                />
                <small>Minimum 8 characters, letters and numbers</small>
              </div>
              <div className="form-group">
                <label htmlFor="register-confirm-password">Confirm Password</label>
                <input
                  id="register-confirm-password"
                  name="confirmPassword"
                  type="password"
                  required
                  value={form.confirmPassword}
                  onChange={handleChange}
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Registering...' : 'Register'}
              </button>
              {error && <div className="error-message">{error}</div>}
              {success && <div className="success-message">{success}</div>}
            </form>
            <p className="toggle-form">
              Already have an account?{' '}
              <button type="button" onClick={() => switchMode('login')} className="link-btn">
                Login here
              </button>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default AuthPage;


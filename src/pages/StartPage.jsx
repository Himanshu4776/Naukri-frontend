import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, useUser } from '@clerk/clerk-react';
import { API_BASE_URL } from '../config.js';
import { saveNaukriCredentials, getNaukriCredentials } from '../services/api.js';
import { saveProfileAnswers } from '../services/api.js';
import request from '../services/api.js';

function StartPage() {
	const navigate = useNavigate();
	const { getToken, signOut, isSignedIn } = useAuth();
	const { user } = useUser();
	const [logs, setLogs] = useState([]);
	const [hasCredentials, setHasCredentials] = useState(null);
	const [showCredentialsForm, setShowCredentialsForm] = useState(false);
	const [credentialsForm, setCredentialsForm] = useState({ email: '', password: '' });
	const [credentialsLoading, setCredentialsLoading] = useState(false);
	const [credentialsError, setCredentialsError] = useState('');


	const addLog = (message, type = 'info') => {
		setLogs((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ${message}`]);
	};

	const handleStartAutomation = async () => {
		addLog('Starting automation...', 'info');
		try {
			let token = null;
			try {
				token = await getToken({ template: 'Joga-Bonito' });
			} catch (err) {
				console.warn('Failed to get token with template, trying without template:', err);
				try {
					token = await getToken();
				} catch (noTemplateErr) {
					console.error('Failed to get token without template:', noTemplateErr);
					addLog('Authentication failed. Please login again.', 'error');
					await signOut();
					navigate('/auth', { replace: true });
					return;
				}
			}
			if (!token) {
				addLog('No auth token available.', 'error');
				return;
			}
			const payload = {
				keywords: ['java'],
				experience_years: 3,
				locations: 'Bengaluru, Kolkata, Hyderabad, Pune',
				min_experience: 1,
				max_experience: 4
			};
			const { ok, status, data } = await request('/api/start', {
				method: 'POST',
				body: payload,
				auth: true,
				getAuthToken: async () => token
			});
			if (ok) {
				addLog('Automation started successfully', 'info');
			} else {
				addLog(`Failed to start automation: ${data?.detail || status}`, 'error');
				if (status === 401) {
					await signOut();
					navigate('/auth', { replace: true });
				}
			}
		} catch (err) {
			console.error('Error calling /api/start:', err);
			addLog(`Error starting automation: ${err.message || err}`, 'error');
		}
	};

	const handleLoginApi = async () => {
		addLog('Calling login API...', 'info');
		try {
			let token = null;
			try {
				token = await getToken({ template: 'Joga-Bonito' });
			} catch (err) {
				console.warn('Failed to get token with template, trying without template:', err);
				try {
					token = await getToken();
				} catch (noTemplateErr) {
					console.error('Failed to get token without template:', noTemplateErr);
					addLog('Authentication failed. Please login again.', 'error');
					await signOut();
					navigate('/auth', { replace: true });
					return;
				}
			}
			if (!token) {
				addLog('No auth token available.', 'error');
				return;
			}
			const { ok, status, data } = await request('/api/login', {
				method: 'POST',
				auth: true,
				getAuthToken: async () => token
			});
			if (ok) {
				addLog('Login API called successfully', 'info');
			} else {
				addLog(`Login API failed: ${data?.detail || status}`, 'error');
				if (status === 401) {
					await signOut();
					navigate('/auth', { replace: true });
				}
			}
		} catch (err) {
			console.error('Error calling /api/login:', err);
			addLog(`Error calling login: ${err.message || err}`, 'error');
		}
	};

	const handleStopAutomation = async () => {
		addLog('Stopping automation...', 'info');
		try {
			let token = null;
			try {
				token = await getToken({ template: 'Joga-Bonito' });
			} catch (err) {
				console.warn('Failed to get token with template, trying without template:', err);
				try {
					token = await getToken();
				} catch (noTemplateErr) {
					console.error('Failed to get token without template:', noTemplateErr);
					addLog('Authentication failed. Please login again.', 'error');
					await signOut();
					navigate('/auth', { replace: true });
					return;
				}
			}
			if (!token) {
				addLog('No auth token available.', 'error');
				return;
			}
			const { ok, status, data } = await request('/api/stop', {
				method: 'POST',
				auth: true,
				getAuthToken: async () => token
			});
			if (ok) {
				addLog('Automation stopped successfully', 'info');
			} else {
				addLog(`Failed to stop automation: ${data?.detail || status}`, 'error');
				if (status === 401) {
					await signOut();
					navigate('/auth', { replace: true });
				}
			}
		} catch (err) {
			console.error('Error calling /api/stop:', err);
			addLog(`Error stopping automation: ${err.message || err}`, 'error');
		}
	};

	const credentialsErrorUtil = () => {
		setHasCredentials(false);
		setShowCredentialsForm(true);
	}

	const checkCredentials = async () => {
		try {
			let token = null;
			try {
				token = await getToken({ template: 'Joga-Bonito' });
			} catch (err) {
				console.warn('Failed to get token with Joga-Bonito template, trying without template:', err);
				try {
					token = await getToken();
				} catch (noTemplateErr) {
					console.error('Failed to get token without template:', noTemplateErr);
					credentialsErrorUtil();
					return;
				}
			}

			if (!token) {
				console.warn('No token available, showing credentials form as fallback');
				credentialsErrorUtil();
				return;
			}

			const { ok, data } = await getNaukriCredentials(async () => token);
			if (ok) {
				setHasCredentials(data.has_credentials);
				if (!data.has_credentials) {
					setShowCredentialsForm(true);
				}
			} else {
				console.warn('Failed to check credentials:', data);
				credentialsErrorUtil();
			}
		} catch (err) {
			console.error('Failed to check credentials:', err);
			credentialsErrorUtil();
			addLog('Could not verify existing credentials. Please enter them below.', 'info');
		}
	};

	useEffect(() => {
		if (!isSignedIn) return;
		checkCredentials();
	}, [isSignedIn, getToken]);

	const handleSaveCredentials = async (e) => {
		e.preventDefault();
		setCredentialsLoading(true);
		setCredentialsError('');

		try {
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
				let errorMsg = data?.detail || data?.message || `Failed to save credentials (Status: ${status})`;

				if (errorMsg.includes('401') || errorMsg.includes('Unauthorized')) {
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
		} finally {
			setCredentialsLoading(false);
		}
	};

	return (
		<div className="start-page">
			<header className="app-header">
				<div className="header-left">
					<h2>🤖 Naukri Automation Interface</h2>
				</div>
				<div className="header-right">
					{isSignedIn ? (
						<div className="header-actions">
							<div className="welcome-text">Welcome, {user?.firstName}!</div>
							{hasCredentials && (
								<button
									className="btn header-btn"
									onClick={() => setShowCredentialsForm(true)}
								>
									Update Naukri Credentials
								</button>
							)}
							<button
								className="logout-btn header-btn"
								onClick={async () => {
									await signOut();
									navigate('/auth', { replace: true });
								}}
							>
								Logout
							</button>
						</div>
					) : null}
				</div>
			</header>
			<div className="main-content">
				<div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
					<button className="btn btn-primary" onClick={handleStartAutomation}>
						Start Automation
					</button>
					<button className="btn btn-secondary" onClick={handleLoginApi}>
						Login
					</button>
					<button className="btn btn-warning" onClick={handleStopAutomation}>
						Stop Automation
					</button>
				</div>
			</div>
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
		</div>
	);
}

export default StartPage;
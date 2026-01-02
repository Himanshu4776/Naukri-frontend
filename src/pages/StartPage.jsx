import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, useUser } from '@clerk/clerk-react';
import request, { saveNaukriCredentials, getNaukriCredentials } from '../services/api.js';
import { useAutomation } from '../contexts/AutomationContext.jsx';
import ChatPage from './ChatPage.jsx';

function StartPage({ status }) {
	const navigate = useNavigate();
	const { getToken, signOut, isSignedIn } = useAuth();
	const { user } = useUser();
	const [logs, setLogs] = useState([]);
	const [hasCredentials, setHasCredentials] = useState(null);
	const [showCredentialsForm, setShowCredentialsForm] = useState(false);
	const [credentialsForm, setCredentialsForm] = useState({ email: '', password: '' });
	const [credentialsLoading, setCredentialsLoading] = useState(false);
	const [credentialsError, setCredentialsError] = useState('');

	// Dynamic fields for automation
	const [keywordsInput, setKeywordsInput] = useState('');
	const [experienceYears, setExperienceYears] = useState('');
	const [minExperience, setMinExperience] = useState('');
	const [maxExperience, setMaxExperience] = useState('');
	const [locationsInput, setLocationsInput] = useState('');
	const [validationErrors, setValidationErrors] = useState({});


	const addLog = (message, type = 'info') => {
		setLogs((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ${message}`]);
	};

	const { setRunning } = useAutomation();

	const getAuthTokenSafe = async () => {
		try {
			return await getToken({ template: 'Joga-Bonito' });
		} catch (err) {
			try {
				return await getToken();
			} catch (noTemplateErr) {
				console.error('Failed to obtain auth token:', noTemplateErr);
				return null;
			}
		}
	};

	const authFailedHandler = async () => {
		addLog('Authentication failed. Please login again.', 'error');
		await signOut();
		navigate('/auth', { replace: true });
	};

	const handleStartAutomation = async () => {
		addLog('Starting automation...', 'info');

		// Client-side validation: ensure required fields are present and valid
		const parsedKeywords = (keywordsInput || '').split(',').map(k => k.trim()).filter(Boolean);
		const minExpNum = Number(minExperience);
		const maxExpNum = Number(maxExperience);
		const expYearsNum = Number(experienceYears);
		const errors = {};

		if (!parsedKeywords.length) errors.keywords = 'Please provide at least one keyword.';
		if (!locationsInput || !locationsInput.trim()) errors.locations = 'Please provide at least one location.';
		if (isNaN(expYearsNum) || experienceYears === '') errors.experience_years = 'Please provide a valid experience value.';
		if (isNaN(minExpNum) || isNaN(maxExpNum)) errors.experience_range = 'Provide valid min and max experience.';
		if (!errors.experience_range && minExpNum > maxExpNum) errors.experience_range = 'Min experience cannot be greater than max experience.';

		if (Object.keys(errors).length) {
			setValidationErrors(errors);
			addLog('Cannot start automation — fix form errors.', 'error');
			return;
		}
		setValidationErrors({});
		try {
			const token = await getAuthTokenSafe();
			if (!token) {
				authFailedHandler();
				return;
			}
			const payload = {
				keywords: keywordsInput
					.split(',')
					.map((k) => k.trim())
					.filter(Boolean),
				experience_years: Number(experienceYears) || 3,
				locations: locationsInput,
				min_experience: Number(minExperience) || 1,
				max_experience: Number(maxExperience) || 4
			};

			// Validate min/max experience
			if (payload.min_experience > payload.max_experience) {
				addLog('Min experience cannot be greater than max experience.', 'error');
				return;
			}
			const { ok, status, data } = await request('/api/start', {
				method: 'POST',
				body: payload,
				auth: true,
				getAuthToken: async () => token
			});
			if (ok) {
				addLog('Automation started successfully', 'info');
				setRunning(true);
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
			const token = await getAuthTokenSafe();
			if (!token) {
				authFailedHandler();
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
			const token = await getAuthTokenSafe();
			if (!token) {
				authFailedHandler();
				return;
			}
			const { ok, status, data } = await request('/api/stop', {
				method: 'POST',
				auth: true,
				getAuthToken: async () => token
			});
			if (ok) {
				addLog('Automation stopped successfully', 'info');
				setRunning(false);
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
			const token = await getAuthTokenSafe();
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
			const token = await getAuthTokenSafe();
			if (!token) {
				setCredentialsError('Authentication failed. Please try logging out and back in.');
				setCredentialsLoading(false);
				return;
			}

			const { ok, data, status } = await saveNaukriCredentials(
				credentialsForm.email,
				credentialsForm.password,
				async () => token
			);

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

	// Live form validation (used to disable Start button)
	const parsedKeywordsLive = (keywordsInput || '').split(',').map(k => k.trim()).filter(Boolean);
	const minExpNumLive = Number(minExperience);
	const maxExpNumLive = Number(maxExperience);
	const expYearsNumLive = Number(experienceYears);
	const formValid = (
		parsedKeywordsLive.length > 0 &&
		locationsInput && locationsInput.trim() !== '' &&
		!isNaN(expYearsNumLive) && expYearsNumLive >= 0 &&
		!isNaN(minExpNumLive) && minExpNumLive >= 0 &&
		!isNaN(maxExpNumLive) && maxExpNumLive >= 0 &&
		minExpNumLive <= maxExpNumLive
	);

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
				<h3>Update the User data to Answer Chatbot questions.</h3>
				<button onClick={() => navigate('/profile')}>Update Profile Answers</button>
				<div className="automation-fields" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', alignItems: 'start', marginBottom: '1rem', marginTop: '1rem' }}>
					<div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
						<label style={{ fontWeight: 600, textHeight: '1.2em' }}>Keywords</label>
						<input
							type="text"
							value={keywordsInput}
							onChange={(e) => setKeywordsInput(e.target.value)}
							placeholder="e.g. java, python, react"
							style={{ padding: '8px 10px', borderRadius: 6, border: '1px solid #d0d7de' }}
						/>
							<small style={{ color: '#000000' }}>Comma-separated keywords used for job search</small>
							{validationErrors.keywords && (
								<div style={{ color: 'crimson', marginTop: 6 }}>{validationErrors.keywords}</div>
							)}
					</div>

					<div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
						<label style={{ fontWeight: 600 }}>Experience (years)</label>
						<input
							type="number"
							required
							min={0}
							value={experienceYears}
							placeholder='e.g. 3'
							onChange={(e) => setExperienceYears(e.target.value)}
							style={{ padding: '8px 10px', borderRadius: 6, border: '1px solid #d0d7de', width: '100%' }}
						/>
							{validationErrors.experience_years && (
								<div style={{ color: 'crimson', marginTop: 6 }}>{validationErrors.experience_years}</div>
							)}
					</div>

					<div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
						<label style={{ fontWeight: 600 }}>Experience Range</label>
						<div style={{ display: 'flex', gap: '0.5rem' }}>
							<input
								type="number"
								min={0}
								value={minExperience}
								onChange={(e) => setMinExperience(e.target.value)}
								placeholder='e.g. 1'
								style={{ padding: '8px 10px', borderRadius: 6, border: '1px solid #d0d7de', width: '100%' }}
							/>
							<input
								type="number"
								min={0}
								value={maxExperience}
								onChange={(e) => setMaxExperience(e.target.value)}
								placeholder='e.g. 5'
								style={{ padding: '8px 10px', borderRadius: 6, border: '1px solid #d0d7de', width: '100%' }}
							/>
						</div>
						<small style={{ color: '#000000' }}>Min and max experience for filtering job listings</small>
						{validationErrors.experience_range && (
							<div style={{ color: 'crimson', marginTop: 6 }}>{validationErrors.experience_range}</div>
						)}
					</div>

					<div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
						<label style={{ fontWeight: 600 }}>Locations</label>
						<input
							type="text"
							value={locationsInput}
							onChange={(e) => setLocationsInput(e.target.value)}
							placeholder="e.g. Bengaluru, Kolkata, Hyderabad, Pune"
							style={{ padding: '8px 10px', borderRadius: 6, border: '1px solid #d0d7de' }}
						/>
						<small style={{ color: '#000000' }}>Comma-separated list; used as location input on Naukri</small>
						{validationErrors.locations && (
							<div style={{ color: 'crimson', marginTop: 6 }}>{validationErrors.locations}</div>
						)}
					</div>
				</div>

				<div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
					<button className="btn btn-primary" onClick={handleStartAutomation} style={{ flex: 1, padding: '12px 16px' }} disabled={!formValid}>
						Start Automation
					</button>
					{/* <button className="btn btn-secondary" onClick={handleLoginApi}>
						Login
					</button> */}
					<button className="btn btn-warning" onClick={handleStopAutomation} style={{ flex: 1, padding: '12px 16px' }} disabled={!status}>
						Stop Automation
					</button>
				</div>
			</div>
			{status && <div className="automation-status">Automation Status: {status}</div>}
			{status && <ChatPage />}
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
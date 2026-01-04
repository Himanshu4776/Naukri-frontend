import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthToken } from '../contexts/AuthContext.jsx';
import { saveProfileAnswers, getProfileAnswers } from '../services/api.js';

const API_TO_UI_KEY_MAP = {
    'ctc': 'ANSWER_CTC',
    'location': 'ANSWER_LOCATION',
    'current ctc': 'ANSWER_CURRENT_CTC',
    'expected ctc': 'ANSWER_EXPECTED_CTC',
    'current salary': 'ANSWER_CURRENT_SALARY',
    'salary expectations': 'ANSWER_SALARY_EXPECTATIONS',
    'currently serving notice period': 'ANSWER_CURRENTLY_SERVING_NOTICE_PERIOD',
    'notice period': 'ANSWER_NOTICE_PERIOD',
    'are you currently working': 'ANSWER_ARE_YOU_CURRENTLY_WORKING',
    'experience': 'ANSWER_EXPERIENCE',
    'current company': 'ANSWER_CURRENT_COMPANY',
    'current role': 'ANSWER_CURRENT_ROLE',
    'highest qualification': 'ANSWER_HIGHEST_QUALIFICATION',
    'current location': 'ANSWER_CURRENT_LOCATION',
    'willing to relocate': 'ANSWER_WILLING_TO_RELOCATE',
    'open to relocating': 'ANSWER_OPEN_TO_RELOCATING',
    'skills': 'ANSWER_SKILLS',
    'availability': 'ANSWER_AVAILABILITY',
    'expected salary': 'ANSWER_EXPECTED_SALARY',
    'country code': 'ANSWER_COUNTRY_CODE',
    'have you been employed by': 'ANSWER_HAVE_YOU_BEEN_EMPLOYED_BY',
    'if yes, employee id': 'ANSWER_IF_YES_EMPLOYEE_ID',
    'visa type': 'ANSWER_VISA_TYPE',
    'legally authorized': 'ANSWER_LEGALLY_AUTHORIZED',
    'require sponsorship': 'ANSWER_REQUIRE_SPONSORSHIP',
    'date of birth': 'ANSWER_DATE_OF_BIRTH',
    'a career break': 'ANSWER_A_CAREER_BREAK',
    'date of joining': 'ANSWER_DATE_OF_JOINING',
    'consent': 'ANSWER_CONSENT',
    'linkedin': 'ANSWER_LINKEDIN',
    'github': 'ANSWER_GITHUB',
    'acknowledge': 'ANSWER_ACKNOWLEDGE',
    'visa sponsorship': 'ANSWER_VISA_SPONSORSHIP',
    'salutation': 'ANSWER_SALUTATION',
    'name': 'ANSWER_NAME',
    'email': 'ANSWER_EMAIL',
    'phone': 'ANSWER_PHONE',
    'currently located': 'ANSWER_CURRENTLY_LOCATED'
};

const UI_TO_API_KEY_MAP = Object.entries(API_TO_UI_KEY_MAP).reduce((acc, [apiKey, uiKey]) => {
    acc[uiKey] = apiKey;
    return acc;
}, {});

const INITIAL_PROFILE = {
    ANSWER_CTC: '',
    ANSWER_LOCATION: '',
    ANSWER_CURRENT_CTC: '',
    ANSWER_EXPECTED_CTC: '',
    ANSWER_CURRENT_SALARY: '',
    ANSWER_SALARY_EXPECTATIONS: '',
    ANSWER_CURRENTLY_SERVING_NOTICE_PERIOD: '',
    ANSWER_NOTICE_PERIOD: '',
    ANSWER_ARE_YOU_CURRENTLY_WORKING: '',
    ANSWER_EXPERIENCE: '',
    ANSWER_CURRENT_COMPANY: '',
    ANSWER_CURRENT_ROLE: '',
    ANSWER_HIGHEST_QUALIFICATION: '',
    ANSWER_CURRENT_LOCATION: '',
    ANSWER_WILLING_TO_RELOCATE: '',
    ANSWER_SKILLS: '',
    ANSWER_AVAILABILITY: '',
    ANSWER_EXPECTED_SALARY: '',
    ANSWER_COUNTRY_CODE: '',
    ANSWER_HAVE_YOU_BEEN_EMPLOYED_BY: '',
    ANSWER_IF_YES_EMPLOYEE_ID: '',
    ANSWER_VISA_TYPE: '',
    ANSWER_LEGALLY_AUTHORIZED: '',
    ANSWER_REQUIRE_SPONSORSHIP: '',
    ANSWER_DATE_OF_BIRTH: '',
    ANSWER_A_CAREER_BREAK: '',
    ANSWER_DATE_OF_JOINING: '',
    ANSWER_CONSENT: '',
    ANSWER_LINKEDIN: '',
    ANSWER_GITHUB: '',
    ANSWER_ACKNOWLEDGE: '',
    ANSWER_VISA_SPONSORSHIP: '',
    ANSWER_SALUTATION: '',
    ANSWER_NAME: '',
    ANSWER_EMAIL: '',
    ANSWER_PHONE: '',
    ANSWER_CURRENTLY_LOCATED: '',
    ANSWER_OPEN_TO_RELOCATING: ''
};

function ProfilePage() {
    const [profile, setProfile] = useState(() => ({ ...INITIAL_PROFILE }));

    const [profileLoading, setProfileLoading] = useState(false);
    const [profileFetching, setProfileFetching] = useState(false);
    const [profileError, setProfileError] = useState('');
    const [profileSuccess, setProfileSuccess] = useState('');

    const { token, getFreshToken } = useAuthToken();
    const navigate = useNavigate();
    const hasFetchedRef = useRef(false);

    useEffect(() => {
        let isMounted = true;

        const loadProfileAnswers = async () => {
            if (!token || hasFetchedRef.current) {
                console.log('Cannot fetch profile answers without authentication.');
                return;
            }

            setProfileFetching(true);
            setProfileError('');
            try {
                const { ok, data, status } = await getProfileAnswers(getFreshToken);
                if (!isMounted) {
                    return;
                }

                if (ok) {
                    const answers = data?.answers || {};
                    const hydratedProfile = { ...INITIAL_PROFILE };

                    Object.entries(answers).forEach(([key, value]) => {
                        if (value === null || value === undefined) {
                            return;
                        }
                        const normalizedKey = key.trim().toLowerCase();
                        const uiKey = API_TO_UI_KEY_MAP[normalizedKey];
                        if (uiKey) {
                            hydratedProfile[uiKey] = value;
                        }
                    });

                    setProfile(hydratedProfile);
                    hasFetchedRef.current = true;
                } else {
                    const msg = data?.detail || data?.message || `Failed to load profile answers (Status: ${status})`;
                    setProfileError(msg);
                    console.log(`Error loading profile answers: ${msg}`);
                }
            } catch (err) {
                if (!isMounted) {
                    return;
                }
                console.error('Error loading profile answers:', err);
                setProfileError(err.message || 'Failed to load profile answers.');
            } finally {
                if (isMounted) {
                    setProfileFetching(false);
                }
            }
        };

        loadProfileAnswers();

        return () => {
            isMounted = false;
        };
    }, [token, getFreshToken]);
    
    const handleProfileUpdate = async (e) => {
        e.preventDefault();
        setProfileLoading(true);
        setProfileError('');
        setProfileSuccess('');

        try {
            if (!token) {
                setProfileError('Not authenticated. Please sign out and sign in again.');
                setProfileLoading(false);
                return;
            }
            const apiPayload = Object.entries(profile).reduce((acc, [uiKey, value]) => {
                const apiKey = UI_TO_API_KEY_MAP[uiKey];
                if (apiKey) {
                    acc[apiKey] = value;
                }
                return acc;
            }, {});

            const { ok, status, data } = await saveProfileAnswers(apiPayload, getFreshToken);
            if (ok) {
                setProfileSuccess('Profile answers saved successfully.');
            } else {
                const msg = data?.detail || data?.message || `Failed to save (Status: ${status})`;
                setProfileError(msg);
                console.log(`Error saving profile: ${msg}`);
            }
        } catch (err) {
            console.error('Error saving profile:', err);
            setProfileError(err.message || 'Failed to save profile.');
        } finally {
            setProfileLoading(false);
        }
    }

    return (
        <section className="profile-card">
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <div className="ProfileHeader">
                    <h3>Profile / Answer Map</h3>
                    <p className="muted">Fill these values to save to the backend answer map.</p>
                </div>
                <div style={{ marginBottom: '1rem' }}>
                    <button type="button" className="btn btn-secondary" onClick={() => navigate('/')}>Back to Start</button>
                </div>
            </div>
            <form onSubmit={handleProfileUpdate}>
                <div className="form-grid">
                    {Object.keys(profile).map((key) => (
                        <div className="form-group" key={key}>
                            <label htmlFor={key}>{key.replace(/_/g, ' ')}</label>
                            <input
                                id={key}
                                type="text"
                                value={profile[key]}
                                onChange={(e) => setProfile({ ...profile, [key]: e.target.value })}
                            />
                        </div>
                    ))}
                </div>
                {profileError && <div className="error-message">{profileError}</div>}
                {profileSuccess && <div className="success-message">{profileSuccess}</div>}
                <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                    <button type="submit" className="btn btn-primary" disabled={profileLoading}>
                        {profileLoading ? 'Saving...' : 'Save Profile Answers'}
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={() => setProfile({ ...INITIAL_PROFILE })}>
                        Reset
                    </button>
                </div>
                {profileFetching && <div className="info-message">Loading saved profile answers...</div>}
            </form>
        </section>
    );
}

export default ProfilePage;
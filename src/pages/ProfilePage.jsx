import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthToken } from '../contexts/AuthContext.jsx';
import { saveProfileAnswers, getProfileAnswers } from '../services/api.js';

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
                    const normalizedProfile = { ...INITIAL_PROFILE };
                    Object.entries(answers).forEach(([key, value]) => {
                        if (value === null || value === undefined) {
                            return;
                        }
                        const normalizedKey = key.toUpperCase();
                        if (normalizedKey in normalizedProfile) {
                            normalizedProfile[normalizedKey] = value;
                        }
                    });
                    setProfile(normalizedProfile);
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
            const { ok, status, data } = await saveProfileAnswers(profile, getFreshToken);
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
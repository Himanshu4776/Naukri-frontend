function ProfilePage() {

    const [profile, setProfile] = useState({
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
    });

    const [profileLoading, setProfileLoading] = useState(false);
    const [profileError, setProfileError] = useState('');
    const [profileSuccess, setProfileSuccess] = useState('');

    return (
        <section className="profile-card">
            <h3>Profile / Answer Map</h3>
            <p className="muted">Fill these values to save to the backend answer map.</p>
            <form
                onSubmit={async (e) => {
                    e.preventDefault();
                    setProfileLoading(true);
                    setProfileError('');
                    setProfileSuccess('');
                    try {
                        let token = null;
                        try {
                            token = await getToken({ template: 'Joga-Bonito' });
                        } catch (err) {
                            try { token = await getToken(); } catch (err2) { token = null; }
                        }
                        if (!token) {
                            setProfileError('Not authenticated. Please sign out and sign in again.');
                            setProfileLoading(false);
                            return;
                        }
                        const { ok, status, data } = await saveProfileAnswers(profile, async () => token);
                        if (ok) {
                            setProfileSuccess('Profile answers saved successfully.');
                            addLog('Profile answers saved', 'info');
                        } else {
                            const msg = data?.detail || data?.message || `Failed to save (Status: ${status})`;
                            setProfileError(msg);
                            addLog(`Error saving profile: ${msg}`, 'error');
                        }
                    } catch (err) {
                        console.error('Error saving profile:', err);
                        setProfileError(err.message || 'Failed to save profile.');
                    } finally {
                        setProfileLoading(false);
                    }
                }}
            >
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
                    <button type="button" className="btn btn-secondary" onClick={() => setProfile({
                        ANSWER_CTC: '', ANSWER_LOCATION: '', ANSWER_CURRENT_CTC: '', ANSWER_EXPECTED_CTC: '', ANSWER_CURRENT_SALARY: '', ANSWER_SALARY_EXPECTATIONS: '', ANSWER_CURRENTLY_SERVING_NOTICE_PERIOD: '', ANSWER_NOTICE_PERIOD: '', ANSWER_ARE_YOU_CURRENTLY_WORKING: '', ANSWER_EXPERIENCE: '', ANSWER_CURRENT_COMPANY: '', ANSWER_CURRENT_ROLE: '', ANSWER_HIGHEST_QUALIFICATION: '', ANSWER_CURRENT_LOCATION: '', ANSWER_WILLING_TO_RELOCATE: '', ANSWER_SKILLS: '', ANSWER_AVAILABILITY: '', ANSWER_EXPECTED_SALARY: '', ANSWER_COUNTRY_CODE: '', ANSWER_HAVE_YOU_BEEN_EMPLOYED_BY: '', ANSWER_IF_YES_EMPLOYEE_ID: '', ANSWER_VISA_TYPE: '', ANSWER_LEGALLY_AUTHORIZED: '', ANSWER_REQUIRE_SPONSORSHIP: '', ANSWER_DATE_OF_BIRTH: '', ANSWER_A_CAREER_BREAK: '', ANSWER_DATE_OF_JOINING: '', ANSWER_CONSENT: '', ANSWER_LINKEDIN: '', ANSWER_GITHUB: '', ANSWER_ACKNOWLEDGE: '', ANSWER_VISA_SPONSORSHIP: '', ANSWER_SALUTATION: '', ANSWER_NAME: '', ANSWER_EMAIL: '', ANSWER_PHONE: '', ANSWER_CURRENTLY_LOCATED: '', ANSWER_OPEN_TO_RELOCATING: ''
                    })}>
                        Reset
                    </button>
                </div>
            </form>
        </section>
    );
}

export default ProfilePage;
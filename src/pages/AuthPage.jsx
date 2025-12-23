import { useMemo } from 'react';
import { Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { SignIn, SignUp, SignedIn, SignedOut, SignInButton } from '@clerk/clerk-react';

function AuthPage() {
  const location = useLocation();

  const mode = useMemo(() => {
    const m = new URLSearchParams(location.search).get('mode');
    return m === 'signup' ? 'signup' : 'signin';
  }, [location.search]);

  const clerkAppearance = useMemo(
    () => ({
      elements: {
        card: 'auth-card',
        // footerAction__signIn: 'toggle-form',
        // footerAction__signUp: 'toggle-form'
      }
    }),
    []
  );

  return (
    <div className="auth-container">
      <SignedIn>
        <Navigate to="/" replace />
      </SignedIn>

      <SignedOut>
        {mode === 'signup' ? (
          <div className="auth-card">
            <SignUp
              appearance={clerkAppearance}
              routing="path"
              path="/auth"
              afterSignUpUrl="/"
            />
            <p className="toggle-form">
              Already have an account?{' '}
              <ToggleTo mode="signin" />
            </p>
          </div>
        ) : (
          <div className="auth-card">
            <SignIn
              appearance={clerkAppearance}
              routing="path"
              path="/auth"
              afterSignInUrl="/"
            />
            <p className="toggle-form">
              Don&apos;t have an account?{' '}
              <ToggleTo mode="signup" />
            </p>
          </div>
        )}
      </SignedOut>
    </div>
  );
}

function ToggleTo({ mode }) {
  const [, setSearchParams] = useSearchParams();
  const handle = (e) => {
    e.preventDefault();
    setSearchParams({ mode });
  };

  return (
    <button type="button" className="link-btn" onClick={handle}>
      {mode === 'signup' ? 'Sign up' : 'Sign in'}
    </button>
  );
}

export default AuthPage;


import { useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { SignIn, SignUp, SignedIn, SignedOut, SignInButton } from '@clerk/clerk-react';

function AuthPage() {
  const [mode, setMode] = useState('signin');

  const clerkAppearance = useMemo(
    () => ({
      elements: {
        card: 'auth-card',
        footerAction__signIn: 'toggle-form',
        footerAction__signUp: 'toggle-form'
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
        {/* <SignInButton /> */}
        <SignIn
          appearance={clerkAppearance}
          routing="path"
          path="/auth"
          signInUrl="/auth?mode=signin"
          // signUpUrl="/auth?mode=signup"
          afterSignInUrl="/"
        />
        {/* <div className="auth-card">
          <h1>Naukri Automation</h1>
          <div className="auth-form">
            {mode === 'signin' ? (
              <>
                <SignIn
                  appearance={clerkAppearance}
                  routing="path"
                  path="/auth"
                  signUpUrl="/auth?mode=signup"
                  afterSignInUrl="/"
                />
                <p className="toggle-form">
                  Don&apos;t have an account?{' '}
                  <button type="button" className="link-btn" onClick={() => setMode('signup')}>
                    Sign up
                  </button>
                </p>
              </>
            ) : (
              <>
                <SignUp
                  appearance={clerkAppearance}
                  routing="path"
                  path="/auth"
                  signInUrl="/auth?mode=signin"
                  afterSignUpUrl="/"
                />
                <p className="toggle-form">
                  Already have an account?{' '}
                  <button type="button" className="link-btn" onClick={() => setMode('signin')}>
                    Sign in
                  </button>
                </p>
              </>
            )}
          </div>
        </div> */}
      </SignedOut>
    </div>
  );
}

export default AuthPage;


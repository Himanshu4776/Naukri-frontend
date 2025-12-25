import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { SignIn } from '@clerk/clerk-react';

export default function SignInPage() {
  const clerkAppearance = useMemo(
    () => ({
      elements: {
        card: 'auth-card'
      }
    }),
    []
  );

  return (
    <div className="auth-card">
      <SignIn
        appearance={clerkAppearance}
        routing="path"
        path="/auth/sign-in"
        afterSignInUrl="/"
        signInOptions={{ password: true, emailCode: false }}
      />
      <p className="toggle-form">
        Don&apos;t have an account? <Link to="/auth/sign-up">Sign up</Link>
      </p>
    </div>
  );
}

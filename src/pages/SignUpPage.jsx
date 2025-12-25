import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { SignUp } from '@clerk/clerk-react';

export default function SignUpPage() {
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
      <SignUp
        appearance={clerkAppearance}
        routing="path"
        path="/auth/sign-up"
        afterSignUpUrl="/"
      />
      <p className="toggle-form">
        Already have an account? <Link to="/auth/sign-in">Sign in</Link>
      </p>
    </div>
  );
}

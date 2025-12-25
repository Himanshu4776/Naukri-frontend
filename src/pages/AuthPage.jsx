import { Navigate } from 'react-router-dom';
import { SignedIn, SignedOut } from '@clerk/clerk-react';

function AuthPage() {
  return (
    <div className="auth-container">
      <SignedIn>
        <Navigate to="/" replace />
      </SignedIn>

      <SignedOut>
        {/* Redirect to the dedicated sign-in route so Clerk can control the full flow */}
        <Navigate to="/auth/sign-in" replace />
      </SignedOut>
    </div>
  );
}

export default AuthPage;


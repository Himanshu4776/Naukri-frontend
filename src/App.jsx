import { Navigate, Route, Routes } from 'react-router-dom';
import { SignedIn, SignedOut } from '@clerk/clerk-react';
import AuthPage from './pages/AuthPage.jsx';
import SignInPage from './pages/SignInPage.jsx';
import SignUpPage from './pages/SignUpPage.jsx';
import StartPage from './pages/StartPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import { useAutomation } from './contexts/AutomationContext.jsx';

function App() {
  return (
    <Routes>
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/auth/sign-in/*" element={<SignInPage />} />
      <Route path="/auth/sign-up/*" element={<SignUpPage />} />
      <Route
        path='/profile'
        element={
          <SignedIn>
            <ProfilePage />
          </SignedIn>
        } />
      <Route
        path="/"
        element={
          <>
            <SignedIn>
              <AppRoot />
            </SignedIn>
            <SignedOut>
              <Navigate to="/auth" replace />
            </SignedOut>
          </>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;

function AppRoot() {
  const { running } = useAutomation();
  return (
    <div>
      <StartPage status={running} />
    </div>
  );
}


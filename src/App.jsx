import { Navigate, Route, Routes } from 'react-router-dom';
import { SignedIn, SignedOut } from '@clerk/clerk-react';
import AuthPage from './pages/AuthPage.jsx';
import ChatPage from './pages/ChatPage.jsx';
import StartPage from './pages/StartPage.jsx';
import { useAutomation } from './contexts/AutomationContext.jsx';

function App() {
  return (
    <Routes>
      <Route path="/auth" element={<AuthPage />} />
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
      {/* {running && <ChatPage />} */}
    </div>
  );
}


import { createContext, useContext, useState } from 'react';

const AutomationContext = createContext(null);

export function AutomationProvider({ children }) {
  const [running, setRunning] = useState(false);
  return (
    <AutomationContext.Provider value={{ running, setRunning }}>
      {children}
    </AutomationContext.Provider>
  );
}

export function useAutomation() {
  const ctx = useContext(AutomationContext);
  if (!ctx) throw new Error('useAutomation must be used within AutomationProvider');
  return ctx;
}

export default AutomationContext;

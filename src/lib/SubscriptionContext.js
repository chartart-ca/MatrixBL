// src/lib/SubscriptionContext.js
import React, { createContext, useContext, useState, useEffect } from 'react';
import { getSubscription, evaluateStatus } from './subscription';
import { useAuth } from './AuthContext';

const SubscriptionContext = createContext(null);

export function SubscriptionProvider({ children }) {
  const { isLoggedIn } = useAuth();
  const [subscription, setSubscription] = useState(null);
  const [subStatus, setSubStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    setLoading(true);
    try {
      const sub = await getSubscription();
      const status = evaluateStatus(sub);
      setSubscription(sub);
      setSubStatus(status);
    } catch (e) {
      console.error('Subscription check failed:', e);
      // Default to active if Firebase unreachable
      setSubStatus({ active: true, status: 'unknown' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isLoggedIn) refresh();
    else { setSubscription(null); setSubStatus(null); setLoading(false); }
  }, [isLoggedIn]);

  return (
    <SubscriptionContext.Provider value={{ subscription, subStatus, loading, refresh }}>
      {children}
    </SubscriptionContext.Provider>
  );
}

export const useSubscription = () => useContext(SubscriptionContext);

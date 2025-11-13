'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import { User, Profile } from '@insforge/sdk/dist/main/types';

interface SessionContextType {
  user: User | null;
  profile: Profile | null;
  isLoading: boolean;
  refreshSession: () => Promise<void>;
}

const SessionContext = createContext<SessionContextType | undefined>(undefined);

export default function SessionProvider({
  children,
  user: initialUser,
  profile: initialProfile,
}: {
  children: React.ReactNode;
  user: User | null;
  profile: Profile | null;
}) {
  const [user, setUser] = useState<User | null>(initialUser);
  const [profile, setProfile] = useState<Profile | null>(initialProfile);
  const [isLoading, setIsLoading] = useState(false);

  const refreshSession = async () => {
    setIsLoading(true);
    // Re-fetch user and profile data, potentially from an API route
    // For now, we'll just set it back to initial values if needed or re-fetch from a server action
    // This will be properly implemented once server actions are set up
    console.log('Refreshing session...');
    setIsLoading(false);
  };

  useEffect(() => {
    setUser(initialUser);
    setProfile(initialProfile);
  }, [initialUser, initialProfile]);

  return (
    <SessionContext.Provider value={{ user, profile, isLoading, refreshSession }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);
  if (context === undefined) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return context;
}

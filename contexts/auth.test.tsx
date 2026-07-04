import React from 'react';
import { renderHook, waitFor } from '@testing-library/react-native';
import { useAuth, AuthProvider } from './auth';

jest.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: jest.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: jest.fn().mockReturnValue({
        data: { subscription: { unsubscribe: jest.fn() } },
      }),
    },
  },
}));

describe('Hook useAuth', () => {
  it("expose l'état déconnecté une fois la session restaurée", async () => {
    
    const { result } = await renderHook(() => useAuth(), { 
      wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider> 
    });

    await waitFor(() => expect(result.current.isInitialized).toBe(true));

    expect(result.current.session).toBeNull();
  });
});
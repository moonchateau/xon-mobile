/**
 * Port of `Guard` in the mockup's App.jsx: not signed in → role choice;
 * signed in as the other role → that role's home.
 */
import { Redirect } from 'expo-router';
import type { ReactNode } from 'react';

import { homeOf, type AppRole } from '@/navigation/routes';
import { useStore } from '@/store/AppStore';

export function Guard({ role, children }: { role: AppRole; children: ReactNode }) {
  const { auth } = useStore().state;
  if (!auth.loggedIn) return <Redirect href="/peran" />;
  if (auth.role !== role) return <Redirect href={homeOf(auth.role)} />;
  return children;
}

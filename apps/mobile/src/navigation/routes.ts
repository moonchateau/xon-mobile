/**
 * Navigation helpers shared by screens: role homes (`HOME_OF` in the mockup's
 * Layout.jsx), resetting the stack, and the shared success screen.
 */
import { router, type Href } from 'expo-router';

import type { Role } from '@xon/shared/types';

/** Admin XON is a separate web app, so it has no home here. */
export type AppRole = Exclude<Role, 'admin'>;

export const HOME_OF: Record<AppRole, Href> = { player: '/p/beranda', brand: '/b/beranda' };

/** Home of a signed-in role; anything else goes back to the role choice. */
export const homeOf = (role: Role | null): Href => (role === 'player' || role === 'brand' ? HOME_OF[role] : '/peran');

/**
 * Start over at `href`: drop every screen in the root stack and show `href`
 * (used after login/logout and by the dev menu, so Back can't return to the
 * previous session's screens).
 */
export function resetTo(href: Href) {
  if (router.canDismiss()) router.dismissAll();
  router.replace(href);
}

/** What `/sukses` shows — the mockup passes this as router state. */
export type SuccessState = {
  emoji?: string;
  title: string;
  text: string;
  extra?: string[];
  primary?: { label: string; to: string };
  secondary?: { label: string; to: string };
  confetti?: boolean;
};

/** Open the shared success screen in place of the current one. */
export function showSuccess(s: SuccessState) {
  router.replace({ pathname: '/sukses', params: { d: JSON.stringify(s) } });
}

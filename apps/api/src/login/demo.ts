/** Logins for the demo data: the brand the app fills in on its login screen, and an admin. They only work in development mode. */
import { ADMIN_NAME, DEMO_BRAND } from '@xon/shared/mock';

import type { Db } from '../db/client';
import { createCredential, DEMO_TOTP_SECRET } from './credentials';

export const DEMO_PASSWORD = 'rahasia123';
export const DEMO_BRAND_EMAIL = 'ops@kopisenja.id';
export const DEMO_ADMIN_EMAIL = 'admin@xon.id';

export async function createDemoLogins(db: Db): Promise<void> {
  const same = { password: DEMO_PASSWORD, totpSecret: DEMO_TOTP_SECRET };
  await createCredential(db, { role: 'brand', brandId: DEMO_BRAND, name: 'Kopi Senja', email: DEMO_BRAND_EMAIL, ...same });
  await createCredential(db, { role: 'admin', name: ADMIN_NAME, email: DEMO_ADMIN_EMAIL, ...same });
}

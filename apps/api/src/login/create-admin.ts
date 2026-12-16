/**
 * `npm run admin:create -- <email> "<name>"`: makes an admin account, or resets
 * the password and authenticator of an existing one (which ends its sessions).
 * Prints the generated password and the authenticator secret once.
 */
import { and, eq } from 'drizzle-orm';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';

import { loadConfig } from '../config';
import { connect } from '../db/client';
import { credentials } from '../db/schema';
import { createCredential } from './credentials';
import { newTotpSecret, totpUrl } from './crypto';

async function main() {
  const args = z.tuple([z.email(), z.string().trim().min(1)]).safeParse(process.argv.slice(2));
  if (!args.success) throw new Error('Usage: npm run admin:create -- <email> "<name>"');
  const [email, name] = args.data;
  const password = randomBytes(12).toString('base64url');
  const totpSecret = newTotpSecret();

  const { db, close } = connect(loadConfig().DATABASE_URL);
  try {
    await db.transaction(async (tx) => {
      await tx.delete(credentials).where(and(eq(credentials.email, email.toLowerCase()), eq(credentials.role, 'admin')));
      await createCredential(tx, { role: 'admin', name, email, password, totpSecret });
    });
  } finally {
    await close();
  }
  console.log(`Admin account for ${name}\n  email:         ${email}\n  password:      ${password}\n  authenticator: ${totpSecret}\n  or as QR code: ${totpUrl(totpSecret, email)}`);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});

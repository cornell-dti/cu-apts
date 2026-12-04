/**
 * userDirectory.ts
 *
 * Lets the folder invite box check who a NetID belongs to, used by GET /api/users/lookup in
 * app.ts.
 *
 * Search is by full NetID only: typing "abc123" (or "abc123@cornell.edu") finds that person if
 * they have signed in to CU Apts before, and shows their name. People who haven't signed in yet
 * can still be invited by NetID; they just show up without a name.
 */

import { auth } from './firebase-config';

/**
 * UserLookupResult – A CU Apts user found by NetID, as shown in the invite box.
 */
export type UserLookupResult = {
  netId: string;
  name: string;
  email: string;
};

/**
 * findAccountByNetId – Finds the CU Apts account for a NetID.
 *
 * @remarks
 * Every CU Apts account signs in with a Cornell Google account, so the NetID's Cornell email is
 * looked up in Firebase Auth. The name comes from their Google account, or is the NetID if their
 * account has no name.
 *
 * @param {string} netId – A cleaned-up NetID, like "abc123".
 * @returns {Promise<UserLookupResult | null>} – The person, or null if nobody with that NetID has
 * signed in to CU Apts.
 */
export const findAccountByNetId = async (netId: string): Promise<UserLookupResult | null> => {
  const email = `${netId}@cornell.edu`;
  try {
    const account = await auth.getUserByEmail(email);
    return { netId, name: account.displayName || netId, email };
  } catch (err) {
    if ((err as { code?: string }).code === 'auth/user-not-found') return null;
    throw err;
  }
};

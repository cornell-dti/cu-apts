/**
 * userDirectory.test.ts
 *
 * Tests for looking up who a NetID belongs to at GET /api/users/lookup, which the folder invite
 * box uses to show a person's name before inviting them.
 *
 * Firebase is replaced with a fake, so these tests never touch real data and don't need the
 * Firestore emulator.
 *
 * Run from the backend folder with: npx jest src/userDirectory.test.ts --forceExit
 */
import request from 'supertest';
import app from './app';

// Fake Firebase Auth accounts (email -> name on their Google account, '' if they have none).
// Logging in with "Bearer abc" makes you user "abc".
const mockAccounts: Record<string, string> = {
  'ab123@cornell.edu': 'Alex Bennett',
  'cd456@cornell.edu': '',
};

jest.mock('./firebase-config', () => ({
  db: { collection: () => ({}) },
  auth: {
    verifyIdToken: async (token: string) => ({ uid: token, email: `${token}@cornell.edu` }),
    getUserByEmail: async (email: string) => {
      if (!(email in mockAccounts)) {
        throw Object.assign(new Error('No user record'), { code: 'auth/user-not-found' });
      }
      return { displayName: mockAccounts[email] };
    },
  },
  FieldValue: {},
  FieldPath: {},
}));

const lookUp = (netId?: string) =>
  request(app)
    .get('/api/users/lookup')
    .query(netId === undefined ? {} : { netId })
    .set({ Authorization: 'Bearer km2253' });

describe('GET /api/users/lookup', () => {
  it('finds a CU Apts user by NetID, with their name and Cornell email', async () => {
    const res = await lookUp('ab123');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      user: { netId: 'ab123', name: 'Alex Bennett', email: 'ab123@cornell.edu' },
    });
  });

  it('accepts a full Cornell email and ignores spaces and capital letters', async () => {
    const res = await lookUp('  AB123@Cornell.edu ');
    expect(res.body.user).toMatchObject({ netId: 'ab123', name: 'Alex Bennett' });
  });

  it('uses the NetID as the name when their account has no name', async () => {
    expect((await lookUp('cd456')).body.user).toMatchObject({ netId: 'cd456', name: 'cd456' });
  });

  it("returns null for someone who hasn't signed in to CU Apts yet", async () => {
    const res = await lookUp('xy999');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ user: null });
  });

  it('only looks up full NetIDs, so nobody can be found by name or part of a NetID', async () => {
    expect((await lookUp('Alex')).status).toBe(400);
    expect((await lookUp('ab')).status).toBe(400);
    expect((await lookUp('ab123@gmail.com')).status).toBe(400);
    expect((await lookUp()).status).toBe(400);
  });

  it('requires signing in', async () => {
    expect((await request(app).get('/api/users/lookup').query({ netId: 'ab123' })).status).toBe(
      401
    );
  });
});

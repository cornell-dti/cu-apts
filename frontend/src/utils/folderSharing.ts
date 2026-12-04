/**
 * folderSharing.ts
 *
 * Calls to the shared folder endpoints, plus small helpers the sharing screens use. Every call
 * needs the signed-in user, because the backend checks who is asking.
 */
import axios from 'axios';
import { createAuthHeaders } from './firebase';
import { FolderInvite } from '../../../common/types/db-types';

/**
 * FoundUser – A CU Apts user found by their NetID in the invite box.
 */
export type FoundUser = {
  netId: string;
  name: string;
  email: string;
};

// Cornell NetIDs are two or three letters followed by one or more digits (e.g. km2253)
const NETID_PATTERN = /^[a-z]{2,3}[0-9]+$/;

/**
 * toNetId – Turns a typed NetID or Cornell email into a NetID.
 *
 * @remarks
 * Matches the backend's check, so anything this accepts can be invited.
 *
 * @param {string} input – What the person typed, like "AB123" or "ab123@cornell.edu".
 * @returns {string | null} – The lowercase NetID, or null if the text isn't a full NetID.
 */
export const toNetId = (input: string): string | null => {
  const netId = input
    .trim()
    .toLowerCase()
    .replace(/@cornell\.edu$/, '');
  return NETID_PATTERN.test(netId) ? netId : null;
};

/**
 * isInvalidInvite – Checks whether typed text can't turn into a NetID or Cornell email.
 *
 * @remarks
 * Used to show the error state while typing. Partial input is fine: "ab", "ab12", and
 * "ab12@corn" are all still on their way to something valid. Names aren't, since people are
 * only found by NetID.
 *
 * @param {string} input – What the person typed.
 * @returns {boolean} – True if the text can never be a NetID or Cornell email.
 */
export const isInvalidInvite = (input: string): boolean => {
  const text = input.trim().toLowerCase();
  if (!text) return false;

  const parts = text.split('@');
  if (parts.length > 2) return true;
  if (parts.length === 2) {
    return !NETID_PATTERN.test(parts[0]) || !'cornell.edu'.startsWith(parts[1]);
  }
  return !/^[a-z]{1,3}[0-9]*$/.test(text);
};

/**
 * netIdFromEmail – Gets the NetID part of a Cornell email.
 *
 * @param {string | null | undefined} email – A Cornell email, like "ab123@cornell.edu".
 * @returns {string} – The NetID, or an empty string if there's no email.
 */
export const netIdFromEmail = (email: string | null | undefined): string =>
  (email ?? '').toLowerCase().split('@')[0];

/**
 * getErrorMessage – Gets the message the backend sent with a failed request.
 *
 * @param {unknown} err – The error axios threw.
 * @param {string} fallback – What to show if the backend didn't send a message.
 * @returns {string} – A message that can be shown to the user.
 */
export const getErrorMessage = (err: unknown, fallback: string): string => {
  const data = (err as { response?: { data?: unknown } })?.response?.data;
  return typeof data === 'string' && data ? data : fallback;
};

/**
 * authHeaders – Builds the Authorization header for the signed-in user.
 *
 * @param {firebase.User} user – The signed-in user.
 * @returns {Promise<ReturnType<typeof createAuthHeaders>>} – Request options with the header.
 */
const authHeaders = async (user: firebase.User) => createAuthHeaders(await user.getIdToken());

/**
 * lookUpNetId – Finds the CU Apts user with a NetID, to show their name in the invite box.
 *
 * @param {firebase.User} user – The signed-in user.
 * @param {string} netId – A full NetID, like "abc123".
 * @returns {Promise<FoundUser | null>} – The person, or null if they haven't signed in to CU Apts
 * yet (they can still be invited).
 */
export const lookUpNetId = async (
  user: firebase.User,
  netId: string
): Promise<FoundUser | null> => {
  const { data } = await axios.get('/api/users/lookup', {
    params: { netId },
    ...(await authHeaders(user)),
  });
  return data.user ?? null;
};

/**
 * sendFolderInvite – Invites a NetID to a folder, or emails the invite again if it's pending.
 *
 * @param {firebase.User} user – The signed-in user (the folder's owner).
 * @param {string} folderId – The folder to share.
 * @param {string} netId – The NetID to invite.
 * @returns {Promise<{ resent: boolean }>} – Whether this was a resend of a pending invite.
 */
export const sendFolderInvite = async (
  user: firebase.User,
  folderId: string,
  netId: string
): Promise<{ resent: boolean }> => {
  const { data } = await axios.post(
    `/api/folders/${folderId}/invites`,
    { netId },
    await authHeaders(user)
  );
  return { resent: data?.resent === true };
};

/**
 * FolderPerson – The owner or a member of a folder, as shown in the Share menu.
 */
export type FolderPerson = { id: string; name: string; email: string };

/**
 * FolderCollaborators – Everyone with access to a folder. Only the owner gets `pendingInvites`.
 */
export type FolderCollaborators = {
  owner: FolderPerson;
  members: FolderPerson[];
  // `name` is null for people who haven't signed in to CU Apts yet
  pendingInvites: { id: string; netId: string; email: string; name: string | null }[];
  limit: number; // the most members plus pending invites a folder can have
};

/**
 * getCollaborators – Gets who has access to a folder, with names and emails.
 *
 * @param {firebase.User} user – The signed-in user (the owner or a member).
 * @param {string} folderId – The folder.
 * @returns {Promise<FolderCollaborators>} – The owner, members, and pending invites.
 */
export const getCollaborators = async (
  user: firebase.User,
  folderId: string
): Promise<FolderCollaborators> => {
  const { data } = await axios.get(
    `/api/folders/${folderId}/collaborators`,
    await authHeaders(user)
  );
  return data;
};

/**
 * removeFolderMember – Removes a member from a folder. Removing yourself leaves the folder.
 *
 * @param {firebase.User} user – The signed-in user (the owner, or the member who is leaving).
 * @param {string} folderId – The folder.
 * @param {string} memberId – The user ID of the member to remove.
 * @returns {Promise<void>} – Resolves once they're removed.
 */
export const removeFolderMember = async (
  user: firebase.User,
  folderId: string,
  memberId: string
): Promise<void> => {
  await axios.delete(`/api/folders/${folderId}/members/${memberId}`, await authHeaders(user));
};

/**
 * FolderInviteDetails – An invite as the invited person sees it.
 */
export type FolderInviteDetails = FolderInvite & { id: string };

/**
 * getFolderInvite – Gets an invite, so the invited person can see what they were invited to.
 *
 * @param {firebase.User} user – The signed-in user (must be the invited person).
 * @param {string} inviteId – The invite from the email link.
 * @returns {Promise<FolderInviteDetails>} – The invite.
 */
export const getFolderInvite = async (
  user: firebase.User,
  inviteId: string
): Promise<FolderInviteDetails> => {
  const { data } = await axios.get(`/api/folder-invites/${inviteId}`, await authHeaders(user));
  return data;
};

/**
 * acceptFolderInvite – Accepts an invite, which adds the signed-in user to the folder.
 *
 * @param {firebase.User} user – The signed-in user (must be the invited person).
 * @param {string} inviteId – The invite to accept.
 * @returns {Promise<void>} – Resolves once they've joined the folder.
 */
export const acceptFolderInvite = async (user: firebase.User, inviteId: string): Promise<void> => {
  await axios.post(`/api/folder-invites/${inviteId}/accept`, {}, await authHeaders(user));
};

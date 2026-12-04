/**
 * ShareFolderPopover.tsx
 *
 * The Share dropdown on a folder's page, from the Shared Folders Figma. It lists everyone with
 * access to the folder. The owner can add people by NetID (each one is emailed right away) and
 * remove members. Members see who is in the folder.
 */
import React, { ReactElement, useEffect, useState } from 'react';
import { CircularProgress, makeStyles, Popover } from '@material-ui/core';
import { colors } from '../../colors';
import {
  FolderCollaborators,
  FolderPerson,
  getCollaborators,
  getErrorMessage,
  netIdFromEmail,
  removeFolderMember,
  sendFolderInvite,
} from '../../utils/folderSharing';
import { PersonRow, PillButton, TextButton } from './SharingParts';
import ConfirmSharingDialog from './ConfirmSharingDialog';
import InviteSuccessModal from './InviteSuccessModal';
import NetIdSearch, { PickedPerson } from './NetIdSearch';

const useStyles = makeStyles({
  paper: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
    width: 476,
    maxWidth: 'calc(100% - 32px)',
    padding: 16,
    boxSizing: 'border-box',
    border: `1px solid ${colors.gray5}`,
    borderRadius: 8,
    boxShadow: '0px 0px 6px rgba(0, 0, 0, 0.15)',
    fontFamily: 'Work Sans, sans-serif',
  },
  section: { display: 'flex', flexDirection: 'column', gap: 8 },
  sectionTitle: { display: 'flex', alignItems: 'baseline', gap: 6 },
  title: { fontSize: 15, fontWeight: 600, lineHeight: '24px', letterSpacing: -0.09, color: '#333' },
  count: { fontSize: 12, lineHeight: '16px', color: colors.gray1 },
  list: { display: 'flex', flexDirection: 'column', gap: 12, maxHeight: 260, overflowY: 'auto' },
  ownerLabel: { fontSize: 14, lineHeight: '20px', color: colors.gray2 },
  empty: {
    margin: '0 18px',
    paddingTop: 20,
    borderTop: `1px solid ${colors.gray5}`,
    textAlign: 'center',
  },
  emptyTitle: { margin: 0, fontSize: 14, fontWeight: 600, lineHeight: '20px' },
  emptyText: { margin: '8px 0 0', fontSize: 13, lineHeight: '18px', color: colors.gray1 },
  ownerOnly: {
    margin: 0,
    fontSize: 15,
    lineHeight: '16px',
    color: colors.red1,
    textAlign: 'center',
  },
  error: { margin: 0, fontSize: 12, lineHeight: '16px', color: colors.red1 },
  footer: { display: 'flex', justifyContent: 'flex-end' },
  loading: { display: 'flex', justifyContent: 'center', padding: 32 },
});

type Props = {
  anchorEl: HTMLElement | null;
  onClose: () => void;
  user: firebase.User | null;
  folder: { id: string; name: string; userId: string };
};

/**
 * ShareFolderPopover – The Share dropdown: who has access to a folder, and ways to change that.
 *
 * @param {HTMLElement | null} props.anchorEl – The share button the dropdown opens under.
 * @param {() => void} props.onClose – Called when the dropdown closes.
 * @param {firebase.User | null} props.user – The signed-in user.
 * @param {{ id: string, name: string, userId: string }} props.folder – The folder being shared.
 * @returns {ReactElement} – The dropdown and the modals it opens.
 */
const ShareFolderPopover = ({ anchorEl, onClose, user, folder }: Props): ReactElement => {
  const classes = useStyles();
  const [collaborators, setCollaborators] = useState<FolderCollaborators | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [invitedCount, setInvitedCount] = useState(0);
  const [removing, setRemoving] = useState<FolderPerson | null>(null);
  const open = Boolean(anchorEl);
  const isOwner = !!user && user.uid === folder.userId;

  const loadCollaborators = async () => {
    if (!user) return;
    try {
      setCollaborators(await getCollaborators(user, folder.id));
      setError('');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load who has access to this folder.'));
    }
  };

  useEffect(() => {
    if (open) loadCollaborators();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, folder.id, user]);

  // Emails the invite right away, like the Figma's "Successfully Invited" flow
  const invite = async (person: PickedPerson) => {
    if (!user) return;
    setBusy(true);
    try {
      await sendFolderInvite(user, folder.id, person.netId);
      setError('');
      setInvitedCount(1);
      await loadCollaborators();
    } catch (err) {
      setError(getErrorMessage(err, `Could not invite ${person.netId}.`));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!user || !removing) return;
    setBusy(true);
    try {
      await removeFolderMember(user, folder.id, removing.id);
      await loadCollaborators();
    } catch (err) {
      setError(getErrorMessage(err, `Could not remove ${removing.name}.`));
    } finally {
      setBusy(false);
      setRemoving(null);
    }
  };

  const you = (person: FolderPerson) => (user && person.id === user.uid ? ' (you)' : '');
  const people = collaborators ? [collaborators.owner, ...collaborators.members] : [];
  const pending = collaborators?.pendingInvites ?? [];
  const isJustOwner = people.length === 1 && pending.length === 0;

  return (
    <>
      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={onClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        PaperProps={{ style: { marginTop: 8 } }}
        classes={{ paper: classes.paper }}
      >
        {!collaborators && !error && (
          <div className={classes.loading}>
            <CircularProgress size={28} />
          </div>
        )}
        {isOwner && collaborators && (
          <NetIdSearch
            user={user}
            withAccess={people.map(({ email }) => netIdFromEmail(email))}
            onPick={invite}
            disabled={busy}
            autoFocus
          />
        )}
        {error && <p className={classes.error}>{error}</p>}

        {collaborators && (
          <div className={classes.section}>
            <div className={classes.sectionTitle}>
              <span className={classes.title}>People with access</span>
              <span className={classes.count}>{people.length}</span>
            </div>
            <div className={classes.list}>
              {people.map((person, index) => (
                <PersonRow
                  key={person.id}
                  name={`${person.name}${you(person)}`}
                  email={person.email}
                  action={
                    index === 0 ? (
                      <span className={classes.ownerLabel}>Owner</span>
                    ) : (
                      isOwner && (
                        <TextButton disabled={busy} onClick={() => setRemoving(person)}>
                          Remove
                        </TextButton>
                      )
                    )
                  }
                />
              ))}
            </div>
          </div>
        )}

        {isOwner && pending.length > 0 && (
          <div className={classes.section}>
            <div className={classes.sectionTitle}>
              <span className={classes.title}>Pending Invites</span>
              <span className={classes.count}>{pending.length}</span>
            </div>
            <div className={classes.list}>
              {pending.map((invitee) => (
                <PersonRow
                  key={invitee.id}
                  name={invitee.name ?? 'Pending invite'}
                  email={invitee.email}
                  pending
                  muted
                />
              ))}
            </div>
          </div>
        )}

        {isOwner && isJustOwner && (
          <div className={classes.empty}>
            <p className={classes.emptyTitle}>Just you for now</p>
            <p className={classes.emptyText}>
              Invite roommates to start building this list together. Only the owner can invite or
              remove people.
            </p>
          </div>
        )}
        {collaborators && !isOwner && (
          <p className={classes.ownerOnly}>Only the owner can invite or remove people.</p>
        )}

        <div className={classes.footer}>
          <PillButton onClick={onClose}>Done</PillButton>
        </div>
      </Popover>

      <InviteSuccessModal
        open={invitedCount > 0}
        onClose={() => setInvitedCount(0)}
        count={invitedCount}
        folderName={folder.name}
      />
      <ConfirmSharingDialog
        open={removing !== null}
        busy={busy}
        title={`Remove ${removing?.name ?? ''}?`}
        body={`They’ll lose access to “${folder.name}”. Listings they added will stay in the folder.`}
        confirmLabel="Remove"
        onConfirm={remove}
        onClose={() => setRemoving(null)}
      />
    </>
  );
};

export default ShareFolderPopover;

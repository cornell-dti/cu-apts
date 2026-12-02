/**
 * FolderInviteModal.tsx
 *
 * The popup someone sees after clicking OPEN FOLDER in an invite email (/folder-invite/:inviteId).
 * It shows on top of the home page, following the Shared Folders Figma:
 * - "<name> has invited you to join <folder>" with CANCEL and JOIN
 * - "Successfully Joined" after joining; DONE closes it
 * - CANCEL closes the popup and leaves them on the home page (the invite stays open)
 */
import React, { ReactElement, useEffect, useState } from 'react';
import { useHistory, useParams } from 'react-router-dom';
import { CircularProgress, makeStyles } from '@material-ui/core';
import { colors } from '../../colors';
import { getUser, onUserChange } from '../../utils/firebase';
import {
  acceptFolderInvite,
  FolderInviteDetails,
  getErrorMessage,
  getFolderInvite,
} from '../../utils/folderSharing';
import { PillButton, SharingDialog, SuccessContent } from './SharingParts';

const useStyles = makeStyles({
  body: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 12,
    padding: 33,
    textAlign: 'center',
  },
  title: {
    margin: 0,
    maxWidth: 372,
    fontSize: 20,
    fontWeight: 600,
    lineHeight: '24px',
    letterSpacing: -0.12,
    color: colors.black,
  },
  text: { margin: '0 0 12px', fontSize: 14, lineHeight: '20px', color: colors.gray1 },
  error: { margin: 0, fontSize: 14, lineHeight: '20px', color: colors.red1 },
  buttons: { display: 'flex', justifyContent: 'flex-end', gap: 11, alignSelf: 'stretch' },
  loading: { display: 'flex', justifyContent: 'center', padding: 48 },
});

type Props = {
  user: firebase.User | null;
  setUser: React.Dispatch<React.SetStateAction<firebase.User | null>>;
};

// Which version of the popup is showing
type Step = 'checking' | 'signIn' | 'loading' | 'decide' | 'joined' | 'unavailable';

/**
 * FolderInviteModal – Lets the invited person join a shared folder.
 *
 * @remarks
 * The invite can only be seen by the Cornell account it was sent to, so the popup first waits for
 * Firebase to restore the session and asks the person to sign in if they aren't. Invites that
 * were already answered, cancelled, or sent to another account show the backend's reason.
 *
 * @param {firebase.User | null} props.user – The signed-in user, if any.
 * @param {function} props.setUser – Updates the signed-in user after signing in.
 * @returns {ReactElement} – The popup.
 */
const FolderInviteModal = ({ user, setUser }: Props): ReactElement => {
  const classes = useStyles();
  const history = useHistory();
  const { inviteId } = useParams<{ inviteId: string }>();
  const [step, setStep] = useState<Step>('checking');
  const [invite, setInvite] = useState<FolderInviteDetails | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  // Firebase restores a signed-in session a moment after the page loads
  useEffect(
    () =>
      onUserChange((signedIn) => {
        if (signedIn?.email?.endsWith('@cornell.edu')) setUser(signedIn);
        else setStep('signIn');
      }),
    [setUser]
  );

  useEffect(() => {
    if (!user) return;
    const loadInvite = async () => {
      setStep('loading');
      try {
        const found = await getFolderInvite(user, inviteId);
        setInvite(found);
        if (found.status === 'PENDING') setStep('decide');
        else if (found.status === 'ACCEPTED') setStep('joined');
        else {
          setMessage('You already declined this invite. Ask the owner to invite you again.');
          setStep('unavailable');
        }
      } catch (err) {
        const status = (err as { response?: { status?: number } })?.response?.status;
        if (status === 403) {
          setMessage('This invite was sent to a different Cornell email. Sign in with that one.');
        } else if (status === 404) {
          setMessage('This invite no longer exists. It may have been cancelled.');
        } else {
          setMessage(getErrorMessage(err, 'Something went wrong. Please try again.'));
        }
        setStep('unavailable');
      }
    };
    loadInvite();
  }, [user, inviteId]);

  const close = () => history.replace('/');

  const join = async () => {
    if (!user) return;
    setBusy(true);
    setMessage('');
    try {
      await acceptFolderInvite(user, inviteId);
      setStep('joined');
    } catch (err) {
      setMessage(getErrorMessage(err, 'Something went wrong. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const signIn = async () => {
    const signedIn = await getUser(true);
    if (signedIn) setUser(signedIn);
  };

  const folderName = invite?.folderName ?? 'this folder';

  if (step === 'joined') {
    return (
      <SharingDialog open onClose={close} width={376}>
        <SuccessContent
          title="Successfully Joined"
          message={`You have joined “${folderName}”`}
          onDone={close}
        />
      </SharingDialog>
    );
  }

  return (
    <SharingDialog open onClose={close} width={439}>
      {(step === 'checking' || step === 'loading') && (
        <div className={classes.loading}>
          <CircularProgress />
        </div>
      )}

      {step === 'signIn' && (
        <div className={classes.body}>
          <h2 className={classes.title}>Sign in to see your invite</h2>
          <p className={classes.text}>Use the Cornell email the invite was sent to.</p>
          <div className={classes.buttons}>
            <PillButton variant="neutral" onClick={close}>
              Cancel
            </PillButton>
            <PillButton onClick={signIn}>Sign in</PillButton>
          </div>
        </div>
      )}

      {step === 'decide' && invite && (
        <div className={classes.body}>
          <h2 className={classes.title}>
            {invite.invitedByName} has invited you to join “{folderName}”
          </h2>
          <p className={classes.text}>You’ll be able to view, add, and remove listings.</p>
          {message && <p className={classes.error}>{message}</p>}
          <div className={classes.buttons}>
            <PillButton variant="neutral" onClick={close} disabled={busy}>
              Cancel
            </PillButton>
            <PillButton onClick={join} disabled={busy}>
              Join
            </PillButton>
          </div>
        </div>
      )}

      {step === 'unavailable' && (
        <div className={classes.body}>
          <h2 className={classes.title}>This invite can’t be opened</h2>
          <p className={classes.text}>{message}</p>
          <div className={classes.buttons}>
            <PillButton onClick={close}>Close</PillButton>
          </div>
        </div>
      )}
    </SharingDialog>
  );
};

export default FolderInviteModal;

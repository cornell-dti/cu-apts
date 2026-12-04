/**
 * InviteCollaboratorsModal.tsx
 *
 * The "Invite collaborators" modal from the Shared Folders Figma, opened with the Share folder
 * button while creating a folder.
 *
 * People are added by NetID and show up as chips. CREATE creates the folder and emails everyone
 * picked; CANCEL goes back to the Create Folder modal without inviting anyone.
 */
import React, { ReactElement, useEffect, useState } from 'react';
import { makeStyles } from '@material-ui/core';
import CloseIcon from '@material-ui/icons/Close';
import { colors } from '../../colors';
import { PillButton, SharingDialog } from './SharingParts';
import NetIdSearch, { PickedPerson, SearchNote } from './NetIdSearch';

const useStyles = makeStyles({
  body: { display: 'flex', flexDirection: 'column', gap: 24, padding: 24 },
  title: { margin: 0, fontSize: 20, fontWeight: 600, lineHeight: '24px', letterSpacing: -0.12 },
  field: { display: 'flex', flexDirection: 'column', gap: 8 },
  label: { fontSize: 15, fontWeight: 600, lineHeight: '24px', color: '#333333' },
  chips: { display: 'flex', flexWrap: 'wrap', gap: 8 },
  chip: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '6px 12px 6px 16px',
    borderRadius: 27,
    backgroundColor: colors.gray5,
    fontSize: 13,
    fontWeight: 500,
    lineHeight: '24px',
  },
  chipRemove: {
    display: 'flex',
    padding: 0,
    border: 'none',
    background: 'none',
    cursor: 'pointer',
    color: colors.black,
    '& svg': { fontSize: 17 },
  },
  note: { margin: 0, fontSize: 12, lineHeight: '16px', color: colors.gray1 },
  error: { margin: 0, fontSize: 12, lineHeight: '16px', color: colors.red1 },
  buttons: { display: 'flex', justifyContent: 'flex-end', gap: 11 },
});

// The gray note under the chips for each thing the search box can be showing
const NOTES: Record<NonNullable<SearchNote> | 'default', string> = {
  default: 'Collaborators can view, add, and remove listings in this folder.',
  searching: 'Searching the Cornell directory…',
  hasAccess: 'This person already has access to this folder.',
  alreadyAdded: 'You already added this person.',
  newUser:
    'They haven’t used CU Apts yet. They’ll get access once they sign in with their Cornell email.',
};

type Props = {
  open: boolean;
  onClose: () => void;
  user: firebase.User | null;
  onCreate: (people: PickedPerson[]) => void;
  creating?: boolean;
  error?: string;
};

/**
 * InviteCollaboratorsModal – Lets the owner pick people by NetID while creating a folder.
 *
 * @param {boolean} props.open – Whether the modal is showing.
 * @param {() => void} props.onClose – Called when CANCEL is clicked or the modal is dismissed.
 * @param {firebase.User | null} props.user – The signed-in user, needed to look people up.
 * @param {(people: PickedPerson[]) => void} props.onCreate – Creates the folder and invites the
 * picked people.
 * @param {boolean} props.creating – Whether the folder is being created (disables the buttons).
 * @param {string} props.error – A problem to show, like a missing folder name.
 * @returns {ReactElement} – The modal.
 */
const InviteCollaboratorsModal = ({
  open,
  onClose,
  user,
  onCreate,
  creating = false,
  error = '',
}: Props): ReactElement => {
  const classes = useStyles();
  const [people, setPeople] = useState<PickedPerson[]>([]);
  const [note, setNote] = useState<SearchNote>(null);
  const yourNetId = (user?.email ?? '').toLowerCase().split('@')[0];

  // Start fresh each time the modal opens
  useEffect(() => {
    if (open) setPeople([]);
  }, [open]);

  const unpick = (netId: string) => setPeople(people.filter((person) => person.netId !== netId));

  return (
    <SharingDialog open={open} onClose={onClose} width={503} alignTop>
      <div className={classes.body}>
        <h2 className={classes.title}>Invite collaborators</h2>
        <div className={classes.field}>
          <span className={classes.label}>NetID</span>
          <NetIdSearch
            user={user}
            withAccess={[yourNetId]}
            picked={people.map(({ netId }) => netId)}
            onPick={(person) => setPeople([...people, person])}
            onUnpick={unpick}
            onNoteChange={setNote}
            disabled={creating}
            autoFocus
            inline
          />
        </div>
        {people.length > 0 && (
          <div className={classes.chips}>
            {people.map(({ netId, name }) => (
              <span key={netId} className={classes.chip}>
                {name}
                <button
                  type="button"
                  className={classes.chipRemove}
                  aria-label={`Remove ${name}`}
                  onClick={() => unpick(netId)}
                >
                  <CloseIcon />
                </button>
              </span>
            ))}
          </div>
        )}
        <p className={classes.note}>{NOTES[note ?? 'default']}</p>
        {error && <p className={classes.error}>{error}</p>}
        <div className={classes.buttons}>
          <PillButton variant="neutral" onClick={onClose} disabled={creating}>
            Cancel
          </PillButton>
          <PillButton onClick={() => onCreate(people)} disabled={creating}>
            {creating ? 'Creating…' : 'Create'}
          </PillButton>
        </div>
      </div>
    </SharingDialog>
  );
};

export default InviteCollaboratorsModal;

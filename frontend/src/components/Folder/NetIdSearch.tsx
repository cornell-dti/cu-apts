/**
 * NetIdSearch.tsx
 *
 * The "Add people by NetID" search box from the Shared Folders Figma, used by the Invite
 * collaborators modal and the Share menu.
 *
 * People are found by full NetID (or Cornell email) only. Once a full NetID is typed, a dropdown
 * shows who it belongs to: their name if they've signed in to CU Apts, or just their email if
 * they haven't yet (they can still be invited). Clicking the person, or pressing Enter, picks them.
 */
import React, { ReactElement, useEffect, useRef, useState } from 'react';
import { makeStyles } from '@material-ui/core';
import SearchIcon from '@material-ui/icons/Search';
import { colors } from '../../colors';
import { FoundUser, isInvalidInvite, lookUpNetId, toNetId } from '../../utils/folderSharing';
import { PersonRow, TextButton } from './SharingParts';

const LOOKUP_DELAY_MS = 300;

const useStyles = makeStyles({
  wrapper: { position: 'relative', width: '100%' },
  field: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    height: 50,
    padding: '0 16px',
    boxSizing: 'border-box',
    border: `1px solid ${colors.gray5}`,
    borderRadius: 8,
    background: colors.white,
    color: colors.gray2,
    '&:focus-within': { border: `2px solid ${colors.red1}`, padding: '0 15px' },
  },
  fieldError: { border: `2px solid ${colors.red1}`, padding: '0 15px' },
  input: {
    flex: 1,
    minWidth: 0,
    border: 'none',
    outline: 'none',
    background: 'none',
    fontFamily: 'inherit',
    fontSize: 16,
    letterSpacing: -0.5,
    color: colors.black,
    '&::placeholder': { color: colors.gray2 },
  },
  error: { margin: '6px 0 0', fontSize: 12, lineHeight: '16px', color: colors.red1 },
  results: {
    position: 'absolute',
    zIndex: 2,
    top: 'calc(100% + 4px)',
    left: 0,
    right: 0,
    borderRadius: 8,
    background: colors.white,
    boxShadow: '0px 0px 7.55px rgba(0, 0, 0, 0.15)',
    overflow: 'hidden',
  },
  // In a modal the result pushes the content below it down, so the note under it stays visible
  inlineResults: { position: 'static', marginTop: 8 },
  result: {
    display: 'block',
    width: '100%',
    padding: '8px 12px',
    border: 'none',
    background: colors.white,
    textAlign: 'left',
    fontFamily: 'inherit',
    cursor: 'pointer',
    '&:hover, &:focus': { backgroundColor: '#F8F8F8', outline: 'none' },
  },
  taken: { padding: '8px 12px' },
  takenLabel: { fontSize: 14, lineHeight: '20px', color: colors.gray2, whiteSpace: 'nowrap' },
  skeleton: { display: 'flex', alignItems: 'center', gap: 12, padding: '8px 12px' },
  skeletonAvatar: { width: 31, height: 31, borderRadius: '50%', backgroundColor: colors.gray5 },
  skeletonLine: { borderRadius: 4, backgroundColor: colors.gray5 },
});

/**
 * PickedPerson – Someone picked in the search box.
 */
export type PickedPerson = { netId: string; name: string; email: string; hasAccount: boolean };

/**
 * SearchNote – What the search box is showing, so the modal around it can explain it.
 */
export type SearchNote = 'searching' | 'hasAccess' | 'alreadyAdded' | 'newUser' | null;

type Props = {
  user: firebase.User | null;
  withAccess: string[];
  picked?: string[];
  onPick: (person: PickedPerson) => void;
  onUnpick?: (netId: string) => void;
  onNoteChange?: (note: SearchNote) => void;
  disabled?: boolean;
  autoFocus?: boolean;
  inline?: boolean;
};

/**
 * NetIdSearch – A search box that finds a person by NetID so they can be invited.
 *
 * @param {firebase.User | null} props.user – The signed-in user, needed to look people up.
 * @param {string[]} props.withAccess – NetIDs that already have access, shown grayed out.
 * @param {string[]} props.picked – NetIDs already picked, shown with a Remove button.
 * @param {(person: PickedPerson) => void} props.onPick – Called when someone is picked.
 * @param {(netId: string) => void} props.onUnpick – Called when Remove is clicked on someone
 * already picked.
 * @param {(note: SearchNote) => void} props.onNoteChange – Tells the parent what's showing, so
 * it can show the matching note under the box.
 * @param {boolean} props.disabled – Whether picking is paused (for example, while sending).
 * @param {boolean} props.autoFocus – Whether to focus the box when it appears.
 * @param {boolean} props.inline – Shows the result under the box instead of floating over what's
 * below it.
 * @returns {ReactElement} – The search box and its dropdown.
 */
const NetIdSearch = ({
  user,
  withAccess,
  picked = [],
  onPick,
  onUnpick,
  onNoteChange,
  disabled = false,
  autoFocus = false,
  inline = false,
}: Props): ReactElement => {
  const classes = useStyles();
  const [query, setQuery] = useState('');
  const [showInvalid, setShowInvalid] = useState(false);
  // Every NetID looked up so far, so retyping one shows its result right away
  const [found, setFound] = useState<Record<string, FoundUser | null>>({});
  const lookedUp = useRef(found);
  lookedUp.current = found;

  const netId = toNetId(query);
  const invalid = showInvalid || isInvalidInvite(query);
  const isLoaded = !!netId && netId in found;
  const hasAccess = !!netId && withAccess.includes(netId);
  const isPicked = !!netId && picked.includes(netId);

  // Look up a full NetID after a short pause in typing
  useEffect(() => {
    if (!user || !netId || netId in lookedUp.current) return undefined;
    const timer = setTimeout(async () => {
      try {
        const person = await lookUpNetId(user, netId);
        setFound((previous) => ({ ...previous, [netId]: person }));
      } catch (err) {
        // If the lookup fails they can still be invited by NetID
        setFound((previous) => ({ ...previous, [netId]: null }));
      }
    }, LOOKUP_DELAY_MS);
    return () => clearTimeout(timer);
  }, [user, netId]);

  let note: SearchNote = null;
  if (netId && !isLoaded) note = 'searching';
  else if (hasAccess) note = 'hasAccess';
  else if (isPicked) note = 'alreadyAdded';
  else if (netId && found[netId] === null) note = 'newUser';
  useEffect(() => {
    onNoteChange?.(note);
  }, [note, onNoteChange]);

  const person: PickedPerson | null =
    netId && isLoaded
      ? {
          netId,
          name: found[netId]?.name ?? netId,
          email: `${netId}@cornell.edu`,
          hasAccount: found[netId] !== null,
        }
      : null;

  const pick = () => {
    if (!person || hasAccess || isPicked || disabled) return;
    onPick(person);
    setQuery('');
  };

  const handleEnter = () => {
    if (person) pick();
    else if (query.trim() && !netId) setShowInvalid(true);
  };

  let taken: ReactElement | null = null;
  if (hasAccess) taken = <span className={classes.takenLabel}>Has access</span>;
  else if (isPicked && onUnpick && netId) {
    taken = <TextButton onClick={() => onUnpick(netId)}>Remove</TextButton>;
  }

  return (
    <div className={classes.wrapper}>
      <div className={`${classes.field} ${invalid ? classes.fieldError : ''}`}>
        <input
          className={classes.input}
          placeholder="Add people by NetID"
          aria-label="Add people by NetID"
          value={query}
          autoComplete="off"
          autoFocus={autoFocus}
          onChange={(e) => {
            setQuery(e.target.value);
            setShowInvalid(false);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleEnter();
          }}
        />
        <SearchIcon />
      </div>
      {invalid && (
        <p className={classes.error}>Enter a valid Cornell NetID (like abc123) or Cornell email.</p>
      )}

      {netId && !invalid && (
        <div className={`${classes.results} ${inline ? classes.inlineResults : ''}`}>
          {!person && (
            <div className={classes.skeleton}>
              <div className={classes.skeletonAvatar} />
              <div>
                <div className={classes.skeletonLine} style={{ width: 120, height: 12 }} />
                <div
                  className={classes.skeletonLine}
                  style={{ width: 200, height: 10, marginTop: 8 }}
                />
              </div>
            </div>
          )}
          {person && (hasAccess || isPicked) && (
            <div className={classes.taken}>
              <PersonRow name={person.name} email={person.email} muted action={taken} />
            </div>
          )}
          {person && !hasAccess && !isPicked && (
            <button type="button" className={classes.result} onClick={pick} disabled={disabled}>
              <PersonRow name={person.name} email={person.email} pending={!person.hasAccount} />
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default NetIdSearch;

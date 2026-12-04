/**
 * SharingParts.tsx
 *
 * Small building blocks shared by the folder sharing screens (the invite modal, the Share menu,
 * and the invite popup), styled to match the Shared Folders Figma.
 */
import React, { ReactElement, ReactNode } from 'react';
import { Dialog, IconButton, makeStyles } from '@material-ui/core';
import CloseIcon from '@material-ui/icons/Close';
import CheckCircleIcon from '@material-ui/icons/CheckCircle';
import { colors } from '../../colors';

// Avatar colors from the Figma
const AVATAR_COLORS = ['#7D248B', '#006196', '#FF878F', '#B94C4C', '#035D11'];
const SUCCESS_GREEN = '#2E7D32';

const useStyles = makeStyles({
  avatar: {
    width: 31,
    height: 31,
    borderRadius: '50%',
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxSizing: 'border-box',
    color: colors.white,
    fontSize: 12,
    fontWeight: 600,
    lineHeight: '16px',
  },
  pendingAvatar: {
    backgroundColor: colors.gray5,
    border: `1px dashed ${colors.gray4}`,
  },
  pill: {
    fontFamily: 'inherit',
    fontWeight: 600,
    textTransform: 'uppercase',
    whiteSpace: 'nowrap',
    cursor: 'pointer',
    border: `1.5px solid ${colors.red1}`,
    borderRadius: 20,
    padding: '8px 12px',
    fontSize: 12,
    lineHeight: '16px',
    '&:disabled': { opacity: 0.4, cursor: 'default' },
  },
  large: {
    minWidth: 106,
    height: 52,
    borderRadius: 30,
    padding: '0 16px',
    fontSize: 16.7,
    lineHeight: '24px',
  },
  primary: {
    backgroundColor: colors.red1,
    color: colors.white,
    '&:hover:enabled': { backgroundColor: colors.red7, borderColor: colors.red7 },
  },
  secondary: {
    backgroundColor: colors.white,
    color: colors.red1,
    '&:hover:enabled': { backgroundColor: colors.red5 },
  },
  neutral: {
    backgroundColor: colors.white,
    color: '#666666',
    borderColor: '#DDDDDD',
    '&:hover:enabled': { backgroundColor: colors.gray3 },
  },
  textButton: {
    fontFamily: 'inherit',
    background: 'none',
    border: 'none',
    borderRadius: 8,
    padding: '4px 8px',
    marginRight: -8,
    color: colors.red1,
    fontSize: 14,
    lineHeight: '20px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    '&:hover': { backgroundColor: colors.red5 },
    '&:disabled': { opacity: 0.4, cursor: 'default' },
  },
  row: { display: 'flex', alignItems: 'center', gap: 12 },
  rowText: { flex: 1, minWidth: 0 },
  rowName: {
    fontSize: 15,
    fontWeight: 500,
    lineHeight: '24px',
    letterSpacing: -0.5,
    color: colors.black,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  rowEmail: {
    fontSize: 13,
    lineHeight: '17px',
    color: colors.gray1,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  mutedName: { color: '#656565' },
  dialogPaper: {
    maxWidth: 'calc(100% - 32px)',
    margin: 16,
    borderRadius: 22,
    boxShadow: '0px 8px 12px rgba(0, 0, 0, 0.15)',
    fontFamily: 'Work Sans, sans-serif',
  },
  titledPaper: { borderRadius: 16, boxShadow: '0px 12px 40px rgba(0, 0, 0, 0.22)' },
  dialogHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '24px 16px 8px 24px',
  },
  dialogTitle: {
    flex: 1,
    margin: 0,
    fontSize: 20,
    fontWeight: 600,
    lineHeight: '28px',
    color: colors.black,
  },
  closeButton: { width: 40, height: 40, color: colors.black },
  topContainer: { alignItems: 'flex-start' },
  topPaper: { marginTop: '12vh' },
  dialogFooter: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 12,
    padding: '16px 24px 24px',
  },
  success: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 24,
    padding: '35px 24px',
    textAlign: 'center',
    '& > svg': { fontSize: 60, color: SUCCESS_GREEN },
  },
  successText: { display: 'flex', flexDirection: 'column', gap: 8 },
  successTitle: { margin: 0, fontSize: 19.5, fontWeight: 600, lineHeight: '24px' },
  successMessage: { margin: 0, fontSize: 14, lineHeight: '20px', color: colors.gray1 },
});

/**
 * Avatar – A round avatar with someone's first initial, or a blank one for a pending invite.
 *
 * @param {string} props.name – The name (or NetID) to take the initial from.
 * @param {string} props.colorKey – What picks the color (their email), so the same person always
 * gets the same color, even when their name shows with "(you)". Defaults to the name.
 * @param {boolean} props.pending – Whether to show the dashed pending-invite avatar instead.
 * @returns {ReactElement} – The avatar.
 */
export const Avatar = ({
  name,
  colorKey = name,
  pending = false,
}: {
  name: string;
  colorKey?: string;
  pending?: boolean;
}): ReactElement => {
  const classes = useStyles();
  if (pending) {
    return <div className={`${classes.avatar} ${classes.pendingAvatar}`} />;
  }
  // The same person always gets the same color
  const colorIndex = colorKey.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return (
    <div
      className={classes.avatar}
      style={{ backgroundColor: AVATAR_COLORS[colorIndex % AVATAR_COLORS.length] }}
    >
      {(name.trim()[0] ?? '?').toUpperCase()}
    </div>
  );
};

type PillButtonProps = {
  children: ReactNode;
  onClick: () => void;
  variant?: 'primary' | 'secondary' | 'neutral';
  size?: 'small' | 'large';
  disabled?: boolean;
};

/**
 * PillButton – The rounded buttons from the Figma (DONE, CANCEL, CREATE, JOIN, and so on).
 *
 * @param {ReactNode} props.children – The button's label.
 * @param {() => void} props.onClick – Called when the button is clicked.
 * @param {'primary' | 'secondary' | 'neutral'} props.variant – Filled red (primary), red outline
 * (secondary), or gray outline (neutral, for CANCEL in the large modals).
 * @param {'small' | 'large'} props.size – Small for the confirm dialogs, large for everything else.
 * @param {boolean} props.disabled – Whether the button is faded out and can't be clicked.
 * @returns {ReactElement} – The button.
 */
export const PillButton = ({
  children,
  onClick,
  variant = 'primary',
  size = 'large',
  disabled = false,
}: PillButtonProps): ReactElement => {
  const classes = useStyles();
  const sizeClass = size === 'large' ? classes.large : '';
  return (
    <button
      type="button"
      className={`${classes.pill} ${classes[variant]} ${sizeClass}`}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
};

/**
 * TextButton – A red text button, like Remove in the Share menu.
 *
 * @param {ReactNode} props.children – The button's label.
 * @param {() => void} props.onClick – Called when the button is clicked.
 * @param {boolean} props.disabled – Whether the button can't be clicked.
 * @returns {ReactElement} – The button.
 */
export const TextButton = ({
  children,
  onClick,
  disabled = false,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}): ReactElement => {
  const classes = useStyles();
  return (
    <button type="button" className={classes.textButton} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
};

type PersonRowProps = {
  name: string;
  email?: string;
  pending?: boolean;
  muted?: boolean;
  action?: ReactNode;
};

/**
 * PersonRow – One person in a list: avatar, name, email, and an optional action on the right.
 *
 * @param {string} props.name – The person's name, or their NetID if we don't know their name.
 * @param {string} props.email – The person's email, shown under the name.
 * @param {boolean} props.pending – Whether to show the pending-invite avatar.
 * @param {boolean} props.muted – Whether to gray out the name (pending invites, people who can't
 * be picked).
 * @param {ReactNode} props.action – What to show on the right, like "Owner" or a Remove button.
 * @returns {ReactElement} – The row.
 */
export const PersonRow = ({
  name,
  email,
  pending = false,
  muted = false,
  action,
}: PersonRowProps): ReactElement => {
  const classes = useStyles();
  return (
    <div className={classes.row}>
      <Avatar name={name} colorKey={email} pending={pending} />
      <div className={classes.rowText}>
        <div className={`${classes.rowName} ${muted ? classes.mutedName : ''}`}>{name}</div>
        {email && <div className={classes.rowEmail}>{email}</div>}
      </div>
      {action}
    </div>
  );
};

type SharingDialogProps = {
  open: boolean;
  onClose: () => void;
  title?: string;
  width?: number;
  children: ReactNode;
  footer?: ReactNode;
  alignTop?: boolean;
};

/**
 * SharingDialog – The white modal used by every sharing screen.
 *
 * @remarks
 * With a title it has the Figma's confirm-dialog header (title and close button). Without one,
 * the content is shown on its own, for the larger modals that lay out their own content.
 *
 * @param {boolean} props.open – Whether the modal is showing.
 * @param {() => void} props.onClose – Called when the modal is dismissed.
 * @param {string} props.title – The title in the header, if the modal has one.
 * @param {number} props.width – How wide the modal is, in pixels.
 * @param {ReactNode} props.children – The modal's body.
 * @param {ReactNode} props.footer – Buttons for the bottom right, if any.
 * @param {boolean} props.alignTop – Pins the modal near the top of the screen instead of the
 * middle, so it grows downward instead of jumping when its content changes height.
 * @returns {ReactElement} – The modal.
 */
export const SharingDialog = ({
  open,
  onClose,
  title,
  width = 440,
  children,
  footer,
  alignTop = false,
}: SharingDialogProps): ReactElement => {
  const classes = useStyles();
  const paper = [
    classes.dialogPaper,
    title ? classes.titledPaper : '',
    alignTop ? classes.topPaper : '',
  ].join(' ');
  return (
    <Dialog
      open={open}
      onClose={onClose}
      classes={{ paper, container: alignTop ? classes.topContainer : undefined }}
      PaperProps={{ style: { width } }}
    >
      {title && (
        <div className={classes.dialogHeader}>
          <h2 className={classes.dialogTitle}>{title}</h2>
          <IconButton className={classes.closeButton} onClick={onClose} aria-label="Close">
            <CloseIcon />
          </IconButton>
        </div>
      )}
      {children}
      {footer && <div className={classes.dialogFooter}>{footer}</div>}
    </Dialog>
  );
};

/**
 * SuccessContent – The green check, title, message, and DONE button from the Figma's
 * "Successfully Invited" and "Successfully Joined" modals.
 *
 * @param {string} props.title – The title under the check.
 * @param {ReactNode} props.message – The gray text under the title.
 * @param {() => void} props.onDone – Called when DONE is clicked.
 * @returns {ReactElement} – The modal's content.
 */
export const SuccessContent = ({
  title,
  message,
  onDone,
}: {
  title: string;
  message: ReactNode;
  onDone: () => void;
}): ReactElement => {
  const classes = useStyles();
  return (
    <div className={classes.success}>
      <CheckCircleIcon />
      <div className={classes.successText}>
        <h2 className={classes.successTitle}>{title}</h2>
        <p className={classes.successMessage}>{message}</p>
      </div>
      <PillButton onClick={onDone}>Done</PillButton>
    </div>
  );
};

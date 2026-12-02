import React, { useState, useEffect } from 'react';
import {
  Popover,
  List,
  Button,
  Box,
  CircularProgress,
  Typography,
  IconButton,
} from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import axios from 'axios';
import { getUser, createAuthHeaders } from '../../utils/firebase';
import { colors } from '../../colors';
import CloseIcon from '@material-ui/icons/Close';
import AddIcon from '@material-ui/icons/Add';
import ArrowBackIcon from '@material-ui/icons/ArrowBack';
import { FolderRounded } from '@material-ui/icons';
import PersonAddIcon from '@material-ui/icons/PersonAdd';
import InviteCollaboratorsModal from './InviteCollaboratorsModal';
import InviteSuccessModal from './InviteSuccessModal';
import { PickedPerson } from './NetIdSearch';
import { PillButton, SharingDialog } from './SharingParts';
import { getErrorMessage, sendFolderInvite } from '../../utils/folderSharing';

const useStyles = makeStyles({
  popoverPaper: {
    width: 300,
    borderRadius: 8,
    padding: '20px',
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.45)',
    zIndex: 1300,
    border: '1px solid #e0e0e0',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: 700,
    color: '#1a1a1a',
  },
  closeButton: {
    padding: 4,
    marginRight: -8,
  },
  listItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '12px 0',
    borderBottom: '1px solid #f0f0f0',
    transition: 'background-color 0.2s',
    borderRadius: 4,
    marginBottom: 4,
    '&:hover': {
      backgroundColor: '#f9f9f9',
    },
    '&:hover $saveButton': {
      opacity: 1,
    },
  },
  folderIcon: {
    width: 30,
    height: 30,
    borderRadius: 4,
    color: colors.red1,

    flexShrink: 0,
  },
  folderInfo: {
    flex: 1,
    minWidth: 0,
  },
  folderName: {
    fontSize: 14,
    fontWeight: 500,
    color: '#1a1a1a',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  saveButton: {
    minWidth: 70,
    height: 32,
    borderRadius: 16,
    textTransform: 'none',
    fontSize: 13,
    fontWeight: 600,
    flexShrink: 0,
    transition: 'all 0.2s',
    opacity: 0,
  },
  saveButtonUnsaved: {
    border: `1.5px solid ${colors.red1}`,
    color: colors.red1,
    backgroundColor: 'white',
    '&:hover': {
      backgroundColor: '#fff5f5',
    },
  },
  saveButtonSaved: {
    backgroundColor: colors.red1,
    color: 'white',
    opacity: 1,
    '&:hover': {
      backgroundColor: '#c41e3a',
    },
  },
  createNewRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '12px 0',
    cursor: 'pointer',
    marginTop: 8,
    transition: 'background-color 0.2s',
    borderRadius: 4,
    '&:hover': {
      backgroundColor: '#f9f9f9',
    },
  },
  addIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 4,
    backgroundColor: '#f5f5f5',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  createModal: { display: 'flex', flexDirection: 'column', gap: 24, padding: 33 },
  createHeader: { display: 'flex', alignItems: 'center', gap: 12 },
  backButton: { padding: 4, marginLeft: -4, color: colors.gray1 },
  createTitle: { margin: 0, fontSize: 19.5, fontWeight: 600, lineHeight: '24px' },
  nameField: { display: 'flex', flexDirection: 'column', gap: 8 },
  nameLabel: { fontSize: 15, fontWeight: 600, lineHeight: '24px', color: '#333333' },
  nameInput: {
    height: 45,
    padding: '0 13px',
    border: `1px solid ${colors.gray4}`,
    outline: 'none',
    fontFamily: 'inherit',
    fontSize: 18,
    letterSpacing: -0.8,
    '&::placeholder': { color: '#A4A4A4' },
    // App.scss turns every focused border gray with !important, so this needs it too
    '&:focus': {
      border: `2px solid ${colors.red1}`,
      borderColor: `${colors.red1} !important`,
      padding: '0 12px',
    },
  },
  shareRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    width: '100%',
    padding: 8,
    border: 'none',
    borderRadius: 8,
    backgroundColor: colors.gray3,
    fontFamily: 'inherit',
    textAlign: 'left',
    cursor: 'pointer',
    '&:hover': { backgroundColor: colors.gray5 },
  },
  shareText: { flex: 1, minWidth: 0 },
  shareTitle: { fontSize: 15, fontWeight: 600, lineHeight: '22px', letterSpacing: 0.28 },
  shareSubtitle: { marginTop: 4, fontSize: 13, lineHeight: '17px', color: colors.gray1 },
  shareIcon: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: colors.gray5,
    color: colors.black,
  },
  createButtons: { display: 'flex', justifyContent: 'flex-end', gap: 11 },
  createError: { margin: 0, color: colors.red1, fontSize: 12, lineHeight: '16px' },
  footerError: {
    padding: '8px 0 0',
    color: colors.red1,
    fontSize: 12,
  },
});

type Folder = {
  id: string;
  name: string;
  apartments?: string[];
};

type Props = {
  anchorEl: HTMLElement | null;
  onClose: () => void;
  apartmentId: string;
  apartmentName: string;
  user: firebase.User | null;
  setUser: React.Dispatch<React.SetStateAction<firebase.User | null>>;
  onSuccess: () => void;
};

export default function AddToFolderPopover({
  anchorEl,
  onClose,
  apartmentId,
  user,
  setUser,
  onSuccess,
}: Props) {
  const classes = useStyles();
  const open = Boolean(anchorEl);

  const [folders, setFolders] = useState<Folder[]>([]);
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState('');
  const [createMode, setCreateMode] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  // The Create Folder modal's own error, and whether its Invite collaborators modal is open
  const [createError, setCreateError] = useState('');
  const [creating, setCreating] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [invited, setInvited] = useState<{ count: number; folderName: string } | null>(null);

  useEffect(() => {
    if (open) {
      fetchFolders();
      setError('');
      setCreateMode(false);
      setNewFolderName('');
    }
  }, [open]);

  const fetchFolders = async () => {
    try {
      setLoading(true);
      let u = user;

      if (!u) {
        const logged = await getUser(false);
        setUser(logged);
        u = logged;
        if (!u) {
          setError('Please sign in to save apartments.');
          return;
        }
      }

      const token = await u.getIdToken(false);
      const response = await axios.get('/api/folders', createAuthHeaders(token));
      setFolders(response.data);
    } catch (err) {
      setError('Failed to load folders.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (folderId: string) => {
    try {
      let u = user;
      if (!u) {
        const logged = await getUser(false);
        setUser(logged);
        u = logged;
        if (!u) {
          setError('Please sign in.');
          return;
        }
      }

      const token = await u.getIdToken(false);
      const folder = folders.find((f) => f.id === folderId);
      const alreadySaved = folder?.apartments?.includes(apartmentId);

      if (alreadySaved) {
        await axios.delete(
          `/api/folders/${folderId}/apartments/${apartmentId}`,
          createAuthHeaders(token)
        );
      } else {
        await axios.post(
          `/api/folders/${folderId}/apartments`,
          { aptId: apartmentId },
          createAuthHeaders(token)
        );
      }

      await fetchFolders();
      onSuccess();
    } catch (err) {
      setError('Failed to update folder.');
    }
  };

  const openInviteModal = async () => {
    if (!user) {
      const logged = await getUser(true);
      setUser(logged);
      if (!logged) return;
    }
    setInviteModalOpen(true);
  };

  const closeCreateModal = () => {
    setCreateMode(false);
    setInviteModalOpen(false);
    setNewFolderName('');
    setCreateError('');
  };

  // Creates the folder, saves this apartment to it, and invites anyone picked with Share folder
  const handleCreateFolder = async (people: PickedPerson[] = []) => {
    if (!newFolderName.trim()) {
      setInviteModalOpen(false);
      setCreateError('Folder name cannot be empty.');
      return;
    }

    try {
      setCreating(true);
      let u = user;
      if (!u) {
        const logged = await getUser(true);
        setUser(logged);
        u = logged;
        if (!u) {
          setCreateError('Please sign in.');
          return;
        }
      }

      const token = await u.getIdToken(false);
      const response = await axios.post(
        '/api/folders',
        { folderName: newFolderName.trim() },
        createAuthHeaders(token)
      );

      const newFolder = response.data;

      // automatically add apartment
      await axios.post(
        `/api/folders/${newFolder.id}/apartments`,
        { aptId: apartmentId },
        createAuthHeaders(token)
      );

      // Now that the folder exists, invite everyone picked, one at a time
      const signedInUser = u;
      const failedInvites = await people.reduce<Promise<string[]>>(async (previous, person) => {
        const failed = await previous;
        try {
          await sendFolderInvite(signedInUser, newFolder.id, person.netId);
          return failed;
        } catch (err) {
          const reason = getErrorMessage(err, 'the invite was not sent.');
          return [...failed, `${person.netId}: ${reason}`];
        }
      }, Promise.resolve([]));

      await fetchFolders();
      onSuccess();

      const sentCount = people.length - failedInvites.length;
      if (sentCount > 0) setInvited({ count: sentCount, folderName: newFolderName.trim() });
      closeCreateModal();
      setError(
        failedInvites.length > 0
          ? `Folder created, but some invites were not sent. ${failedInvites.join(' ')}`
          : ''
      );
    } catch (err) {
      setCreateError('Failed to create folder.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <Popover
      open={open}
      anchorEl={anchorEl}
      onClose={onClose}
      classes={{ paper: classes.popoverPaper }}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      transformOrigin={{ vertical: 'top', horizontal: 'left' }}
      disableRestoreFocus
      PaperProps={{
        // Moving the mouse onto one of the folder modals shouldn't close this popover
        onMouseLeave: () => {
          if (!createMode && !invited) onClose();
        },
        onClick: (e) => e.stopPropagation(),
      }}
    >
      <>
        <Box className={classes.header}>
          <Typography className={classes.headerTitle}>Save to Folder</Typography>
          <IconButton className={classes.closeButton} onClick={onClose} size="small">
            <CloseIcon fontSize="small" />
          </IconButton>
        </Box>

        {loading ? (
          <Box display="flex" justifyContent="center" p={3}>
            <CircularProgress size={30} />
          </Box>
        ) : (
          <Box>
            <List disablePadding>
              {folders.map((folder) => {
                const saved = folder.apartments?.includes(apartmentId);

                return (
                  <div key={folder.id} className={classes.listItem}>
                    <FolderRounded className={classes.folderIcon} />
                    <div className={classes.folderInfo}>
                      <div className={classes.folderName}>{folder.name}</div>
                    </div>
                    <Button
                      className={`${classes.saveButton} ${
                        saved ? classes.saveButtonSaved : classes.saveButtonUnsaved
                      }`}
                      onClick={() => handleSave(folder.id)}
                    >
                      {saved ? 'Saved' : 'Save'}
                    </Button>
                  </div>
                );
              })}

              <div className={classes.createNewRow} onClick={() => setCreateMode(true)}>
                <div className={classes.addIconWrapper}>
                  <AddIcon />
                </div>
                <div className={classes.folderInfo}>
                  <div className={classes.folderName}>Create New Folder</div>
                </div>
              </div>
            </List>
          </Box>
        )}

        {error && <div className={classes.footerError}>{error}</div>}
      </>

      {/* These stay inside the popover so clicks in them don't reach the apartment card */}
      <SharingDialog open={createMode && !inviteModalOpen} onClose={closeCreateModal} width={515}>
        <div className={classes.createModal}>
          <div className={classes.createHeader}>
            <IconButton
              className={classes.backButton}
              onClick={closeCreateModal}
              size="small"
              aria-label="Back"
            >
              <ArrowBackIcon fontSize="small" />
            </IconButton>
            <h2 className={classes.createTitle}>Create Folder</h2>
          </div>

          <label className={classes.nameField}>
            <span className={classes.nameLabel}>Name</span>
            <input
              className={classes.nameInput}
              placeholder="Folder name"
              value={newFolderName}
              onChange={(e) => {
                setNewFolderName(e.target.value);
                setCreateError('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateFolder();
              }}
              autoFocus
            />
          </label>

          <button type="button" className={classes.shareRow} onClick={openInviteModal}>
            <div className={classes.shareText}>
              <div className={classes.shareTitle}>Share folder</div>
              <div className={classes.shareSubtitle}>
                Invite friends or roommates to view and edit
              </div>
            </div>
            <span className={classes.shareIcon}>
              <PersonAddIcon />
            </span>
          </button>

          {createError && <p className={classes.createError}>{createError}</p>}

          <div className={classes.createButtons}>
            <PillButton variant="neutral" onClick={closeCreateModal} disabled={creating}>
              Cancel
            </PillButton>
            <PillButton onClick={() => handleCreateFolder()} disabled={creating}>
              {creating ? 'Creating…' : 'Create'}
            </PillButton>
          </div>
        </div>
      </SharingDialog>
      <InviteCollaboratorsModal
        open={createMode && inviteModalOpen}
        onClose={() => setInviteModalOpen(false)}
        user={user}
        onCreate={handleCreateFolder}
        creating={creating}
        error={createError}
      />
      <InviteSuccessModal
        open={invited !== null}
        onClose={() => setInvited(null)}
        count={invited?.count ?? 0}
        folderName={invited?.folderName ?? ''}
      />
    </Popover>
  );
}

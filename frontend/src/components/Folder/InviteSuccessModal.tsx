/**
 * InviteSuccessModal.tsx
 *
 * The "Successfully Invited" modal from the Shared Folders Figma, shown after invites are sent
 * from the Share menu or while creating a folder.
 */
import React, { ReactElement } from 'react';
import { SharingDialog, SuccessContent } from './SharingParts';

type Props = {
  open: boolean;
  onClose: () => void;
  count: number;
  folderName: string;
};

/**
 * InviteSuccessModal – Tells the owner their invites were emailed.
 *
 * @param {boolean} props.open – Whether the modal is showing.
 * @param {() => void} props.onClose – Called when DONE is clicked or the modal is dismissed.
 * @param {number} props.count – How many people were emailed.
 * @param {string} props.folderName – The name of the folder they were invited to.
 * @returns {ReactElement} – The modal.
 */
const InviteSuccessModal = ({ open, onClose, count, folderName }: Props): ReactElement => (
  <SharingDialog open={open} onClose={onClose} width={376}>
    <SuccessContent
      title="Successfully Invited"
      message={`We emailed ${count} ${
        count === 1 ? 'person' : 'people'
      }. They’ll get access to “${folderName}” once they sign in with their Cornell account.`}
      onDone={onClose}
    />
  </SharingDialog>
);

export default InviteSuccessModal;

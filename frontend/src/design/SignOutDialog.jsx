import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../Pages/Context/useAuth';
import { logout } from '../Pages/Services/authService';
import { Modal } from './Modal';
import { Button } from './Button';

export default function SignOutDialog({ onClose }) {
  const { signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  const finish = async () => {
    setBusy(true);
    await logout();
    signOut();
    window.location.href = '/signin';
  };

  // Keep the overlay outside the sticky header's backdrop filter.
  return createPortal(
    <Modal open onClose={() => { if (!busy) onClose(); }} title="Sign out?"
      actions={
        <>
          <Button autoFocus variant="secondary" disabled={busy} onClick={onClose}>Stay signed in</Button>
          <Button loading={busy} loadingLabel="Signing out…" onClick={finish}>Sign out</Button>
        </>
      }>
      You will need your password to get back in. Nothing you have saved is removed.
    </Modal>,
    document.body,
  );
}

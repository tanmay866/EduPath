import { useEffect, useId, useRef, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { LogOut, Settings, UserRound } from 'lucide-react';
import { useAuth } from '../Pages/Context/useAuth';
import ProfileAvatar from './ProfileAvatar';
import SignOutDialog from './SignOutDialog';
import './AccountMenu.css';

function AccountIdentity({ initials }) {
  const { user } = useAuth();
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim();
  return (
    <div className="account-identity">
      <ProfileAvatar initials={initials} size={44} fontSize={16} />
      <div>
        <strong>{name || 'Your account'}</strong>
        {user?.email && <span>{user.email}</span>}
      </div>
    </div>
  );
}

export default function AccountMenu({ initials, fontSize, className = '' }) {
  // Mount on first use, then let CSS reverse an in-progress transition.
  const [open, setOpen] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const root = useRef(null);
  const trigger = useRef(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const outside = (event) => {
      if (!root.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  return (
    <div ref={root} className={`account-menu ${className}`}>
      <button type="button" ref={trigger} aria-label="Account menu" aria-expanded={Boolean(open)}
        aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>
        <ProfileAvatar initials={initials} fontSize={fontSize} />
      </button>
      {open !== null && (
        <nav id={id} inert={!open} aria-hidden={!open} aria-label="Account options" className="account-options">
          <AccountIdentity initials={initials} />
          <NavLink to="/profile" onClick={() => setOpen(false)}>
            <UserRound aria-hidden="true" /> Profile
          </NavLink>
          <NavLink to="/settings" onClick={() => setOpen(false)}>
            <Settings aria-hidden="true" /> Settings
          </NavLink>
          <div className="account-exit">
            <button type="button" onClick={() => { setOpen(false); setConfirm(true); }}>
              <LogOut aria-hidden="true" /> Sign out
            </button>
          </div>
        </nav>
      )}
      {confirm && <SignOutDialog onClose={() => { setConfirm(false); trigger.current?.focus(); }} />}
    </div>
  );
}

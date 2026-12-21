import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { changePassword, deleteAccount, getProfile, updateSettings } from '../Services/profileService';
import SignOutDialog from '../../design/SignOutDialog';
import { useAuth } from '../Context/useAuth';
import { getPasswordError, getApiErrorMessage, getPasswordRules } from '../../utils/passwordPolicy';
import {
  LearnerShell, Card, CardHeader, Button, Field, FieldGroup, PasswordInput, Input,
  PasswordRequirements, InlineMessage, Modal, Toggle,
} from '../../design';
import { learnerNav, sessionInitials, sessionName, sessionLoginId } from '../../design/nav';
import {
  getVoiceOptions, getPreferredVoiceURI, setPreferredVoice, voicesReady,
  speakText, stopSpeaking,
} from '../../utils/voiceService';

import './SettingsPage.css';

const SettingsPage = () => {
  const navigate = useNavigate();
  const { signOut } = useAuth();

  // Password change state
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // Sign out state
  const [showSignOutModal, setShowSignOutModal] = useState(false);

  // The Monday email. Off for anyone who had an account before it existed —
  // they never agreed to it — so this is where it gets turned on.
  const [weeklyEmail, setWeeklyEmail] = useState(false);
  const [emailSaving, setEmailSaving] = useState(false);
  const [emailError, setEmailError] = useState('');

  useEffect(() => {
    getProfile()
      .then((res) => setWeeklyEmail(Boolean(res?.data?.weekly_email)))
      .catch(() => { /* the rest of the page still works */ });
  }, []);

  const handleWeeklyEmail = async (next) => {
    const previous = weeklyEmail;
    setWeeklyEmail(next);
    setEmailSaving(true);
    setEmailError('');
    try {
      await updateSettings({ weeklyEmail: { enabled: next } });
    } catch (err) {
      setWeeklyEmail(previous);
      setEmailError(err?.message || 'That did not save. Try again in a moment.');
    } finally {
      setEmailSaving(false);
    }
  };

  // Reading voice for the mock interview. The list is whatever the browser
  // has installed, so it differs per device and can only be read at runtime.
  const [voices, setVoices] = useState([]);
  const [voiceURI, setVoiceURI] = useState(() => getPreferredVoiceURI() || '');

  useEffect(() => {
    let live = true;
    voicesReady().then(() => { if (live) setVoices(getVoiceOptions()); });
    return () => { live = false; stopSpeaking(); };
  }, []);

  const handleVoiceChange = (uri) => {
    setVoiceURI(uri);
    setPreferredVoice(uri);
    stopSpeaking();
  };

  // Account deletion state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);

  const handleDeleteAccount = async () => {
    setDeleteLoading(true);
    setPasswordError('');

    try {
      await deleteAccount(deletePassword);

      // The account no longer exists, so the stored token is dead. Clear it
      // before navigating or the next protected request 404s on a ghost user.
      signOut();
      navigate('/', { replace: true });
    } catch (err) {
      setShowDeleteModal(false);
      setPasswordError(getApiErrorMessage(err, 'Could not delete your account.'));
      setTimeout(() => setPasswordError(''), 4000);
    } finally {
      setDeleteLoading(false);
    }
  };

  useEffect(() => {
    // Check if user is logged in
    const email = sessionStorage.getItem('email');
    if (!email) {
      navigate('/signin');
      return;
    }
  }, [navigate]);

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({ ...prev, [name]: value }));
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordLoading(true);
    setPasswordError('');
    setPasswordMessage('');

    // Validation
    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      setPasswordError('All fields are required');
      setTimeout(() => setPasswordError(''), 3000);
      setPasswordLoading(false);
      return;
    }

    const newPasswordError = getPasswordError(passwordData.newPassword);
    if (newPasswordError) {
      setPasswordError(newPasswordError);
      setTimeout(() => setPasswordError(''), 3000);
      setPasswordLoading(false);
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordError('New passwords do not match');
      setTimeout(() => setPasswordError(''), 3000);
      setPasswordLoading(false);
      return;
    }

    try {
      const response = await changePassword(passwordData);
      if (response.success) {
        // Update token in sessionStorage
        if (response.token) {
          sessionStorage.setItem('token', response.token);
        }
        setPasswordMessage(response.message || 'Password changed');
        setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
        setTimeout(() => setPasswordMessage(''), 3000);
      }
    } catch (err) {
      setPasswordError(getApiErrorMessage(err, 'Failed to change password'));
      setTimeout(() => setPasswordError(''), 3000);
    } finally {
      setPasswordLoading(false);
    }
  };

  const canDelete = deleteConfirm === 'DELETE' && Boolean(deletePassword);

  return (
    <LearnerShell
      sections={learnerNav}
      eyebrow="Account"
      title="Settings"
      note={sessionName()}
      initials={sessionInitials()}
      footLabel={sessionLoginId()}
    >
      <div className="settings-page">
        <Button variant="quiet" onClick={() => navigate('/profile')}>Back to profile</Button>
        <div className="settings-layout">
          <Card>
            <CardHeader label="Change password" />

            <form onSubmit={handleChangePassword}>
              <div className="settings-body">
                <FieldGroup>
                  <Field label="Current password">
                    <PasswordInput
                      name="currentPassword"
                      value={passwordData.currentPassword}
                      onChange={handlePasswordChange}
                      placeholder="Your current password"
                      autoComplete="current-password"
                    />
                  </Field>

                  <Field label="New password">
                    <PasswordInput
                      name="newPassword"
                      value={passwordData.newPassword}
                      onChange={handlePasswordChange}
                      placeholder="Your new password"
                      autoComplete="new-password"
                    />
                    <PasswordRequirements rules={getPasswordRules(passwordData.newPassword)} />
                  </Field>

                  <Field label="Confirm new password">
                    <PasswordInput
                      name="confirmPassword"
                      value={passwordData.confirmPassword}
                      onChange={handlePasswordChange}
                      placeholder="Repeat the new password"
                      autoComplete="new-password"
                    />
                  </Field>

                  {passwordError && <InlineMessage tone="error">{passwordError}</InlineMessage>}
                  {passwordMessage && <InlineMessage tone="success">{passwordMessage}</InlineMessage>}
                </FieldGroup>
              </div>

              <div className="settings-footer">
                <Button type="submit" loading={passwordLoading} loadingLabel="Updating…">
                  Update password
                </Button>
              </div>
            </form>
          </Card>

          <div className="settings-stack">
            <Card>
              <CardHeader label="Learning preferences" />
              <div className="settings-row settings-email">
                <div>
                  <h3>Weekly plan email</h3>
                  <p>Get your current week and remaining tasks every Monday morning.</p>
                </div>
                <Toggle
                  checked={weeklyEmail}
                  onChange={handleWeeklyEmail}
                  disabled={emailSaving}
                  label="Weekly plan email"
                />
              </div>

              {emailError && (
                <InlineMessage tone="error" style={{ margin: '0 20px 16px' }}>{emailError}</InlineMessage>
              )}
              <div className="settings-body settings-divider">
                <h3>Interview voice</h3>
                <p>Choose which voice reads mock interview questions aloud on this device.</p>

                {voices.length === 0 ? (
                  <p>This browser has no voices available. Questions will appear as text.</p>
                ) : (
                  <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                    <select
                      value={voiceURI}
                      onChange={(e) => handleVoiceChange(e.target.value)}
                      aria-label="Reading voice"
                      style={{
                        flex: '1 1 220px',
                        minWidth: 0,
                        padding: '11px 14px',
                        fontSize: 15,
                        fontFamily: 'var(--font-sans)',
                        color: 'var(--color-ink)',
                        background: '#fff',
                        border: '1px solid var(--color-line-input)',
                        borderRadius: 8,
                      }}
                    >
                      <option value="">Best available ({voices[0].name})</option>
                      {voices.map((v) => (
                        <option key={v.uri} value={v.uri}>{`${v.name} — ${v.lang}`}</option>
                      ))}
                    </select>

                    <Button
                      variant="secondary"
                      style={{ flexShrink: 0, padding: '10px 20px', fontSize: 14 }}
                      onClick={() => speakText(
                        'This is how your mock interview questions will sound.',
                      ).catch(() => {})}
                    >
                      Preview
                    </Button>
                  </div>
                )}
              </div>
            </Card>

            <Card>
              <CardHeader label="Current session" />
              <div className="settings-row">
                <div>
                  <h3>{sessionName() || 'Signed in'}</h3>
                  <p>Sign out on this device.</p>
                </div>
                <Button
                  variant="secondary"
                  style={{ flexShrink: 0, padding: '10px 20px', fontSize: 14 }}
                  onClick={() => setShowSignOutModal(true)}
                >
                  Sign out
                </Button>
              </div>
            </Card>

            <Card className="settings-danger">
              <div className="settings-row">
                <div>
                  <h3>Delete account</h3>
                  <p>Deleting your account permanently removes your roadmaps, quiz results, resumes and portfolios. Deployed sites stay online until you take them down separately.</p>
                </div>
                <Button
                  variant="destructive"
                  style={{ flexShrink: 0, padding: '10px 20px', fontSize: 14 }}
                  onClick={() => { setShowDeleteModal(true); setDeletePassword(''); setDeleteConfirm(''); }}
                >
                  Delete
                </Button>
              </div>
            </Card>
          </div>
        </div>
      </div>

      {showSignOutModal && <SignOutDialog onClose={() => setShowSignOutModal(false)} />}

      {/* Two independent confirmations: the password proves it is really them,
          typing DELETE proves the click was deliberate. */}
      <Modal
        open={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Delete your account?"
        actions={
          <>
            <Button variant="secondary" onClick={() => setShowDeleteModal(false)} disabled={deleteLoading}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteAccount}
              loading={deleteLoading}
              loadingLabel="Deleting…"
              disabled={!canDelete}
            >
              Delete forever
            </Button>
          </>
        }
      >
        <p style={{ margin: '0 0 20px' }}>
          Everything tied to this account is erased immediately. There is no way to recover it.
        </p>

        <FieldGroup>
          <Field label="Confirm your password">
            <PasswordInput
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              placeholder="Your password"
              autoComplete="current-password"
            />
          </Field>

          <Field label="Type DELETE to confirm">
            <Input
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
              placeholder="DELETE"
              style={{ fontFamily: 'var(--font-mono)', letterSpacing: '0.1em' }}
            />
          </Field>
        </FieldGroup>
      </Modal>
    </LearnerShell>
  );
};

export default SettingsPage;

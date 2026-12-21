import './ProfilePage.css';
import React, { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getProfile, updateProfile, deleteProfilePicture, uploadProfilePicture } from '../Services/profileService';
import { getProfilePictureUrl } from '../../utils/cloudinaryHelper';
import {
  LearnerShell, Card, Button, Input, InlineMessage,
  Avatar, Badge, Modal, PhoneInput,
} from '../../design';
import { learnerNav, sessionInitials, sessionName, sessionLoginId } from '../../design/nav';
import { useCareerRoles } from '../../hooks/useCareerRoles';

/** current_skills entries are either plain strings or { skill, level } objects. */
const toSkillList = (value) =>
  (Array.isArray(value) ? value : [])
    .map((item) => (typeof item === 'string' ? item : item?.skill))
    .map((skill) => String(skill || '').trim())
    .filter(Boolean);

const ProfileField = ({ title, detail, children }) => {
  const id = React.useId();
  return (
    <div className="profile-field">
      <label htmlFor={id}>{title}</label>
      {React.cloneElement(children, { id, 'aria-describedby': detail ? id + '-hint' : undefined })}
      {detail && <small id={id + '-hint'}>{detail}</small>}
    </div>
  );
};

// Keep the crop center in source pixels so zoom preserves the focal point.
const cropFor = (image, zoom, center) => {
  const { naturalWidth: w, naturalHeight: h } = image;
  const size = Math.min(w, h) / zoom;
  const start = (point, length) => Math.max(0, Math.min(length - size, point - size / 2));
  return { x: start(center.x, w), y: start(center.y, h), size };
};

const SELECT_STYLE = {
  width: '100%',
  padding: '11px 14px',
  fontSize: 15,
  fontFamily: 'var(--font-sans)',
  color: 'var(--color-ink)',
  background: '#fff',
  border: '1px solid var(--color-line-input)',
  borderRadius: 8,
};

const ProfilePage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [uploadingPicture, setUploadingPicture] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [imageLoadError, setImageLoadError] = useState(false);

  // Image Editor Modal State
  const [confirmRemoval, setConfirmRemoval] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [opening, setOpening] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [image, setImage] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [center, setCenter] = useState({ x: 0, y: 0 });
  const drag = useRef(null);
  const canvasRef = useRef(null);

  // Profile Data
  const { roles: careerRoles } = useCareerRoles();

  const [profileData, setProfileData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    skills: '',
    role: 'student',
    target_role: '',
    experience_level: '',
    hours_per_week: '',
    learning_style: 'mixed',
    profilePicture: ''
  });

  useEffect(() => {
    // Check if user is logged in
    const token = sessionStorage.getItem('token');
    if (!token) {
      navigate('/signin');
      return;
    }

    // Load data from backend
    loadProfileDataFromBackend();
  }, [navigate]);

  const loadProfileDataFromBackend = async () => {
    try {
      setLoading(true);
      const response = await getProfile();

      if (response.success) {
        const profile = response.data;

        // Get userId from sessionStorage to construct Cloudinary URL
        const userId = sessionStorage.getItem('userId');
        const profilePictureUrl = sessionStorage.getItem('profilePicture') ??
                                  (userId ? getProfilePictureUrl(userId) : '');

        // Update state
        setProfileData({
          firstName: profile.firstName || '',
          lastName: profile.lastName || '',
          email: profile.email || '',
          phone: profile.phone || '',
          // These two held the same idea in different shapes and had already
          // drifted, so the field falls back to whichever actually has data.
          // Without this, saving a profile whose display string was empty
          // would wipe the skills the roadmap reads.
          skills: profile.skills || toSkillList(profile.current_skills).join(', '),
          role: profile.role || 'student',
          target_role: profile.target_role || '',
          experience_level: profile.experience_level || '',
          hours_per_week: profile.hours_per_week ? String(profile.hours_per_week) : '',
          learning_style: profile.learning_style || 'mixed',
          profilePicture: profilePictureUrl
        });

        // Also update sessionStorage for quick access
        sessionStorage.setItem('firstName', profile.firstName || '');
        sessionStorage.setItem('lastName', profile.lastName || '');
        sessionStorage.setItem('email', profile.email || '');
        sessionStorage.setItem('phone', profile.phone || '');
        sessionStorage.setItem('skills', profile.skills || '');
        sessionStorage.setItem('role', profile.role || 'student');
        sessionStorage.setItem('targetRole', profile.target_role || '');
        sessionStorage.setItem('profileComplete', profile.profile_complete ? '1' : '0');
        sessionStorage.setItem('profilePicture', profilePictureUrl);
        sessionStorage.setItem('loginId', profile.loginId || '');

        // Notify other components that sessionStorage has been updated
        window.dispatchEvent(new Event('sessionStorageUpdated'));
      }
    } catch (error) {
      console.error('Failed to load profile:', error);
      // Fallback to sessionStorage if API fails
      const firstName = sessionStorage.getItem('firstName') || '';
      const lastName = sessionStorage.getItem('lastName') || '';
      const email = sessionStorage.getItem('email') || '';
      const phone = sessionStorage.getItem('phone') || '';
      const skills = sessionStorage.getItem('skills') || '';
      const role = sessionStorage.getItem('role') || 'student';
      const target_role = sessionStorage.getItem('targetRole') || '';
      const userId = sessionStorage.getItem('userId');
      const profilePicture = sessionStorage.getItem('profilePicture') ??
                            (userId ? getProfilePictureUrl(userId) : '');

      setProfileData({ firstName, lastName, email, phone, skills, role, target_role, profilePicture });

      setError('Could not load profile from server');
      setTimeout(() => setError(''), 3000);
    } finally {
      setLoading(false);
    }
  };

  const handleProfileChange = (e) => {
    const { name, value } = e.target;

    // For phone field, only allow numbers
    if (name === 'phone') {
      const numericValue = value.replace(/[^0-9]/g, '');
      setProfileData(prev => ({
        ...prev,
        [name]: numericValue
      }));
    } else {
      setProfileData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Check file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setError('Image size should be less than 5MB');
        setTimeout(() => setError(''), 3000);
        return;
      }

      // Check file type
      if (!file.type.startsWith('image/')) {
        setError('Please upload a valid image file');
        setTimeout(() => setError(''), 3000);
        return;
      }

      openPhoto(URL.createObjectURL(file), true);
      e.target.value = '';
    }
  };

  const openPhoto = async (url, local = false) => {
    setOpening(true);
    setPhotoError('');
    setError('');
    setMessage('');
    const photo = new Image();
    if (!local) photo.crossOrigin = 'anonymous';
    try {
      photo.src = url;
      await photo.decode();
      resetCrop(photo);
      setImage(photo);
    } catch {
      setError(local ? 'Could not open this photo. Try a JPEG or PNG.' : 'Could not load your saved photo. Please try again.');
    } finally {
      if (local) URL.revokeObjectURL(url);
      setOpening(false);
    }
  };

  const applyPhoto = (url) => {
    setProfileData(prev => ({ ...prev, profilePicture: url }));
    setImageLoadError(false);
    // An empty value marks a confirmed removal. Missing values use the legacy URL.
    sessionStorage.setItem('profilePicture', url);
    window.dispatchEvent(new Event('sessionStorageUpdated'));
  };

  const removePhoto = async () => {
    setRemoving(true);
    setPhotoError('');
    try {
      const response = await deleteProfilePicture();
      if (!response.success) throw new Error(response.message);
      applyPhoto('');
      setConfirmRemoval(false);
      setMessage('Profile photo removed');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setPhotoError(err.message || 'Could not remove your photo. Try again.');
    } finally {
      setRemoving(false);
    }
  };

  const handleSaveEditedImage = async () => {
    // The circular guide is CSS only. Upload the same square pixels shown underneath.
    const croppedImage = canvasRef.current.toDataURL('image/png');

    // Upload to Cloudinary
    setUploadingPicture(true);
    setPhotoError('');

    try {
      const response = await uploadProfilePicture(croppedImage);

      if (response.success) {
        applyPhoto(response.data.profilePicture);
        setMessage('Profile picture updated');
        setTimeout(() => setMessage(''), 3000);

        setImage(null);
      } else {
        setPhotoError(response.message || 'Could not save this photo. Try again.');
      }
    } catch (err) {
      console.error('Upload error:', err);
      setPhotoError(err.message || 'Failed to upload profile picture');

    } finally {
      setUploadingPicture(false);
    }
  };

  const handleCancelImageEdit = () => {
    if (uploadingPicture) return;
    setImage(null);
    setError('');
    drag.current = null;
  };

  const resetCrop = (photo) => {
    setZoom(1);
    setCenter({ x: photo.naturalWidth / 2, y: photo.naturalHeight / 2 });
    drag.current = null;
  };

  const updateCrop = (scale, point) => {
    if (uploadingPicture) return;
    const next = Math.max(1, Math.min(5, scale));
    const { x, y, size } = cropFor(image, next, point);
    setCenter({ x: x + size / 2, y: y + size / 2 });
    setZoom(next);
  };

  useLayoutEffect(() => {
    if (!image) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const { x, y, size } = cropFor(image, zoom, center);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, x, y, size, size, 0, 0, canvas.width, canvas.height);
  }, [image, zoom, center]);

  const movePhoto = (dx, dy, origin = center) => {
    const ratio = cropFor(image, zoom, center).size / canvasRef.current.getBoundingClientRect().width;
    updateCrop(zoom, { x: origin.x - dx * ratio, y: origin.y - dy * ratio });
  };

  const handleImageClick = () => {
    document.getElementById('profile-picture-input').click();
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');

    try {
      // `role` is deliberately not sent: it is the account's permission level,
      // not something the profile owns, and the API rejects changes to it.
      //
      // `skills` and `current_skills` are the same list in two shapes — a
      // display string and the array the roadmap reads — so both are written
      // from the one field rather than letting them drift apart.
      const payload = {
        firstName: profileData.firstName,
        lastName: profileData.lastName,
        phone: profileData.phone,
        skills: profileData.skills,
        current_skills: profileData.skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        target_role: profileData.target_role,
        learning_style: profileData.learning_style,
      };

      // Only sent when set: the API rejects an empty experience level or a
      // zero hours-per-week, and a profile part-way through setup should
      // still be savable.
      if (profileData.experience_level) payload.experience_level = profileData.experience_level;
      if (Number(profileData.hours_per_week) > 0) payload.hours_per_week = Number(profileData.hours_per_week);

      const response = await updateProfile(payload);

      if (response.success) {
        setMessage('Profile updated');

        // Update sessionStorage with the returned data
        const updatedProfile = response.data;
        sessionStorage.setItem('firstName', updatedProfile.firstName || profileData.firstName);
        sessionStorage.setItem('lastName', updatedProfile.lastName || profileData.lastName);
        // `??`, not `||`: phone and skills can legitimately be cleared, and
        // `||` treated an empty string as "nothing came back" and restored the
        // old value. Deleting your number left it in the session, which the
        // contact form now reads to prefill itself — you would have to delete
        // it a second time, somewhere else.
        sessionStorage.setItem('phone', updatedProfile.phone ?? profileData.phone);
        sessionStorage.setItem('skills', updatedProfile.skills ?? profileData.skills);
        sessionStorage.setItem('targetRole', updatedProfile.target_role ?? profileData.target_role);
        sessionStorage.setItem('profileComplete', updatedProfile.profile_complete ? '1' : '0');
        // The career colour and the menus read the session, so tell them it changed.
        window.dispatchEvent(new Event('sessionStorageUpdated'));

        setTimeout(() => setMessage(''), 3000);
      }
    } catch (err) {
      console.error('Save profile error:', err);
      const errorMessage = err.message || err.response?.data?.message || 'Failed to update profile';
      setError(errorMessage);
      setTimeout(() => setError(''), 3000);
    } finally {
      setLoading(false);
    }
  };

  const fullName = `${profileData.firstName} ${profileData.lastName}`.trim() || 'Your name';
  const initials = `${profileData.firstName.charAt(0)}${profileData.lastName.charAt(0)}`.trim()
    || sessionInitials();
  const loginId = sessionStorage.getItem('loginId') || '—';
  const skillCount = profileData.skills
    ? profileData.skills.split(',').map((s) => s.trim()).filter(Boolean).length
    : 0;

  const hasPhoto = Boolean(profileData.profilePicture && !imageLoadError);
  const stats = [
    { label: 'Login ID', value: loginId, mono: true },
    { label: 'Target role', value: profileData.target_role || 'Not set' },
    { label: 'Skills listed', value: skillCount },
  ];

  return (
    <LearnerShell
      sections={learnerNav}
      eyebrow="Account"
      title="Profile"
      note={sessionName()}
      initials={sessionInitials()}
      footLabel={sessionLoginId()}
    >
      <div className="profile-page">
        {message && <InlineMessage tone="success" style={{ marginBottom: 22 }}>{message}</InlineMessage>}
        {error && <InlineMessage tone="error" style={{ marginBottom: 22 }}>{error}</InlineMessage>}

        <div className="profile-layout">
          <Card className="profile-summary">
            <div className="profile-identity">
              <input
                type="file"
                id="profile-picture-input"
                accept="image/*"
                onChange={handleImageUpload}
                style={{ display: 'none' }}
              />

              {hasPhoto ? (
                <img
                  src={profileData.profilePicture}
                  alt=""
                  onError={() => setImageLoadError(true)}
                  onLoad={() => setImageLoadError(false)}
                  style={{ width: 60, height: 60, objectFit: 'cover', flexShrink: 0, border: '1px solid var(--color-line)' }}
                />
              ) : (
                <Avatar initials={initials} size={60} fontSize={20} />
              )}

              <div>
                <h2>{fullName}</h2>
                <p>{profileData.email}</p>
                <Badge tone="green">Active</Badge>
              </div>
              <div className="profile-photo-actions">
                <Button variant="secondary" disabled={opening} onClick={handleImageClick}>
                  {hasPhoto ? 'Change photo' : 'Add photo'}
                </Button>
                {hasPhoto && (
                  <div>
                    <button type="button" disabled={opening} onClick={() => openPhoto(profileData.profilePicture)}>
                      {opening ? 'Opening…' : 'Edit photo'}
                    </button>
                    <button type="button" disabled={opening} onClick={() => {
                      setPhotoError('');
                      setConfirmRemoval(true);
                    }}>Remove photo</button>
                  </div>
                )}
              </div>
            </div>
            <dl>
              {stats.map(({ label, value, mono }) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd style={mono ? { fontFamily: 'var(--font-mono)' } : undefined}>{value}</dd>
                </div>
              ))}
            </dl>
            <Button variant="quiet" onClick={() => navigate('/settings')}>Account and security</Button>
          </Card>

          <form onSubmit={handleSaveProfile}>
            <Card className="profile-group">
              <h2>Personal details</h2>
              <ProfileField title="First name" detail="Shown on your resume and portfolio.">
                <Input
                  name="firstName"
                  value={profileData.firstName}
                  onChange={handleProfileChange}
                  placeholder="First name"
                  style={{ padding: '11px 14px' }}
                />
              </ProfileField>

              <ProfileField title="Last name">
                <Input
                  name="lastName"
                  value={profileData.lastName}
                  onChange={handleProfileChange}
                  placeholder="Last name"
                  style={{ padding: '11px 14px' }}
                />
              </ProfileField>

              <ProfileField title="Email" detail="Used to sign in. It cannot be changed here.">
                <Input value={profileData.email} disabled style={{ padding: '11px 14px', color: 'var(--color-text-4)' }} />
              </ProfileField>

              <ProfileField title="Mobile number" detail="Digits only, up to ten.">
                <PhoneInput
                  name="phone"
                  value={profileData.phone}
                  onChange={handleProfileChange}
                  inputStyle={{ padding: '11px 14px' }}
                />
              </ProfileField>

            </Card>

            <Card className="profile-group">
              <h2>Learning preferences</h2>
              <ProfileField title="Target role" detail="Shapes your roadmap and assessments.">
                <select
                  name="target_role"
                  value={profileData.target_role}
                  onChange={handleProfileChange}
                  style={SELECT_STYLE}
                >
                  <option value="">Not chosen yet</option>
                  {/* Keeps the saved value selectable while the list loads,
                      so the field never looks empty on a slow connection. */}
                  {(careerRoles.length ? careerRoles : [profileData.target_role].filter(Boolean))
                    .map((role) => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                </select>
              </ProfileField>

              <ProfileField title="Experience level" detail="Sets the starting point of your plan.">
                <select
                  name="experience_level"
                  value={profileData.experience_level}
                  onChange={handleProfileChange}
                  style={SELECT_STYLE}
                >
                  <option value="">Not set</option>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </ProfileField>

              <ProfileField title="Hours per week" detail="Sets your weekly workload.">
                <Input
                  type="number"
                  name="hours_per_week"
                  min="1"
                  value={profileData.hours_per_week}
                  onChange={handleProfileChange}
                  placeholder="10"
                  style={{ padding: '11px 14px' }}
                />
              </ProfileField>

              <ProfileField title="Learning style" detail="Preferred format for weekly tasks.">
                <select
                  name="learning_style"
                  value={profileData.learning_style}
                  onChange={handleProfileChange}
                  style={SELECT_STYLE}
                >
                  <option value="mixed">Mixed</option>
                  <option value="video">Video</option>
                  <option value="reading">Reading</option>
                  <option value="project">Projects</option>
                </select>
              </ProfileField>

              {/* One skills field, not two. This used to write only the
                  display string while the roadmap read a separate array, so
                  editing it here had no effect on the plan. Both are now
                  written from this one input. */}
              <ProfileField title="Skills you have" detail="Separate skills with commas.">
                <Input
                  name="skills"
                  value={profileData.skills}
                  onChange={handleProfileChange}
                  placeholder="JavaScript, React, Node.js"
                  style={{ padding: '11px 14px' }}
                />
              </ProfileField>
            </Card>
            <Button type="submit" loading={loading} loadingLabel="Saving…">Save changes</Button>
          </form>
        </div>
      </div>

      <Modal
        open={confirmRemoval}
        title="Remove profile photo?"
        onClose={() => { if (!removing) setConfirmRemoval(false); }}
        actions={
          <>
            <Button variant="secondary" disabled={removing} onClick={() => setConfirmRemoval(false)}>Cancel</Button>
            <Button variant="destructive" loading={removing} loadingLabel="Removing…" onClick={removePhoto}>Remove</Button>
          </>
        }
      >
        <div className="photo-removal">
          Your initials will replace this photo. To restore it, you’ll need to upload it again.
          {photoError && <InlineMessage tone="error">{photoError}</InlineMessage>}
        </div>
      </Modal>

      <Modal
        open={Boolean(image)}
        onClose={handleCancelImageEdit}
        title="Adjust your photo"
        actions={
          <>
            <Button variant="secondary" onClick={handleCancelImageEdit} disabled={uploadingPicture}>Cancel</Button>
            <Button onClick={handleSaveEditedImage} loading={uploadingPicture} loadingLabel="Uploading…">Save photo</Button>
          </>
        }
      >
        <div className="photo-editor">
          <div className="photo-frame">
            <canvas
              width="300" height="300" ref={canvasRef} tabIndex={0}
              aria-label="Move photo with arrow keys"
              onPointerDown={(event) => {
                if (!event.isPrimary || event.button !== 0 || uploadingPicture) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, center };
              }}
              onPointerMove={(event) => {
                const start = drag.current;
                if (start?.id === event.pointerId) {
                  movePhoto(event.clientX - start.x, event.clientY - start.y, start.center);
                }
              }}
              onLostPointerCapture={() => { drag.current = null; }}
              onKeyDown={(event) => {
                const delta = { ArrowUp: [0, -4], ArrowDown: [0, 4], ArrowLeft: [-4, 0], ArrowRight: [4, 0] }[event.key];
                if (delta) {
                  event.preventDefault();
                  movePhoto(...delta);
                }
              }}
            />
          </div>
          <p>Drag or use arrow keys to position your photo.</p>
          <div className="photo-tools">
            <label htmlFor="photo-zoom">Zoom · {Math.round(zoom * 100)}%</label>
            <button type="button" disabled={uploadingPicture} onClick={() => resetCrop(image)}>Reset</button>
          </div>
          <div className="photo-slider">
            <button type="button" aria-label="Zoom out" disabled={uploadingPicture || zoom <= 1} onClick={() => updateCrop(zoom - 0.1, center)}>−</button>
            <input id="photo-zoom" type="range" min="100" max="500" disabled={uploadingPicture}
              value={Math.round(zoom * 100)} aria-valuetext={Math.round(zoom * 100) + '%'}
              onChange={(event) => updateCrop(Number(event.target.value) / 100, center)} />
            <button type="button" aria-label="Zoom in" disabled={uploadingPicture || zoom >= 5} onClick={() => updateCrop(zoom + 0.1, center)}>+</button>
          </div>
          {photoError && <InlineMessage tone="error">{photoError}</InlineMessage>}
        </div>
      </Modal>
    </LearnerShell>
  );
};

export default ProfilePage;

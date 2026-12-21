import React from 'react';
import { Avatar } from './primitives';

const subscribeToPhoto = (refresh) => {
  window.addEventListener('sessionStorageUpdated', refresh);
  return () => window.removeEventListener('sessionStorageUpdated', refresh);
};

const readPhoto = () => sessionStorage.getItem('profilePicture');

const AvatarImage = ({ photo, initials, fontSize, size }) => {
  const [failed, setFailed] = React.useState(false);
  if (!photo || failed) return <Avatar initials={initials} size={size} fontSize={fontSize} />;

  return (
    <img
      src={photo} alt="" width={size} height={size}
      style={{ display: 'block', borderRadius: '50%', objectFit: 'cover' }}
      onError={() => setFailed(true)}
    />
  );
};

export default function ProfileAvatar({ initials, fontSize = 13, size = 32 }) {
  const photo = React.useSyncExternalStore(subscribeToPhoto, readPhoto);
  return <AvatarImage key={photo} size={size} photo={photo} initials={initials} fontSize={fontSize} />;
}

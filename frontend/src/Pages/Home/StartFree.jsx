import { Link } from 'react-router-dom';
import { useAuth } from '../Context/useAuth';

export default function StartFree() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? null : <Link className="cta round" to="/signup">Start free</Link>;
}

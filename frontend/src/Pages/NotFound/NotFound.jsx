import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../Context/useAuth';
import '../Home/landing.css';
import './notfound.css';

const STEPS = 11;
const MISSING = 6;

const COPY = {
  page: { title: 'This step isn’t on the plan', text: 'The address may be mistyped, or the page has moved.' },
  portfolio: { title: 'This portfolio isn’t here', text: 'The address may be mistyped, or its owner took it down.' },
};

/** Shown for any address that leads nowhere, with a way back to somewhere. */
const NotFound = ({ kind = 'page' }) => {
  const { pathname } = useLocation();
  const { isAuthenticated } = useAuth();
  const { title, text } = COPY[kind];

  return (
    <main className="lp lost" data-line="devops">
      {/* The server answers every address with this app, so search engines
          have to be told here that there is no page to list. */}
      <meta name="robots" content="noindex" />
      <div className="lp-in lost__text">
        <h1>{title}</h1>
        <p className="lead">{text}</p>
        <p className="lost__path">Error 404 at <span>{pathname}</span></p>
        <div className="lost__go">
          {isAuthenticated
            ? <Link className="cta round" to="/assessment">Go to Today</Link>
            : <Link className="cta round" to="/">Go to the home page</Link>}
          <Link className="text-link" to="/work">How it works</Link>
          <Link className="text-link" to="/services">Six jobs</Link>
          <Link className="text-link" to="/faq">Questions</Link>
        </div>
      </div>
      <div className="lost__stairs" aria-hidden="true">
        {Array.from({ length: STEPS }, (_, i) => (
          <i key={i} data-missing={i === MISSING || undefined} style={{ '--i': i, '--n': STEPS }}><b /></i>
        ))}
      </div>
    </main>
  );
};

export default NotFound;

const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1|\[::1\]|10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[0-1])(?:\.\d{1,3}){2}):\d+$/;

// Every signed-in call carries an Authorization header, so the browser asks
// permission first with a separate request. Unless it is told to remember the
// answer it asks almost every time, which doubled the wait on the live site.
// Browsers cap this themselves (Chrome at two hours, Firefox at a day).
const PREFLIGHT_CACHE_SECONDS = 24 * 60 * 60;

const withoutTrailingSlash = (url) => url.replace(/\/+$/, '');

/** Which websites may call this API, and what the browser may remember about it. */
export const createCorsOptions = ({ frontendUrl, isDevelopment }) => {
  const frontendOrigin = withoutTrailingSlash(frontendUrl || 'http://localhost:5173');

  const isAllowedOrigin = (origin) =>
    !origin ||
    withoutTrailingSlash(origin) === frontendOrigin ||
    (isDevelopment && LOCAL_ORIGIN.test(origin));

  return {
    origin: (origin, callback) => {
      if (isAllowedOrigin(origin)) {
        return callback(null, true);
      }

      // Marked so the error handler can answer 403 rather than 500. A
      // request from an origin this API does not serve is a policy decision,
      // not a fault on this side — reporting it as a server error puts it in
      // the logs beside genuine crashes and tells the caller the wrong thing
      // about who has the problem.
      const blocked = new Error(`CORS blocked origin: ${origin}`);
      blocked.statusCode = 403;
      blocked.isOperational = true;
      return callback(blocked);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: PREFLIGHT_CACHE_SECONDS,
  };
};

export default createCorsOptions;

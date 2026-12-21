import { isIP } from 'node:net';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';

const rateLimitResponse = (message) => ({ success: false, message });

/**
 * Who to count a request against.
 *
 * On Render a request passes through more than one proxy, so req.ip is one of
 * theirs and strangers end up sharing a counter. Cloudflare, in front of every
 * Render service, puts the visitor's own address in CF-Connecting-IP and
 * refuses requests that arrive with that header already set. Anywhere else
 * nothing stops a client sending it, so it is ignored.
 */
const visitorKey = (onRender) => (req) => {
  const forwarded = onRender ? req.get('cf-connecting-ip') : undefined;
  return ipKeyGenerator(isIP(forwarded ?? '') ? forwarded : req.ip);
};

/** Fresh limiters on every call, so each app (and each test) counts from zero. */
export const applyRateLimits = (app, { onRender = process.env.RENDER === 'true' } = {}) => {
  const limiter = (options) =>
    rateLimit({
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      keyGenerator: visitorKey(onRender),
      ...options,
    });

  // Broad ceiling for the whole API. Generous enough that normal use never sees it.
  const apiLimiter = limiter({
    windowMs: 15 * 60 * 1000,
    max: 300,
    message: rateLimitResponse('Too many requests. Please try again in a few minutes.'),
  });

  // Brute-force guard. skipSuccessfulRequests means only failed logins count, so a
  // legitimate user is never locked out by their own successful sign-ins.
  const loginLimiter = limiter({
    windowMs: 15 * 60 * 1000,
    max: 10,
    skipSuccessfulRequests: true,
    message: rateLimitResponse('Too many failed login attempts. Please try again in 15 minutes.'),
  });

  // Endpoints that send email or create accounts — abuse here costs real money and
  // inbox reputation, so successful requests count too. Each gets its own limiter:
  // one shared between them let a signup and a few resends block a password reset.
  const sensitiveLimiter = () =>
    limiter({
      windowMs: 60 * 60 * 1000,
      max: 5,
      message: rateLimitResponse('Too many requests for this action. Please try again in an hour.'),
    });

  app.use('/api', apiLimiter);
  app.use('/api/auth/login', loginLimiter);
  app.use('/api/auth/signup', sensitiveLimiter());
  app.use('/api/auth/forgot-password', sensitiveLimiter());
  app.use('/api/auth/resend-otp', sensitiveLimiter());
  app.use('/api/contact/send', sensitiveLimiter());
  // Guarded by a secret already; this only blunts someone hammering the URL.
  app.use('/api/internal', sensitiveLimiter());

  // Guessing a 6-digit code is only hard if guesses are limited. 10 attempts per
  // 15 minutes leaves a brute-forcer needing years; a real user needs two or three.
  const otpLimiter = limiter({
    windowMs: 15 * 60 * 1000,
    max: 10,
    skipSuccessfulRequests: true,
    message: rateLimitResponse('Too many verification attempts. Please try again in 15 minutes.'),
  });
  app.use('/api/auth/verify-otp', otpLimiter);
};

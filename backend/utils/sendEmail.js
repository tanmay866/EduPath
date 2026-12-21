import { deliver, isApiTransportConfigured } from '../services/emailProvider.js';
import {
  welcomeEmail,
  verificationEmail,
  passwordResetEmail,
  passwordChangedEmail,
  accountDeletedEmail,
  weeklyPlanEmail,
} from './emailTemplates.js';

/**
 * Send email utility function
 * 
 * @param {Object} options - Email options
 * @param {string} options.email - Recipient email
 * @param {string} options.subject - Email subject
 * @param {string} options.html - Email HTML content
 * @returns {Promise<boolean>} Success status
 */
const sendEmail = async (options) => {
  try {
    await deliver({
      to: options.email,
      subject: options.subject,
      html: options.html,
    });

    console.log(`✅ Email sent to ${options.email} via ${isApiTransportConfigured() ? 'Brevo' : 'SMTP'}`);
    return true;
  } catch (error) {
    console.error(`❌ Email sending failed: ${error.message}`);
    throw new Error(`Failed to send email: ${error.message}`);
  }
};

/**
 * One function per email. What each says is in emailTemplates.js; all of them
 * resolve to true, or throw when delivery fails.
 */
const sendTo = (user, message) => sendEmail({ email: user.email, ...message });

/** Sent once the account is verified. */
export const sendWelcomeEmail = async (user) => sendTo(user, welcomeEmail(user));

/** The 6-digit code. Only its hash is stored. */
export const sendVerificationEmail = async (user, otp, expiryMinutes = 10) =>
  sendTo(user, verificationEmail(otp, expiryMinutes));

export const sendPasswordResetEmail = async (user, resetToken) =>
  sendTo(user, passwordResetEmail(resetToken));

export const sendPasswordChangeEmail = async (user) => sendTo(user, passwordChangedEmail(user));

/**
 * Partly a courtesy, mostly a safeguard: if someone else deleted the account,
 * this is the only notice the owner will ever get.
 */
export const sendAccountDeletedEmail = async (user, removed = {}) =>
  sendTo(user, accountDeletedEmail(user, removed));

/** The Monday email, only for someone who asked for it and has an unfinished plan. */
export const sendWeeklyPlanEmail = async (user, week, meta = {}) =>
  sendTo(user, weeklyPlanEmail(user, week, meta));

export default sendEmail;

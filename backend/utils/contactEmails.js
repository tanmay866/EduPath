import { layout, heading, paragraph, button, detailRows, notice, escapeHtml } from './emailLayout.js';
import { pixelArt } from './emailArt.js';

/** Escaped first, so the only markup left is the line breaks added here. */
const multiline = (text) => escapeHtml(text).replace(/\n/g, '<br />');

const singleLine = (text) => String(text).replace(/[\r\n]+/g, ' ').trim();

/**
 * The two emails a contact form submission sends.
 *
 * Anyone can post this form, with any address in it. The confirmation used to
 * repeat the sender's name and message, unescaped, which made it a way to mail
 * a stranger whatever you liked from our domain. It now says nothing the
 * sender wrote; escaping alone would still have delivered the wording.
 */
export const contactEmails = ({ name, email, phone, message }) => ({
  toTeam: {
    subject: `Contact form: ${singleLine(name)}`,
    html: layout({
      preheader: `${escapeHtml(name)} sent a message through the EduPath contact form.`,
      eyebrow: 'Contact form',
      art: pixelArt('envelope'),
      content: [
        heading('New contact form submission'),
        detailRows([
          { label: 'Name', value: escapeHtml(name) },
          { label: 'Email', value: escapeHtml(email) },
          { label: 'Phone', value: escapeHtml(phone || 'Not provided') },
          { label: 'Received', value: new Date().toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short' }) },
        ]),
        paragraph(multiline(message)),
        button(`Reply to ${escapeHtml(name)}`, `mailto:${escapeHtml(email)}`),
      ].join('\n'),
    }),
  },
  toSender: {
    subject: 'We received your message',
    html: layout({
      preheader: 'We received your message and will reply soon.',
      eyebrow: 'Contact',
      art: pixelArt('envelope'),
      content: [
        heading('Thanks for getting in touch'),
        paragraph('We received a message from this address through the EduPath contact form, and someone will reply within a couple of working days.'),
        notice('If you did not write to us, you can ignore this email. If your question becomes urgent, simply reply to it.'),
      ].join('\n'),
    }),
  },
});

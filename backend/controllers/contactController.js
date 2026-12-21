import sendEmail from '../utils/sendEmail.js';
import { contactEmails } from '../utils/contactEmails.js';

const MAX_LENGTH = { name: 100, email: 254, phone: 30, message: 5000 };

/**
 * Handle contact form submission
 * @route POST /api/contact/send
 * @access Public
 */
export const sendContactMessage = async (req, res) => {
  try {
    const { name, email, phone, message } = req.body;

    // Validation
    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, and message'
      });
    }

    const fields = { name, email, message, ...(phone ? { phone } : {}) };
    if (Object.values(fields).some((value) => typeof value !== 'string')) {
      return res.status(400).json({ success: false, message: 'Every field must be text' });
    }

    const tooLong = Object.keys(fields).find((key) => fields[key].length > MAX_LENGTH[key]);
    if (tooLong) {
      return res.status(400).json({
        success: false,
        message: `Please keep your ${tooLong} under ${MAX_LENGTH[tooLong]} characters`
      });
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address'
      });
    }

    const { toTeam, toSender } = contactEmails(fields);

    await sendEmail({ email: process.env.EMAIL_USER, ...toTeam });
    await sendEmail({ email, ...toSender });

    // Success response
    res.status(200).json({
      success: true,
      message: 'Message sent successfully! We will get back to you soon.'
    });

  } catch (error) {
    console.error('Contact form error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send message. Please try again later.'
    });
  }
};

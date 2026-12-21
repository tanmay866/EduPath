import { createElement } from 'react';
import { toast as toastify } from 'react-toastify';
import { MessageBody } from './message';

/** The way every screen shows a pop-up message: `toast.error('What happened. What to do.')`. */
const show = (kind) => (text) => toastify[kind](createElement(MessageBody, { text }));

export const toast = {
  success: show('success'),
  error: show('error'),
  info: show('info'),
  warning: show('warning'),
};

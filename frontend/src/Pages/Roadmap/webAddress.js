/** Resource addresses are written by the AI service, so only web ones become links. */
export const isWebAddress = (url) => /^https?:\/\//i.test(url || '');

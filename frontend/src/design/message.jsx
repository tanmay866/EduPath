import React from 'react';
import { ToastContainer, cssTransition } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { splitMessage } from './splitMessage';

/**
 * Pop-up messages. Screens pass one plain sentence or two; the first becomes
 * the title and the rest a quieter line of help beneath it.
 */

const SHOWN_FOR_MS = 5000;
export const MessageBody = ({ text }) => {
  const [title, help] = splitMessage(text);
  return (
    <div className="message">
      <b>{title}</b>
      {help && <p>{help}</p>}
    </div>
  );
};

const MARKS = {
  success: 'M7.5 12.4l3.1 3.1 6-6.6',
  error: 'M12 7.2v5.6M12 16.4v.1',
  warning: 'M12 7.2v5.6M12 16.4v.1',
  info: 'M12 16.8v-5.6M12 7.6v-.1',
};

const Mark = ({ type }) => (
  <svg className="message__mark" data-kind={type} viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="12" />
    <path d={MARKS[type] || MARKS.info} pathLength="1" />
  </svg>
);

const Close = ({ closeToast }) => (
  <button type="button" className="message__close" aria-label="Close message" onClick={closeToast}>
    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
  </button>
);

const Rise = cssTransition({ enter: 'message-in', exit: 'message-out', collapseDuration: 200 });

export const Messages = () => (
  <ToastContainer
    position="bottom-right"
    autoClose={SHOWN_FOR_MS}
    hideProgressBar
    newestOnTop
    closeOnClick={false}
    pauseOnFocusLoss
    pauseOnHover
    draggable
    theme="light"
    icon={Mark}
    closeButton={Close}
    transition={Rise}
  />
);

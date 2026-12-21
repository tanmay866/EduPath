/**
 * The one layout every EduPath email is built from, matching the frontend:
 * black, white and grey, Geist, thin borders, rounded corners, one accent per
 * career, and symbols drawn from small squares (docs/superpowers/specs/
 * 2026-12-21-route-ui). Colours are the tokens in frontend/src/index.css.
 *
 * Inline styles on presentation tables, because that is what survives across
 * clients: Outlook renders through Word and drops <style> blocks. Clients that
 * square off the corners or fall back from Geist still get a complete design.
 *
 * The app is light only, so coloured elements carry a class that pins the
 * colour back under data-ogsc/data-ogsb and prefers-color-scheme. Known limit:
 * the Gmail Android/iOS app can repaint `bgcolor` cells despite these pins (the
 * old table-cell logo vanished that way), so check the square drawings and week
 * strip there in dark mode. Nothing they show is missing from the text.
 */

export const COLOR = {
  paper: '#fafafa',
  surface: '#ffffff',
  active: '#f2f2f2',
  ink: '#171717',
  text2: '#4d4d4d',
  text3: '#666666',
  line: '#e6e6e6',
  lineBtn: '#c9c9c9',
  barEmpty: '#e4e4e4',
  green: '#14683a',
  clay: '#b0212a',
  mern: '#0b7a53',
  ai: '#b01e6d',
  data: '#0062cc',
  devops: '#c24a00',
  mobile: '#08777a',
  security: '#c1122f',
};

export const FONT_SANS =
  "'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
export const FONT_MONO = "'Geist Mono', 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace";

/** Attributes for a filled cell: the colour three ways, so no client loses it. */
export const fill = (name, extra = '') =>
  `bgcolor="${COLOR[name]}" class="ep-bg-${name}" style="background-color:${COLOR[name]};${extra}"`;

const pins = (prefix) =>
  Object.entries(COLOR)
    .map(
      ([name, hex]) =>
        `${prefix}.ep-bg-${name} { background-color: ${hex} !important; }\n    ${prefix}.ep-text-${name} { color: ${hex} !important; }`
    )
    .join('\n    ');

const HEAD_STYLE = `
  <link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500&display=swap" rel="stylesheet" />
  <style>
    ${pins('[data-ogsc] ')}
    ${pins('[data-ogsb] ')}
    @media (prefers-color-scheme: dark) {
    ${pins('')}
    }
    @media (max-width: 480px) {
      .ep-pad { padding-left: 22px !important; padding-right: 22px !important; }
      .ep-code { font-size: 32px !important; letter-spacing: 6px !important; }
    }
  </style>
  <!--[if mso]><style>td, p, h1, a, span { font-family: Arial, sans-serif !important; }</style><![endif]-->`;

/** Inline text style shared by every block of copy. */
const type = (size, color, extra = '') =>
  `font-family:${FONT_SANS};font-size:${size}px;line-height:1.6;color:${COLOR[color]};${extra}`;

/**
 * Escapes text that came from anywhere but this code: names, addresses, skill
 * and task text.
 */
export const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** Hidden line that inbox lists show beside the subject. */
const preheaderMarkup = (text) => `
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:${COLOR.paper};opacity:0;">${text}</div>`;

/**
 * The home-screen icon (white mark on an ink square) beside the name. It is an
 * image because the mark is a curve; the name is live text, so a client that
 * blocks images still says who this is, and the dark square survives dark mode.
 */
const wordmark = () => `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
              <td width="32"><img src="${process.env.FRONTEND_URL || ''}/apple-touch-icon.png?v=2" width="32" height="32" alt="" style="display:block;border:0;border-radius:8px;" /></td>
              <td width="10"></td>
              <td><span class="ep-text-ink" style="${type(20, 'ink', 'font-weight:600;letter-spacing:-0.03em;')}">EduPath</span></td>
            </tr></table>`;

/**
 * @param {Object} options
 * @param {string} options.preheader - inbox preview line, already escaped
 * @param {string} [options.eyebrow] - short label above the heading
 * @param {string} [options.art] - drawing shown across the top of the card
 * @param {string} [options.accent] - COLOR name of the label's marker
 * @param {string} options.content - inner HTML for the card body
 * @returns {string} complete email document
 */
export const layout = ({ preheader = '', eyebrow = '', art = '', accent = 'ink', content = '' }) => `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" lang="en">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="x-apple-disable-message-reformatting" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>EduPath</title>${HEAD_STYLE}
</head>
<body class="ep-bg-paper" style="margin:0;padding:0;background-color:${COLOR.paper};">${preheaderMarkup(preheader)}
  <table role="presentation" data-edupath="layout" width="100%" cellpadding="0" cellspacing="0" border="0" ${fill('paper')}>
    <tr>
      <td align="center" style="padding:40px 14px;">
        <!--[if mso]><table role="presentation" align="center" width="520" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;">
          <tr><td style="padding:0 0 22px 2px;">
            ${wordmark()}
          </td></tr>
          <tr><td ${fill('surface', `border:1px solid ${COLOR.line};border-radius:12px;`)}>
            ${art ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" ${fill('paper', `padding:28px 24px;border-bottom:1px solid ${COLOR.line};border-radius:11px 11px 0 0;`)}>
              ${art}
            </td></tr></table>` : ''}
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="ep-pad" style="padding:30px 36px 22px 36px;">
${eyebrow ? `              <p class="ep-text-text3" style="margin:0 0 10px 0;${type(13.5, 'text3', 'font-weight:500;')}"><span class="ep-text-${accent}" style="color:${COLOR[accent]};">&#9632;</span>&nbsp; ${eyebrow}</p>\n` : ''}${content}
            </td></tr></table>
          </td></tr>
          <tr><td style="padding:22px 4px 0 4px;">
            <p class="ep-text-text3" style="margin:0 0 4px 0;${type(12.5, 'text3')}">You received this message because of activity on your EduPath account.</p>
            <p class="ep-text-text3" style="margin:0;${type(12.5, 'text3')}">&copy; ${new Date().getFullYear()} EduPath</p>
          </td></tr>
        </table>
        <!--[if mso]></td></tr></table><![endif]-->
      </td>
    </tr>
  </table>
</body>
</html>`;

export const heading = (text) =>
  `              <h1 class="ep-text-ink" style="margin:0 0 14px 0;${type(28, 'ink', 'line-height:1.15;font-weight:500;letter-spacing:-0.04em;')}">${text}</h1>`;

export const paragraph = (html) =>
  `              <p class="ep-text-text2" style="margin:0 0 16px 0;${type(15.5, 'text2')}">${html}</p>`;

/** Quieter paragraph for caveats and expiry notes. */
export const subtle = (html) =>
  `              <p class="ep-text-text3" style="margin:0 0 16px 0;${type(13.5, 'text3')}">${html}</p>`;

export const link = (label, url) =>
  `<a href="${url}" class="ep-text-ink" style="color:${COLOR.ink};font-weight:500;text-decoration:underline;">${label}</a>`;

/** Outlook ignores padding on <a>, so the cell carries it there as well. */
export const button = (label, url) => `              <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 24px 0;">
                <tr>
                  <td align="center" ${fill('ink', 'border-radius:8px;mso-padding-alt:13px 24px;')}>
                    <a href="${url}" target="_blank" class="ep-text-surface" style="display:inline-block;padding:13px 24px;${type(15.5, 'surface', 'line-height:1.2;font-weight:500;text-decoration:none;')}">${label}</a>
                  </td>
                </tr>
              </table>`;

/** The verification code, large enough to retype from a phone. */
export const codeBlock = (code) => `              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 20px 0;">
                <tr>
                  <td align="center" ${fill('paper', `border:1px solid ${COLOR.line};border-radius:12px;padding:24px 12px;`)}>
                    <span class="ep-code ep-text-ink" style="font-family:${FONT_MONO};font-size:40px;line-height:1.2;font-weight:500;letter-spacing:10px;padding-left:10px;color:${COLOR.ink};">${code}</span>
                  </td>
                </tr>
              </table>`;

/** A bordered panel of rows, as on Profile and Settings. */
const panel = (rows) => `              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 22px 0;border:1px solid ${COLOR.line};border-radius:12px;border-collapse:separate;">
${rows.join('\n')}
              </table>`;

const divider = (index) => (index ? `border-top:1px solid ${COLOR.line};` : '');

export const detailRows = (rows) =>
  panel(
    rows.map(
      ({ label, value }, i) => `                <tr>
                  <td class="ep-text-text3" valign="top" width="38%" style="${divider(i)}padding:12px 16px;${type(14, 'text3')}">${label}</td>
                  <td class="ep-text-ink" valign="top" style="${divider(i)}padding:12px 16px 12px 0;${type(14, 'ink', 'font-weight:500;word-break:break-word;')}">${value}</td>
                </tr>`
    )
  );

/** A list of things still to do, each with the app's empty tick box. */
export const taskList = (items = []) => {
  if (!items.length) return '';
  return panel(
    items.map(
      (item, i) => `                <tr>
                  <td valign="top" width="16" style="${divider(i)}padding:15px 0 0 16px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="14" height="14" style="width:14px;height:14px;border:1px solid ${COLOR.lineBtn};border-radius:4px;font-size:0;line-height:0;">&nbsp;</td></tr></table></td>
                  <td class="ep-text-ink" style="${divider(i)}padding:12px 16px 12px 12px;${type(15, 'ink', 'line-height:1.5;')}">${escapeHtml(item)}</td>
                </tr>`
    )
  );
};

/** Set-apart note for security warnings and "didn't do this?" lines. */
export const notice = (html) => `              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 14px 0;">
                <tr>
                  <td class="ep-bg-active ep-text-text2" bgcolor="${COLOR.active}" style="background-color:${COLOR.active};border-radius:8px;padding:14px 16px;${type(13, 'text2')}">${html}</td>
                </tr>
              </table>`;

/** The address in full, for clients that will not render the button. */
export const linkFallback = (url) => `              <p class="ep-text-text3" style="margin:0 0 4px 0;${type(12.5, 'text3')}">If the button does not work, paste this into your browser:</p>
              <p class="ep-text-text2" style="margin:0 0 16px 0;font-family:${FONT_MONO};font-size:12px;line-height:1.55;color:${COLOR.text2};word-break:break-all;">${url}</p>`;

/** A status word in a pill: green for done, clay for destructive. */
export const badge = (label, tone = 'green') => {
  const color = tone === 'clay' ? 'clay' : 'green';
  return `<span class="ep-text-${color}" style="display:inline-block;border:1px solid ${COLOR.line};border-radius:99px;padding:3px 12px;${type(13, color, 'font-weight:500;')}">&#9679;&nbsp; ${label}</span>`;
};

/**
 * Chorus dev server landing HTML：注入 state/port/nonce。
 * CSP：只给 inline script 加 nonce，不放宽 script-src unsafe-inline。
 */
import { randomBytes } from 'node:crypto';
import type { DesktopState } from '../server.js';

export function renderLanding(html: string, state: DesktopState): string {
  const nonce = randomBytes(16).toString('base64');
  return html
    .replaceAll('__CHORUS_CSP_NONCE__', nonce)
    .replaceAll('__CHORUS_STATE_JSON__', JSON.stringify(state).replace(/</g, '\\u003c'))
    .replaceAll('__CHORUS_PORT__', String(state.port))
    .replace(/<script(?![^>]*\bsrc=)([^>]*)>/g, `<script nonce="${nonce}"$1>`);
}

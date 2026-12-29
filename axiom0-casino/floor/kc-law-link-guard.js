/**
 * KC-3D LAW ENFORCEMENT ENGINE — the statute link guard.
 * Howard's kit (2026-12-28: src/systems/lawLinkGuard.js), woven into the floor verbatim.
 * A law reference renders clickable ONLY when it carries a verified http(s) URL that is
 * not flagged BROKEN_LINK_GUARDED; otherwise it renders as a plain label with the notice.
 */
export function resolveLawLink(lawRef) {
  const isValidUrl =
    typeof lawRef?.url === 'string' &&
    /^https?:\/\//i.test(lawRef.url) &&
    lawRef.status !== 'BROKEN_LINK_GUARDED';

  if (!isValidUrl) {
    return {
      clickable: false,
      href: null,
      label: lawRef?.label || 'Municipal Code (Offline Ref)',
      notice: 'Statute link disabled — broken/unverified external URL guarded.'
    };
  }

  return { clickable: true, href: lawRef.url, label: lawRef.label, notice: null };
}

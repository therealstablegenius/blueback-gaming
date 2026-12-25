/** Howard's sigils (2026-12-24): nine for the series, nine for the circles. FOR says which of his nine goes with which series here, by name. */
export const SERIES_SIGILS = {
  S1: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2"><path d="M32 6v52M14 22h36M10 38c10-6 34-6 44 0"/></svg>`, // The Fracture
  S2: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2"><circle cx="32" cy="32" r="20"/><path d="M32 4l6 14 14 6-14 6-6 14-6-14-14-6 14-6z"/></svg>`, // Barbed Crown
  S3: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 48L32 10l20 38H12zM22 36h20M32 18v26"/></svg>`, // Church of Misfits
  S4: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 32c10-14 38-14 48 0-10 14-38 14-48 0z"/><circle cx="32" cy="32" r="6"/></svg>`, // Shadow Witness
  S5: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 14l36 36M50 14L14 50M32 6v52M6 32h52"/></svg>`, // Swarm Herald
  S6: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2"><rect x="14" y="14" width="36" height="36" transform="rotate(45 32 32)"/><circle cx="32" cy="32" r="8"/></svg>`, // Carnival of the Damned
  S7: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 18h44l-14 28H24L10 18zM20 32h24"/></svg>`, // Iron Ledger
  S8: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 54c0-20 8-34 16-44 8 10 16 24 16 44M22 40h20M26 28h12"/></svg>`, // Ash Pulpit
  S9: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2"><circle cx="32" cy="32" r="22"/><circle cx="32" cy="32" r="10"/><path d="M32 2v12M32 50v12M2 32h12M50 32h12"/></svg>`, // The Twisted One
};

export const CIRCLE_SIGILS = {
  C1: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2"><circle cx="32" cy="32" r="22" stroke-dasharray="4 4"/></svg>`,
  C2: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20c8 12 32 12 40 0M12 36c8 12 32 12 40 0M12 50c8-8 32-8 40 0"/></svg>`,
  C3: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 14h32v18c0 12-16 20-16 20S16 44 16 32V14zM24 24l16 12"/></svg>`,
  C4: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 32h40M32 12v40"/><circle cx="32" cy="32" r="16"/></svg>`,
  C5: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 44l12-24 10 16 10-20 12 28"/></svg>`,
  C6: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2"><polygon points="32,8 54,50 10,50"/><line x1="32" y1="22" x2="32" y2="42"/></svg>`,
  C7: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 12l28 40M46 12L18 52M32 8v48"/></svg>`,
  C8: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2"><circle cx="32" cy="32" r="22"/><circle cx="32" cy="32" r="14"/><circle cx="32" cy="32" r="6"/></svg>`,
  C9: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2"><circle cx="32" cy="32" r="24"/><path d="M32 8v48M8 32h48M15 15l34 34M49 15L15 49"/></svg>`,
};
export const FOR = Object.freeze(['S8', 'S4', 'S1', 'S3', 'S2', 'S7', 'S6', 'S5', 'S9']);

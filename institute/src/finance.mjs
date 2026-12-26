// Tuition financing that needs no lender licence: interest-free, fee-free
// payment plans of at most four payments, plus grants, employer sponsors and
// AfroKoin-funded scholarships recorded as tuition credit in dollars.
// Student loans stay off until LOANS_ENABLED is set after licensing and review.

export const MAX_INSTALLMENTS = 4;
export const DAY = 86400;
export const AWARD_KINDS = ['grant', 'sponsor', 'afk_scholarship'];

// Equal payments 30 days apart; the first absorbs any leftover cent.
export function schedule(totalCents, installments, startAt) {
  if (!Number.isInteger(totalCents) || totalCents < 0) throw new Error('total must be whole cents');
  if (!Number.isInteger(installments) || installments < 1 || installments > MAX_INSTALLMENTS) {
    throw new Error(`plans run 1 to ${MAX_INSTALLMENTS} payments`);
  }
  const base = Math.floor(totalCents / installments);
  const extra = totalCents - base * installments;
  return Array.from({ length: installments }, (_, i) => ({
    seq: i + 1,
    dueAt: startAt + i * 30 * DAY,
    cents: base + (i === 0 ? extra : 0),
  }));
}

// What the student still owes after every credit and payment.
export function balance(tuitionCents, ledgerRows) {
  let paid = 0;
  for (const r of ledgerRows) paid += r.kind === 'refund' ? -r.cents : r.cents;
  return { tuition: tuitionCents, credited: paid, due: Math.max(0, tuitionCents - paid), overpaid: Math.max(0, paid - tuitionCents) };
}

export const dollars = cents => (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });

export const loansEnabled = env => env.LOANS_ENABLED === 'true' && !!env.LENDER_LICENSE_ID;

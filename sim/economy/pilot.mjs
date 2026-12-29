// Blueback Living City #230 — isolated fictional economy, no real money or network.
import { JOB_COMMANDS, initialWorkforce, normalizeJobCommand, applyJobCommand, projectWorkforce, assertWorkforce } from './workforce.mjs';
import { UTILITY_COMMAND, initialUtilities, normalizeUtilityCommand, applyUtilityCommand, assertUtilities } from './utilities.mjs';
import { HOUSING_COMMANDS, initialHousing, normalizeHousingCommand, applyHousingCommand, projectHousing, assertHousing } from './housing.mjs';
export const VERSION = 1; // additive v1 command vocabulary; original receipt IDs and replay format unchanged
export const MAX_COMMANDS = 4096;
export const SCALE = 100; // integer hundredths of a non-redeemable play credit
export const PRODUCT = Object.freeze({ id: 'chips', name: 'Chips', shopId: 'sim:corner-pilot', price: 200, salesTax: 10 });
export const REAL_CHECKOUT_ENABLED = false;
const OPEN = Object.freeze({ supplier: 5000, manufacturer: 5000, warehouse: 5000, retailer: 5000, visitor: 2000, treasury: 0, sanitation: 0 });
const INITIAL_STOCK = Object.freeze({ supplierRaw: 100, manufacturerRaw: 0, manufacturerGoods: 0, warehouseGoods: 0, retailerGoods: 0, visitorGoods: 0 });
const APPROPRIATION = 50;
const MAX_SPEND_COMMAND = 500;
const RATES = Object.freeze({ procure: 60, wholesale: 100, restock: 140 });
const MODES = Object.freeze(['procure', 'produce', 'wholesale', 'restock', 'buy', 'spendSanitation', ...JOB_COMMANDS, UTILITY_COMMAND, ...HOUSING_COMMANDS]);
const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
const validInt = x => Number.isSafeInteger(x) && x >= 0;
const ID = /^[a-zA-Z0-9_-]{1,64}$/;
const cleanId = x => typeof x === 'string' && ID.test(x);
const freeze = obj => {
  if (obj && typeof obj === 'object') { for (const v of Object.values(obj)) freeze(v); Object.freeze(obj); }
  return obj;
};
const copy = o => structuredClone(o);
function plain(o) { return o && typeof o === 'object' && Object.getPrototypeOf(o) === Object.prototype; }
function keys(o, expected) {
  return plain(o) && Object.keys(o).length === expected.length && expected.every(k => Object.hasOwn(o, k));
}

function genesis() {
  return { housing: initialHousing(), utilities: initialUtilities(), workforce: initialWorkforce(), balances: { ...OPEN }, stock: { ...INITIAL_STOCK }, budget: { salesTaxCollected: 0, sanitationSpent: 0, sanitationAppropriated: APPROPRIATION } };
}
function invariant(s) {
  if (![...Object.values(s.balances), ...Object.values(s.stock), ...Object.values(s.budget)].every(validInt)
    || sum(s.balances) !== sum(OPEN) || sum(s.stock) !== sum(INITIAL_STOCK)
    || s.budget.salesTaxCollected !== s.stock.visitorGoods * PRODUCT.salesTax
    || s.balances.treasury !== OPEN.treasury + s.budget.salesTaxCollected - s.budget.sanitationSpent
    || s.balances.sanitation !== OPEN.sanitation + s.budget.sanitationSpent - s.utilities.sanitationOperatingSpent
    || s.budget.sanitationSpent > s.budget.sanitationAppropriated) throw new Error('Economy invariant violated');
  assertUtilities(s.utilities);
  assertHousing(s.housing,s.workforce,s.balances);
  assertWorkforce(s.workforce,s.balances,s.housing.rentByWorker);
}
function normalize(input) {
  if (!plain(input) || !cleanId(input.id) || typeof input.kind !== 'string' || !MODES.includes(input.kind)) throw new TypeError('Invalid pilot command');
  if (input.kind === UTILITY_COMMAND) return normalizeUtilityCommand(input);
  if (HOUSING_COMMANDS.includes(input.kind)) return normalizeHousingCommand(input);
  if (JOB_COMMANDS.includes(input.kind)) return normalizeJobCommand(input);
  const field = input.kind === 'spendSanitation' ? 'amount' : 'quantity';
  if (!keys(input, ['id','kind',field]) || !Number.isSafeInteger(input[field]) || input[field] < 1 || input[field] > (field === 'amount' ? MAX_SPEND_COMMAND : 100)) {
    throw new TypeError('Invalid command fields or amount');
  }
  return { id: input.id, kind: input.kind, [field]: input[field] };
}

// Synchronous single-authority transaction: all movements occur on a tentative copy.
// Rejected transactions also receive stable receipts and cannot turn into sales on retries.
export class EconomyPilot {
  #world;
  #state = genesis();
  #journal = new Map();
  constructor(worldId) {
    if (!cleanId(worldId)) throw new TypeError('Explicit scenario/world ID required');
    this.#world = worldId;
    invariant(this.#state);
  }
  quote() {
    return freeze({ ...PRODUCT, unitTotal: PRODUCT.price + PRODUCT.salesTax, available: this.#state.stock.retailerGoods,
      playCreditScale: SCALE, fictional: true, realCheckoutEnabled: REAL_CHECKOUT_ENABLED });
  }
  snapshot() {
    const s = copy(this.#state);
    return freeze({ version: VERSION, worldId: this.#world, fictional: true, realCheckoutEnabled: REAL_CHECKOUT_ENABLED,
      ...s, housing: projectHousing(s.housing,s.workforce,s.balances), workforce: projectWorkforce(s.workforce), totalCredits: sum(s.balances), totalUnits: sum(s.stock), commandCount: this.#journal.size,
      sanitationReconciliation: s.balances.sanitation - (OPEN.sanitation + s.budget.sanitationSpent - s.utilities.sanitationOperatingSpent),
      budgetReconciliation: s.balances.treasury - (OPEN.treasury + s.budget.salesTaxCollected - s.budget.sanitationSpent) });
  }
  execute(input) {
    const c = normalize(input), before = this.#journal.get(c.id);
    if (before) {
      if (JSON.stringify(before.command) !== JSON.stringify(c)) throw new Error('Idempotency key conflict');
      return before;
    }
    // Never evict IDs (which would permit double charges); stop accepting new commands at the limit.
    if (this.#journal.size >= MAX_COMMANDS) throw new Error('Pilot journal full');
    const s = copy(this.#state), entries = [], goods = [];
    const q = c.quantity;
    const available = (k, n) => s.stock[k] >= n;
    const funded = (k, n) => s.balances[k] >= n;
    const move = (from, to, n) => {
      s.stock[from] -= n; s.stock[to] += n; goods.push({ from, to, units: n });
    };
    const transfer = (from, to, n, purpose) => {
      s.balances[from] -= n; s.balances[to] += n; entries.push({ from, to, amount: n, purpose });
    };
    function paidMove(fromStock, toStock, buyer, seller, unitPrice) {
      if (!available(fromStock, q)) return 'OUT_OF_STOCK';
      const n = unitPrice * q;
      if (!funded(buyer, n)) return 'INSUFFICIENT_PLAY_CREDITS';
      move(fromStock, toStock, q); transfer(buyer, seller, n, c.kind);
      return null;
    }
    let error = null, employment = null, utility = null, housing = null;
    switch (c.kind) {
      case 'procure':
        error = paidMove('supplierRaw','manufacturerRaw','manufacturer','supplier',RATES.procure); break;
      case 'produce':
        if (!available('manufacturerRaw', q)) error = 'OUT_OF_STOCK';
        else move('manufacturerRaw','manufacturerGoods',q); // one normalized input unit -> one finished packet
        break;
      case 'wholesale':
        error = paidMove('manufacturerGoods','warehouseGoods','warehouse','manufacturer',RATES.wholesale); break;
      case 'restock':
        error = paidMove('warehouseGoods','retailerGoods','retailer','warehouse',RATES.restock); break;
      case 'buy': {
        const subtotal = PRODUCT.price * q, tax = PRODUCT.salesTax * q;
        if (!available('retailerGoods', q)) error = 'OUT_OF_STOCK';
        else if (!funded('visitor', subtotal + tax)) error = 'INSUFFICIENT_PLAY_CREDITS';
        else {
          move('retailerGoods','visitorGoods',q); transfer('visitor','retailer',subtotal,'sale');
          transfer('visitor','treasury',tax,'sales_tax'); s.budget.salesTaxCollected += tax;
        }
        break;
      }
      case 'spendSanitation': {
        const n = c.amount;
        if (s.budget.sanitationSpent + n > s.budget.sanitationAppropriated) error = 'APPROPRIATION_EXCEEDED';
        else if (!funded('treasury', n)) error = 'INSUFFICIENT_PLAY_CREDITS';
        else { transfer('treasury','sanitation',n,'sanitation_allocation'); s.budget.sanitationSpent += n; }
        break;
      }
      case UTILITY_COMMAND: {
        const outcome=applyUtilityCommand(s,c,{transfer});
        error=outcome.error; utility=outcome.event; break;
      }
      default: {
        if (HOUSING_COMMANDS.includes(c.kind)) {
          const outcome=applyHousingCommand(s,c,{transfer});
          error=outcome.error; housing=outcome.event; break;
        }
        const outcome=applyJobCommand(s,c,{funded,transfer,shopId:PRODUCT.shopId});
        error=outcome.error; employment=outcome.event; break;
      }
    }
    // A refusal is a journal-only change, never a financial or stock change.
    if (!error) { invariant(s); this.#state = s; }
    const receipt = freeze({ id: 'economy:v1:' + this.#world + ':' + c.id, worldId: this.#world, fictional: true,
      status: error ? 'refused' : 'committed', reason: error, command: c,
      entries: error ? [] : entries, goods: error ? [] : goods,
      ...(employment ? { employment } : {}),
      ...(utility ? { utility } : {}),
      ...(housing ? { housing } : {}),
      ...(c.kind === 'buy' ? { shopId: PRODUCT.shopId, productId: PRODUCT.id,
        charged: error ? 0 : (PRODUCT.price + PRODUCT.salesTax) * q, tax: error ? 0 : PRODUCT.salesTax * q } : {}) });
    this.#journal.set(c.id, receipt);
    return receipt;
  }
  // Detached bounded command log, not authenticated storage or a save migration.
  exportReplay() {
    return freeze({ version: VERSION, worldId: this.#world, fictional: true, commands: [...this.#journal.values()].map(r => copy(r.command)) });
  }
  static replay(record, expectedWorldId) {
    if (!keys(record, ['version','worldId','fictional','commands']) || record.version !== VERSION || record.fictional !== true
      || !cleanId(expectedWorldId) || record.worldId !== expectedWorldId || !Array.isArray(record.commands)
      || record.commands.length > MAX_COMMANDS) throw new TypeError('Invalid replay');
    const pilot = new EconomyPilot(expectedWorldId);
    const seen = new Set();
    for (const c of record.commands) {
      const command = normalize(c);
      if (seen.has(command.id)) throw new TypeError('Duplicate command in replay');
      seen.add(command.id); pilot.execute(command);
    }
    return pilot;
  }
}

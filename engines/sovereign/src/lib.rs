//! SOVEREIGN BOARD — the Oracle arena's bitboard brain (Rust → WebAssembly).
//!
//! The whole position lives in twelve u64 bitboards (one bit per square), so
//! attacks, pins and checks are bitwise arithmetic. Sliding attacks use magic
//! bitboards (multipliers generated once by tools in this repo, see magics.rs).
//! Search: negamax alpha-beta with a Zobrist-keyed transposition table, MVV-LVA
//! ordering and quiescence. Evaluation is classical (material + piece-square
//! tables); Stockfish NNUE is Howard's main engine, this crate gives the arena
//! instant tactical maps and a fallback opponent. Gold = White, Obsidian = Black.
#![cfg_attr(not(test), no_std)]

mod magics;
use magics::{BISHOP_MAGICS, ROOK_MAGICS};

pub const GOLD: usize = 0;
pub const OBSIDIAN: usize = 1;
pub const PAWN: usize = 0;
pub const KNIGHT: usize = 1;
pub const BISHOP: usize = 2;
pub const ROOK: usize = 3;
pub const QUEEN: usize = 4;
pub const KING: usize = 5;
const NO_EP: u32 = 64;
pub const MATE: i32 = 30000;

// state_flags layout: bits 0-3 castling (GK, GQ, OK, OQ), 4-10 en-passant square (64 = none),
// bit 11 side to move (0 Gold, 1 Obsidian), bits 12-19 half-move clock.
#[repr(C, align(64))]
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub struct SovereignBoard {
    /// 12 Bitboards: 6 piece types (P, N, B, R, Q, K) x 2 colors (Gold, Obsidian)
    pub pieces: [u64; 12],
    /// Combined occupancy: [Gold, Obsidian, both]
    pub occupancy: [u64; 3],
    /// Zobrist 64-bit hash of the exact board state (for the transposition table)
    pub state_hash: u64,
    /// Castling rights, en-passant square, side and half-move clock packed into 32 bits
    pub state_flags: u32,
}

#[derive(Clone, Copy)]
pub struct MagicEntry { pub mask: u64, pub magic: u64, pub shift: u32, pub offset: usize }

struct Tables {
    rook: [MagicEntry; 64], bishop: [MagicEntry; 64],
    slider: [u64; 102400 + 5248],
    knight: [u64; 64], king: [u64; 64], pawn: [[u64; 64]; 2],
    z_piece: [[u64; 64]; 12], z_castle: [u64; 16], z_ep: [u64; 8], z_side: u64,
    ready: bool,
}
const EMPTY_MAGIC: MagicEntry = MagicEntry { mask: 0, magic: 0, shift: 0, offset: 0 };
static mut T: Tables = Tables {
    rook: [EMPTY_MAGIC; 64], bishop: [EMPTY_MAGIC; 64], slider: [0; 102400 + 5248],
    knight: [0; 64], king: [0; 64], pawn: [[0; 64]; 2],
    z_piece: [[0; 64]; 12], z_castle: [0; 16], z_ep: [0; 8], z_side: 0, ready: false,
};
#[inline(always)]
fn t() -> &'static Tables { unsafe { &*core::ptr::addr_of!(T) } }

fn ray_mask(sq: i32, dirs: &[(i32, i32)]) -> u64 {
    let (r, f) = (sq / 8, sq % 8); let mut m = 0u64;
    for &(dr, df) in dirs { let (mut rr, mut ff) = (r + dr, f + df);
        while rr + dr >= 0 && rr + dr <= 7 && ff + df >= 0 && ff + df <= 7 { m |= 1 << (rr * 8 + ff); rr += dr; ff += df; } }
    m
}
fn ray_attacks(sq: i32, occ: u64, dirs: &[(i32, i32)]) -> u64 {
    let (r, f) = (sq / 8, sq % 8); let mut a = 0u64;
    for &(dr, df) in dirs { let (mut rr, mut ff) = (r + dr, f + df);
        while (0..8).contains(&rr) && (0..8).contains(&ff) { let b = 1u64 << (rr * 8 + ff); a |= b; if occ & b != 0 { break; } rr += dr; ff += df; } }
    a
}
const ROOK_DIRS: [(i32, i32); 4] = [(1, 0), (-1, 0), (0, 1), (0, -1)];
const BISHOP_DIRS: [(i32, i32); 4] = [(1, 1), (1, -1), (-1, 1), (-1, -1)];

/// Builds the attack tables and Zobrist keys. Safe to call more than once.
pub fn init() {
    let tb = unsafe { &mut *core::ptr::addr_of_mut!(T) };
    if tb.ready { return; }
    let mut offset = 0usize;
    for (entries, magics, dirs) in [(&mut tb.rook, &ROOK_MAGICS, &ROOK_DIRS), (&mut tb.bishop, &BISHOP_MAGICS, &BISHOP_DIRS)] {
        for sq in 0..64 {
            let mask = ray_mask(sq as i32, dirs); let bits = mask.count_ones();
            entries[sq] = MagicEntry { mask, magic: magics[sq], shift: 64 - bits, offset };
            let mut sub = 0u64;
            loop {
                let idx = (sub.wrapping_mul(magics[sq]) >> (64 - bits)) as usize;
                tb.slider[offset + idx] = ray_attacks(sq as i32, sub, dirs);
                sub = sub.wrapping_sub(mask) & mask; if sub == 0 { break; }
            }
            offset += 1 << bits;
        }
    }
    for sq in 0..64i32 {
        let (r, f) = (sq / 8, sq % 8);
        let mut n = 0u64; let mut k = 0u64;
        for (dr, df) in [(1, 2), (2, 1), (-1, 2), (-2, 1), (1, -2), (2, -1), (-1, -2), (-2, -1)] {
            let (rr, ff) = (r + dr, f + df); if (0..8).contains(&rr) && (0..8).contains(&ff) { n |= 1 << (rr * 8 + ff); } }
        for dr in -1..=1 { for df in -1..=1 { if dr == 0 && df == 0 { continue; }
            let (rr, ff) = (r + dr, f + df); if (0..8).contains(&rr) && (0..8).contains(&ff) { k |= 1 << (rr * 8 + ff); } } }
        tb.knight[sq as usize] = n; tb.king[sq as usize] = k;
        for (c, dr) in [(GOLD, 1), (OBSIDIAN, -1)] {
            let mut p = 0u64; for df in [-1, 1] { let (rr, ff) = (r + dr, f + df);
                if (0..8).contains(&rr) && (0..8).contains(&ff) { p |= 1 << (rr * 8 + ff); } }
            tb.pawn[c][sq as usize] = p;
        }
    }
    let mut s: u64 = 0x2545F4914F6CDD1D;
    let mut rnd = || { s ^= s >> 12; s ^= s << 25; s ^= s >> 27; s.wrapping_mul(2685821657736338717) };
    for p in 0..12 { for q in 0..64 { tb.z_piece[p][q] = rnd(); } }
    for c in 0..16 { tb.z_castle[c] = rnd(); }
    for e in 0..8 { tb.z_ep[e] = rnd(); }
    tb.z_side = rnd();
    tb.ready = true;
}

#[inline(always)] fn lsb(b: u64) -> usize { b.trailing_zeros() as usize }
#[inline(always)] pub fn mv_from(m: u32) -> usize { (m & 63) as usize }
#[inline(always)] pub fn mv_to(m: u32) -> usize { ((m >> 6) & 63) as usize }
#[inline(always)] pub fn mv_promo(m: u32) -> usize { ((m >> 12) & 7) as usize } // 0 none, else piece kind
const F_CAPTURE: u32 = 1 << 15; const F_EP: u32 = 1 << 16; const F_CASTLE: u32 = 1 << 17; const F_DOUBLE: u32 = 1 << 18;
fn mk(from: usize, to: usize, promo: usize, flags: u32) -> u32 { from as u32 | (to as u32) << 6 | (promo as u32) << 12 | flags }

pub struct MoveList { pub moves: [u32; 256], pub n: usize }
impl MoveList { fn new() -> Self { MoveList { moves: [0; 256], n: 0 } } fn push(&mut self, m: u32) { if self.n < 256 { self.moves[self.n] = m; self.n += 1; } } }

impl SovereignBoard {
    /// Calculates all sliding Rook/Queen attacks with one multiply and one lookup (magic bitboards)
    #[inline(always)]
    pub fn get_rook_attacks(square: usize, occupied: u64, magics: &[MagicEntry; 64]) -> u64 {
        let entry = &magics[square];
        let blockers = occupied & entry.mask;
        let index = ((blockers.wrapping_mul(entry.magic)) >> entry.shift) as usize;
        t().slider[entry.offset + index]
    }
    #[inline(always)] pub fn rook_attacks(sq: usize, occ: u64) -> u64 { Self::get_rook_attacks(sq, occ, &t().rook) }
    #[inline(always)] pub fn bishop_attacks(sq: usize, occ: u64) -> u64 { Self::get_rook_attacks(sq, occ, &t().bishop) }

    pub fn side(&self) -> usize { ((self.state_flags >> 11) & 1) as usize }
    fn castling(&self) -> u32 { self.state_flags & 15 }
    fn ep(&self) -> u32 { (self.state_flags >> 4) & 127 }
    pub fn halfmove(&self) -> u32 { (self.state_flags >> 12) & 255 }
    pub fn piece_at(&self, sq: usize) -> Option<usize> { let b = 1u64 << sq; (0..12).find(|&p| self.pieces[p] & b != 0) }

    pub fn from_fen(fen: &[u8]) -> Option<SovereignBoard> {
        init();
        let mut b = SovereignBoard { pieces: [0; 12], occupancy: [0; 3], state_hash: 0, state_flags: 0 };
        let mut parts = fen.split(|&c| c == b' ').filter(|p| !p.is_empty());
        let placement = parts.next()?;
        let (mut r, mut f) = (7i32, 0i32);
        for &c in placement {
            match c {
                b'/' => { r -= 1; f = 0; }
                b'1'..=b'8' => f += (c - b'0') as i32,
                _ => {
                    let color = if c.is_ascii_uppercase() { GOLD } else { OBSIDIAN };
                    let kind = match c.to_ascii_lowercase() { b'p' => PAWN, b'n' => KNIGHT, b'b' => BISHOP, b'r' => ROOK, b'q' => QUEEN, b'k' => KING, _ => return None };
                    if !(0..8).contains(&r) || !(0..8).contains(&f) { return None; }
                    b.pieces[color * 6 + kind] |= 1 << (r * 8 + f); f += 1;
                }
            }
        }
        let side = match parts.next() { Some(b"b") => 1u32, _ => 0 };
        let mut castle = 0u32;
        if let Some(cs) = parts.next() { for &c in cs { castle |= match c { b'K' => 1, b'Q' => 2, b'k' => 4, b'q' => 8, _ => 0 }; } }
        let mut ep = NO_EP;
        if let Some(e) = parts.next() { if e.len() == 2 && (b'a'..=b'h').contains(&e[0]) && (b'1'..=b'8').contains(&e[1]) { ep = ((e[1] - b'1') as u32) * 8 + (e[0] - b'a') as u32; } }
        let mut half = 0u32;
        if let Some(h) = parts.next() { for &d in h { if d.is_ascii_digit() { half = (half * 10 + (d - b'0') as u32).min(255); } } }
        b.state_flags = castle | ep << 4 | side << 11 | half << 12;
        b.refresh();
        if b.pieces[KING].count_ones() != 1 || b.pieces[6 + KING].count_ones() != 1 { return None; }
        Some(b)
    }
    fn refresh(&mut self) {
        self.occupancy[0] = self.pieces[0..6].iter().fold(0, |a, b| a | b);
        self.occupancy[1] = self.pieces[6..12].iter().fold(0, |a, b| a | b);
        self.occupancy[2] = self.occupancy[0] | self.occupancy[1];
        self.state_hash = self.compute_hash();
    }
    pub fn compute_hash(&self) -> u64 {
        let tb = t(); let mut h = 0u64;
        for p in 0..12 { let mut bb = self.pieces[p]; while bb != 0 { h ^= tb.z_piece[p][lsb(bb)]; bb &= bb - 1; } }
        h ^= tb.z_castle[self.castling() as usize];
        if self.ep() != NO_EP { h ^= tb.z_ep[(self.ep() % 8) as usize]; }
        if self.side() == OBSIDIAN { h ^= tb.z_side; }
        h
    }

    /// Bitboard of `by`'s pieces attacking `sq`.
    pub fn attackers(&self, sq: usize, by: usize, occ: u64) -> u64 {
        let tb = t(); let p = &self.pieces; let o = by * 6;
        (tb.pawn[1 - by][sq] & p[o + PAWN]) | (tb.knight[sq] & p[o + KNIGHT]) | (tb.king[sq] & p[o + KING])
            | (Self::bishop_attacks(sq, occ) & (p[o + BISHOP] | p[o + QUEEN]))
            | (Self::rook_attacks(sq, occ) & (p[o + ROOK] | p[o + QUEEN]))
    }
    pub fn in_check(&self, color: usize) -> bool {
        let k = self.pieces[color * 6 + KING]; k != 0 && self.attackers(lsb(k), 1 - color, self.occupancy[2]) != 0
    }

    pub fn pseudo_moves(&self, list: &mut MoveList, captures_only: bool) {
        let tb = t(); let us = self.side(); let them = 1 - us; let o = us * 6;
        let own = self.occupancy[us]; let enemy = self.occupancy[them]; let occ = self.occupancy[2];
        let targets = if captures_only { enemy } else { !own };
        // Pawns.
        let mut pawns = self.pieces[o + PAWN];
        let (fwd, start_rank, promo_rank): (i32, usize, usize) = if us == GOLD { (8, 1, 7) } else { (-8, 6, 0) };
        while pawns != 0 {
            let from = lsb(pawns); pawns &= pawns - 1;
            let to = (from as i32 + fwd) as usize;
            let push_promo = |list: &mut MoveList, to: usize, flags: u32| {
                if to / 8 == promo_rank { for pr in [QUEEN, ROOK, BISHOP, KNIGHT] { list.push(mk(from, to, pr, flags)); } } else { list.push(mk(from, to, 0, flags)); }
            };
            if occ & (1 << to) == 0 && (!captures_only || to / 8 == promo_rank) {
                push_promo(list, to, 0);
                let to2 = (from as i32 + 2 * fwd) as usize;
                if !captures_only && from / 8 == start_rank && occ & (1 << to2) == 0 { list.push(mk(from, to2, 0, F_DOUBLE)); }
            }
            let mut caps = tb.pawn[us][from] & enemy;
            while caps != 0 { let c = lsb(caps); caps &= caps - 1; push_promo(list, c, F_CAPTURE); }
            if self.ep() != NO_EP && tb.pawn[us][from] & (1 << self.ep()) != 0 { list.push(mk(from, self.ep() as usize, 0, F_CAPTURE | F_EP)); }
        }
        // Pieces.
        for kind in [KNIGHT, BISHOP, ROOK, QUEEN, KING] {
            let mut bb = self.pieces[o + kind];
            while bb != 0 {
                let from = lsb(bb); bb &= bb - 1;
                let att = match kind { KNIGHT => tb.knight[from], BISHOP => Self::bishop_attacks(from, occ), ROOK => Self::rook_attacks(from, occ),
                    QUEEN => Self::bishop_attacks(from, occ) | Self::rook_attacks(from, occ), _ => tb.king[from] };
                let mut m = att & targets;
                while m != 0 { let to = lsb(m); m &= m - 1; list.push(mk(from, to, 0, if enemy & (1 << to) != 0 { F_CAPTURE } else { 0 })); }
            }
        }
        // Castling.
        if !captures_only {
            let c = self.castling(); let (k_sq, ks, qs) = if us == GOLD { (4usize, 1u32, 2u32) } else { (60usize, 4, 8) };
            if self.pieces[o + KING] & (1 << k_sq) != 0 && !self.in_check(us) {
                if c & ks != 0 && occ & (3u64 << (k_sq + 1)) == 0 && self.pieces[o + ROOK] & (1 << (k_sq + 3)) != 0
                    && self.attackers(k_sq + 1, them, occ) == 0 && self.attackers(k_sq + 2, them, occ) == 0 { list.push(mk(k_sq, k_sq + 2, 0, F_CASTLE)); }
                if c & qs != 0 && occ & (7u64 << (k_sq - 3)) == 0 && self.pieces[o + ROOK] & (1 << (k_sq - 4)) != 0
                    && self.attackers(k_sq - 1, them, occ) == 0 && self.attackers(k_sq - 2, them, occ) == 0 { list.push(mk(k_sq, k_sq - 2, 0, F_CASTLE)); }
            }
        }
    }

    /// Returns the position after `m` (copy-make; the original is untouched).
    pub fn made(&self, m: u32) -> SovereignBoard {
        let tb = t(); let mut b = *self; let us = self.side(); let them = 1 - us;
        let (from, to, promo) = (mv_from(m), mv_to(m), mv_promo(m));
        let moving = (0..6).find(|&k| self.pieces[us * 6 + k] & (1 << from) != 0).unwrap_or(PAWN);
        let mut h = self.state_hash;
        h ^= tb.z_castle[self.castling() as usize];
        if self.ep() != NO_EP { h ^= tb.z_ep[(self.ep() % 8) as usize]; }
        // Remove captured piece.
        if m & F_EP != 0 {
            let cap = if us == GOLD { to - 8 } else { to + 8 };
            b.pieces[them * 6 + PAWN] &= !(1 << cap); h ^= tb.z_piece[them * 6 + PAWN][cap];
        } else if m & F_CAPTURE != 0 {
            for k in 0..6 { if b.pieces[them * 6 + k] & (1 << to) != 0 { b.pieces[them * 6 + k] &= !(1 << to); h ^= tb.z_piece[them * 6 + k][to]; } }
        }
        // Move the piece (with promotion).
        b.pieces[us * 6 + moving] &= !(1 << from); h ^= tb.z_piece[us * 6 + moving][from];
        let placed = if promo != 0 { promo } else { moving };
        b.pieces[us * 6 + placed] |= 1 << to; h ^= tb.z_piece[us * 6 + placed][to];
        if m & F_CASTLE != 0 {
            let (rf, rt) = if to > from { (from + 3, from + 1) } else { (from - 4, from - 1) };
            b.pieces[us * 6 + ROOK] &= !(1 << rf); b.pieces[us * 6 + ROOK] |= 1 << rt;
            h ^= tb.z_piece[us * 6 + ROOK][rf] ^ tb.z_piece[us * 6 + ROOK][rt];
        }
        // Castling rights fall away when a king or rook moves or a rook is captured.
        let mut c = self.castling();
        for sq in [from, to] { c &= match sq { 4 => !3, 60 => !12, 0 => !2, 7 => !1, 56 => !8, 63 => !4, _ => !0 }; }
        let ep = if m & F_DOUBLE != 0 { ((from + to) / 2) as u32 } else { NO_EP };
        let half = if moving == PAWN || m & F_CAPTURE != 0 { 0 } else { (self.halfmove() + 1).min(255) };
        b.state_flags = c | ep << 4 | (them as u32) << 11 | half << 12;
        h ^= tb.z_castle[c as usize]; if ep != NO_EP { h ^= tb.z_ep[(ep % 8) as usize]; } h ^= tb.z_side;
        b.occupancy[0] = b.pieces[0..6].iter().fold(0, |a, x| a | x);
        b.occupancy[1] = b.pieces[6..12].iter().fold(0, |a, x| a | x);
        b.occupancy[2] = b.occupancy[0] | b.occupancy[1];
        b.state_hash = h;
        b
    }
    pub fn make_move_atomic(&mut self, m: u32) -> SovereignBoard { let undo = *self; *self = self.made(m); undo }
    pub fn unmake_move_atomic(&mut self, _m: u32, undo: SovereignBoard) { *self = undo; }

    pub fn legal_moves(&self, list: &mut MoveList) {
        let mut ps = MoveList::new(); self.pseudo_moves(&mut ps, false);
        let us = self.side();
        for i in 0..ps.n { let m = ps.moves[i]; if !self.made(m).in_check(us) { list.push(m); } }
    }
    pub fn perft(&self, depth: u32) -> u64 {
        if depth == 0 { return 1; }
        let mut l = MoveList::new(); self.legal_moves(&mut l);
        if depth == 1 { return l.n as u64; }
        (0..l.n).map(|i| self.made(l.moves[i]).perft(depth - 1)).sum()
    }

    /// Attack counts per square for each side (the arena's control heat map).
    pub fn control(&self, out: &mut [u8; 128]) {
        for sq in 0..64 { for c in 0..2 { out[c * 64 + sq] = self.attackers(sq, c, self.occupancy[2]).count_ones() as u8; } }
    }

    /* ---------- evaluation ---------- */
    pub fn evaluate(&self) -> i32 {
        const VAL: [i32; 6] = [100, 320, 330, 500, 900, 0];
        const CENTER: [i32; 64] = [
            -20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 5, 5, 5, 5, 0, -10, -10, 5, 10, 12, 12, 10, 5, -10, -5, 5, 12, 20, 20, 12, 5, -5,
            -5, 5, 12, 20, 20, 12, 5, -5, -10, 5, 10, 12, 12, 10, 5, -10, -10, 0, 5, 5, 5, 5, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20];
        let mut score = [0i32; 2];
        let material: i32 = (0..12).map(|p| if p % 6 == KING { 0 } else { VAL[p % 6] * self.pieces[p].count_ones() as i32 }).sum();
        let endgame = material < 2600;
        for c in 0..2 {
            for k in 0..6 {
                let mut bb = self.pieces[c * 6 + k];
                while bb != 0 {
                    let sq = lsb(bb); bb &= bb - 1;
                    let rel = if c == GOLD { sq } else { sq ^ 56 }; let rank = rel / 8;
                    score[c] += VAL[k] + match k {
                        PAWN => (rank as i32 - 1) * if endgame { 14 } else { 6 } + if (2..=5).contains(&(sq % 8)) && rank >= 3 { 8 } else { 0 },
                        KNIGHT => CENTER[sq] * 2, BISHOP => CENTER[sq], QUEEN => CENTER[sq] / 2,
                        ROOK => if rank == 6 { 20 } else { 0 },
                        KING => if endgame { CENTER[sq] * 2 } else if rank == 0 && (sq % 8 <= 2 || sq % 8 >= 6) { 25 } else { -CENTER[sq] },
                        _ => 0 };
                }
            }
            if self.pieces[c * 6 + BISHOP].count_ones() >= 2 { score[c] += 30; }
        }
        let s = score[GOLD] - score[OBSIDIAN];
        if self.side() == GOLD { s } else { -s }
    }
}

/* ---------- transposition table + search ---------- */
#[derive(Clone, Copy)]
pub struct TTEntry { key: u64, score: i32, mv: u32, depth: u8, flag: u8 }
pub struct TranspositionTable { entries: [TTEntry; 1 << 16] }
const EXACT: u8 = 1; const LOWER: u8 = 2; const UPPER: u8 = 3;
impl TranspositionTable {
    pub const fn new() -> Self { TranspositionTable { entries: [TTEntry { key: 0, score: 0, mv: 0, depth: 0, flag: 0 }; 1 << 16] } }
    pub fn probe(&self, key: u64, depth: u8, alpha: i32, beta: i32) -> Option<i32> {
        let e = &self.entries[(key as usize) & 0xFFFF];
        if e.key != key || e.flag == 0 || e.depth < depth { return None; }
        match e.flag { EXACT => Some(e.score), LOWER if e.score >= beta => Some(e.score), UPPER if e.score <= alpha => Some(e.score), _ => None }
    }
    fn best(&self, key: u64) -> u32 { let e = &self.entries[(key as usize) & 0xFFFF]; if e.key == key { e.mv } else { 0 } }
    pub fn store(&mut self, key: u64, depth: u8, score: i32, flag: u8, mv: u32) {
        let e = &mut self.entries[(key as usize) & 0xFFFF];
        if e.key != key || depth >= e.depth { *e = TTEntry { key, score, mv, depth, flag }; }
    }
    pub fn clear(&mut self) { for e in self.entries.iter_mut() { e.flag = 0; e.key = 0; } }
}

pub struct Search { pub nodes: u64, pub max_nodes: u64, pub stop: bool }

impl SovereignBoard {
    fn victim(&self, m: u32) -> i32 { if m & F_CAPTURE == 0 { return 0; } let to = mv_to(m);
        (0..6).find(|&k| self.pieces[(1 - self.side()) * 6 + k] & (1 << to) != 0).map_or(1, |k| k as i32 + 1) }
    fn order(&self, list: &mut MoveList, tt_move: u32) {
        let mut keys = [0i32; 256];
        for i in 0..list.n { let m = list.moves[i];
            let attacker = (0..6).find(|&k| self.pieces[self.side() * 6 + k] & (1 << mv_from(m)) != 0).unwrap_or(0) as i32;
            keys[i] = if m == tt_move { 100000 } else { self.victim(m) * 100 - attacker + if mv_promo(m) == QUEEN { 900 } else { 0 } }; }
        for i in 1..list.n { let (m, k) = (list.moves[i], keys[i]); let mut j = i;
            while j > 0 && keys[j - 1] < k { list.moves[j] = list.moves[j - 1]; keys[j] = keys[j - 1]; j -= 1; }
            list.moves[j] = m; keys[j] = k; }
    }
    /// Captures & promotions first (spec: generate_ordered_moves).
    pub fn generate_ordered_moves(&self, tt: &TranspositionTable) -> MoveList {
        let mut l = MoveList::new(); self.pseudo_moves(&mut l, false); self.order(&mut l, tt.best(self.state_hash)); l
    }
    /// Quiescence search: only captures until the position is quiet.
    pub fn quiescence_evaluate(&mut self, mut alpha: i32, beta: i32, s: &mut Search) -> i32 {
        s.nodes += 1;
        let stand = self.evaluate();
        if stand >= beta { return stand; }
        if stand > alpha { alpha = stand; }
        let mut l = MoveList::new(); self.pseudo_moves(&mut l, true); self.order(&mut l, 0);
        let us = self.side();
        for i in 0..l.n {
            let m = l.moves[i];
            let undo = self.make_move_atomic(m);
            if self.in_check(us) { self.unmake_move_atomic(m, undo); continue; }
            let score = -self.quiescence_evaluate(-beta, -alpha, s);
            self.unmake_move_atomic(m, undo);
            if score >= beta { return score; }
            if score > alpha { alpha = score; }
        }
        alpha
    }
    /// Negamax alpha-beta with transposition table and quiescence at the horizon.
    pub fn search_multiverse(&mut self, depth: u8, alpha: i32, beta: i32, tt: &mut TranspositionTable) -> i32 {
        let mut s = Search { nodes: 0, max_nodes: u64::MAX, stop: false };
        self.negamax(depth, alpha, beta, 0, tt, &mut s)
    }
    pub fn negamax(&mut self, depth: u8, mut alpha: i32, beta: i32, ply: i32, tt: &mut TranspositionTable, s: &mut Search) -> i32 {
        if s.nodes >= s.max_nodes { s.stop = true; return 0; }
        let alpha0 = alpha;
        if ply > 0 { if let Some(cached) = tt.probe(self.state_hash, depth, alpha, beta) { return cached; } }
        if ply > 0 && self.halfmove() >= 100 { return 0; }
        let us = self.side();
        let in_check = self.in_check(us);
        let depth = if in_check && depth < 20 { depth + 1 } else { depth };
        if depth == 0 { return self.quiescence_evaluate(alpha, beta, s); }
        s.nodes += 1;
        let moves = self.generate_ordered_moves(tt);
        let mut best_score = -MATE - 1; let mut best_move = 0; let mut legal = 0;
        for i in 0..moves.n {
            let mv = moves.moves[i];
            let undo = self.make_move_atomic(mv);
            if self.in_check(us) { self.unmake_move_atomic(mv, undo); continue; }
            legal += 1;
            let score = -self.negamax(depth - 1, -beta, -alpha, ply + 1, tt, s);
            self.unmake_move_atomic(mv, undo);
            if s.stop { return 0; }
            if score > best_score {
                best_score = score; best_move = mv;
                if score > alpha { alpha = score; if alpha >= beta { break; } } // beta cut-off
            }
        }
        if legal == 0 { return if in_check { -MATE + ply } else { 0 }; }
        let flag = if best_score <= alpha0 { UPPER } else if best_score >= beta { LOWER } else { EXACT };
        tt.store(self.state_hash, depth, best_score, flag, best_move);
        best_score
    }
    /// Iterative deepening to `max_depth` or `max_nodes`; returns (best move, score from side to move).
    pub fn best_move(&mut self, max_depth: u8, max_nodes: u64, tt: &mut TranspositionTable) -> (u32, i32) {
        let mut best = (0u32, 0i32);
        let mut s = Search { nodes: 0, max_nodes, stop: false };
        for d in 1..=max_depth.max(1) {
            let score = self.negamax(d, -MATE - 1, MATE + 1, 0, tt, &mut s);
            if s.stop && d > 1 { break; }
            let m = tt.best(self.state_hash); if m != 0 { best = (m, score); }
            if score.abs() > MATE - 100 { break; }
        }
        if best.0 == 0 { let mut l = MoveList::new(); self.legal_moves(&mut l); if l.n > 0 { best.0 = l.moves[0]; } }
        best
    }
}

/* ---------- WebAssembly exports ---------- */
static mut IO: [u8; 1024] = [0; 1024];
static mut BOARD: Option<SovereignBoard> = None;
static mut TT: TranspositionTable = TranspositionTable::new();
static mut LAST_SCORE: i32 = 0;
fn io() -> &'static mut [u8; 1024] { unsafe { &mut *core::ptr::addr_of_mut!(IO) } }
fn board() -> Option<&'static mut SovereignBoard> { unsafe { (*core::ptr::addr_of_mut!(BOARD)).as_mut() } }

#[no_mangle] pub extern "C" fn sb_init() { init(); }
#[no_mangle] pub extern "C" fn sb_io_ptr() -> *mut u8 { io().as_mut_ptr() }
/// Load a FEN written into the IO buffer. Returns 1 on success.
#[no_mangle] pub extern "C" fn sb_load_fen(len: u32) -> i32 {
    let len = (len as usize).min(200);
    let parsed = SovereignBoard::from_fen(&io()[..len]);
    unsafe { *core::ptr::addr_of_mut!(BOARD) = parsed; }
    parsed.is_some() as i32
}
/// Writes 128 bytes of attack counts (Gold 0..64, Obsidian 64..128) into the IO buffer.
#[no_mangle] pub extern "C" fn sb_control() -> i32 {
    let Some(b) = board() else { return 0 };
    let mut out = [0u8; 128]; b.control(&mut out); io()[..128].copy_from_slice(&out); 1
}
/// Writes the legal moves as little-endian u32 into the IO buffer; returns the count.
#[no_mangle] pub extern "C" fn sb_legal_moves() -> u32 {
    let Some(b) = board() else { return 0 };
    let mut l = MoveList::new(); b.legal_moves(&mut l);
    let n = l.n.min(256);
    for i in 0..n { io()[i * 4..i * 4 + 4].copy_from_slice(&l.moves[i].to_le_bytes()); }
    n as u32
}
#[no_mangle] pub extern "C" fn sb_search(depth: u32, max_nodes: u32) -> u32 {
    let Some(b) = board() else { return 0 };
    let tt = unsafe { &mut *core::ptr::addr_of_mut!(TT) };
    let (m, s) = b.best_move(depth.min(12) as u8, max_nodes.max(1000) as u64, tt);
    unsafe { LAST_SCORE = s; }
    m
}
#[no_mangle] pub extern "C" fn sb_last_score() -> i32 { unsafe { LAST_SCORE } }
#[no_mangle] pub extern "C" fn sb_eval() -> i32 { board().map_or(0, |b| b.evaluate()) }
#[no_mangle] pub extern "C" fn sb_in_check() -> i32 { board().map_or(0, |b| b.in_check(b.side()) as i32) }
#[no_mangle] pub extern "C" fn sb_hash_hi() -> u32 { board().map_or(0, |b| (b.state_hash >> 32) as u32) }
#[no_mangle] pub extern "C" fn sb_hash_lo() -> u32 { board().map_or(0, |b| b.state_hash as u32) }
#[no_mangle] pub extern "C" fn sb_perft(depth: u32) -> f64 { board().map_or(0.0, |b| b.perft(depth.min(5)) as f64) }
#[no_mangle] pub extern "C" fn sb_clear_tt() { unsafe { (*core::ptr::addr_of_mut!(TT)).clear(); } }

#[cfg(not(test))]
#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! { loop {} }

#[cfg(test)]
mod tests {
    use super::*;
    fn b(fen: &str) -> SovereignBoard { SovereignBoard::from_fen(fen.as_bytes()).unwrap() }
    #[test] fn perft_start() { let s = b("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
        assert_eq!(s.perft(1), 20); assert_eq!(s.perft(2), 400); assert_eq!(s.perft(3), 8902); assert_eq!(s.perft(4), 197281); }
    #[test] fn perft_kiwipete() { let s = b("r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1");
        assert_eq!(s.perft(1), 48); assert_eq!(s.perft(2), 2039); assert_eq!(s.perft(3), 97862); }
    #[test] fn perft_position3() { let s = b("8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1");
        assert_eq!(s.perft(1), 14); assert_eq!(s.perft(2), 191); assert_eq!(s.perft(3), 2812); assert_eq!(s.perft(4), 43238); }
    #[test] fn perft_position4() { let s = b("r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1");
        assert_eq!(s.perft(1), 6); assert_eq!(s.perft(2), 264); assert_eq!(s.perft(3), 9467); }
    #[test] fn perft_position5() { let s = b("rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8");
        assert_eq!(s.perft(1), 44); assert_eq!(s.perft(2), 1486); assert_eq!(s.perft(3), 62379); }
    #[test] fn incremental_hash_matches_full() {
        let s = b("r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1");
        let mut l = MoveList::new(); s.legal_moves(&mut l);
        for i in 0..l.n { let n = s.made(l.moves[i]); assert_eq!(n.state_hash, n.compute_hash()); }
    }
    #[test] fn finds_mate_in_one() {
        let mut s = b("6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1"); // Rd8#
        let mut tt = TranspositionTable::new(); let (m, score) = s.best_move(4, 200000, &mut tt);
        assert_eq!((mv_from(m), mv_to(m)), (3, 59)); assert!(score > MATE - 10);
    }
    #[test] fn takes_a_hanging_queen() {
        let mut s = b("4k3/8/8/3q4/8/8/3R4/4K3 w - - 0 1");
        let mut tt = TranspositionTable::new(); let (m, _) = s.best_move(4, 200000, &mut tt);
        assert_eq!((mv_from(m), mv_to(m)), (11, 35));
    }
    #[test] fn control_map_counts_attackers() {
        let s = b("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
        let mut out = [0u8; 128]; s.control(&mut out);
        assert_eq!(out[21], 3); // f3 is hit by the e2 and g2 pawns and the g1 knight
        assert_eq!(out[64 + 45], 3); // f6 likewise for Obsidian
    }
}

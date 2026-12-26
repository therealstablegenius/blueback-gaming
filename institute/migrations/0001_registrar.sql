PRAGMA foreign_keys=ON;

-- Tuition per course, in cents. NULL = not set yet; free courses stay 0.
CREATE TABLE tuition (
 course_id TEXT PRIMARY KEY, cents INTEGER CHECK(cents IS NULL OR cents >= 0), updated_at INTEGER NOT NULL
);

CREATE TABLE applications (
 id TEXT PRIMARY KEY, created_at INTEGER NOT NULL,
 name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '',
 age_band TEXT NOT NULL CHECK(age_band IN ('7-12','13-17','18+')),
 guardian_name TEXT NOT NULL DEFAULT '', guardian_email TEXT NOT NULL DEFAULT '',
 guardian_consent INTEGER NOT NULL DEFAULT 0,
 course_id TEXT NOT NULL, goal TEXT NOT NULL DEFAULT '',
 wants_support INTEGER NOT NULL DEFAULT 0,
 status TEXT NOT NULL DEFAULT 'submitted' CHECK(status IN ('submitted','admitted','declined'))
);

CREATE TABLE students (
 id TEXT PRIMARY KEY, number TEXT NOT NULL UNIQUE, application_id TEXT NOT NULL UNIQUE REFERENCES applications(id),
 name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, age_band TEXT NOT NULL,
 code_digest TEXT NOT NULL, created_at INTEGER NOT NULL,
 status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','withdrawn','graduated'))
);

CREATE TABLE sessions (
 digest TEXT PRIMARY KEY, student_id TEXT NOT NULL REFERENCES students(id), expires_at INTEGER NOT NULL
);
CREATE INDEX session_expiry ON sessions(expires_at);

CREATE TABLE enrollments (
 id TEXT PRIMARY KEY, student_id TEXT NOT NULL REFERENCES students(id), course_id TEXT NOT NULL,
 created_at INTEGER NOT NULL, tuition_cents INTEGER NOT NULL DEFAULT 0,
 status TEXT NOT NULL DEFAULT 'enrolled' CHECK(status IN ('enrolled','completed','withdrawn')),
 completed_at INTEGER, UNIQUE(student_id, course_id)
);

-- Best score per unit; a unit is mastered at 80 or above.
CREATE TABLE mastery (
 enrollment_id TEXT NOT NULL REFERENCES enrollments(id), unit INTEGER NOT NULL CHECK(unit >= 1),
 score INTEGER NOT NULL CHECK(score BETWEEN 0 AND 100), attempts INTEGER NOT NULL DEFAULT 1,
 updated_at INTEGER NOT NULL, PRIMARY KEY(enrollment_id, unit)
);

CREATE TABLE certificates (
 code TEXT PRIMARY KEY, enrollment_id TEXT NOT NULL UNIQUE REFERENCES enrollments(id),
 student_name TEXT NOT NULL, course_id TEXT NOT NULL, course_title TEXT NOT NULL, issued_at INTEGER NOT NULL,
 root TEXT NOT NULL UNIQUE, anchor_tx TEXT, anchor_chain INTEGER,
 status TEXT NOT NULL DEFAULT 'valid' CHECK(status IN ('valid','revoked'))
);

-- Financing ------------------------------------------------------------
-- Plans are interest-free, fee-free and at most 4 payments.
CREATE TABLE plans (
 id TEXT PRIMARY KEY, enrollment_id TEXT NOT NULL UNIQUE REFERENCES enrollments(id),
 total_cents INTEGER NOT NULL CHECK(total_cents >= 0), installments INTEGER NOT NULL CHECK(installments BETWEEN 1 AND 4),
 created_at INTEGER NOT NULL
);
CREATE TABLE plan_items (
 plan_id TEXT NOT NULL REFERENCES plans(id), seq INTEGER NOT NULL, due_at INTEGER NOT NULL,
 cents INTEGER NOT NULL CHECK(cents >= 0), PRIMARY KEY(plan_id, seq)
);

-- Money in: student payments, grants, employer sponsors, AfroKoin-funded scholarships.
CREATE TABLE ledger (
 id TEXT PRIMARY KEY, enrollment_id TEXT NOT NULL REFERENCES enrollments(id),
 kind TEXT NOT NULL CHECK(kind IN ('payment','grant','sponsor','afk_scholarship','refund')),
 cents INTEGER NOT NULL CHECK(cents > 0), source TEXT NOT NULL DEFAULT '', reference TEXT NOT NULL DEFAULT '',
 evidence_root TEXT, created_at INTEGER NOT NULL
);

-- Student loans are not offered until a lender licence and legal review are in place.
CREATE TABLE loan_interest (
 id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, course_id TEXT NOT NULL, created_at INTEGER NOT NULL
);

CREATE TABLE audit (
 id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, actor TEXT NOT NULL, action TEXT NOT NULL, detail TEXT NOT NULL
);

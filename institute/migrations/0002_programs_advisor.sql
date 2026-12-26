-- Every student gets Ezmerelda as advisor; program certificates are issued
-- automatically when every course in a program is complete.
ALTER TABLE students ADD COLUMN advisor TEXT NOT NULL DEFAULT 'Ezmerelda';

CREATE TABLE program_certificates (
 code TEXT PRIMARY KEY, student_id TEXT NOT NULL REFERENCES students(id), program_id TEXT NOT NULL,
 student_name TEXT NOT NULL, program_title TEXT NOT NULL, issued_at INTEGER NOT NULL, root TEXT NOT NULL UNIQUE,
 status TEXT NOT NULL DEFAULT 'valid' CHECK(status IN ('valid','revoked')),
 UNIQUE(student_id, program_id)
);

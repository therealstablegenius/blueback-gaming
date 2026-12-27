import {DatabaseSync,backup} from 'node:sqlite';
import {mkdir,chmod} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {createHash,randomBytes} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

// Restore only into a fresh directory. Never overwrite any running store.
export async function restore(source,destination){
  await mkdir(destination,{mode:0o700});
  for(const file of ['institute.sqlite','coursework.sqlite']){
    const input=new DatabaseSync(join(source,file),{readOnly:true});
    const output=join(destination,file);
    try {await backup(input,output)} finally {input.close()}
    await chmod(output,0o600);
    const db=new DatabaseSync(output);
    try{
      assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
      assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);
      db.exec('DELETE FROM sessions');
      if(file==='coursework.sqlite'){
        db.exec("DELETE FROM challenges; UPDATE outbox SET state='held' WHERE state='pending'; UPDATE settings SET value='closed' WHERE name='beta'");
        db.prepare('SELECT version,score FROM work LIMIT 1').all();
        db.prepare('SELECT id,earned FROM awards LIMIT 1').all();
      }else db.prepare('SELECT id FROM students LIMIT 1').all();
    }finally{db.close()}
  }
  const check=new DatabaseSync(join(destination,'coursework.sqlite'),{readOnly:true});
  try{
    check.prepare('ATTACH DATABASE ? AS registrar').run(join(resolve(destination),'institute.sqlite'));
    assert.equal(check.prepare('SELECT COUNT(*) n FROM roster r LEFT JOIN registrar.students s ON s.id=r.student WHERE s.id IS NULL').get().n,0);
  }finally{check.close()}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const [, ,cmd,a,b]=process.argv;
  if(cmd==='restore-check') await restore(a,b);
  else if(cmd==='staff'){
    assert.ok(process.stdout.isTTY,'Use a private interactive terminal, never a job log.');
    assert.ok(/^[a-z][a-z0-9._-]{2,60}$/i.test(a)&&['admin','instructor','advisor'].includes(b));
    const key=randomBytes(32).toString('hex');
    console.log('Deliver privately once to '+a+'\n'+key);
    console.log('Add this object to BU_STAFF_JSON\n'+JSON.stringify({login:a,role:b,digest:createHash('sha256').update(key).digest('hex')}));
  }else throw Error('Use staff LOGIN ROLE or restore-check SOURCE NEW_DESTINATION');
}

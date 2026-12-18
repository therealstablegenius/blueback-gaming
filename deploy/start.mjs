import {spawn} from 'node:child_process';
const app=spawn(process.execPath,['local.mjs'],{env:{...process.env,CASINO_ASSETS_DIR:'dist-casino'},stdio:'inherit'});
for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>app.kill(sig));
app.on('exit',code=>process.exitCode=code??1);

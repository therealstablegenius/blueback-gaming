export const RELEASE='3.0.0';
export const NODE_SCHEMA=[
"CREATE TABLE IF NOT EXISTS fleet_nodes(id TEXT PRIMARY KEY,label TEXT NOT NULL,created INTEGER NOT NULL,pair_expires INTEGER NOT NULL,browser_pair TEXT,agent_pair TEXT,browser_token TEXT UNIQUE,agent_token TEXT UNIQUE,browser_seen INTEGER,agent_seen INTEGER,browser_telemetry TEXT,agent_telemetry TEXT,ota_epoch INTEGER NOT NULL DEFAULT 0,ota_applied INTEGER NOT NULL DEFAULT 0,revoked INTEGER NOT NULL DEFAULT 0)",
"CREATE TABLE IF NOT EXISTS fleet_spins(spin_id TEXT PRIMARY KEY REFERENCES machine_journal(spin_id),node_id TEXT NOT NULL REFERENCES fleet_nodes(id))",
"CREATE TABLE IF NOT EXISTS fleet_samples(seq INTEGER PRIMARY KEY AUTOINCREMENT,node_id TEXT NOT NULL REFERENCES fleet_nodes(id),kind TEXT NOT NULL,reported INTEGER NOT NULL,telemetry TEXT NOT NULL)",
"CREATE INDEX IF NOT EXISTS fleet_spins_node ON fleet_spins(node_id)",
"CREATE INDEX IF NOT EXISTS fleet_samples_time ON fleet_samples(reported)",
"CREATE INDEX IF NOT EXISTS fleet_samples_node ON fleet_samples(node_id,reported)",
"CREATE TABLE IF NOT EXISTS fleet_commands(key TEXT PRIMARY KEY,node_id TEXT NOT NULL,kind TEXT NOT NULL,created INTEGER NOT NULL,epoch INTEGER NOT NULL)"
];
const int=(n:any,min:number,max:number)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
export function telemetryValid(x:any,kind:'browser'|'agent'){
 if(!x||typeof x!=='object'||Array.isArray(x)||typeof x.release!=='string'||!/^\d+\.\d+\.\d+$/.test(x.release)||!int(x.uptimeSec,0,2147483647))return false;
 if(kind==='browser')return ['appliedEpoch,height,release,uptimeSec,width','appliedEpoch,displayMode,height,platform,release,uptimeSec,width'].includes(Object.keys(x).sort().join(','))&&(x.platform===undefined||['ios','android','desktop','other'].includes(x.platform))&&(x.displayMode===undefined||['standalone','browser'].includes(x.displayMode))&&int(x.width,1,16384)&&int(x.height,1,16384)&&int(x.appliedEpoch,0,Number.MAX_SAFE_INTEGER);
 const vals=x.sensors,numeric=(v:any,min:number,max:number)=>v===null||typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
 return Object.keys(x).sort().join(',')==='diskFreeMiB,memAvailableMiB,release,sensors,uptimeSec'&&numeric(x.diskFreeMiB,0,100000000)&&numeric(x.memAvailableMiB,0,100000000)&&vals&&
 Object.keys(vals).sort().join(',')==='cabinetTempC,cpuTempC,doorOpen,humidityPct,underVoltage,vibrationRms'&&
 numeric(vals.cpuTempC,-40,150)&&numeric(vals.cabinetTempC,-40,100)&&numeric(vals.humidityPct,0,100)&&numeric(vals.vibrationRms,0,100000)&&
 (vals.doorOpen===null||typeof vals.doorOpen==='boolean')&&(vals.underVoltage===null||typeof vals.underVoltage==='boolean');
}

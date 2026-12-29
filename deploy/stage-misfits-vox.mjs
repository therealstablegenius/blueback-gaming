// Stage the existing engine from its canonical repo paths. Never duplicate the engine in source.
import {cpSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
export function stageMisfitsVox(repo,out){
 const dest=join(out,'misfits-vox');
 const pair=join(repo,'axiom0-casino','floor','speech','ezmerelda');
 const engine=join(repo,'packages','aerospace-speech-engine','src');
 mkdirSync(join(dest,'ezmerelda'),{recursive:true});
 mkdirSync(join(dest,'engine','src'),{recursive:true});
 for(const f of ['ezmerelda-host-core.js','ezmerelda-stack.js','conversation.js','duo.js','fallback-lines.js','persona.js','ollama-bridge.js','ziggy-voice.js','ziggy.js'])
   cpSync(join(pair,f),join(dest,'ezmerelda',f));
 for(const f of ['index.js','AerospaceSpeechSuite.js','AviationTextNormalizer.js','SpeechArbitrator.js','ARKitFacialRigDriver.js','VoiceCloneCalibrator.js','TelemetryGestureBridge.js','SpatialCrowdChatterDirector.js','WebRTCSpatialVoiceRelay.js','WebRTCMeshVoiceClient.js','SpatialAcousticOcclusion.js','AerospaceAudioHUD.js'])
   cpSync(join(engine,f),join(dest,'engine','src',f));
}

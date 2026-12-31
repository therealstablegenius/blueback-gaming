export {
  AerospaceSpeechSuite,
  StaticPronunciationTrie,
  VOICE_PRESETS,
  PH,
  CHANNEL_OWNER,
  sanitizeVoiceDNA
} from './AerospaceSpeechSuite.js';

export { AviationTextNormalizer } from './AviationTextNormalizer.js';
// Fixed-edition integration layer (FIXLOG FE-11)
export { SpeechArbitrator, SPEECH_PRIORITY } from './SpeechArbitrator.js';
export { ARKitFacialRigDriver } from './ARKitFacialRigDriver.js';
export { VoiceCloneCalibrator } from './VoiceCloneCalibrator.js';
export { TelemetryGestureBridge, TELEM_ALERT } from './TelemetryGestureBridge.js';
export { SpatialCrowdChatterDirector } from './SpatialCrowdChatterDirector.js';
export { WebRTCSpatialVoiceRelay } from './WebRTCSpatialVoiceRelay.js';
export { WebRTCMeshVoiceClient } from './WebRTCMeshVoiceClient.js';
export { SpatialAcousticOcclusion } from './SpatialAcousticOcclusion.js';
export { AerospaceAudioHUD } from './AerospaceAudioHUD.js';

// Original development-only server voice authorization policy. No media or microphone.
// No stored tokens, raw audio, provider, GPS, or durable voice consent.
export function newVoicePreference() {
  return {seq:0,enabled:false,muted:false};
}

export function validVoicePreference(p) {
  return !!p && typeof p==='object' && !Array.isArray(p) &&
    Object.keys(p).length===3 && ['seq','enabled','muted'].every(k=>Object.hasOwn(p,k)) &&
    Number.isSafeInteger(p.seq) && p.seq>=0 && p.seq<Number.MAX_SAFE_INTEGER &&
    typeof p.enabled==='boolean' && typeof p.muted==='boolean';
}

export function voiceControl(current,body) {
  if(!validVoicePreference(current)) throw Object.assign(new Error('voice_state_unavailable'),{status:503,code:'voice_state_unavailable'});
  if(!validVoicePreference(body)||body.seq===0) throw Object.assign(new Error('invalid_voice_preference'),{status:400,code:'invalid_voice_preference'});
  // A higher revision supersedes an in-flight older request, even when delivery is reordered.
  if(body.seq<current.seq) throw Object.assign(new Error('voice_sequence_retired'),{status:409,code:'voice_sequence_retired'});
  if(body.seq===current.seq){
    if(body.enabled!==current.enabled||body.muted!==current.muted) throw Object.assign(new Error('voice_sequence_conflict'),{status:409,code:'voice_sequence_conflict'});
    return current;
  }
  return {seq:body.seq,enabled:body.enabled,muted:body.muted};
}

export function voiceView(own,peer,selfPosition,peerPosition) {
  const self=validVoicePreference(own)?own:newVoicePreference();
  // Only pass trusted, current server positions and live session preferences.
  // The two-cell Manhattan threshold is a synthetic unit, not GPS or metres.
  const cell=p=>p && Number.isInteger(p.x)&&p.x>=0&&p.x<=7&&Number.isInteger(p.z)&&p.z>=0&&p.z<=7&&p.blocked===false;
  const available=self.enabled && validVoicePreference(peer) && peer.enabled &&
    cell(selfPosition)&&cell(peerPosition) &&
    Math.abs(selfPosition.x-peerPosition.x)+Math.abs(selfPosition.z-peerPosition.z)<=2;
  return {
    fictional:true,transport:'disabled',seq:self.seq,enabled:self.enabled,muted:self.muted,
    canSend:!!(available&&!peer.muted),canReceive:!!(available&&!self.muted)
  };
}

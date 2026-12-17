// Create or resume only from a gesture. Suspended iOS audio is best effort.
export class Chime {
  private context?:AudioContext;
  enable() {
    try {
      this.context??=new AudioContext();
      void this.context.resume().catch(()=>{});
    } catch { /* Audio is optional. */ }
  }
  play() {
    const audio=this.context;
    if (audio?.state!=="running") return;
    for (const [frequency,delay] of [[523.25,0],[659.25,.21],[783.99,.42]]) {
      const tone=audio.createOscillator();
      const gain=audio.createGain();
      const start=audio.currentTime+delay;
      tone.frequency.value=frequency;
      gain.gain.setValueAtTime(.0001,start);
      gain.gain.exponentialRampToValueAtTime(.07,start+.04);
      gain.gain.exponentialRampToValueAtTime(.0001,start+.95);
      tone.connect(gain).connect(audio.destination);
      tone.start(start);
      tone.stop(start+1);
    }
  }
  close() {
    void this.context?.close().catch(()=>{});
    this.context=undefined;
  }
}

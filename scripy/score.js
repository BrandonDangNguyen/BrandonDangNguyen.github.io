// A quiet, locally synthesized score. Nothing plays until the visitor opts in.
export function score(button, activeAct) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) { button.hidden = true; return; }
  let audio, master, enabled = false, timer, bar = 0;
  const chords = [
    [38,45,50,53,57,64], [34,41,50,53,60,65], [41,48,53,57,60,67],
    [36,43,48,52,55,62], [41,48,53,57,60,65]
  ];
  function tone(note, volume, start, attack, length, cents = 0) {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.frequency.value = 440 * 2 ** ((note - 69) / 12);
    oscillator.detune.value = cents;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + attack);
    gain.gain.exponentialRampToValueAtTime(.00001, start + length);
    oscillator.connect(gain).connect(master);
    oscillator.start(start);
    oscillator.stop(start + length + .1);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }
  function phrase() {
    if (!enabled || document.hidden) return;
    const notes = chords[activeAct()];
    const now = audio.currentTime;
    notes.forEach((note, i) => {
      tone(note, .063 / (1 + i * .45), now + .16*i, 3.5, 16);
      tone(note, .038 / (1 + i * .45), now + .21*i, 4, 16, 4);
    });
    const bell = notes[3 + bar++ % 3] + 12;
    tone(bell, .035, now + .15, .22, 7);
    tone(bell + 12, .008, now + .15, .09, 3);
    tone(notes[5] + 7, .012, now + 2.3, .33, 5);
    timer = setTimeout(phrase, 6500);
  }
  async function update() {
    clearTimeout(timer);
    if (!audio) return;
    if (enabled && !document.hidden) {
      try {
        await audio.resume();
        if (!enabled || document.hidden) return;
        master.gain.setTargetAtTime(.44, audio.currentTime, .48);
        phrase();
      } catch { enabled = false; }
    } else {
      master.gain.setTargetAtTime(0, audio.currentTime, .08);
      timer = setTimeout(() => audio.suspend(), 480);
    }
    button.setAttribute('aria-pressed',String(enabled));
    button.querySelector('#sound-state').textContent = enabled ? 'on' : 'off';
  }
  button.onclick = () => {
    if (!audio) {
      try {
        audio = new Audio();
        master = audio.createGain();
        master.gain.value = 0;
        master.connect(audio.destination);
      } catch { button.hidden = true; return; }
    }
    enabled = !enabled;
    update();
  };
  document.addEventListener('visibilitychange', update);
}

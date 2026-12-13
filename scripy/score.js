// The page and the film share one opt-in score. No audio is downloaded.
export function score(button, activeAct) {
  const filmButton = document.querySelector('.film-sound');
  const Audio = window.AudioContext || window.webkitAudioContext;
  const unavailable = () => { button.hidden = filmButton.hidden = true; };
  if (!Audio) { unavailable(); return () => {}; }

  const chords = [
    [38,45,50,53,57,64], [34,41,50,53,60,65], [41,48,53,57,60,67],
    [36,43,48,52,55,62], [41,48,53,57,60,65]
  ];
  const melody = [[64,69,65], [65,62,60], [72,69,67,72], [64,67,64], [69,72,77]];
  let audio, master, timer, bus, generation = 0;
  let enabled = false, filmAct = null, paused = false, bar = 0;
  function tone(note, volume, start, attack, length, cents = 0) {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.frequency.value = 440 * 2 ** ((note - 69) / 12);
    oscillator.detune.value = cents;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + attack);
    gain.gain.exponentialRampToValueAtTime(.00001, start + length);
    oscillator.connect(gain).connect(bus);
    oscillator.start(start);
    oscillator.stop(start + length + .1);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }
  function phrase() {
    if (!enabled || document.hidden || paused) return;
    const act = filmAct ?? activeAct();
    const now = audio.currentTime;
    const notes = chords[act];
    notes.forEach((note, i) => {
      tone(note, .062 / (1 + i * .45), now + .16*i, 3.5, 16);
      tone(note, .035 / (1 + i * .45), now + .21*i, 4, 16, 4);
    });
    const motif = melody[act];
    const count = filmAct === null ? 1 : motif.length;
    for (let i = 0; i < count; i++) {
      const note = motif[(i + bar) % motif.length];
      const beat = now + .18 + [0,1.8,3.1,4.4][i];
      const strength = .044 / (1 + i*.35);
      tone(note, strength, beat, .09, 7);
      tone(note+12, strength*.23, beat, .045, 3);
      tone(note+19, strength*.11, beat, .025, 1.9);
      tone(note, strength*.20, beat+.49, .11, 4, -2);
    }
    bar++;
    timer = setTimeout(phrase, 6500);
  }
  function label() {
    for (const el of [button,filmButton]) el.setAttribute('aria-pressed',String(enabled));
    button.querySelector('#sound-state').textContent = enabled ? 'on' : 'off';
    filmButton.title = enabled ? 'Mute' : 'Sound on';
  }
  async function update() {
    clearTimeout(timer);
    const request = ++generation;
    if (!audio) return;
    if (bus) {
      const previous = bus;
      previous.gain.setTargetAtTime(0, audio.currentTime, .07);
      setTimeout(() => previous.disconnect(), 460);
      bus = null;
    }
    if (enabled && !document.hidden && !paused) {
      try {
        await audio.resume();
        if (request !== generation) return;
        bus = audio.createGain();
        bus.connect(master);
        phrase();
      } catch { enabled = false; label(); }
    } else {
      timer = setTimeout(() => audio.suspend(), 480);
    }
  }
  function toggle() {
    if (!audio) {
      try {
        audio = new Audio();
        master = audio.createGain();
        master.gain.value = .43;
        master.connect(audio.destination);
      } catch { unavailable(); return; }
    }
    enabled = !enabled;
    label();
    update();
  }
  button.onclick = filmButton.onclick = toggle;
  document.addEventListener('visibilitychange', update);
  return (index,hold) => {
    if (filmAct === index && paused === hold) return;
    filmAct = index;
    paused = hold;
    bar = 0;
    update();
  };
}

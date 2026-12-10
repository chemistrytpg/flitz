export function beep() {
  try {
    const A = new (window.AudioContext || (window as any).webkitAudioContext)();
    const o = A.createOscillator(), g = A.createGain();
    o.frequency.value = 880; g.gain.value = 0.05;
    o.connect(g); g.connect(A.destination); o.start(); o.stop(A.currentTime + 0.12);
  } catch { /* kein Audio */ }
}

let context: AudioContext | undefined;
let sample: Promise<AudioBuffer> | undefined;
let lastPlayed = 0;

export function enableNotificationAudio() {
  if (!import.meta.client || !window.AudioContext) return;
  context ??= new AudioContext();
  if (context.state === 'suspended') void context.resume().catch(() => undefined);
}

export async function playNotificationSound() {
  const audio = context;
  if (!audio || audio.state !== 'running' || Date.now() - lastPlayed < 650) return;
  lastPlayed = Date.now();
  try {
    sample ??= fetch('/audio/notification.wav').then(async response => {
      if (!response.ok) throw new Error('Notification sound unavailable');
      return audio.decodeAudioData(await response.arrayBuffer());
    });
    const buffer = await sample;
    const source = audio.createBufferSource();
    const gain = audio.createGain();
    source.buffer = buffer;
    gain.gain.value = .36;
    source.connect(gain).connect(audio.destination);
    source.onended = () => { source.disconnect(); gain.disconnect(); };
    source.start();
  } catch { sample = undefined; }
}

export async function previewNotificationSound() {
  enableNotificationAudio();
  if (context?.state === 'suspended') await context.resume().catch(() => undefined);
  await playNotificationSound();
}

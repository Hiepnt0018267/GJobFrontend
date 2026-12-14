const NOTE_VOLUME = 0.035

type BrowserWindowWithWebkitAudio = Window & typeof globalThis & {
  webkitAudioContext?: typeof AudioContext
}

let audioContext: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (audioContext && audioContext.state !== 'closed') return audioContext

  const AudioContextConstructor = window.AudioContext
    ?? (window as BrowserWindowWithWebkitAudio).webkitAudioContext
  if (!AudioContextConstructor) return null

  audioContext = new AudioContextConstructor()
  return audioContext
}

function scheduleNote(
  context: AudioContext,
  frequency: number,
  startsAt: number,
  duration: number,
  volume: number,
) {
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  const endsAt = startsAt + duration

  oscillator.type = 'sine'
  oscillator.frequency.setValueAtTime(frequency, startsAt)
  gain.gain.setValueAtTime(0.0001, startsAt)
  gain.gain.exponentialRampToValueAtTime(volume, startsAt + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, endsAt)
  oscillator.connect(gain)
  gain.connect(context.destination)
  oscillator.start(startsAt)
  oscillator.stop(endsAt + 0.02)
  oscillator.addEventListener('ended', () => {
    oscillator.disconnect()
    gain.disconnect()
  }, { once: true })
}

export function shouldPlayNotificationSound(previousCount: number | null, nextCount: number): boolean {
  return previousCount !== null && nextCount > previousCount
}

export async function enableNotificationSound(): Promise<boolean> {
  const context = getAudioContext()
  if (!context) return false
  if (context.state === 'running') return true

  try {
    await context.resume()
  } catch {
    // Browser autoplay policy may keep audio suspended until a later interaction.
  }
  return (context.state as AudioContextState) === 'running'
}

export function playNotificationSound(): void {
  const context = getAudioContext()
  if (!context || context.state !== 'running') return

  const startsAt = context.currentTime + 0.01
  scheduleNote(context, 784, startsAt, 0.24, NOTE_VOLUME)
  scheduleNote(context, 1046.5, startsAt + 0.1, 0.32, NOTE_VOLUME * 0.82)
}

let connectSoundBlobUrl: string | null = null

function createConnectGlassChimeWavUrl(): string | null {
  if (typeof window === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
    return null
  }
  if (connectSoundBlobUrl) return connectSoundBlobUrl

  const sampleRate = 44_100
  const durationSec = 0.45
  const totalSamples = Math.floor(sampleRate * durationSec)
  const buffer = new ArrayBuffer(44 + totalSamples * 2)
  const view = new DataView(buffer)

  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) {
      view.setUint8(offset + i, text.charCodeAt(i))
    }
  }

  // Standard 16-bit Mono PCM WAV header
  writeAscii(0, 'RIFF')
  view.setUint32(4, 36 + totalSamples * 2, true)
  writeAscii(8, 'WAVE')
  writeAscii(12, 'fmt ')
  view.setUint32(16, 16, true) // PCM chunk size
  view.setUint16(20, 1, true) // PCM format
  view.setUint16(22, 1, true) // Mono
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true) // Byte rate
  view.setUint16(32, 2, true) // Block align
  view.setUint16(34, 16, true) // Bits per sample
  writeAscii(36, 'data')
  view.setUint32(40, totalSamples * 2, true)

  const noteSample = (t: number, start: number, freq: number, decay: number, gain: number, shimmer: number) => {
    const dt = t - start
    if (dt < 0) return 0
    const attack = Math.min(1, dt / 0.006)
    const env = attack * Math.exp(-decay * dt)
    const fundamental = Math.sin(2 * Math.PI * freq * dt)
    const overtone = Math.sin(2 * Math.PI * freq * 2 * dt) * shimmer
    return (fundamental + overtone) * env * gain
  }

  for (let i = 0; i < totalSamples; i += 1) {
    const t = i / sampleRate
    // Slack / Telegram-inspired bright glassy two-note chime (F#6 -> B6)
    const s1 = noteSample(t, 0.005, 1479.98, 13.5, 0.42, 0.2)
    const s2 = noteSample(t, 0.095, 1975.53, 9.5, 0.45, 0.18)
    const mixed = Math.max(-0.95, Math.min(0.95, s1 + s2))
    view.setInt16(44 + i * 2, Math.round(mixed * 32767), true)
  }

  connectSoundBlobUrl = URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }))
  return connectSoundBlobUrl
}

function scheduleConnectGlassChime(context: AudioContext): void {
  const t0 = context.currentTime + 0.015

  // Note 1: F#6 (1480 Hz) + delicate glass shimmer overtone
  scheduleNote(context, 1479.98, t0, 0.2, 0.25)
  scheduleNote(context, 2959.96, t0, 0.1, 0.05)

  // Note 2: B6 (1975.5 Hz) + delicate glass shimmer overtone
  const t1 = t0 + 0.09
  scheduleNote(context, 1975.53, t1, 0.3, 0.28)
  scheduleNote(context, 3951.07, t1, 0.14, 0.045)
}

async function playConnectWav(): Promise<boolean> {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return false
  const url = createConnectGlassChimeWavUrl()
  if (!url) return false
  try {
    const audio = new Audio(url)
    audio.volume = 0.8
    await audio.play()
    return true
  } catch {
    return false
  }
}

/**
 * Crisp Slack / Telegram-inspired glassy two-note chime:
 * Uses native HTMLAudioElement WAV playback first for maximum cross-browser/Windows reliability,
 * with Web Audio API fallback.
 */
export function playConnectMessageSound(): void {
  if (typeof window === 'undefined') return

  void playConnectWav().then((played) => {
    if (played) return
    const context = getAudioContext()
    if (!context) return
    if (context.state === 'running') {
      scheduleConnectGlassChime(context)
      return
    }
    void context
      .resume()
      .then(() => {
        if (context.state === 'running') {
          scheduleConnectGlassChime(context)
        }
      })
      .catch(() => {
        // Autoplay policy may block playback before the first user interaction.
      })
  })
}

/**
 * Guaranteed user-gesture preview for the "Bấm để nghe thử" button.
 */
export async function previewConnectMessageSound(): Promise<boolean> {
  const playedWav = await playConnectWav()
  if (playedWav) return true

  const context = getAudioContext()
  if (!context) return false

  if (context.state !== 'running') {
    try {
      await context.resume()
    } catch {
      return false
    }
  }
  if (context.state !== 'running') return false
  scheduleConnectGlassChime(context)
  return true
}

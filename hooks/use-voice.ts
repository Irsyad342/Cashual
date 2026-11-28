'use client'

import { useCallback, useRef, useState } from 'react'

type SpeechRecognitionLike = {
  lang: string
  interimResults: boolean
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onend: (() => void) | null
  onerror: (() => void) | null
  start: () => void
}

/**
 * Voice input (speech-to-text) berbahasa Indonesia via Web Speech API.
 * Dipakai di halaman tambah transaksi & pencarian.
 */
export function useVoice(onResult: (text: string) => void) {
  const [listening, setListening] = useState(false)
  const recRef = useRef<SpeechRecognitionLike | null>(null)
  const supported =
    typeof window !== 'undefined' &&
    ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)

  const start = useCallback(() => {
    if (!supported || listening) return
    const Ctor =
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike; SpeechRecognition?: new () => SpeechRecognitionLike })
        .webkitSpeechRecognition ??
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition
    if (!Ctor) return
    const rec = new Ctor()
    rec.lang = 'id-ID'
    rec.interimResults = false
    rec.onresult = (e) => {
      const text = e.results?.[0]?.[0]?.transcript ?? ''
      if (text) onResult(text)
    }
    rec.onend = () => setListening(false)
    rec.onerror = () => setListening(false)
    recRef.current = rec
    rec.start()
    setListening(true)
  }, [supported, listening, onResult])

  const stop = useCallback(() => {
    recRef.current = null
    setListening(false)
  }, [])

  return { listening, supported, start, stop }
}

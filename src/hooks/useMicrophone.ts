"use client"

import { useState, useCallback, useRef } from 'react'

export function useMicrophone(onResult: (text: string) => void) {
    const [isListening, setIsListening] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const recognitionRef = useRef<any>(null)

    const startListening = useCallback(() => {
        if (typeof window === 'undefined') return

        const SpeechRecognition =
            (window as any).SpeechRecognition ||
            (window as any).webkitSpeechRecognition

        if (!SpeechRecognition) {
            setError('Speech recognition not supported in this browser.')
            return
        }

        const recognition = new SpeechRecognition()
        recognitionRef.current = recognition

        recognition.continuous = false
        recognition.interimResults = false
        recognition.lang = 'en-US'

        recognition.onstart = () => {
            setIsListening(true)
            setError(null)
        }

        recognition.onresult = (event: any) => {
            const transcript = event.results[0][0].transcript
            onResult(transcript)
            setIsListening(false)
        }

        recognition.onerror = (event: any) => {
            setError(`Mic error: ${event.error}`)
            setIsListening(false)
        }

        recognition.onend = () => {
            setIsListening(false)
        }

        recognition.start()
    }, [onResult])

    const stopListening = useCallback(() => {
        recognitionRef.current?.stop()
        setIsListening(false)
    }, [])

    return {
        isListening,
        error,
        startListening,
        stopListening,
    }
}

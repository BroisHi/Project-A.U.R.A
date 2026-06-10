import { useCallback } from "react";

export function useTTS(agent: "moon" | "chen") {
  const speak = useCallback((text: string) => {
    try {
      // Use Web Speech API for text-to-speech
      if (!("speechSynthesis" in window)) {
        console.error("Web Speech API not supported");
        return;
      }

      // Cancel any ongoing speech
      window.speechSynthesis.cancel();

      // Sanitize text by removing asterisks so that speech synthesis does not read out "asterisk"
      const cleanedText = text.replace(/\*/g, "");
      const utterance = new SpeechSynthesisUtterance(cleanedText);
      
      // Set voice properties for agent personality
      if (agent === "moon") {
        utterance.rate = 1.15;
        utterance.pitch = 1.15;
      } else {
        // Chen should remain male and slightly slower
        utterance.rate = 1.05;
        utterance.pitch = 0.95;
      }
      utterance.volume = 1.0;
      utterance.lang = "en-US";

      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        const candidateVoiceNames = agent === "moon"
          ? [
              "Google UK English Male",
              "Microsoft David Desktop - English (United States)",
              "Alex",
              "Daniel",
            ]
          : [
              "Google US English Male",
              "Google UK English Male",
              "Microsoft David Desktop - English (United States)",
              "Daniel",
            ];

        const selectedVoice = voices.find((voice) =>
          candidateVoiceNames.includes(voice.name)
        ) || voices.find((voice) => voice.lang.startsWith("en")) || voices[0];

        if (selectedVoice) {
          utterance.voice = selectedVoice;
        }
      }

      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.error("TTS error:", err);
    }
  }, [agent]);

  return { speak };
}

/**
 * Voice utilities - Using Web Speech API
 * ElevenLabs and Cartesia integrations have been removed.
 * Text-to-speech is now handled via the Web Speech API through the useTTS hook.
 */

export function stopSpeaking(): void {
  // Stop all speech synthesis
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }

  // Stop any playing audio elements (fallback)
  const audioElements = document.querySelectorAll("audio");
  audioElements.forEach((audio) => {
    audio.pause();
    audio.currentTime = 0;
  });
}
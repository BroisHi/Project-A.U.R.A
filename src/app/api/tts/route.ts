import { NextResponse } from "next/server";

/**
 * TTS endpoint - DEPRECATED
 * Text-to-speech is now handled client-side using Web Speech API.
 * This endpoint is kept for backwards compatibility but is no longer used.
 */
export async function POST() {
  return NextResponse.json(
    { error: "TTS is now handled client-side using Web Speech API" },
    { status: 400 }
  );
}

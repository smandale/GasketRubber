import { NextResponse } from "next/server";
import { isAudioVoiceEnabled } from "@/lib/voice/transcribeAudio";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    audioVoice: isAudioVoiceEnabled(),
  });
}

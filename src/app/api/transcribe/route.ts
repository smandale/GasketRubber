import { NextResponse } from "next/server";
import {
  MAX_AUDIO_BYTES,
  isAudioVoiceEnabled,
  transcribeAudio,
} from "@/lib/voice/transcribeAudio";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function clientIp(request: Request): string {
  const xf = request.headers.get("x-forwarded-for");
  if (xf) return xf.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip") || "unknown";
}

function refuseCrossSiteWrite(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return true;
  return false;
}

export async function POST(request: Request) {
  if (refuseCrossSiteWrite(request)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  if (!isAudioVoiceEnabled()) {
    return NextResponse.json(
      { status: "disabled", message: "audio voice disabled" },
      { status: 200 },
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json(
      { status: "rejected", message: "invalid body" },
      { status: 400 },
    );
  }

  const file = form.get("audio");
  if (!(file instanceof Blob)) {
    return NextResponse.json(
      { status: "rejected", message: "audio required" },
      { status: 400 },
    );
  }

  if (file.size > MAX_AUDIO_BYTES) {
    return NextResponse.json(
      { status: "rejected", message: "audio too large" },
      { status: 400 },
    );
  }

  const mimeType =
    (typeof (file as File).type === "string" && (file as File).type) ||
    String(form.get("mimeType") || "") ||
    "application/octet-stream";

  // Keep audio in memory for this request only — never write to disk.
  const buffer = new Uint8Array(await file.arrayBuffer());

  const result = await transcribeAudio({
    bytes: buffer,
    mimeType,
    ip: clientIp(request),
  });

  if (!result.ok) {
    const status =
      result.status === "rejected" ? 400 : result.status === "rate_limited" ? 429 : 200;
    return NextResponse.json(
      { status: result.status, message: result.message },
      { status },
    );
  }

  // Return only transcript + language. Do not log transcript or audio.
  return NextResponse.json({
    transcript: result.transcript,
    detectedLanguage: result.detectedLanguage,
  });
}

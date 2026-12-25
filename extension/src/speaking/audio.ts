/** Browser speech and recording for the Speaking interview. */

import type { InlineAudio } from "../drive/upload";

// Module-level reference: Chrome can garbage-collect a playing utterance and never fire onend.
let utterance: SpeechSynthesisUtterance;

/** Chrome loads its voices in the background, so the first call after opening the page may have to wait. */
export async function loadVoices() {
  if (!speechSynthesis.getVoices().length) {
    await new Promise((resolve) => {
      speechSynthesis.addEventListener("voiceschanged", resolve, { once: true });
      setTimeout(resolve, 1000);
    });
  }
  return speechSynthesis.getVoices();
}

/** Without a voice the browser uses its default one. */
export async function speak(text: string, voice: SpeechSynthesisVoice | undefined, signal: AbortSignal) {
  signal.throwIfAborted();
  const stop = () => speechSynthesis.cancel();
  signal.addEventListener("abort", stop);
  try {
    await new Promise<unknown>((resolve, reject) => {
      utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = voice?.lang ?? "en-US";
      utterance.voice = voice ?? null;
      utterance.onend = resolve;
      utterance.onerror = (e) =>
        reject(new Error(`Speech synthesis failed: ${e.error}`));
      speechSynthesis.speak(utterance);
    });
  } finally {
    signal.removeEventListener("abort", stop);
  }
  signal.throwIfAborted();
}

export async function recordAnswer(
  stream: MediaStream,
  seconds: number,
  signal: AbortSignal,
  onTick: (left: number) => void,
) {
  signal.throwIfAborted();
  const recorder = new MediaRecorder(stream);
  const chunks: Blob[] = [];
  const stop = () => {
    if (recorder.state !== "inactive") recorder.stop();
  };
  let left = seconds;
  let timer: ReturnType<typeof setInterval> | undefined;
  signal.addEventListener("abort", stop);
  try {
    await new Promise<unknown>((resolve, reject) => {
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = resolve;
      recorder.onerror = () => reject(new Error("Recording failed"));
      recorder.start();
      onTick(left);
      timer = setInterval(() => {
        left -= 1;
        onTick(left);
        if (left <= 0) stop();
      }, 1000);
    });
  } finally {
    clearInterval(timer);
    signal.removeEventListener("abort", stop);
  }
  signal.throwIfAborted();
  return new Blob(chunks, { type: recorder.mimeType });
}

export function blobToInlineData(blob: Blob): Promise<InlineAudio> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve({
        mimeType: blob.type.split(";")[0],
        data: (reader.result as string).split(",")[1],
      });
    reader.onerror = () => reject(new Error("Failed to read the recording"));
    reader.readAsDataURL(blob);
  });
}

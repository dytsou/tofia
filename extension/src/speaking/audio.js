/** Browser speech and recording for the Speaking interview. */

// Module-level reference: Chrome can garbage-collect a playing utterance and never fire onend.
let utterance;

/**
 * @param {string} text
 * @param {AbortSignal} signal
 */
export async function speak(text, signal) {
  signal.throwIfAborted();
  const stop = () => speechSynthesis.cancel();
  signal.addEventListener("abort", stop);
  try {
    await new Promise((resolve, reject) => {
      utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      // Chrome cuts off network voices after about 15 seconds, so prefer a local one.
      utterance.voice =
        speechSynthesis
          .getVoices()
          .find((v) => v.lang === "en-US" && v.localService) ?? null;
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

/**
 * @param {MediaStream} stream
 * @param {number} seconds
 * @param {AbortSignal} signal
 * @param {(left: number) => void} onTick
 * @returns {Promise<Blob>}
 */
export async function recordAnswer(stream, seconds, signal, onTick) {
  signal.throwIfAborted();
  const recorder = new MediaRecorder(stream);
  const chunks = [];
  const stop = () => {
    if (recorder.state !== "inactive") recorder.stop();
  };
  let left = seconds;
  let timer;
  signal.addEventListener("abort", stop);
  try {
    await new Promise((resolve, reject) => {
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

/**
 * @param {Blob} blob
 * @returns {Promise<{ mimeType: string, data: string }>}
 */
export function blobToInlineData(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve({
        mimeType: blob.type.split(";")[0],
        data: String(reader.result).split(",")[1],
      });
    reader.onerror = () => reject(new Error("Failed to read the recording"));
    reader.readAsDataURL(blob);
  });
}

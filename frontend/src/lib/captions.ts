/** A captions track that shows the transcript for the whole recording: there are no timestamps. */
export const transcriptTrack = (transcript: string) =>
  `data:text/vtt,${encodeURIComponent(
    `WEBVTT\n\n00:00.000 --> 10:00.000\n${transcript.replaceAll(/\s+/g, " ").trim()}\n`,
  )}`;

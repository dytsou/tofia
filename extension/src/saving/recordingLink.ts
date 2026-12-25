const LABEL = "Recording: ";

export const recordingLine = (url: string) => LABEL + url;

/** Drive links in a session block, with their UTF-16 positions. */
export const findRecordingLinks = (text: string) =>
  [...text.matchAll(/^Recording: (https:\/\/drive\.google\.com\/\S+)$/gm)].map((match) => ({
    url: match[1],
    start: match.index + LABEL.length,
    end: match.index + match[0].length,
  }));

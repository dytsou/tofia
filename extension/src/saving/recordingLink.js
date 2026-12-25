const LABEL = "Recording: ";

/** @param {string} url */
export const recordingLine = (url) => LABEL + url;

/**
 * Drive links in a session block, with their UTF-16 positions.
 * @param {string} text
 */
export const findRecordingLinks = (text) =>
  [...text.matchAll(/^Recording: (https:\/\/drive\.google\.com\/\S+)$/gm)].map((match) => ({
    url: match[1],
    start: match.index + LABEL.length,
    end: match.index + match[0].length,
  }));

/** The interviewers are too large for the script itself, so an interview downloads the one it shows. */
const FOLDER = `https://raw.githubusercontent.com/dytsou/tofia/v${GM_info.script.version}/extension/people/`;

/** @param {string} path @returns {Promise<ArrayBuffer>} */
export const readPeopleFile = (path) =>
  new Promise((resolve, reject) => {
    GM_xmlhttpRequest({
      url: FOLDER + path,
      responseType: "arraybuffer",
      timeout: 60_000,
      onload: (res) =>
        res.status === 200 ? resolve(res.response) : reject(new Error(`${path}: HTTP ${res.status}`)),
      onerror: () => reject(new Error(`${path}: network error`)),
      ontimeout: () => reject(new Error(`${path}: timeout`)),
    });
  });

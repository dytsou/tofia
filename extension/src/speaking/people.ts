/** The interviewers. Each has a folder in extension/people with a model and its textures. */
export type Gender = "female" | "male";

export const PEOPLE = {
  maya: "female",
  claire: "female",
  helen: "female",
  james: "male",
  kevin: "male",
  marcus: "male",
} as const satisfies Record<string, Gender>;

export type PersonId = keyof typeof PEOPLE;

/**
 * Browsers do not tell the gender of a voice, only its name. Known names, the most natural ones first,
 * for macOS, Windows, Edge, and Chrome's own voices.
 */
const VOICE_NAMES: Record<Gender, string[]> = {
  female: [
    ..."Ava Allison Zoe Joelle Noelle Susan Samantha Aria Jenny Michelle Emma Zira".split(" "),
    ..."Serena Kate Stephanie Karen Matilda Moira Fiona Tessa Hazel Catherine Linda Heera".split(" "),
    "Google US English",
    "Google UK English Female",
    ..."Shelley Sandy Flo Kathy".split(" "),
  ],
  male: [
    ..."Evan Nathan Tom Alex Aaron Guy Andrew Brian Christopher Eric Roger Steffan David Mark".split(" "),
    ..."Oliver Jamie Daniel Lee Rishi George Ryan James Richard Ravi".split(" "),
    "Google UK English Male",
    ..."Reed Eddy Rocko Ralph Fred".split(" "),
  ],
};

type Voice = Pick<SpeechSynthesisVoice, "name" | "lang" | "localService">;

/** Voice names have extras around them, such as "Microsoft David - English (United States)". */
const hasName = (voice: Voice, name: string) => new RegExp(String.raw`(^|Microsoft )${name}\b`).test(voice.name);

/** The best English voice of a gender, or undefined when none is known to be one. */
export function findVoice<V extends Voice>(voices: V[], gender: Gender): V | undefined {
  const english = voices.filter((voice) => /^en\b/.test(voice.lang));
  // Chrome cuts off network voices after about 15 seconds, so prefer a local one.
  for (const group of [english.filter((v) => v.localService), english]) {
    for (const name of VOICE_NAMES[gender]) {
      const found = group.find((voice) => hasName(voice, name));
      if (found) return found;
    }
  }
}

/**
 * Someone else than last time, and only someone this computer has a voice for.
 * Without any known voice it is a woman, as the usual default voices are female.
 */
export function choosePerson<V extends Voice>(voices: V[], previous?: PersonId, random = Math.random) {
  const speaking = { female: findVoice(voices, "female"), male: findVoice(voices, "male") };
  const nobodyKnown = !speaking.female && !speaking.male;
  const candidates = (Object.keys(PEOPLE) as PersonId[]).filter(
    (id) => id !== previous && (speaking[PEOPLE[id]] || (nobodyKnown && PEOPLE[id] === "female")),
  );
  const person = candidates[Math.floor(random() * candidates.length)];
  return { person, voice: speaking[PEOPLE[person]] };
}

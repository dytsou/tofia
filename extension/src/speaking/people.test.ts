import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { choosePerson, findVoice, PEOPLE, type PersonId } from "./people";

const voice = (name: string, lang = "en-US", localService = true) => ({ name, lang, localService });
const MAC = [voice("Samantha"), voice("Albert"), voice("Bad News"), voice("Daniel", "en-GB"), voice("Reed (English (United States))"), voice("Thomas", "fr-FR")];
const WINDOWS = [voice("Microsoft David - English (United States)"), voice("Microsoft Zira - English (United States)")];
const LINUX = [voice("Google US English", "en-US", false), voice("Google UK English Male", "en-GB", false)];

/** Everyone who can come up with these voices, with the voice they get. */
const everyone = (voices: ReturnType<typeof voice>[], previous?: PersonId) =>
  Array.from({ length: 60 }, (_, i) => choosePerson(voices, previous, () => i / 60));

describe("interviewers", () => {
  it("speak with a voice of their own gender", () => {
    const expected = [
      [MAC, "Samantha", "Daniel"],
      [WINDOWS, WINDOWS[1].name, WINDOWS[0].name],
      [LINUX, "Google US English", "Google UK English Male"],
    ] as const;
    for (const [voices, female, male] of expected) {
      const chosen = everyone([...voices]);
      assert.equal(new Set(chosen.map((c) => c.person)).size, Object.keys(PEOPLE).length);
      for (const { person, voice } of chosen) {
        assert.equal(voice?.name, PEOPLE[person] === "female" ? female : male);
      }
    }
  });

  it("come up only when there is a voice for them", () => {
    assert.ok(everyone([MAC[0]]).every(({ person }) => PEOPLE[person] === "female"));
    assert.ok(everyone([MAC[3]]).every(({ person }) => PEOPLE[person] === "male"));
    assert.ok(everyone([]).every(({ person, voice }) => PEOPLE[person] === "female" && !voice));
  });

  it("change every time", () => {
    assert.ok(everyone(MAC, "maya").every(({ person }) => person !== "maya"));
  });

  it("do not mistake other languages or parts of a name", () => {
    assert.equal(findVoice([voice("Samantha", "es-ES"), voice("Tomas")], "female"), undefined);
    assert.equal(findVoice([voice("Tomas")], "male"), undefined);
  });
});

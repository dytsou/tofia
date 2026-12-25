import type { QuestionType } from "../shared/timers";

export interface Task {
  section: string;
  name: string;
  detail: string;
  directions: string[];
}

/** What the test shows about each task. Times are in ../shared/timers.ts. */
export const TASKS: Record<QuestionType, Task> = {
  Email: {
    section: "Writing",
    name: "Write an Email",
    detail: "7 minutes",
    directions: [
      "You will read some information and use it to write an email.",
      "You will have 7 minutes to write the email.",
    ],
  },
  Academic: {
    section: "Writing",
    name: "Write for an Academic Discussion",
    detail: "10 minutes",
    directions: [
      "A professor has posted a question and students have responded. Write a post that contributes to the discussion.",
      "You will have 10 minutes to write. An effective response contains at least 100 words.",
    ],
  },
  Speaking: {
    section: "Speaking",
    name: "Take an Interview",
    detail: "4 questions, 45 seconds each",
    directions: [
      "An interviewer will introduce a topic and ask you 4 questions. You will hear each question once and will not see it.",
      "You will have 45 seconds to answer each question, with no time to prepare. Recording starts right after the question.",
    ],
  },
};

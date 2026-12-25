import type { QuestionType } from "../shared/timers";

/** Filled in under "Use my own question", so the user edits a working question instead of learning a format. */
export const EXAMPLES: Record<QuestionType, { help: string; text: string }> = {
  Email: {
    help: "Replace the example with your question. Keep the To: and Subject: lines on top.",
    text: `To: Professor Lee
Subject: Question about the group project

You are taking Professor Lee's biology class. One member of your project group has stopped replying to messages, and the project is due next week.

Write an email to Professor Lee. In your email, do the following:

• Explain the problem with your group
• Describe what you have already tried
• Ask for advice or suggest a solution`,
  },
  Academic: {
    help: "Replace the example with your question: the professor's post, then the students' posts.",
    text: `Your professor is teaching a class on education. Write a post responding to the professor's question.

Professor Diaz: Many universities now offer most of their courses online. Some people think this makes education fairer, while others believe students lose something important. Should universities offer most of their courses online? Why or why not?

Claire: I think they should. Online courses help students who work or live far away, and they can watch difficult lectures again.

Paul: I disagree. Students learn a lot by talking with classmates, and it is easy to lose motivation when you study alone at home.`,
  },
  Speaking: {
    help: "Replace the example with your questions. Keep 5 paragraphs with a blank line between them: the introduction, then 4 questions.",
    text: `Thank you for joining this study about daily travel. I would like to ask you a few questions about how you get around.

Think about the last time you had a very good or very bad trip on public transportation. What happened, and how did you feel?

Some people enjoy their daily trip because it gives them time to relax, while others find it stressful. How do you usually feel about it, and why?

Some people believe cities should spend more on buses and trains, while others think better roads are more important. Which do you agree with, and why?

In the future, self-driving cars may become common. How do you think they will change the way people live in cities?`,
  },
};

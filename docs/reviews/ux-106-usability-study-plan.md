# Beginner usability study plan — #106 / #107

Status: draft protocol, not a completed study. Uses the installed UX Researcher & Designer skill and its usability-testing reference. No participants have been recruited, no observations or personas have been invented, and no personal data has been collected.

## Decision and scope

Decide which proposed UX changes make it easier for an adult beginner to choose useful content, interpret writing instructions, practise deliberately and understand what the app has assessed. Review the existing Devanagari experience first. Kana tasks follow the first small hiragana slice; pronunciation and vocabulary are excluded. Web is excluded.

The existing engineering report is expert inspection with a limited simulator pass. It cannot supply participant success rates, quotes, emotion ratings or proof of learning effectiveness.

Research questions:

1. Can beginners start a meaningful writing activity and understand the selected content without being told which control to use?
2. Can they correctly interpret stroke starts, order and direction, and distinguish writing with a guide from recalling a form?
3. Can they recover from drawing mistakes and understand what their Flashcard results do and do not demonstrate?
4. Can learners with relevant access needs complete the supported journeys using their normal text size, contrast/theme and assistive technology?

## Participants, pilot and environment

Plan an initial formative round with 5–8 adult beginners, recruited for limited prior knowledge of the tested writing system, not familiarity with the app. Record relevant prior knowledge and device/assistive-technology experience. Recruit actual VoiceOver/TalkBack users for those journeys; asking a sighted developer to turn on a screen reader is not an equivalent substitute. Split sessions or recruit additional participants when distinct access needs require it. This small sample is for finding and understanding friction, not estimating population success rates or proving a retention effect.

Run one or two pilot sessions to check task wording, content and timing. Use approximately 30–45 minutes, allowing longer or shorter sessions to suit participants. Pilot data remains separate if wording or criteria change. Use a disposable app/test profile, preloaded content and reproducible progress fixtures; do not alter anyone's real learning history.

Use iPhone and Android phones for the primary journeys and include iPad interaction separately. Device checks still include the full ADR matrix, including compact phones and Android tablets. A participant session is not a substitute for that engineering matrix. Record OS/app revision, orientation, exact preferred text-size category or measured scale, theme, input method and assistive-technology settings. The previous simulator pass did not record the exact enlarged-text category; improve that capture in the next round.

Before sessions, agree consent, note/recording permissions, any incentive and handling/deletion of research material. Recording is optional; consented notes can be sufficient. A participant may stop or skip any activity. Recruit/schedule only when the user authorises conducting the study.

## Neutral task script

Participant instructions: “We are testing the app, not you. Please tell me what you are trying to do and what you expect. You can stop or skip a task. I may let you explore before helping because that shows us where the design needs work.”

Show the scenario/goal only. Keep the observer's success criteria and expected control names out of the participant script. Counterbalance independent tasks where practical; record order because an earlier task can teach a later one.

| Task | Say to the participant | Observer-only success criteria |
| --- | --- | --- |
| T1: Start useful practice | “You are beginning to learn this writing system. Find somewhere to practise writing a character you do not know, and begin.” | Starts a character activity, can explain which character/group is selected and the role of the visible guide. Record if they instead begin unguided drawing; do not rescue immediately. |
| T2: Interpret writing instructions | “Imagine you do not know how to write this form. Show me how you would work out where to begin and what comes next.” | Independently discovers available authored instructions and interprets the highlighted start, numbered sequence and direction on one simple and one complex template. Record exact misunderstandings. Use reviewed test templates rather than testing linguistic knowledge. |
| T3: Recall and compare | “You have practised that form. Now try writing a form from its romanised name without seeing the answer first. Afterwards, find a way to compare what you wrote with the expected form.” | Enters Quiz, understands its prompt, makes an unaided attempt and discovers Reveal. Explains visual comparison without claiming the app scored handwriting. Give unfamiliar romanisation a consistent explanation before scored tasks if necessary. |
| T4: Recover from a mistake | “Make a mark you did not intend, remove it while keeping another mark, and carry on writing. Then start over with an empty drawing.” | Uses selective erasing, returns to drawing, understands active tool and Clear. Record whether the Pen cue helps; avoid saying “select Pen” or “tap Clear”. |
| T5: Return to an earlier prompt | “Try another question. Now return to the question you were just working on.” | Returns to the previous Quiz prompt without moderator gesture instructions; record inability as a product barrier. Do not expect the old drawing to return: moving intentionally starts a fresh attempt. |
| T6: Understand recognition progress | “Try this character-identification activity. After a few answers, tell me what these results mean and what you would choose to practise next.” | Completes three-choice Flashcards in disposable fixtures, distinguishes current-session counts from saved per-character identification, and explains Review due versus Mixed practice. Explicitly record any inference of writing mastery. |
| T7: Personalise appearance | “The current appearance is uncomfortable for you. Adjust it so it is easier for you to read, then continue your activity.” | Finds appearance settings and resumes activity. Start some sessions in Flashcards to expose the current settings-location problem. Respect their chosen theme rather than prescribing dark. |
| T8: Find explanations | “Suppose something here is unfamiliar. Show me where you would look for an explanation.” | Baseline: records where help is sought and missing support without treating nonexistent help as a participant failure. Prototype: optional help can be opened, dismissed and deliberately reopened without blocking practice. |

For access-focused sessions, adapt the stimulus and task to the supported activity rather than requiring visual tracing from someone who cannot see it. Record when the product has no adequate alternative. Do not reveal a Flashcard answer in a proposed accessible label merely to make a test pass; recognition tasks need a meaningful accessible stimulus and may require a separate learning interaction.

## Moderation and evidence

Use neutral prompts such as “What are you thinking?” or “What did you expect to happen?” Avoid suggesting a control, defending the design or asking “Was that confusing?” Allow reasonable exploration without pressuring a participant to continue. If help is needed, log the first intervention and its exact wording; subsequent completion is assisted, not unassisted.

For every task record: started/completed/abandoned/skipped; unassisted versus assisted completion; first action; errors; recovery; assistance; participant explanation; relevant timestamp and optional consented quote. Record time descriptively, separating genuine practice time from navigation/search time. Faster tracing is not inherently better learning. Ask a consistently worded post-task ease rating (same scale throughout) and a neutral follow-up about expectations. Do not substitute preference ratings for observed success.

Keep raw observation separate from interpretation:

```text
Participant code / device / revision / task / order:
Observed action and timestamp:
Unassisted success / assisted success / not completed / skipped:
Assistance and wording:
Participant explanation or consented quote:
Interpretation / hypothesis:
Finding severity and affected journey:
Recommendation / next validation:
```

Freeze observable completion criteria before the scored sessions. Review pilot results and baseline to agree numerical improvement targets for the next iteration, then freeze those before testing that iteration. The skill's example 80% completion threshold, sample-size heuristics and “five users find most problems” guidance are not guarantees or project acceptance criteria. Report small samples as counts with context, not persuasive-looking population percentages. Never infer confidence simply from a participant-count table.

Use severity 4 for a blocked task, 3 for substantial difficulty, 2 for recoverable friction and 1 for cosmetic distraction; include evidence and scope. Frequency is observed participants/tasks, not guessed prevalence. Separate accessibility severity in the specialist findings from usability-study ratings.

## Learning-effectiveness evaluation

Plan a separate, quieter learning assessment: concurrent think-aloud can change performance and should not be used as the primary retention measure. Identify the learning goal, reviewed content, prior knowledge, exposure and a writing-assessment rubric before running it.

Proposed outcomes are immediate recognition, immediate unaided writing, delayed recognition and delayed unaided writing. Proposed follow-ups are the next day and one week, subject to study design and availability. Record intervening practice. Use comparable unfamiliar item sets and counterbalance presentation/conditions if comparing two designs. Keep the assessment free of visible guides and answer-revealing controls until responses are captured. Use a knowledgeable reviewer and a predefined rubric for writing; consider blinded rating when comparing conditions. An approximate tracing percentage is not a validated learning outcome.

A small formative study can reveal misunderstandings but cannot establish a causal improvement in retention. Decide the comparison, sample-size justification, scoring reliability and primary outcome before making stronger efficacy claims. The future Learning Evaluation skill reference is on #107; it is not installed or adopted as the methodology.

## Deliverables and gates

Before sessions: pilot-ready script, disposable fixtures, content/rubric review, device matrix and agreed evidence handling. After sessions: task-level observations, counts and assistance, severity-ranked findings, design implications and unresolved questions. Prototype substantial changes, then test whether the targeted problem was addressed. Keep untested recommendations labelled as hypotheses. No study has been conducted by writing this plan.

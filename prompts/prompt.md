# Prompt

Create a simple react native app that allows me to create a simple line drawing - no complex tools required

---

The clear button is hidden on android by the bottom controls. move it so it is wholly visible

---

Add a simple eraser that will selectively remove areas of the drawing. Control should pass between erase and draw control

---

Add a control that allows the user to change to color of the drawing tool. Pick a range of simple colours

---

Add a button or slider. When pressed or selected the button should add the sanskrit letter a to the canvas as a non-editable layer the opacity should be 50% & the character should be dashed. It should not be eraseable. The user should be able to practice writing the latter in a differnt eraseable layer

Make the guide 20% larger

Make the guide larger and centre on the canvas...I still want whitespace around the edge of the guide but optimize the use of space

---

Change the sanskrit letter guide button to add all sanskrit vowels as a choice that will present a guide on the canvas. Choose an appropriate control to do this

It's not clear from the selector that you can scroll make it apparent that you can slide left & right.

When a guide is chosen, the canvas should be cleared

---

Add a control to change the pen thickness. choose 3 thicknesses & label accordingly

The thickness control takes up too much screen space use a different control that is more compact

Hmm would a slider work better for the thickness control. consider accessibilty

----

In the canvas panel add a layer that presents the latin alphabet representation of the character including diacritic marks. Place it as a non editable layer bottom right hand corner

----

move the ink & pen controls into a collapsible panel

Make the vowel selector a bit larger

---- 

Change the drawing canvas so that a swipe action will move to the next vowel- with the drawing erased but the guide visble. The vowel selector should change at the same time to display the seleceted vowel

The swipe overrides drawing of a horizontal line, please fix (chage to 2 finger swipe)

---

TODO : How would you implement calculating the percentager of accuracy of a character vs the template?

```
’d score the drawing against the solid outline of the selected vowel, even though the displayed guide is dashed. The dashed gaps are visual styling, not part of the shape to match.

A practical approach:

Use one template source for display and scoring. The current guide is SVG text, which can vary by platform font. For consistent scores, use a fixed vector path for each vowel and render that same path as the dashed guide and as the scoring reference.

Compare geometry in canvas coordinates. Sample the learner’s strokes and the template outline into points. Keep the template’s position and size fixed so the score reflects how closely the user traced it.

Measure both completeness and precision.

Coverage: What fraction of the template is close to a learner stroke?
Precision: What fraction of the learner’s strokes is close to the template?
Count a point as close when it is within a small tolerance of the other line. Combine both with an F1-style score, so tracing only a small portion or adding unrelated marks lowers the result.

Show a percentage after the user finishes, not during every touch move. Don’t show a score until there’s enough drawing to assess.

The exact tolerance and formula are product choices, so I’d describe this as a trace similarity score, not an objective measure of handwriting quality. Stroke order and direction could be a later enhancement; they aren’t necessary for a useful first version.

The main implementation decision is the template source: fixed glyph paths make display and scoring reliable, but require defining the vowel outlines. Keeping platform-rendered text would be simpler, but could make scores vary across devices.
```
---

TODO - web is not correct alignment is top left and generally out of whack

---

add the sanskrit consonants to the list of available templates. This will add to the number of selectable options. consider rethinking the approach to selecting a character


---

Devanagri rules for writing consonant and a vowel are called Mātrā. Implement these as a new set of templated source that can be chosen to draw from - eg choose devanagri alphabet or Mātrā values 

---
Some of the templated Mātrā values do not fit into the canvas please fix

---

Add another list of consonants that implement the Virāma rule - no added vowel

I don't want it added to the alphabet list - i want it as a specific set of character grouping like the Mātrā set

----

Implement the most common Saṃyuktākṣara conjuncts - use this list to spearate them into separate groups 1. Important and common conjuncts
#	Conjunct	Components	IAST
1	क्ष	क् + ष	kṣa
2	त्र	त् + र	tra
3	ज्ञ	ज् + ञ	jña
4	श्र	श् + र	śra
5	क्त	क् + त	kta
6	त्त	त् + त	tta
7	द्ध	द् + ध	ddha
8	द्य	द् + य	dya
9	द्व	द् + व	dva
10	त्व	त् + व	tva

2. Conjuncts involving र (ra)
#	Conjunct	Components	IAST
11	क्र	क् + र	kra
12	ग्र	ग् + र	gra
13	प्र	प् + र	pra
14	ब्र	ब् + र	bra
15	द्र	द् + र	dra
16	भ्र	भ् + र	bhra
17	फ्र	फ् + र	phra
18	व्र	व् + र	vra
19	र्क	र् + क	rka
20	र्म	र् + म	rma

3. Nasal consonant combinations
#	Conjunct	Components	IAST
21	न्त	न् + त	nta
22	न्द	न् + द	nda
23	न्ध	न् + ध	ndha
24	न्न	न् + न	nna
25	म्प	म् + प	mpa
26	म्ब	म् + ब	mba
27	म्भ	म् + भ	mbha
28	ङ्क	ङ् + क	ṅka
29	ङ्ग	ङ् + ग	ṅga
30	ञ्च	ञ् + च	ñca

4. Conjuncts involving स, श and ष
#	Conjunct	Components	IAST
31	स्त	स् + त	sta
32	स्थ	स् + थ	stha
33	स्न	स् + न	sna
34	स्म	स् + म	sma
35	स्व	स् + व	sva
36	स्क	स् + क	ska
37	श्च	श् + च	śca
38	श्न	श् + न	śna
39	ष्ट	ष् + ट	ṣṭa
40	ष्ठ	ष् + ठ	ṣṭha

5. Other useful conjuncts
#	Conjunct	Components	IAST
41	च्च	च् + च	cca
42	च्छ	च् + छ	ccha
43	ज्ज	ज् + ज	jja
44	त्न	त् + न	tna
45	त्म	त् + म	tma
46	त्य	त् + य	tya
47	न्य	न् + य	nya
48	प्य	प् + य	pya
49	ल्ल	ल् + ल	lla
50	स्त्र	स् + त् + र	stra 

---
For the grouped Items I now have to select twice to get the items to dsiplay on the canvas- feels a bit from a usability perspective. Selecting a list or lesson should feault the canvas to that list

---

Design & add an app icon for the app. Add it to the app

--

Add the icon to the screen

--
Make the background of the screen match the background of the icon. 

---

Remove the hide button

---

Make the english lettering on the canvas bolder

----

I'd like to add another group - this time simple words to write - group of 20. These should be groups and selectable and presented as a template on a canvas. For each word presented below please check diactritics

ahiṃsā
aṣṭāṅga
avidyā
bhakti
devanāgarī
dhana
karma
mantra
mudrā
niyama
prakṛti
prāṇāyāma
pratyāhāra
puruṣa
saṃskāra
saṅgha
sūtra
yama
yoga
yogī

----
The templates on the canvas are too small to draw on a portrait mobile scree. maximise the size of the tremplate to use all available space

check the devanagri for bhakti & correct if needed I get भक्ति

Note how it is presented on android - not as you suggested ![alt text](image.png)

I like the change from dotted to filled line, keep this 

---

Template is cropping - see top of this image 
![alt text](image-1.png) 

---

When I open up the ink & pen controls, the template & the tracing do not move in the same way - see image as example 

![alt text](image-2.png)

----

Update the layout so that it supports screen rotation

---

The "choose a template" screen does not support landscape..please update

still sideways ![alt text](image-3.png)

landscape mode does not work at all fix for main screen an any menu dalogs


Template picker correctly supports navigation on android. It does not work on ios when in landscape
---

Add unit tests to test the app - assume that tests need to be added and run after every build. I expect code coverage to be be between 60-80%. Demonstrate this value by reporting after building. Consider ios / android and web

---

Configure the drawing tool options so that my choice of pen size and colour are maintained between sessions

---

Create a quiz mode where the english version of the devanagari is presented eg gha and the user has to draw the devanagari version. include a "show" button that will showe the expected devanagri. The quiz mode should draw from the devanagari alphabet

---

THe prompt is too small , missed it a few times - needs to be prominent. t could go as a layer in the canvas alongside the current text which is a bit redundant

---

The prompt uses too much of the drawing canvas. Reposition / reorganise the screen

---
Consider in the quiz how you would score a user entry for accuracy to the character. Do not implement, but come up with suggestions on how you would approach / implement this. Accuracy should reflect how the user has drawn the letter with respect to the existing templates.

---
The check button does nothing except make the screen jump. I would expect a score to be presented to the user?

---

Refactor the ink & pen control so that less screen space is used by it. Would it be better to move the pen & ink to either a modal dialog or to a separate "settings" page?

---

Move the sanksrikt templates selector close to the Practice / quiz button

--

Remove the Draw / Erase button & associated code - not needed 


----

Implement a new mode - flashcards
Present a letter of the alphabet the user should be given 3 options to choose from, one of which must be the correct answer

Keep a score - success / failure

record how often the user successfully identifies a character 

Break the task down & present as iterative steps if necessary

----

Implement dark mode - use an appropriate control - possibly somewhere off the main screen

----
Manual testing on an Ipad - the pen thickness is too thin, even on bold. Can you scale the pen thickness to the size of the screen?

---

BUG - iPad in practice mode, the template is cut off at the bottom - template is not centered. I haver verfiied in portrait & landacape mode 

---

Tried speech was poor...reverted

---

The app already offers free drawing, character templates, quiz prompts, and flashcards with saved per-character identification counts (App.tsx, flashcardStats.ts). The biggest learning gaps I see are:

Adaptive review: prioritize characters the learner gets wrong, then revisit them at increasing intervals. This builds on the existing flashcard stats and matches the “prioritize characters I fail at” note in prompt.md.
Guided stroke order: show where to start and the order/direction of strokes, with an optional step-by-step trace before free practice.
Useful writing feedback: offer optional, clearly labeled trace similarity feedback. The quiz currently tests recall, but doesn’t assess the written character; any score should be presented as approximate similarity, not handwriting quality.
Practice for commonly confused characters: use contrast questions and targeted feedback for pairs such as dental vs. retroflex consonants, aspirated vs. unaspirated sounds, and the sibilants.
A learning path: guide learners from vowels and consonants through mātrā and virāma, then conjuncts, words, and short reading exercises, with progress or mastery checkpoints.
Reliable pronunciation support: since the earlier speech attempt sounded poor, use curated recordings rather than generic text-to-speech if audio is revisited.
Best next step: build the adaptive review queue first. It addresses a known need and can use progress data the app already records.

22:34
17s
•


---
TODO ?Prioritize characters I fail at?

--- 

I'm not sure the UX is up to scratch for a modern application. Needs a review

---

Review the architecture - look for a tracer model of architecture & modular

---

think about a mark sequence guide - the order that the character should be traced in. is animation accessible?

---
2026-12-15
Can you add an test/proof of concept optional animation to the stroke guide? Think about how this would be implemented
---

---
[Devanagari strokd order guide](https://sanskritguru.srihayavadhana.com/blog/writing-devanagari-by-hand/)
----
Review the User experience.
Consider usability, effectiveness & accessibility. 
Consider if the screens are too crowded. Does anything need to be moved
Consider moving little used options like pen & dark mode
Consider comprehension - does there need to be some form of guide / tutorial or introduction
---
A future implementation will target other alphabets, for example Latin, greek, cyrillic, old norse, hiranga, katana, hangul  arabic, hebrew, thai, bengali, tamil, tibetan Consider how this will impact the architecture & design of the app. Do the quiz and practices still make sense? Note that some alphabets have upper & lower case

Target Devanagari, Japanese Kana, Korean Hangul, Greek, cyrillic and Arabic initially

Consider that other systems of writing may need different things eg vowel marks, upper & lower cases,  conjuncts, final forms, positional forms, small character forms, syllable composition.

The icon displayed in the app should also represent the alphabet

Fundamentals are the same

* single characters
* conjuncts with vowels or other consonants

Consider common sections and per syllabary what you would add for each language.

Note from an implmentation perspectice, lessons, word lists, guides and template assets should be implemented separately so they can be loaded / unloaded into the app as new versions come online or if the business model is to sell them separately as modules to the base app.

consider order of writing & how this impacts both the drawing area and the guides
consider left - right 
consider right - left
consider top to bottom
consider other modes of writing if any in the alphabet

IMPORTANT what I am looking for is an abstract implementation that can be used and extended to other sets of characters. 

If I have missed any options for either learning or implementation then quiz me

--- 

Planning activity - Think about a long term goal of collecting usage statistics for a cohort of users. 
* What data would be useful to report on? 
* WHat questions could be asked of the data?
* Data should be anonymous. No PI or data that would be identifiable under GDPR ruling
* Assume EU juristiction
* Consider end user consent, SAR and right to be forgotten if any PI
* A cohort could be 
    * all users
    * Users studying an alphabet
    * A group of students of a particular teacher / study group / organization

---

Planning activity 
THink about how you might implement a function where a teacher or user could create a set of activities to support a lesson plan that could be pushed to a group of users...
* What input would be required
* Repeatability
* Option to schedule/push to user group at a predermined time
* Option to set a due date after which the activity cannot be interacted  with. - read only
* Option to store users responses
* Option for scoring
* Option to template the activity so that it can be pused to different user groups

---

Hmm how about saving all drawing attempts & doing something with it? IDK What compe back to this - overlaying for accuracy?

----

hmm we've got sanskrit as the default for devanagari - add pali for the buddhists in devanagari

Later we should add hindi

----

add tamil

--- 

add grantha

---
vocabulary? - goes beyod writing skills

---
2026-12-21 — Project foundation: screen-reader work is important but deferred.
Record TalkBack/VoiceOver options, findings and testing needs in the backlog; do not implement or resume them until explicitly prioritised. Establish a thorough testing approach first. This includes the current #124, #129 and the screen-reader portion of #128. Existing support is preserved; ordinary readability, contrast, target-size and native layout work continue. Canonical agent rule: AGENTS.md / Deferred screen-reader work; decision: docs/agents/screen-reader-backlog.md.

----

2026-12-28

---

Extend the practices to all common conjunct consonant groups in devanagari

----

Extend the words to include the top 200 common in each language. This should be broken down into separate quizzes

For sanskrit  words that could be found in yoga. for example pose names or words that appear in patanjali's yoga sutras. Make sure asana is in there even though it only appears once

---

Future backlog 
As an app owner
I want to collect statistics on usage across all instances
so that I can understand how the app is being used
so that I can understand hot and cool spots in the app - uptake of features or not

as an app owner
I want to collect statistics on progress 
so that I can understand learning bottlenecks
so I can prioritize unblocking
so that i can see which areas users find easy or complicated

data collection should be separated from interpretation

a data usage statement in line with EU GDPR should be generated

I do not want to collect or store personal information

---

is it possible in settings to fit ink on one line?

---

remove the old storage scope if it is still there


# UI/UX principles

These are the rules to apply and to cite in reviews. Sources are listed in [sources](sources.md).

## Nielsen's 10 usability heuristics

These are the IxDF "10 rules of thumb", which build on Shneiderman's eight golden rules.

1. **Visibility of system status.** Tell users what is happening, within a reasonable time.
2. **Match between system and the real world.** Use the user's language and concepts, in a natural, logical order.
3. **User control and freedom.** Provide a clear way out: cancel, back, undo and redo.
4. **Consistency and standards.** The same words, icons and actions mean the same thing everywhere. Follow platform conventions.
5. **Error prevention.** Design errors out. Constrain input and flag risky actions before they happen.
6. **Recognition rather than recall.** Keep options and information visible. Short-term memory holds only a few items.
7. **Flexibility and efficiency of use.** Offer shortcuts, accelerators and customisation for frequent users, without getting in the way of new ones.
8. **Aesthetic and minimalist design.** Every extra element competes with the ones that matter, so remove what does not help the task.
9. **Help users recognise, diagnose and recover from errors.** Use plain language, state the problem precisely and suggest a fix.
10. **Help and documentation.** Make help easy to search, focused on the task and in concrete steps. Prefer help in context.

## Laws of UX (lawsofux.com)

**Perception and layout (Gestalt)**
- **Proximity:** items placed close together are seen as related. Use spacing to tie labels to their controls.
- **Common region:** items inside a shared boundary are seen as a group. Use cards and containers.
- **Similarity:** items that look alike are seen as related. Style the same kind of item the same way.
- **Uniform connectedness:** items that are visually connected (by lines or containers) are seen as more related.
- **Prägnanz:** people read complex shapes as their simplest form. Keep layouts simple and regular.

**Attention and memory**
- **Selective attention:** people notice only what relates to their goal. Emphasise the primary action and remove noise.
- **Von Restorff effect:** the item that stands out is the one remembered. Reserve distinct styling for the key action or warning.
- **Serial position effect:** the first and last items are remembered best. Put key navigation items at the ends.
- **Miller's Law:** working memory holds about 7 ± 2 items. Chunk long lists and menus.
- **Chunking:** group information into meaningful units (phone numbers, form sections).
- **Working memory:** keep the information needed for the current task visible.
- **Cognitive load:** remove avoidable mental effort: clutter, unnecessary steps and jargon.
- **Zeigarnik effect:** people remember unfinished tasks. Use drafts, progress cues and resume points.

**Decisions and effort**
- **Hick's Law:** decision time grows with the number and complexity of choices. Reduce options per step and split complex decisions into steps.
- **Choice overload:** too many options lead to paralysis. Provide defaults, filters and recommendations.
- **Fitts's Law:** the time to hit a target depends on its distance and size. Make frequent targets large and easy to reach.
- **Goal-gradient effect:** effort increases near the goal. Show progress and give users a head start.
- **Tesler's Law:** some complexity cannot be removed. Decide who carries it, and usually let the system take it.
- **Postel's Law:** accept varied input and produce consistent output.
- **Occam's razor:** prefer the simplest design that works.
- **Pareto principle:** about 80% of the effect comes from 20% of the features. Focus effort on the critical flows.
- **Parkinson's Law:** a task expands to fill the time available. Keep steps short and avoid open-ended ones.

**Expectations and experience**
- **Jakob's Law:** users expect your product to behave like the ones they already know. Use conventions.
- **Mental model:** design to match how users think the system works. Test where your design departs from it.
- **Paradox of the active user:** people do not read manuals. Make the interface self-explanatory and give help in context.
- **Doherty Threshold:** keep responses under about 400 ms. Above that, show progress.
- **Flow:** remove interruptions and match the challenge to the user's skill.
- **Peak-end rule:** people judge an experience by its peak and its end. Polish key moments and completion screens.
- **Aesthetic-usability effect:** attractive designs feel easier to use and hide real problems in tests. Look at behaviour, not opinions.
- **Cognitive bias:** design for predictable biases, never to exploit them.

## Visual design (Figma, Apple, UX Design Institute, Upslide)

- **Hierarchy:** use size, weight, contrast, position and spacing to decide what users see first. Put the most important content at the top leading edge.
- **Progressive disclosure:** show only what the current step needs. In multi-step flows, show where the user is and how many steps remain.
- **Contrast:** use high contrast for critical actions and lower emphasis for secondary ones. Use distinct, warning-coloured styling for destructive actions.
- **Alignment and grid:** use a consistent grid (for example 12 columns on desktop and 4 on mobile on the web) with consistent padding and gaps from a spacing scale.
- **Colour:** take colour from design tokens or system colours. A common balance is about 60% dominant, 30% secondary and 10% accent. Never convey meaning by colour alone.
- **Typography:** use one type family with a clear scale. Text must be legible, with adequate line spacing and contrast. Use system text styles so text scales.
- **Deference and clarity (Apple):** the interface supports the content and does not compete with it. Remove decoration that does not help users understand or act.
- **Depth:** use layering and materials to show relationships between levels, not as decoration.
- **Motion:** use motion to explain change (where something came from or went). Keep it short and interruptible, and respect Reduce Motion.
- **Detail:** loading states, transitions, empty states and confirmations are part of the design.

## Interaction and content

- **Feedback:** every action gets a visual, haptic or audio response, with weight that matches its importance. Use loading indicators or skeleton screens for waits.
- **Feedforward:** hint at what will happen next (a partially visible next card, a descriptive button label).
- **Direct manipulation:** gestures act directly on content, respond immediately and can be reversed.
- **User control:** ask before using personal data, explain why, and make the choice easy to change later. Confirm destructive actions and provide undo. Never make significant decisions silently on the user's behalf.
- **Forms:** show only the fields that are needed, label every field, show format hints up front ("At least 8 characters"), validate inline, keep what the user typed after an error, and put the error next to the field.
- **Navigation:** shallow, predictable and matched to the task or business process. The user always knows where they are and how to go back.
- **Copy:** action-based labels, plain language, the user's vocabulary, consistent terms.
- **Efficiency:** fewer steps, autofill, sensible defaults and keyboard shortcuts for frequent tasks.
- **Performance is UX:** avoid long waits in a flow. Load data progressively and keep heavy work off the critical interaction path.
- **Onboarding and help:** contextual tips and walkthroughs only where needed, and easy access to help.
- **Measure:** collect feedback and usage telemetry (in line with privacy rules) to find where users struggle.

## Design systems

- Build each component once (buttons, inputs, cards) and reuse it. A shared library keeps the product consistent and speeds up design and delivery.
- Each component documents its states (default, hover, focus, pressed, disabled, loading, error), its tokens, its accessibility behaviour and how to use it.
- Change the design system deliberately, with a record of why. Do not make one-off variants in individual screens.

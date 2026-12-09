---
name: ui-ux-design
description: Design, build and review user interfaces and user experience for web (Next.js/React) and Apple-platform (SwiftUI/UIKit) apps, using usability heuristics, the Laws of UX, WCAG 2.2 and the Apple HIG. Use when creating or changing a screen, view, page, component, form, navigation, onboarding or user flow; when asked to make a UI clearer, easier or better looking; when reviewing a UI, prototype, screenshot or front-end diff; when writing UI acceptance criteria; or when checking accessibility, contrast, touch targets, Dynamic Type, dark mode or responsive layout.
metadata:
  category: design
  subdomain: ui-ux
  owner: custom
---

# UI/UX Design

Design interfaces that let people reach their goal quickly, without surprises, whatever their device or ability. Good UI is judged by what users can do with it, not by how it looks in a screenshot. Attractive design raises *perceived* usability (Aesthetic-Usability Effect), so never let polish stand in for evidence.

## Required reading

These files hold the details this page only summarises. Open them at these points, every time. Do not rely on memory for them:

| Before you… | Read |
|---|---|
| Set or check any size, spacing, colour, contrast, type size, target size, safe area or layout rule | [platforms and accessibility](references/platforms-accessibility.md) |
| Review a UI, prototype, screenshot or front-end diff, or approve one as done | [review checklist](references/review-checklist.md) |
| Explain or justify a design decision, or name the principle a finding breaks | [principles](references/principles.md) |
| Rely on an exact value from Apple or WCAG for a release decision, or cite a source | [sources](references/sources.md) (how to re-check current guidance) |

In a report, say which of these files you used.

## Start from the user and the goal

Before drawing anything, write down:

- **Who:** the personas or roles, their context (device, environment, one- or two-handed, expertise) and their accessibility needs.
- **Goal:** the task each persona is trying to complete, in their own words, and the business outcome it supports.
- **Success criteria:** measurable targets, such as task completion rate, time on task, error rate or steps to complete. Record them as acceptance criteria on the issue.
- **Constraints:** platform (Apple HIG for iOS/iPadOS, web conventions for `frontend/`), the existing design system, and the product's PRD and NFRs.

If any of these is unknown and would change the design, ask instead of guessing. Do not copy a legacy screen just because it exists. Design for the user's task and mental model.

## Process

Follow these steps in order, and go back a step when testing shows you need to. Scale each step to the size of the change: a new flow needs all of them, while a copy fix needs only steps 4 and 6.

1. **Research.** Use existing evidence first: analytics, support tickets, user feedback and competitor or platform conventions. Then add interviews or usability sessions if a decision depends on them. Produce personas and journey maps only when they will be used.
2. **Define.** Turn findings into goals and success criteria, balancing user needs against business goals. Map the flow: entry points, the happy path, errors, empty and loading states, and exits.
3. **Structure (low fidelity).** Wireframe the layout, hierarchy and navigation before choosing any visual style. Agree the information architecture here, because changing it later is expensive.
4. **Visual and interaction design.** Apply the design system's tokens and components. Read [principles](references/principles.md) and [platforms and accessibility](references/platforms-accessibility.md) for the rules that apply. Specify every state, not just the default one.
5. **Prototype.** Make the riskiest interactions clickable before any production code is written.
6. **Test and iterate.** Test with real or representative users, and run the [review checklist](references/review-checklist.md). Expect several rounds. Record what changed and why.
7. **Hand off.** Give developers specs, tokens, assets, states, interaction and motion notes, accessibility annotations (labels, focus order, roles) and copy. Turn the acceptance criteria into tests.

## Core rules (the short version)

The full rules, with their sources, are in [principles](references/principles.md). The ones that are broken most often:

- **Show system status.** Every action gets visible feedback. Show progress or a skeleton for anything that takes longer than about 400 ms (Doherty Threshold).
- **Follow conventions.** Users expect your product to work like the ones they already use (Jakob's Law). Use platform patterns (HIG, web conventions) before inventing your own, and record any deliberate departure.
- **Keep it consistent.** Use the same component, wording and position for the same action everywhere. Keep primary actions in the same place on every screen.
- **Make one thing primary.** Each screen has one clear primary action, made visually distinct (Von Restorff). Secondary actions get less emphasis. Keep destructive actions away from frequent ones.
- **Reduce the user's work.** Offer fewer choices per step (Hick's Law), group and chunk content (Miller's Law, proximity, common region), use progressive disclosure, and provide sensible defaults and autofill. Let the system carry the complexity (Tesler's Law).
- **Let users recognise, not recall.** Keep context visible. Never make people carry information from one screen to the next.
- **Prevent errors, then help users recover.** Constrain input and accept the formats people actually type (Postel's Law). Confirm destructive actions and offer undo. Error messages say what went wrong and how to fix it, in plain language, next to the field concerned.
- **Write action-based copy.** Label buttons with what they do ("Create account", not "Submit"). Use the user's vocabulary, not internal jargon.
- **Make it accessible by default.** WCAG 2.2 AA on the web and the Apple HIG accessibility guidance on Apple platforms. Accessibility is part of the acceptance criteria from the start, not a final audit.
- **Design for every size and input.** Use size classes and breakpoints, not device names. Support touch, pointer, keyboard and assistive technologies. Check light and dark appearance and large text.
- **Do not manipulate users.** No dark patterns. Do not exploit cognitive biases to push people into choices that are against their interest. Ask for permissions in context, at the moment they are needed, and explain why.

## Platform specifics

- **iOS / iPadOS (Swift/SwiftUI):** follow the Apple HIG. Use system components, SF Symbols, system colours and Dynamic Type so the app automatically adapts to accessibility settings, appearance and size classes. Numbers and rules are in [platforms and accessibility](references/platforms-accessibility.md).
- **Web (Next.js `frontend/`):** WCAG 2.2 AA, semantic HTML first (ARIA only when there is no native element), visible focus and full keyboard operation, responsive and mobile-first layout.
- Check the current Apple and WCAG pages when a decision depends on an exact value. Guidance changes (for example Liquid Glass in 2025), so record the date you checked. Apple's HIG pages need JavaScript; [sources](references/sources.md) explains how to read them as JSON.

## Testing UI and UX

UI behaviour is tested like any other behaviour, following `test-driven-development` and the repository's test placement rules:

- **Acceptance criteria first.** Write the UI acceptance criteria (states, copy, accessibility labels, focus order, error handling) before implementing, and turn them into failing tests.
- **Unit and component tests** for view models, formatting, validation and state logic. They run in the hook.
- **UI / end-to-end tests** (XCUITest, browser automation) for key flows. They run path-filtered in CI.
- **Automated accessibility checks** (Xcode Accessibility Inspector audits, an axe-based check on the web) catch a share of problems: contrast, missing labels, target size. They do not prove a screen is accessible. Manual checks with VoiceOver, keyboard only, large text and Reduce Motion are still needed.
- **Usability testing with people** is the only evidence that users can complete their goal. Record who took part, the tasks, the results and the changes made.
- **Agentic and autonomous testing** can plan, run and maintain UI tests at scale, but it carries out intent and does not originate it. A person defines the user goals and acceptance criteria the agents check, reviews what they cover, and widens their autonomy only step by step.

Distinguish what was tested on a device or with users from what was checked in a simulator, by automated audit or by reading the design. Never report a usability or accessibility check as passed if it was not performed.

## Output

When designing, deliver the user and goal statement, the flow with every state, the design or wireframe description with its rationale (which principle each key decision follows), the accessibility annotations and the acceptance criteria.

When reviewing, use the [review checklist](references/review-checklist.md) and report findings ranked by user impact. Each finding gives: the severity (blocker / major / minor / polish), the screen and element, the principle or standard broken (for example "WCAG 2.2 1.4.3" or "Hick's Law"), the evidence (screenshot, steps or measurement), the user impact and a concrete fix. List what was not reviewed.

For iOS/iPadOS reviews, require at least 44 × 44 pt hit areas as specified in the platforms reference and review checklist; visually small controls must still expose that tappable area.

Related skills: `test-driven-development` (UI tests), `non-functional-requirements` (performance and accessibility targets), `gdpr-compliance-review` (consent and permission flows), `pull-request-review`.

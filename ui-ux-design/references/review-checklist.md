# UI/UX review checklist

Go through each section for the screens or flows in scope. Mark each item as pass, finding or not checked. A "not checked" item stays open. It never counts as a pass.

## Goal and flow
- [ ] The user, their goal and the success criteria are stated, and the design serves that goal.
- [ ] The happy path has the fewest steps possible. Each step asks only for what it needs.
- [ ] Every state is designed: empty, loading, partial, error, offline, success, no permission, first use.
- [ ] The user can go back, cancel or undo at every step without losing their work.
- [ ] Unfinished work is saved or can be resumed.

## Layout and visual hierarchy
- [ ] One primary action per screen, visually distinct and in a consistent position.
- [ ] Related items are grouped by spacing or containers. Unrelated items are separated.
- [ ] Destructive actions are separated from frequent ones and styled as dangerous.
- [ ] Layout uses the grid, spacing scale and design tokens. There are no one-off values.
- [ ] Nothing on screen is decoration only. Each element helps the user understand or act.

## Consistency and conventions
- [ ] Platform patterns are used (HIG navigation, controls and gestures; web conventions). Any departure is justified and recorded.
- [ ] The same action has the same label, icon and position everywhere.
- [ ] Design-system components are used instead of custom variants.

## Content and copy
- [ ] Buttons describe their action. The copy uses the user's vocabulary and no internal jargon.
- [ ] Error messages say what went wrong and how to fix it, next to the field concerned.
- [ ] Format hints are shown before input, not only after an error.

## Feedback and performance
- [ ] Every interaction responds immediately. Waits over about 400 ms show progress or a skeleton.
- [ ] Success, failure and background activity are visible.
- [ ] Destructive or significant actions are confirmed, and undo is offered where possible.

## Input and forms
- [ ] Only the necessary fields are shown. Defaults and autofill are used.
- [ ] Input accepts the formats people actually type. Validation is inline and keeps what the user entered.
- [ ] The correct keyboard and content type are set for each field (email, number, one-time code).

## Accessibility
- [ ] Contrast meets WCAG 2.2 AA / the HIG values, in light and dark appearance.
- [ ] Colour is never the only way information is conveyed.
- [ ] Hit targets meet the platform size (at least 44 × 44 pt on iOS/iPadOS, including visually smaller controls, at least 24 × 24 CSS px on the web), with enough spacing.
- [ ] Every control has an accessible name. Images have alternative text or are marked as decorative.
- [ ] Focus order and reading order are logical. The keyboard reaches everything, with visible focus.
- [ ] The layout still works at the largest text size and at 200% zoom.
- [ ] Reduce Motion is respected. Nothing flashes, autoplays or times out without the user's control.
- [ ] Every gesture has a button alternative.

## Adaptivity
- [ ] The design works at the smallest and largest supported sizes (compact and regular size classes, mobile and desktop breakpoints), and in both orientations where supported.
- [ ] Touch, pointer and keyboard input all work.
- [ ] Safe areas and system UI (Dynamic Island, home indicator, bars) are respected.

## Trust and privacy
- [ ] Permissions are requested in context, with the reason explained, and can be changed later.
- [ ] There are no dark patterns: no preselected consent, hidden costs, confirmshaming or obstacles to cancelling.

## Evidence
- [ ] For each check, record how it was verified: tested with users, on a device, in a simulator or emulator, by automated audit, or only by reading the design.
- [ ] Usability findings come from observed behaviour, not from opinions about the visual design.

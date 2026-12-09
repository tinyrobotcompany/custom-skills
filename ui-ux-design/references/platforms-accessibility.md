# Platforms and accessibility

Exact values for design decisions. Re-check the source page if a decision depends on a value, and record the date you checked. Apple values were read from the HIG on 2026-12-09.

## Accessibility standards

- **Web:** target WCAG 2.2 level AA. Key criteria:
  - Contrast (1.4.3): 4.5:1 for normal text and 3:1 for large text.
  - Non-text contrast (1.4.11): 3:1 for UI components, focus indicators and meaningful graphics.
  - Use of colour (1.4.1): colour is never the only way information is conveyed.
  - Target size (2.5.8): at least 24 × 24 CSS px.
  - Keyboard (2.1.1) and focus visible (2.4.7): everything works from the keyboard, with a visible focus indicator.
  - Text resize (1.4.4) and reflow (1.4.10): text can be enlarged to 200% and content reflows without horizontal scrolling.
  - Labels and names (1.3.1, 2.5.3, 4.1.2): every control has an accessible name that matches its visible label.
- **Apple platforms:** follow the HIG accessibility page. Its principles are intuitive, perceivable and adaptable.

## Apple HIG values

**Apple source values: control sizes**

The table below records Apple’s published defaults and minima, checked 2026-12-09. It does not define this skill’s acceptance criteria.

| Platform | Default | Minimum |
|---|---|---|
| iOS, iPadOS | 44 × 44 pt | 28 × 28 pt |
| macOS | 28 × 28 pt | 20 × 20 pt |
| tvOS | 66 × 66 pt | 56 × 56 pt |
| visionOS | 60 × 60 pt | 28 × 28 pt |
| watchOS | 44 × 44 pt | 28 × 28 pt |

**Skill acceptance rule: iOS/iPadOS hit areas**

Require at least **44 × 44 pt**, including for visually smaller controls (expand the tappable area). This is the skill’s stricter review policy, consistent with its checklist. Apple’s smaller published minimum is source information only; it does not permit a sub-44-point hit area to pass this skill’s review.

Spacing matters as much as size: leave about 12 pt of padding around controls with a bezel and about 24 pt around controls without one, measured from their visible edges.

**Text size**

| Platform | Default | Minimum |
|---|---|---|
| iOS, iPadOS | 17 pt | 11 pt |
| macOS | 13 pt | 10 pt |
| tvOS | 29 pt | 23 pt |
| visionOS | 17 pt | 12 pt |
| watchOS | 16 pt | 12 pt |

- Text must be able to grow to at least 200% (140% on watchOS). Adopt Dynamic Type.
- Use larger sizes for thin font weights.

**Contrast (WCAG AA baseline; also check with Accessibility Inspector)**
- Require at least 4.5:1 for normal text. The 3:1 minimum applies only to large text: at least 18 pt regular or 14 pt bold (24 CSS px or approximately 18.67 CSS px). Smaller bold text still requires 4.5:1. These are WCAG point sizes; do not assume native Apple layout points are CSS points.
- Source: [W3C Understanding SC 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), checked 2026-12-09. This is the WCAG baseline, not a claim that every bold style passes Apple Accessibility Inspector at 3:1.
- Check both light and dark appearances. Provide a higher-contrast variant for Increase Contrast if the defaults fall short. Prefer system colours, which adapt automatically.

## iOS and iPadOS

- People hold the device in one or both hands, change orientation and view it from about 30 to 60 cm away. Place frequent controls in the middle or bottom of the screen, where they are easy to reach.
- Limit the number of controls on screen, and keep secondary actions discoverable (menus, swipe actions, context menus).
- Support swipe-to-go-back and swipe actions in list rows. Always provide a button alternative to a swipe or custom gesture.
- Adapt to orientation, Dark Mode and Dynamic Type. Respect safe areas, margins and layout guides, and keep content clear of the Dynamic Island.
- Lay out by **size class** (compact or regular), not by device type or orientation. Keep functionality the same across size classes. A regular width may replace a tab bar with a sidebar.
- Under large Dynamic Type sizes, stack side-by-side views, let rows grow and allow text to wrap over several lines.
- **Liquid Glass and materials:** use Liquid Glass for controls, use a scroll edge effect instead of a solid bar background, extend full-screen backgrounds under bars and sidebars, and use the background extension effect when artwork would be covered.
- Ask for permission to use personal data, location, biometrics or payments in context, and explain why. Integrate with system features (widgets, quick actions, Spotlight, Siri and Shortcuts, the share sheet) where they help the user's task.
- Prefer system components, SF Symbols and system colours. They adapt automatically to accessibility settings and appearance.

## Accessibility behaviours to design in (Apple and web)

- **Vision:** large text, contrast, never colour alone, descriptive labels for VoiceOver and screen readers, and alternative text for meaningful images.
- **Hearing:** captions, subtitles, transcripts and audio descriptions. Pair audio cues with visual cues or haptics.
- **Mobility:** simple gestures, no required multi-finger custom gestures, a button alternative for every gesture, and support for Voice Control, Switch Control, Full Keyboard Access and pointer input.
- **Cognitive:** consistent interactions; no auto-dismissing timers (dismissal should be explicit); no autoplaying audio or video without controls; respect Reduce Motion (use fades instead of movement, no animated depth or blur) and Dim Flashing Lights; confirm irreversible actions.
- **Test** with VoiceOver, keyboard only, the largest text size, Increase Contrast, Reduce Motion, Dark Mode, and the narrowest and widest layouts.

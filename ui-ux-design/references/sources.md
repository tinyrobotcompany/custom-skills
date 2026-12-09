# Reference sources

Read on 2026-12-09. These are the inspiration and evidence behind this skill, not a claim that each page was read in full. Re-check the primary sources (Apple HIG, WCAG) before relying on an exact value.

## Re-checking current guidance

- **Apple HIG:** the pages at `developer.apple.com/design/human-interface-guidelines/<page>` need JavaScript, so a plain fetch returns only the title. Read the same content as JSON at `https://developer.apple.com/tutorials/data/design/human-interface-guidelines/<page>.json` (for example `.../accessibility.json`, `.../layout.json`, `.../typography.json`, `.../color.json`). If that fails too, say the value is unverified. Do not fill it in from memory.
- **WCAG 2.2:** the W3C recommendation (link below) and the W3C "Understanding WCAG 2.2" pages for each criterion.
- Record the date you checked and the page used, next to the value.

## Sources behind this skill

| Source | Used for | Retrieval |
|---|---|---|
| [Apple Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines) | HIG structure and foundations | Read through Apple's JSON data feed (the page itself needs JavaScript) |
| [HIG: Designing for iOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-ios) | iPhone context and best practices | Read through the JSON feed |
| [HIG: Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility) | Control sizes, text sizes, contrast, accessibility behaviours | Read through the JSON feed. Added to the list provided |
| [HIG: Layout](https://developer.apple.com/design/human-interface-guidelines/layout) | Hierarchy, size classes, Liquid Glass, safe areas | Read through the JSON feed. Added to the list provided |
| [Apple Design](https://developer.apple.com/design/) | Resources (SF Symbols, Icon Composer, design templates) | Read |
| [Apple design tips](https://developer.apple.com/design/tips/) | — | **Not read.** The page needs JavaScript and has no JSON version |
| [Uxcel: Design principles of Apple platforms](https://uxcel.com/lessons/design-principles-of-apple-platforms-037) | Clarity, deference, depth, feedback, user control (third-party summary of Apple's principles) | Read |
| [Figma: UI design principles](https://www.figma.com/resource-library/ui-design-principles/) | Hierarchy, progressive disclosure, contrast, grid, 60-30-10, WCAG 2.2 target size | Read. The last quarter was cut off and summarised |
| [IxDF: 10 rules of thumb](https://ixdf.org/literature/article/user-interface-design-guidelines-10-rules-of-thumb) | Nielsen's heuristics | Read |
| [Laws of UX](https://lawsofux.com/) | All 30 laws | Read (index page only) |
| [UX Design Institute: UI design process](https://www.uxdesigninstitute.com/blog/guide-to-the-ui-design-process/) | Seven-step process, handoff | Read |
| [Upslide: UI/UX best practices](https://upslidedesignstudio.com/blogs/best-ui-ux-design-practices) | Twelve practices | Read |
| [Microsoft: Dynamics 365 UI/UX principles](https://learn.microsoft.com/en-us/dynamics365/guidance/develop/ui-ux-design-principles) | Simplicity, efficiency, feedback, scalability, design for the mode of work | Read |
| [UiPath: Dark testing factory](https://www.uipath.com/resources/automation-whitepapers/dark-testing-factory-what-it-means-for-software-testers) | Autonomous testing; humans define intent | Landing page only. The white paper is behind a download form |
| [UXDT India: Guidelines](https://www.uxdt.nic.in/guidelines/) | — | **Not read.** The site's TLS certificate failed verification |
| [uxdesign.cc: 58 rules](https://uxdesign.cc/58-rules-for-stunning-and-effective-user-interface-design-ea4b93f931f6) | — | **Not read.** Blocked automated access (HTTP 403) |
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Success criteria cited in the platforms reference | Cited from the standard. Added to the list provided |
| [W3C Understanding SC 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) | Normal-text 4.5:1; large-text 3:1 with 18 pt regular / 14 pt bold thresholds and CSS point conversion | Read 2026-12-09 to correct the small-bold-text contrast guidance |

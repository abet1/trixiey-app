# Bloom design system

Design for one-handed use on iPhone. Warm white surrounds generous cards, dark text and small botanical details. Keep one clear primary action per view. Avoid dense dashboards, heavy gradients, glass effects and ornamental clutter.

| Role | Color | Use |
| --- | --- | --- |
| Warm white | #FFFCF5 | Canvas and sheets |
| Vanilla cream | #FFF8DC | Greeting and soft highlights |
| Coffee brown | #4A4035 | Body, icons and button labels |
| Butter yellow | #F5D76E | Primary fill and selected accents |
| Golden accent | #B38A30 | Decoration, darken to #765615 for links on warm white |
| Sage green | #B5C8A0 | Completion and leaves |
| Petal pink | #F3D8D5 | Letters and soft highlights |
| Muted lavender | #DDD6EB | Focus and exams |
| Soft peach | #F3D6BF | Upcoming work |

Use named tokens for subject colors. Pair statuses with words and icons. Use deep berry #842E44 for error text on warm white. Test actual pairs at normal text ≥4.5:1, large text and meaningful graphics ≥3:1. Never rely on pastel borders alone to indicate state.

## Type and geometry

Self-host licensed Nunito 400/600/700 for interface and Playfair Display 600 for selected greetings and page titles. Retain font licenses. Use system fallbacks. Start with 28/36 heading, 20/28 section, 16/24 body and inputs, 14/20 metadata in scalable rem equivalents. Timer uses tabular numerals. Keep tap targets at least 44 × 44 CSS px.

Use a 4 px spacing unit, 16 px page gutters and card padding, 12 px internal gaps, 24 px section rhythm, 18 px card corners and restrained low-opacity shadows. Center a readable single column on wide screens. Honor all safe-area insets, dynamic viewport and keyboard. Reserve scroll padding for the fixed five-item labeled bar. Use a visible focus ring and accessible names for Lucide buttons.

## Components and scenes

- Home places greeting and a single daisy above the next class, compact progress, then deadlines. Let secondary actions wrap.
- Calendar uses a seven-column grid with day numbers and labeled selection. At narrow widths offer an equivalent large-target agenda and day picker. Never cram event titles into cells. Use a list beneath the grid.
- Tasks pair a large checkbox with a separate detail target. Make swipe actions available via buttons. Forms use visible labels, field errors and a reachable save action. Sheets trap focus, dismiss safely and return focus.
- Focus centers remaining time with stable controls. Announce phase changes once, never every tick. Garden uses a responsive flower bed and equivalent text list. Letters favor readable line lengths.
- Draw original scalable SVGs in a shared rounded-stroke style. Daisy for welcome and icon, sunflower for milestones, tulip for letters, chamomile for breaks and wildflowers for the garden. Mark decoration aria-hidden and describe informative artwork.
- Use 150–220 ms fades or small growth transitions only after interaction. Reduced motion removes movement and animated progress. No autoplay or flashing.

Verify at 320, 375, 390 and 430 CSS px, landscape, 200% text, keyboard and VoiceOver. Require readable wrapping, visible focus, reachable actions and no page-level horizontal overflow.

## Phase 02 implementation

Use the theme in `src/app/globals.css`. Tailwind generates utilities from the same variables used by component CSS. Nunito Variable and Playfair Display Variable load from local Fontsource packages with their licenses. No external font requests.

| Purpose | Tokens and examples |
| --- | --- |
| Text and surfaces | `text-coffee`, `text-muted`, `text-action`, `bg-cream`, `bg-vanilla`, `bg-butter`, `border-line`. Use `border-control` for field edges. |
| Feedback | `text-error` with explicit field messages, `bg-success` for progress, native checked state and text for completion. |
| Type | Nunito body, `text-meta` 14/20, Playfair `text-section` 20/28 and `text-title` 28/36. The greeting scales with viewport width. |
| Space | `--spacing` is 0.25rem. Use `p-gutter`, `gap-section`, `min-h-touch` and `min-w-touch` for 16 px padding, 24 px rhythm and 44 px minimum targets at default settings. |
| Shape and elevation | `rounded-field`, `rounded-card`, `rounded-panel`, `shadow-lift` for navigation and toast, `shadow-modal` for overlays. |
| Interaction | `--color-focus` and `--outline-width-ring` for a 3 px focus ring. Reduced motion removes press scaling and transitions. |

### Component guide

Import shared client controls from `@/components/ui`. Button defaults to a non-submit action. IconButton requires a label. Card supplies structure without elevation. Input, Select and TextArea link labels and errors with generated IDs. Checkbox wraps its label to enlarge the target. ProgressBar requires a descriptive label and a positive maximum.

Mount Dialog, BottomSheet or ConfirmationDialog conditionally. Native modal behavior keeps focus within the overlay, Escape closes it and the opener receives focus again when present. Sheets sit above the bottom inset on phones and center on larger screens. Tabs accept labeled panels and support Left, Right, Home and End. Toast uses a polite live region for brief, noncritical feedback. Skeleton has an accessible loading status. EmptyState provides a heading and guidance. ErrorState pairs an alert with a retry action.

### Shell and artwork

The shared layout keeps one readable column up to 52rem wide. The labeled dock stays at the bottom with safe-area clearance and becomes a narrower floating bar at 40rem. Header buttons open temporary settings and notification sheets. Home combines the greeting, a focus shortcut, a week selector and a task summary. Calendar provides a month grid. The active day is filled, today is marked and task dots include accessible text.

Use `Flower`, `FlowerHead`, `FloralCorner` and `Mascot` from `@/components/flowers`. Home uses a single illustrated scene from `meadow.tsx`. Garden uses an illustrated landscape of up to ten flowers per plot. The journal pairs species with subject and date. Flower motion stops after two gentle passes and respects reduced motion. The seven-day study chart uses selectable labeled buttons, visible minute values and a selected-day summary. Subject bars pair color with text and duration. The empty task list uses a notebook drawing. SVGs are decorative and excluded from the accessibility tree.

### Visual checks

Playwright captures each primary route in Chromium when `BLOOM_SCREENSHOTS=1` is set. Images stay local under ignored `out/phase02/<width>-<route>.png`. The same width checks run in WebKit. See [Progress](../PROGRESS.md) for the verified build, screenshot review and manual-device limitations.

## Letters and first visit

Letters uses a tulip for today's note, a stitched vanilla panel with a sealed envelope for the permanent dedication, and a compact dated list for special letters. The native dialog keeps keyboard focus inside the reader and returns it to the trigger. Body copy preserves line breaks at a relaxed 1.85 line height. Escape, Close and Back to letters return to the list. Reduced motion and the profile animation switch show the opened envelope immediately. The optional Home tour never blocks planner actions.

## Phase 10 mobile shell

The original sunflower in art/bloom.svg uses a cream tile with opaque edges. The maskable export leaves room for cropping. Keep the five-tab dock clear of home indicators in portrait and landscape. The visual viewport constrains scrollable dialogs and hides the dock while a software keyboard occupies the lower screen. Controls use at least 16px text. The offline fallback uses system fonts, a flower tile, large tabular countdown and one retry action. Check native keyboard behavior, gestures and accessibility on a physical device using the [iPhone checklist](IPHONE.md).

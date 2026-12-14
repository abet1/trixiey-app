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

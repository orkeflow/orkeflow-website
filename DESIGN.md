---
name: Orkeflow
description: Yapay zekâ ajanları ve otomasyon ajansı; tekrar eden işi bağlı akışlara dönüştüren süreç defteri.
colors:
  night: "#0e0e12"
  deep: "#131318"
  surface: "#18181e"
  flow-cyan: "#e6531d"
  flow-cyan-soft: "#f0703f"
  process-blue: "#f29a72"
  agent-violet: "#c9c2b8"
  digital-white: "#f5f3ee"
  body-mist: "#d4d0c8"
  secondary-gray: "#a19d96"
  ledger-rule: "#2a2a31"
  field-stroke: "#57555c"
  alert-coral: "#ff8f8f"
typography:
  display:
    fontFamily: "Barlow, Bahnschrift, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(2.5rem, 1.35rem + 4.1vw, 4.6rem)"
    fontWeight: 500
    lineHeight: 1.02
    letterSpacing: "-0.028em"
  headline:
    fontFamily: "Barlow, Bahnschrift, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(1.95rem, 1.3rem + 2.9vw, 3.6rem)"
    fontWeight: 500
    lineHeight: 1.05
    letterSpacing: "-0.024em"
  title:
    fontFamily: "Barlow, Bahnschrift, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(1.85rem, 1.35rem + 1.7vw, 2.8rem)"
    fontWeight: 500
    lineHeight: 1.08
    letterSpacing: "-0.02em"
  subtitle:
    fontFamily: "Barlow, Bahnschrift, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(1.25rem, 1.1rem + 0.45vw, 1.5rem)"
    fontWeight: 500
    lineHeight: 1.25
  lead:
    fontFamily: "Barlow, Bahnschrift, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(1.125rem, 1.04rem + 0.3vw, 1.3rem)"
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: "Barlow, Bahnschrift, Segoe UI, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Barlow Semi Condensed, Bahnschrift SemiCondensed, Barlow, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 500
    letterSpacing: "0.01em"
rounded:
  control: "4px"
  note: "6px"
  frame: "8px"
  pill: "999px"
spacing:
  gutter-mobile: "20px"
  gutter-tablet: "24px"
  gutter-desktop: "40px"
  container: "1320px"
  section: "clamp(4.5rem, 2.75rem + 5.5vw, 8.5rem)"
components:
  button-primary:
    backgroundColor: "{colors.flow-cyan}"
    textColor: "{colors.night}"
    rounded: "{rounded.control}"
    padding: "0 22px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.flow-cyan-soft}"
    textColor: "{colors.night}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.digital-white}"
    rounded: "{rounded.control}"
    padding: "0 22px"
    height: "48px"
  input:
    backgroundColor: "{colors.deep}"
    textColor: "{colors.digital-white}"
    rounded: "{rounded.control}"
    padding: "11px 14px"
    height: "48px"
  chip:
    backgroundColor: "transparent"
    textColor: "{colors.body-mist}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "44px"
  chip-selected:
    backgroundColor: "{colors.flow-cyan}"
    textColor: "{colors.night}"
  tag-example:
    backgroundColor: "#1e1410"
    textColor: "#f29a72"
    rounded: "{rounded.pill}"
    padding: "3px 10px"
  status-cell:
    backgroundColor: "transparent"
    textColor: "{colors.secondary-gray}"
    typography: "{typography.label}"
    padding: "0 0 5px"
  link-continue:
    backgroundColor: "transparent"
    textColor: "{colors.digital-white}"
---

> **2026-11-22:** Renkler grafit, krem ve turuncuya geçti (ana sayfa görünümü). Eski koyu lacivert ve turkuaz görünüm sitenin hiçbir yerinde kullanılmaz. Aşağıdaki "Flow Cyan" gibi adlar eski; değerleri yenidir ve vurgu rengi turuncudur (#e6531d). Kaynak: `src/app/globals.css`.


# Design System: Orkeflow

## Overview

**Creative North Star: "The Process Ledger"**

Every surface is a ruled ledger of work. A repeated task appears as a row: what a team does by hand today on one side, the connected flow on the other, joined by one connector line that passes through the agent. The page is read the way an operations lead reads a status board: rows, columns, hairline rules, and a few lit connection points that show where the work is moving. Brand neon exists only to show flow and state, never to decorate.

The ground is flat night navy with a single raised band colour; depth comes from rules and tonal bands, not shadows. Type is one DIN-derived family (Barlow, chosen to sit beside the brand's Bahnschrift lettering in the logo and film) with a semi-condensed cut reserved for column heads, labels and status cells. Motion is spent in one place: the interactive example's status board, whose cells flip character by character like a split-flap board when the visitor runs it.

The system refuses the category default: glowing orbs, three equal feature cards, client-logo strips, stat bands and gradient washes. Trust is built from visible mechanism (input, classification, agent, human approval, action) and explicit scope.

**Key Characteristics:**
- Ruled ledger rows (1px `#2a2a31`) instead of cards
- One connector geometry: cyan ring, line, blue node or agent mark, line, violet ring
- Neon encodes stage: cyan input, blue processing, violet agent/outcome
- Flat colour fields only; no gradient washes, no glow
- One family, two widths; sentence case everywhere
- Brand logo and film used as delivered, never redrawn or overlaid

## Colors

A night-navy ground with three stage colours that only ever mark flow, connection or active state.

### Primary
- **Flow Cyan** (#e6531d): primary actions (filled button), input stage rings, selected filter chips, focus rings, and the hover/focus state of text links. At rest, the filled primary button is the only cyan a visitor clicks.
- **Flow Cyan Soft** (#f0703f): hover state of the primary button only.

### Secondary
- **Process Blue** (#f29a72): the processing node in connectors, the active (in-progress) status cell, connector fills while the example runs.

### Tertiary
- **Agent Violet** (#c9c2b8): outcome rings, the completed result cell of the status board, control/approval list markers.

### Neutral
- **Night** (#0e0e12): page ground, header, footer.
- **Deep** (#131318): input and status-cell fill, inline code.
- **Surface** (#18181e): the one raised band (interactive example section, control diptych, estimator panel, notes).
- **Digital White** (#f5f3ee): headings and primary text.
- **Body Mist** (#d4d0c8): long-form body and lead copy on night.
- **Secondary Gray** (#a19d96): secondary copy, labels, inactive nav (7.5:1 on night, 6.7:1 on surface).
- **Ledger Rule** (#2a2a31): every structural hairline, column separator and table rule.
- **Field Stroke** (#57555c): input, ghost-button and chip outlines (3.2:1 on night, meets non-text contrast).
- **Alert Coral** (#ff8f8f): validation and delivery errors only.

### Named Rules
**The Stage Colour Rule.** Cyan, blue and violet appear only on connectors, rings, status cells and the primary action. A word is never coloured for emphasis.

**The Flat Field Rule.** Colour is applied as flat fields. No gradients anywhere, including the status board: its split-flap character lives in the character flip, not in a painted tile.

**The Ink-At-Rest Rule.** Text links rest in Digital White; their arrow and underline turn Flow Cyan only on hover or focus. The filled primary button is the only cyan a visitor sees before interacting.

## Typography

**Display Font:** Barlow (with Bahnschrift, Segoe UI, system-ui)
**Body Font:** Barlow
**Label Font:** Barlow Semi Condensed (with Bahnschrift SemiCondensed)

**Character:** A calm, engineered DIN grotesk at medium weight; headlines are set tight and quiet rather than loud, and the condensed cut gives labels and status cells the look of a ruled board.

### Hierarchy
- **Display** (500, clamp(2.5rem → 4.6rem), 1.02, -0.028em): the home H1 only.
- **Headline** (500, clamp(1.95rem → 3.6rem), 1.05, -0.024em): inner page H1 and the closing call to action.
- **Title** (500, clamp(1.85rem → 2.8rem), 1.08, -0.02em): section headings (H2).
- **Subtitle** (500, clamp(1.25rem → 1.5rem), 1.25): row names, ledger items, FAQ questions.
- **Lead** (400, clamp(1.125rem → 1.3rem), 1.5, Body Mist): page introductions.
- **Body** (400, 1.0625rem, 1.6): running text, max 66ch.
- **Label** (Semi Condensed 500, 0.9375rem, +0.01em, sentence case): column heads, meta, units, status cells.

### Named Rules
**The Sentence Case Rule.** No all-caps labels and no eyebrows above headings; the condensed cut does the work caps would.

**The Quiet Headline Rule.** Headlines stay at weight 500; hierarchy comes from size and colour, not bold.

## Layout

A 12-column grid inside a 1320px container with 20px (mobile), 24px (≥640px) and 40px (≥1024px) gutters and a 32px column gap. Sections breathe on one rhythm (`clamp(4.5rem, 2.75rem + 5.5vw, 8.5rem)` vertical padding) and are separated by full-width ledger rules rather than background changes; only one band per page switches to Surface.

Recurring compositions: section heading on columns 1–6 with its explanation on 8–12, bottom-aligned; ledger tables with labelled columns that collapse to stacked rows with visible labels below 1024px; sticky left captions (columns 1–4) beside long right-hand lists; four-column timetables that become two columns at 768px and one below. Text is left aligned throughout. Below 768px every asymmetric layout collapses to a single column.

## Elevation & Depth

Flat by design. There are no box shadows. Depth is expressed by the Surface band against the Night ground, by 1px ledger rules, and by the 8px frame around the film and status board.

### Named Rules
**The No-Glow Rule.** Nothing glows: not the logo, not buttons, not rings. The film carries the only light in the system.

## Shapes

Hairlines and small radii. Ledger rows, section rules and status cells are square (status cells are a bottom hairline, not a box). Controls use 4px corners, notes 6px, the film frame and status board 8px; filter chips and the "Örnek senaryo" tag are full pills. The recurring silhouette is the connection ring: a hollow 9px circle (13px large) with a 1.5–2px stroke that fills when its step is done.

## Components

### Buttons
- **Shape:** gently squared (4px), 48px tall (44px small).
- **Primary:** flat Flow Cyan with Night text, 22px side padding, optional trailing arrow icon.
- **Hover / Focus:** primary lightens to Flow Cyan Soft; ghost border turns cyan; all buttons press down 1px on `:active`; 2px cyan focus ring with 3px offset.
- **Ghost:** transparent with Field Stroke border and Digital White text.

### Chips
- **Style:** pill outline in Field Stroke with Body Mist text, 44px tall.
- **State:** selected chips fill Flow Cyan with Night text and expose `aria-pressed="true"`.

### Inputs / Fields
- **Style:** Deep fill, Field Stroke border, 4px corners, 48px minimum height; label always above, hint below the label, error below the field.
- **Focus:** border and 1px ring in Flow Cyan.
- **Error:** Alert Coral border plus an icon-led message linked by `aria-describedby`; an error summary box (coral outline) receives focus on failed submit.

### Navigation
- **Desktop:** logo left, four Secondary Gray links that turn Digital White on hover with a cyan hairline underline growing from the left; the current page keeps the underline. Primary "Projenizi anlatın" button right.
- **Mobile:** native modal `<dialog>` taking the full screen, large 1.6rem ruled links with a ring marker (filled cyan for the current page), service links below, full-width primary button.

### Status Board (signature component)
The interactive example: a Night panel with an 8px frame. Its top strip carries the simulation label ("Etkileşimli örnek — gerçek sistemlere veri göndermez") beside a violet ring, then condensed column heads (Adım, Durum, Ayrıntı) and four rows on one continuous vertical rail. Each row has a node (hollow stage rings; the Orkeflow mark for the agent step), a name, a status cell (condensed text over a bottom hairline) and a detail. Running the example lights rows in sequence: the active cell turns Process Blue and its ring pulses, the rail fills blue as each step completes, rings fill, and completed values arrive through a left-to-right character flip in their stage colour (cyan, blue, violet). Reduced motion swaps values instantly. A ruled caption beneath names every node.

### Ledger Row (signature component)
A row on the 12-column grid: task name (Subtitle), "today by hand" text in Secondary Gray, the connector, and "in the flow" text in Digital White. Rows that involve an agent show the Orkeflow mark as the middle node; pure automation rows show a filled blue ring. A ruled caption under the ledger names the connector's nodes, and every row has an id so the first viewport's task index can link to it.

### Scenario Row
Scenarios are ledger rows too, never a card grid: title, a "Tetikleyici:" caption and the "Örnek senaryo" pill on columns 1–4; summary, a horizontal route (one rule, a ring per step: cyan first, blue middle, violet last) and a "Senaryoyu incele" link on columns 5–12. The route stacks vertically below 768px.

### Text Links
"Continue" links (Hizmetlerin tamamı, Senaryoları filtreleyin, Aşamaların ayrıntısı) rest in Digital White with a trailing arrow; on hover/focus the arrow turns cyan and shifts 3px and the label gains a cyan underline.

## Do's and Don'ts

### Do:
- **Do** separate content with 1px Ledger Rule (#2a2a31) hairlines and spacing before reaching for a container.
- **Do** use the connector (cyan ring → line → node → line → violet ring) wherever a flow is described, with the text stating the same information.
- **Do** label every example flow, scenario and simulation as an example ("Örnek senaryo", "Etkileşimli örnek — gerçek sistemlere veri göndermez").
- **Do** use the dark-ground logo SVG unaltered on Night, at 32px+ height, linked to the home page.
- **Do** keep the hero film in its own 16:9 frame with the control in the rail below it.

### Don't:
- **Don't** use gradient washes, glows, glassmorphism or drop shadows.
- **Don't** colour single words in headings or use gradient text.
- **Don't** add eyebrow labels above headings or set labels in all caps.
- **Don't** build sections from identical icon cards or show client logos, metrics, prices or durations that do not exist.
- **Don't** overlay text or buttons on the hero film, or crop it. It autoplays muted and loops.
- **Don't** number things that are not a real sequence; the five process stages are the only numbered list.
- **Don't** put labels or pills above headings; example and simulation labels sit beside or below the title, or inside the component they describe.
- **Don't** colour resting text links or result numbers with neon.

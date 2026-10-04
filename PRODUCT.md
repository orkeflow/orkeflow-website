# Product

<!-- impeccable:product-schema 1 -->

> Source: every fact below is taken from `prd.md` (v1.0, 3 Ekim 2026) and the existing brand kit (`README.md`, `PROMPTLAR.md`, `output/`). No separate interview was held; the user asked for the build to proceed from the PRD without pausing. Items marked *open* are undecided business facts, not design choices.

## Platform

web

## Stack

Next.js (App Router) + TypeScript, pages rendered on the server or at build time; client JavaScript only on interactive islands. Chosen because prd.md §9.1 names "TypeScript-based React that renders HTML on the server or at build time; Next.js may be used". The app lives at the project root; the brand kit (preview `index.html`, `output/`, Python scripts) lives unchanged in `brand/`.

## Users

- SME owners and managers who want to cut repeated workload.
- Operations teams moving data by hand between scattered tools.
- Sales and customer-service teams who need requests classified and followed up.
- E-commerce and service businesses connecting orders, requests and reporting.
- Technical decision makers checking control, integration, maintenance and data use.

They arrive mostly non-technical and need to recognise their own repeated task in a concrete example before they will describe a project.

## Product Purpose

Orkeflow is an AI and automation agency. It builds digital AI agents, automates repeated work and connects the tools a company already uses. The site explains this plainly, lets visitors map it onto their own processes, and collects qualified project requests (company, need and contact details). Success = valid project requests, CTA clicks, form completion, service/scenario reads, user-started video plays.

## Positioning

"Orkeflow, tekrar eden işleri yapay zekâ ajanları ve otomasyonla birbirine bağlı iş akışlarına dönüştürür." The mechanism: an agent node sits inside a connected flow (input → classify → human approval → action), with explicit human-approval points and scoped delivery rather than open-ended "AI does everything" claims.

## Operating Context

Visitors evaluate on desktop at work and on phones between tasks. They compare against their own forms, CRMs, inboxes, spreadsheets and order systems. The conversion is a written project description, not a booking or a purchase.

## Capabilities and Constraints

- Five services: AI agents, workflow automation, integrations, reporting, process consulting.
- Four example scenarios: Sales & CRM, Customer support, E-commerce, Operations & reporting — always labelled "Örnek senaryo".
- Interactive workflow example (simulation only, sends no data), time-saving estimator (hours only, no money), filters, FAQ, lead form with real server states.
- Turkish only for v1. No membership, portal, payment, pricing, booking.
- *Open:* production domain, real email/phone/social/address, form delivery provider + credentials, company legal details and data-processing practice, analytics provider, hosting.

## Brand Commitments

- Name "Orkeflow"; logo SVGs in `output/` are binding — never redrawn, recoloured, glowed or re-typeset. Dark-ground logo on dark, light-ground logo on light.
- Hero film `output/orkeflow-hero-1080p.mp4` (1920×1080, 12 s, silent, loop) + poster must appear on the home page in its own 16:9 media area, full frame, no overlaid text, user-initiated playback.
- Palette pinned by the brief: night navy #070C18, surface #101A2D, flow cyan #4FF0DB, process blue #4F8CFF, agent violet #A078FF, digital white #F1F7FF, secondary #91A2B9, border #253247. Neon only for flow, connection and active state.
- Type direction pinned: Bahnschrift or a compatible geometric sans with full Turkish support.
- Motif: lines, connection points, the open "O" ring with two agent eyes.
- Operiqo and Leftflow are concept references only; never named on the site.

## Evidence on Hand

- Logo set, mark, favicons, hero MP4 and poster in `output/`.
- No customers, testimonials, case studies, metrics, team bios, certificates, prices, delivery times or partner integrations exist. None may be invented; trust is built on explainable process, scope and human control.

## Product Principles

1. Show the mechanism, not a promise: every claim is a concrete flow a visitor can follow.
2. Human control is a feature: name where approval happens.
3. Scope before numbers: no prices, durations or results until discovery.
4. Honest states: example labels, simulation labels, and form success only on real acceptance.
5. Plain Turkish for non-technical readers.

## Accessibility & Inclusion

WCAG-level targets from prd.md §9.5: full keyboard use, visible focus, skip link, landmarks, 4.5:1 text contrast, 44×44 targets, reduced-motion respected (poster instead of motion), no info by colour alone, no overflow 320–1440 px.

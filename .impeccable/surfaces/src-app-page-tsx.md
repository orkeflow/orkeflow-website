---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: []
---

## Scope

Orkeflow home page (`/`) and the shared shell (header, footer, mobile menu) that every route inherits. Visitor mode: Persuade. Content routes (services, scenarios, resources) inherit this world in Read mode.

## Audience, job, action

Non-technical SME owners, ops, sales and support leads who repeat the same hand work every week. Job: recognise their own task, see how a flow with an agent and a human approval would handle it, then describe their project. Primary action: "Projenizi anlatın" → /iletisim. Secondary: "Çözümleri inceleyin" → /cozumler.

## Proof and constraints

Proof = the mechanism made visible (input → classify → agent → human approval → action), the real hero film, explicit scope and control. No customers, metrics, prices, durations. Every scenario labelled "Örnek senaryo"; the simulation labelled "Etkileşimli örnek — gerçek sistemlere veri göndermez".

## Direction contract

THESIS: The page is a process ledger. Every repeated task appears as one row: what the team does by hand today on the left, the connected flow on the right, joined through the agent node. It refuses the category default of glowing orb hero, three feature cards, logo strip and stat band.

OWN-WORLD: Flat night navy #070C18 ground, one raised band #101A2D, 1px #253247 ledger rules on a 12-column grid. Neon appears only on connectors and active states and encodes stage: cyan = input, blue = processing, violet = agent/outcome. Connection points are hollow 8px rings that fill when a step is active. The open-O mark is the agent node. Barlow (Bahnschrift-compatible DIN family) for everything; Barlow Semi Condensed for ledger column heads and status cells. Controls 4px radius, ledger rows square, film frame 8px. Primary button is a flat cyan field with navy text.

STORY: Read the H1 and see the film → find your own hand task in the ledger → run the example and watch a request reach human approval → see services, scenarios and process as more ledger rows → estimate hours → describe the project.

FIRST VIEWPORT: 1440×900: 72px header (dark logo left, four nav links, cyan "Projenizi anlatın" right). H1 top-left across columns 1–8, two lines at ~76px. Below it, columns 1–4 hold the description and both CTAs, and beneath them (desktop only) the ledger index: the four hand tasks as ruled rows with cyan rings, each linking to its own ledger row, so the visitor can "find your own hand task" (STORY) from the first viewport; columns 5–12 hold the 16:9 film frame (~800px wide) with poster, its play/pause control in a caption rail under the frame, never on the picture. A single ledger rule runs under the header. Mobile: H1, description, CTAs, full-width 16:9 film, control rail.

FORM: Before/after process ledger, position 5 on my ordered list of seven (swimlane chart, flow spine, intake queue, transit route map, before/after ledger, ops console, editorial explainer); seed 80577b86. Raises: from the split-flap concourse board (competitive), the workflow example becomes a status board whose cells flip character by character when the visitor runs it, collapsing to an instant swap under reduced motion. From the zoo guide map (declined), one connector geometry drives the hero rule, ledger rows, workflow board and process line, with flat colour fields and no gradient washes. From the sapeur plate (declined), every flow figure carries a ruled caption naming its nodes.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved

Real contact channels, form delivery provider, production URL, company legal details, analytics provider. Unattended run: the user asked for the build to proceed without pausing, so the dealt structure was taken as assigned without a decision page.

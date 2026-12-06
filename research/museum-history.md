# B’Restaurant interactive museum — historical evidence and commercial asset clearance

**Report path:** `research/museum-history.md`
**Verified:** 2026-12-06 (host clock, UTC 06:09–06:25 / +07 13:09–13:25).
**Scope:** research artifact for wayfinder map [#66](https://github.com/BinhNguyen1912/restaurant-management-system-FE/issues/66) and research ticket [#68](https://github.com/BinhNguyen1912/restaurant-management-system-FE/issues/68). Research only — no code, no deployment, no tracker writes, no purchases, no bulk downloads.
**Status of this file:** replaces an untracked draft of the same path left by an earlier session; every claim below was re-fetched and re-checked in this session, and three of that draft's statements did not survive (see *Corrections*).

This report supports an **object-led, plural** account of Vietnamese food culture. What is actually cleared for commercial use is narrower than what is historically interesting: a small set of dated Vietnamese ceramics and Champa sculpture (CC0, Cleveland), one jar with a first-party 3D model, and CC0 Wikimedia Commons photographs of the same VNMH bronzes. Founding legends, phở's origin, imperial-banquet claims, and every B’Restaurant-specific asset remain **legend**, **disputed**, or **NOT CLEARED**. Use the eight chapter names as provisional navigation, never as eight stages of one continuous cuisine.

---

## Summary and recommendation

- **Build now (cleared + supported):** a small dated ceramics gallery (1300s → 1500s–1600s) from Cleveland CC0 imagery, plus the 1998.285 Covered Jar as the anchor 3D object (CC0, first-party GLB verified reachable).
- **Build with labels:** Đông Sơn material culture via CC0 Commons photographs of the VNMH Hoàng Hạ drum and Đào Thịnh jar; Hùng Kings commemoration via UNESCO's 2012 inscription text, labelled **living heritage / legend**, not dated history.
- **Hold:** continuous-lineage claims (Hùng Kings → B’Restaurant), a fixed phở origin date or inventor, court/imperial provenance for specific dishes, and any reconstructed period banquet scene.
- **Do not treat "old object" as "cleared photo":** museum authority is not a licence. VNMH and Vietnam Tourism media are **NOT CLEARED**; unresolved means unused, not "credit it and go".
- **Recommendation:** approve an “objects, stories, living variations” storyboard with visible evidence badges and a complete 2D equivalent, and gate each stronger claim on further verification. Do not publish a photorealistic historical dining scene on this evidence base.

---

## Mandate check and method

Checklist honoured: loaded `research` and `source-driven-development`; spawned nobody; read #66, #68 and #68's comments via the public API; covered all eight candidate chapters; separated supported / legend / disputed / reconstruction / unverified; separated authority from rights; wrote exactly this one file; no other writes, installs, purchases, bulk downloads, commits, pushes, or settings/tracker changes.

- **#66 verified:** open, labelled `wayfinder:map`, titled “Map: B’Restaurant — Bảo tàng ẩm thực Việt Nam tương tác”. Requires VI/EN, 3D with a full 2D alternative, preserved API/auth/i18n/order/payment/admin flows, no production deploy, and confirmation of the inherited eight-chapter direction. Retrieved: `https://api.github.com/repos/BinhNguyen1912/restaurant-management-system-FE/issues/66`.
- **#68 verified:** open, labelled `wayfinder:research`, parent #66, body still says “**Blocked by:** #71”. Retrieved: `https://api.github.com/repos/BinhNguyen1912/restaurant-management-system-FE/issues/68`.
- **#71 verified closed** at `2026-12-06T05:50:18Z`. Retrieved: `https://api.github.com/repos/BinhNguyen1912/restaurant-management-system-FE/issues/71`.
- **#68 comment retrieved** (`/issues/68/comments`, 2026-12-06T05:31:18Z): the earlier scout aborted with `Declared subagent skill(s) not found: research, source-driven-development`. Both skills loaded successfully in this session, and research completed — so the practical blocker is resolved even though #68's own `Blocked by: #71` line is stale. Parent owns reconciling that line; no tracker write was made here.

**Tooling.** No dedicated search, URL-reader, memory-search or code-navigation tool was exposed in this session. Work used bounded `curl` requests (20–60 s timeouts), in-memory HTML-to-text extraction (`/tmp/mus/x.py`), and JSON parsing of first-party APIs. HTTP status alone was never treated as evidence: a 200 carrying a CAPTCHA/JS interstitial was counted as a failure, and CDN image binaries and the GLB were **not** downloaded (a 64-byte range probe was used to confirm file type). Makers of the historical objects are unnamed in every retrieved record and are left unnamed here.

**Local repo check (read-only, for scope only).** `research/` is untracked; HEAD is `f8b4136` on branch `research/museum-history`. `src/` and `components/` contain no museum code (`grep -rli "museum\|bảo tàng"` returned nothing), and `messages/en.json` / `vi.json` hold 1529 / 1570 operational keys with no museum strings — consistent with “nothing built yet”. No application file was modified.

---

## Certainty vocabulary (apply these labels in the UI)

| Label | Means | Never implies |
|---|---|---|
| **Supported** | An institution's own object metadata, or a direct record of what an institution publishes today. | Independent proof of a historical *interpretation*. |
| **Qualified** | Official narrative or journalism without underlying archival citation. | Archival corroboration. |
| **Legend** | Tradition explicitly presented as legend by the source. | A date, a genealogy, or biological descent. |
| **Disputed** | Sources disagree, and at least one source acknowledges the disagreement. | That no evidence exists. |
| **Reconstruction** | A new depiction inferred from evidence. | An original historical witness. Must be visibly marked. |
| **Unverified** | Not checked, or check failed. | Anything publishable as fact. |

Rights labels are separate: **CLEARED**, **CLEARED-metadata-verified**, **NOT CLEARED**.

---

## Corrections to the earlier untracked draft

Three statements in the prior same-path draft were re-tested and did not hold as written:

1. **UNESCO Hùng Kings ICH page was recorded as CAPTCHA-blocked. It is not.** `https://ich.unesco.org/en/RL/worship-of-hung-kings-in-phu-tho-00735` returned **HTTP 200 / 153,434 bytes** with substantive inscription text, decision number and inscription year (below). The claim “no UNESCO primary text was verified for this element” was therefore too pessimistic — UNESCO now corroborates *Founding F2* at a higher authority level than the VOV republication alone.
2. **The Sketchfab model statistics were right but were read from the wrong fields.** The response has **no** `textures` / `materials` / `animations` arrays (all `null`); the counts live in `textureCount: 8`, `materialCount: 3`, `animationCount: 1`. Same numbers, corrected provenance — matters because a naive re-check against the arrays would “prove” the model has zero textures.
3. **The GLB download path was reported only as a Sketchfab viewer link.** The Cleveland object API publishes a **first-party** glTF asset with a SHA-256 and a licence-compatible host; that is now verified reachable and is the better artifact to plan around.

Two further corrections of substance are folded into the matrices: **Huế “capital 1802–1945”** is not a clean interval (see *Dynasties D2*), and the Commons **`File:HoangHa.jpg` is mislabelled** (see *Assets*).

---

## Claim → source → certainty matrix, by provisional chapter

### 1. Origin — *what objects can tell us*

| # | Claim | Evidence and certainty | Defensible treatment |
|---|---|---|---|
| O1 | The Hoàng Hạ bronze drum is a Đông Sơn drum bearing scenes the museum reads as rice-milling, stilt houses, boats, armed figures and performance. | **Supported (object + described motifs).** VNMH, article by Trịnh Sinh, transl. Nguyen Thai Hung, dated 10/01/2019 [S1]. Gives face 78.5 cm, height 61.5 cm, 16-point star, 14 birds, ≳2 stilt houses, a couple milling rice, 6 boats. | Show a sourced description and/or a cleared photograph; caption as “the museum identifies…”. Do not render an invented ancient meal. |
| O2 | The drum functioned as a solar calendar / sun watch. | **Disputed.** [S1] reports Bùi Huy Hồng's shadow-stake experiment (345 mm stake), notes it “caused many discussions among scholars”, and states plainly: “We don't exactly know whether the ancient people used the drum as a calendar.” | Optional “how do we read an object?” panel. Never animate calendar use as fact; no automatic equation of an interpreted motif with a modern ethnic practice. |
| O3 | The drum documents a specific sacrifice ritual. | **Disputed / interpretive.** [S1] describes a captive-killing scene and links it to a rain-giving ritual as something “believed”, while noting scholars interpret motifs differently. | Present as one reading among several. Not a basis for depicting sacrifice. |
| O4 | The Đào Thịnh jar is a Đông Sơn bronze jar found in 1961 and is the largest of its type found in Vietnam. | **Supported (object).** VNMH [S2], 10/01/2019: found September 1961 by a local resident at a Red River landslide, Yên Bái; 98 cm tall, mouth 61 cm, bottom 60 cm; National Treasure in the first review round. | Safe dated object caption. |
| O5 | The jar was used to store rice seed. | **Qualified at best; the source itself hedges.** [S2]: “bronze jars were used for storaging rice seeds, **maybe** the ancient people…”; ash, a human tooth and a small bronze jar found inside suggest a tomb; the cremation reading “needs more evidences”. | Say “the museum suggests…”. Do not state “this jar held the ancestor of today's rice dish.” |
| O6 | Hoàng Hạ motifs prove a rice-farming diet. | **Unverified.** No cooking-residue, archaeobotanical or dietary study was retrieved. Motifs are iconography, not diet. | Do not claim cuisine from ornament. Flag as a research gap. |

### 2. Founding — *stories people tell*

| # | Claim | Evidence and certainty | Defensible treatment |
|---|---|---|---|
| F1 | Âu Cơ and Lạc Long Quân are the mother and father of the Vietnamese and parents of the Hùng Kings. | **Legend**, explicitly labelled: “There's a legend that…”, VNMH-hosted VOV report, 29/04/2016 [S3]. | “A founding legend tells…” / “Truyền thuyết kể rằng…”. No reign dates, no genealogical diagram presented as descent. |
| F2 | Communities make rice-based offerings — square cakes and glutinous cakes — at the Hùng Kings commemoration. | **Supported as a described living practice, by UNESCO.** [S4]: “Communities make offerings of rice-based delicacies such as square cakes and glutinous cakes…”. Inscribed **2012**, decision **7.COM 11.36**. Independently corroborated by [S3], which names bánh chưng and bánh dày and quotes a 2016 participant. | Present as *contemporary attested practice plus a legend*, dated to the sources. This is the strongest factual footing in the chapter — and it is evidence about 2012–2016 ritual, not about antiquity. |
| F3 | The 10th day of the third lunar month is the commemoration and has been a national holiday since 2007. | **Qualified.** [S3] states both. | Cite as reported by VOV/VNMH. Fine as dated context. |
| F4 | Bánh chưng was invented in the Hùng Kings era (the Lang Liêu story) and its ancient recipe is known. | **Unverified.** No retrieved source dates the invention or gives an ancient recipe; [S4] describes offerings without an origin date. | Keep the Lang Liêu narrative under an explicit legend badge, or omit. Do **not** translate “traditional” into “ancient”. |
| F5 | The Hùng Kings era is a dated historical period usable as a timeline anchor. | **Unverified as dates.** [S3] offers no dates; Wikipedia's `Bánh chưng` and `Hùng Kings` summaries were retrieved but are tertiary and give none on this point. | Avoid any year label. If a chronology is required, source it separately and mark it as scholarly convention. |

### 3. Dynasties — *vessels through time*

| # | Claim | Evidence and certainty | Defensible treatment |
|---|---|---|---|
| D1 | Vietnamese ceramics include, in museum attribution: a 1300s blue-and-white storage jar and dragon stem cup; 1400s dragon-shaped ewer, bird-shaped jar and double-ducks jar; a 1500s–1600s covered jar. | **Supported as current collection attributions.** Cleveland API objects [S5]–[S9], each with `culture: ["Vietnam"]`, `share_license_status: CC0`, maker unnamed. | An object-led dated sequence is fully defensible. Repeat the museum's century ranges verbatim; never invent exact years. |
| D2 | Huế was the capital of Vietnam from 1802 to 1945 under the Nguyễn dynasty. | **Disputed as a clean interval.** Vietnam Tourism says “capital from 1802 to 1945” [S10]. Wikipedia's `Nguyễn dynasty` summary [S11] says the dynasty ruled unified Vietnam independently **1802 until the start of the French protectorate in 1883**. Both can be right (imperial seat vs. sovereign power), but the museum must not flatten them. | Publish as two clocks: “imperial capital 1802–1945” **and** “independent Nguyễn rule ends 1883 under the French protectorate”. Attributed wording, pending specialist review. |
| D3 | Bún bò Huế was served at the Nguyễn court. | **Unverified.** [S10] calls bún bò “the legendary royal cuisine of Hue” and “the famous spicy royal beef noodle soup” — marketing register, no menu, no court record, no date. | Allowed only as “described by the tourism authority as *royal*-associated”, or drop the word “royal”. **Hold any reconstructed imperial banquet.** |
| D4 | These ceramics were imperial property or household ware for a specific dish. | **Unverified.** Provenance in the API is dealer/collector → museum (e.g. 1998.285: Bangkok flea market → Gordon K. Mott, bequest). No findspot is recorded. | Say what the label says: form, date, decoration, credit line. Nothing about owners or contents. |

### 4. Regions — *many places, many communities*

| # | Claim | Evidence and certainty | Defensible treatment |
|---|---|---|---|
| R1 | Champa art from Trà Kiệu belongs to the history of the territory now in central Vietnam, and is distinct from Vietnamese imperial dynasties. | **Supported (attribution) / qualified (framing).** Cleveland `Elephant`, 1982.10, 900–950, `culture: ["Vietnam, Tra-Kieu, 1st half of 10th Century"]` [S12]. | Name Champa explicitly; use sculpture as regional cultural context, **not** as dietary evidence. Do not convert historical geography into present-day ethnic ownership. |
| R2 | Mì Quảng is associated with Quảng Nam; bánh bèo and bún bò with Huế; bánh xèo with the Mekong Delta and widely eaten in the south and centre. | **Qualified.** Vietnam Tourism dishes page [S13] makes each attribution. | A map of *attributed examples*, not fixed culinary borders. Avoid North/Central/South essentialism — including [S13]'s own “Northern food is known for its simplicity… Southerners like to add sugar”. |
| R3 | Cao lầu is unique to Hoi An and is “a fusion of Japanese, Chinese and Vietnamese influences”. | **Disputed / unsourced.** [S13] asserts the genealogy, then immediately undercuts itself: “Authentic cao lầu is said to be made from the water found in the thousand-year-old Ba Le well… rumoured to have magical properties.” | Either omit, or present as a local claim with the rumour flagged. Do not map it onto a dated migration narrative. |
| R4 | Minority-community cuisines are represented. | **Unverified — genuine content gap.** No first-party evidence from any specific ethnic community was retrieved. | Do not imply national coverage. Mark as a gap, not as neutrality. |

### 5. Streets — *a living kitchen*

| # | Claim | Evidence and certainty | Defensible treatment |
|---|---|---|---|
| ST1 | In Hanoi, phở is a breakfast dish sold at early-morning sidewalk stalls, assembled to order. | **Qualified.** Vietnam Tourism [S14], present-tense description (stalls “set up shop along the sidewalks… the cook will assemble each bowl to order”). | Usable as a *current* description, attributed and dated. Excellent basis for a commissioned contemporary photo/video, not for a historical scene. |
| ST2 | By the 1930s, mobile `gánh phở` vendors on bamboo shoulder poles were a common sight in the Old Quarter. | **Qualified — and now better sourced than before but still thin.** [S14] states it. A Vietnamese-language Tuổi Trẻ feature by Trịnh Quang Dũng (08/12/2017) [S15] independently dates the street-food boom to the Red River wharves c. 1908–1909 and claims a `gánh phở rong` was recorded by Henri Oger in *Technique du peuple Annamite* (1908–1909). The Oger plates are real and public-domain [S16], but **I did not locate the specific phở plate** and could not open the Library of Congress record. | A 1908–1930s street tableau is a **reconstruction**. Ground it in an actual Oger plate if one can be identified, else keep it typographic. Do not present a generated or stock street scene as period evidence. |
| ST3 | Ô Quan Chưởng was where discarded beef bones were collected and boiled into the first phở. | **Disputed.** [S15] repeats the popular account but places the origin at the river wharves among buffalo-soup (`xáo trâu`) sellers switching to beef. Vietnamese Wikipedia's `Phở` [S17] reports the Ô Quan Chưởng version as a claim by “some writers, poets and historians”, alongside Nam Định/Vân Cù and Quảng Đông and pot-au-feu theories. | Show as **one of several competing origin stories**, each labelled. Never a single scene titled “where phở began”. |

### 6. Taste Evolution — *variation, movement, adaptation*

| # | Claim | Evidence and certainty | Defensible treatment |
|---|---|---|---|
| T1 | Phở's origin is contested; there is no agreed birth date, inventor or single source cuisine. | **Disputed — well documented as disputed.** Four competing accounts are set out and critiqued in [S15]: (a) Cantonese 牛肉粉 / *ngưu nhục phấn*, which [S15] rejects because the technique is unlike phở; (b) French *pot-au-feu*, which [S15] rejects after consulting Larousse, since it is a mixed-vegetable beef stew eaten with bread; (c) native `xáo trâu` → `xáo bò`, which [S15] calls the reading most consistent with early-20th-c. material; (d) a Nôm etymology (米 + 言 + 普) from the vendor cry “phớ ơ!”. [S14] instead presents a French-colonial beef-surplus mechanism and calls Nam Định the “believed” cradle. [S17] lists Nam Định/Vân Cù and Hà Nội/Ô Quan Chưởng as competing claims. | This is the single richest **“how history is argued”** exhibit available. Show ≥3 competing theories with their evidence and their critics. Publish **no** birth year and **no** inventor. Explicitly note that a claimed French etymology for the *word* is contested. |
| T2 | Phở's name first appears in print in the 1930 Khai Trí dictionary. | **Qualified.** [S15] cites *Việt Nam tự điển* (Hội Khai trí Tiến Đức, 1930), quoting a definition (“rice batter cut small, cooked with beef”). | A defensible, checkable anchor — far better than a birth-year claim. Attribute to [S15] until the dictionary page itself is inspected. |
| T3 | Chicken phở was invented in 1939. | **Unverified.** Only [S14] asserts it, with no citation. | Do not publish. Mark as an open question, or omit entirely. |
| T4 | Phở changed after the 1954 partition as northerners moved south, becoming sweeter with more garnishes. | **Qualified.** [S14] states the migration and the north/south difference. A Chulalongkorn University thesis (Kunyarat Saengul, 2018, DOI `10.58837/chula.the.2018.504`) [S18] studies post-1986 adaptation, but **only its abstract was retrievable** — the PDF host timed out. | Say “Vietnam Tourism's account associates…”. Treat the 1954 mechanism as a qualified narrative, not a measured finding. Do not cite [S18] beyond what its abstract states. |
| T5 | Bánh mì is a baguette adapted from the French. | **Qualified.** [S13]: “Baguettes may have been adopted from the French, but bánh mì is as Vietnamese as it comes.” | One documented adaptation story, not proof that Vietnamese food is externally derived. |
| T6 | Bánh xèo is “another French-inspired delight”. | **Unverified — recommend rejection.** [S13] asserts it with no mechanism, and the same page's other origin claims are demonstrably loose. | Do not repeat. |
| T7 | The Subsidy Period is represented in the national collection by food-purchase coupons. | **Supported, narrowly.** VNMH object page, 11/05/2018 [S19]; image caption “Coupon booklets for food purchases, the Subsidy Period.” | Permitted as “the museum holds coupon booklets”. The page gives **no** dates, values, quantities or national uniformity — so no invented rationing numbers, no rationing mini-game. |
| T8 | Vietnam's food history is available as a single scholarly synthesis. | **Identified but not obtained.** Vu Hong Lien, *Rice and Baguette: A History of Food in Vietnam* (Reaktion Books, 2016) exists — OpenLibrary `/works/OL28377167W` [S20], reviewed in *Asian Affairs* 48(2) (2017) `10.1080/03068374.2017.1313632` and *Journal of Vietnamese Studies* 13(1) (2018) `10.1525/jvs.2018.13.1.140` (reviewer: Peters) [S21, S22]. | **Do not cite its contents** — I read none of it. Recommend the parent acquire it as the cheapest way to close the Dynasty/Taste chapters. |

### 7. Present — *an ongoing cuisine*

| # | Claim | Evidence and certainty | Defensible treatment |
|---|---|---|---|
| P1 | Contemporary Vietnamese cuisine includes many noodle soups, rice dishes, rolls and desserts, with strong regional variation. | **Qualified.** [S13] presents 21 dishes with attributed place associations. | Present as selected examples *the tourism authority currently chooses to feature* — explicitly not a canon. |
| P2 | Vietnamese dishes can be paired with dipping sauces; “Chúc ngon miệng!” is said before eating. | **Qualified.** [S13] opens with the phrase (“meaning 'enjoy your meal'”) and mentions `nước chấm` with bánh bèo. | A warm contemporary invitation, attributed. Not a universal rule for every family. |
| P3 | There is one shared Vietnamese table etiquette. | **Unverified.** No retrieval supports a single mandatory seating/chopstick/sharing rule across communities. | Do not claim one. Optional interactive can present *variation*, flagged as such. |
| P4 | B’Restaurant's own menu, sourcing, staff and prices. | **Absent — by design.** No B’Restaurant-authored contemporary evidence was supplied. Local `messages/*.json` contain brand copy but no verifiable sourcing. | Chapter 8 needs **B’Restaurant's own current evidence**: commissioned photography, named dishes, dated menus, staff consent. Nothing in this report substitutes for it. |

### 8. Table — *our table, today*

| # | Claim | Evidence and certainty | Defensible treatment |
|---|---|---|---|
| TB1 | Today's B’Restaurant table completes an unbroken journey from Đông Sơn / Hùng Kings food. | **Unverified — recommend explicit rejection.** Nothing retrieved documents intervening transmission, recipes, or any institutional lineage. The Đông Sơn material attests vessels and iconography, not dishes; the Hùng Kings material attests a 2012-inscribed ritual, not a recipe chain. | Make the final chapter an **avowedly present-day interpretation** by a named restaurant, visibly separated from museum content. Do not use “journey”, “lineage”, “from then to now”, or an animated continuous timeline. |
| TB2 | Museum content and commercial menu claims can share one surface. | **Editorial risk, not a historical claim.** A commercial claim inherits legal/marketing exposure that a labelled museum claim does not. | Keep separate chrome: evidence badge, credit line and confidence label for museum claims; menu claims stay plain commercial. Link to the existing order flow **without changing its contracts**. |

---

## Asset → provenance → permission matrix

**“CLEARED” means documented copyright permission for a named digital derivative on a specific platform — not a cultural/ethical endorsement, provenance certification, or a completed technical import.** No CC0 label here is generalised to an institution. No maker of any historical object is named in the retrieved records; do not invent artists. All credits below are **courtesy**, not CC0 conditions.

### Cleared — Cleveland Museum of Art (CC0)

| Asset | Evidence | Licence / decision |
|---|---|---|
| **Covered Jar 1998.285, 1500s–1600s** — anchor 2D/3D exhibit | API object [S5]: `share_license_status: CC0`, `copyright: null`, credit “Bequest of Gordon K. Mott”, stoneware with blue and white decoration, diam. 21.8 cm. Tombstone: “Covered Jar, 1500s–1600s. Vietnam. … The Cleveland Museum of Art, Bequest of Gordon K. Mott, 1998.285”. Page [S7] carries the same wording plus the reuse sentence. | **CLEARED — CC0.** Courtesy credit as quoted. CMA policy [S23] states CC0 works “do not require attribution or citation”. |
| **Same jar — first-party 3D (glTF)** | API `models.mobile.url = https://3d.clevelandart.org/1998.285/mobile/1998.285.glb`, with `sha256: 81fae9c614a3c144dbc978cd8f78eb672396abd8f8321cb7645f3f92ea771e7d`, `updated_at 2026-11-18`. **Live probe:** `HTTP/2 200`, `content-type: model/gltf-binary`, `content-length: 18,723,504`, `access-control-allow-origin: *`; a 64-byte range request returned `glTF` magic + JSON chunk header. | **CLEARED — CC0, first-party host.** Preferred over the Sketchfab copy: same licensor, no third-party terms, CORS-enabled, hash-pinned. **18.7 MB is a real performance constraint** — needs mesh/DRACO optimisation or a 2D-first default. Not downloaded; no visual, geometric or frame-budget test performed. |
| **Same jar — Sketchfab mirror** | Sketchfab API [S24]: uploader `clevelandart` / “Cleveland Museum of Art”, `license.label: CC0 Public Domain`, `requirements: “Credit is not mandatory. Commercial use is allowed.”`, `isDownloadable: true`, `faceCount: 94,021`, `vertexCount: 47,087`, `textureCount: 8`, `materialCount: 3`, `animationCount: 1`, published 2025-06-13, updated 2025-06-24. | **CLEARED — metadata-verified.** Keep as fallback only; the first-party GLB should win. A scan is a modern *derivative*, not the historical object. |
| **Stem Cup with Dragon Decoration 1989.360, 1300s** | API [S6]: CC0, maker unnamed, “Bequest of Mrs. Severance A. Millikin”, porcelain with underglaze blue. | **CLEARED — CC0 image** (`…/1989.360/1989.360_web.jpg`, 999×893). |
| **Ewer in the Shape of a Dragon 1989.359, 1400s** | API [S8]: CC0, same Millikin credit line. | **CLEARED — CC0 image** (694×893). No recipe, findspot or royal patron established. |
| **Storage Jar: Blue-and-White Ware 1972.40, 1300s**; **Double Ducks Jar 1989.357, 1400s**; **Bird-Shaped Jar 1989.358, 1400s** | API [S9]; `cc0=1&q=Vietnam` search [S25] returns **15** CC0 objects, of which 12 were inspected. | **CLEARED — CC0 images.** Usable to widen the dated ceramics case beyond three objects. |
| **Elephant 1982.10, 900–950, Trà Kiệu** | API [S12]: CC0, `culture: ["Vietnam, Tra-Kieu, 1st half of 10th Century"]`, sandstone, “Purchase from the J. H. Wade Fund”; provenance William H. Wolff (dealer) → CMA, 1982. | **CLEARED — CC0 image** (1116×893). **Not** dietary evidence. Provenance is dealer-to-museum, not a full excavation chain — an ethical review note, not a licence defect. |

### Cleared — Wikimedia Commons (photographer-released, CC0/PD)

The VNMH objects below have **no** museum-issued open licence, but independent photographers released their own photographs. This clears the *photograph* while leaving the *museum* un-cleared.

| Asset | Evidence | Licence / decision |
|---|---|---|
| **Đào Thịnh jar** — museum-installed photograph | `File:Dao Thinh jar … National Museum of Vietnamese History - Hanoi … DSC05483.JPG` [S26]: `LicenseShortName: CC0`, `AttributionRequired: false`, artist **Daderot**, own work, taken 2014-08-06, 1365×2048; description states “Photography was permitted in the museum without restriction. This artwork is old enough so that it is in the public domain.” | **CLEARED — CC0 (photographer's dedication).** Courtesy credit Daderot. |
| **Đông Sơn drums** — gallery photographs | `File:Dong Son Bronze Drum 09.jpg` (and 10, 13, 14, 18, 19) [S27]: `CC0`, artist **Gary Todd**, own work, 2012-11-28, 5184×3456, described as the VNMH “Dong Son Culture to Tran Dynasty Gallery”. | **CLEARED — CC0.** Courtesy credit Gary Todd. |
| **Ngọc Lũ jar lid** | `File:Cover of Ngoc Lu jar … Vietnam National Museum of Fine Arts … DSC04742.JPG` [S28]: `CC0`, Daderot, 2014-08-05, 3779×3612. | **CLEARED — CC0.** Note: a *different* object (Ngọc Lũ), not Hoàng Hạ. |
| **Henri Oger, *Technique du peuple annamite* plates, 1908** | `File:Activities of Tonkin.png`, `File:The front page of Technique du peuple annamite.png` [S16]: `Public domain`, artist **Henri Joseph Oger**, date 1908, credit line pointing to Library of Congress item `2021666950`, 3300×2115. | **CLEARED as public domain** — but see the caveat below: the LoC record itself returned 403, so PD status rests on the Commons metadata plus the 1908 publication date, not on a first-party rights statement. |
| ⚠️ **`File:HoangHa.jpg` / `File:HoangHaBronzeDrum.jpg` — DO NOT RELY** | [S29]: `Public domain`, artist VuThiAnh — but the description reads “HOÀNG HẠ BRONZE DRUM / **Hòa Bình Province** / h: 61.5cm, d: 79cm”. Hòa Bình is a different province from the drum's documented find site (Phú Xuyên, former Hà Tây/Hanoi) [S1], while the dimensions match the Hoàng Hạ drum. | **Rights OK, identification unsound.** This is the report's clearest example of the trap: a permissively licensed file whose caption conflicts with the institutional record. **Do not publish this file as the Hoàng Hạ drum** without resolving the province. Prefer the Gary Todd CC0 VNMH gallery photographs, which name the museum. |

### NOT CLEARED

| Asset | Evidence | Decision |
|---|---|---|
| **VNMH photographs, including Hoàng Hạ drum and Đào Thịnh jar museum media** | [S1]–[S3], [S19] carry only `Copyright © Ministry of Culture, Sport and Tourism` plus a webmaster licence number. No item-level reuse licence was found; a guessed terms-of-use path returned 404. | **NOT CLEARED.** Object age does not clear modern photography. Obtain written commercial reproduction/adaptation permission, or use the CC0 Commons photographs instead. |
| **Vietnam Tourism text and images** [S10], [S13], [S14] | Every retrieved page ends `© 2026 Viet Nam National Authority of Tourism. All rights reserved.` A `/terms-and-conditions` path returned 404. | **NOT CLEARED for media.** Text may inform **original paraphrased factual summaries** with attribution; images may not be copied. Do not scrape galleries. |
| **UNESCO ICH media for Hùng Kings worship** [S4] | Page text retrieved; every media item is credited `© Vietnam Institute of Culture and Arts Studies 2011`. | **NOT CLEARED.** Inscription/hosting is not a commercial licence. |
| **UNESCO ICH media for Mother Goddesses** | Same pattern; media `© Viet Nam National Institute of Culture and Arts Studies, 2014`. | **NOT CLEARED.** Also religious content not needed as food-exhibit atmosphere. |
| **Larry Burrows Vietnam photographs** — explicit negative control | CMA all-Vietnam query [S30] returns `share_license_status: Copyrighted` for 2025.242, 2025.223, 2025.238 (creator “Larry Burrows (British, 1926–1971)”), **no image supplied**. | **NOT CLEARED.** The museum's blanket open-access policy does not override per-object restriction. Not needed for this storyboard. |
| **Any AI-generated or stock “historical” imagery** | None selected, by instruction and by evidence: no retrieved source establishes a period scene for food. | **NOT CLEARED / prohibited as evidence.** May be used only if explicitly labelled as modern illustration — and even then it cannot carry a historical claim. |
| **B’Restaurant photography, narration, audio, diagrams, reconstructions** | No works, authorship agreements, model releases or commissions were supplied. | **NOT CLEARED / not yet acquired.** Commission terms must grant commercial web, translation and adaptation rights for VI/EN. |

### Locators (published by first-party metadata; binaries **not** fetched)

- Jar image: `https://openaccess-cdn.clevelandart.org/1998.285/1998.285_web.jpg` (900×884)
- Jar GLB: `https://3d.clevelandart.org/1998.285/mobile/1998.285.glb` (18,723,504 B; sha256 above)
- Stem cup: `…/1989.360/1989.360_web.jpg` (999×893) · Ewer: `…/1989.359/1989.359_web.jpg` (694×893) · Elephant: `…/1982.10/1982.10_web.jpg` (1116×893) · Storage jar 1972.40, Double Ducks 1989.357, Bird-Shaped 1989.358 — same `_web.jpg` pattern.

**What CC0 does and does not do.** CC0 [S31] permits commercial copying, modification and distribution without attribution; it does **not** grant trademark, privacy or publicity rights, imply museum endorsement, warrant historical attribution, or settle cultural-property questions. CMA will not issue a bespoke licence letter for CC0 material [S23] — so preserve the API response and `date_added`/`updated_at` fields as the licence evidence instead.

---

## Cross-cutting editorial rules for the parent

1. **Two clocks per claim.** Every exhibit states: object/event date or range, **and** the date the claim was sourced. A 2012 UNESCO inscription is not evidence about the 10th century.
2. **Rights and authority are orthogonal.** Institutional eminence raises historical confidence and *lowers* nothing about reuse risk. Neither substitutes for the other.
3. **Unresolved means unused.** “NOT CLEARED” is a publishing gate, not a to-do note.
4. **VI/EN must carry identical uncertainty.** “Believed”, “said to be”, “rumoured” must survive translation as hedges. All three Vietnam Tourism pages warn that non-English text is **AI-generated from the English original** [S10], [S13], [S14] — so they are unreliable as Vietnamese copy. Have a Vietnamese historian/food scholar write and review the Vietnamese strings; do not machine-translate the hedges away.
5. **2D must be information-equivalent.** Rotation, autoplay or audio may not be the only route to a claim (consistent with #66's full-2D requirement).
6. **No lineage animation.** A moving timeline from Đông Sơn to today would assert exactly the continuity this evidence cannot support.

---

## Defensible storyboard, chapter by chapter

1. **Origin — “What objects can tell us.”** The Hoàng Hạ drum described and shown via a CC0 gallery photograph; the gold Bùi Huy Hồng calendar reading as an optional *disputed* aside. Explicit “the museum interprets…” framing. No reconstructed feast.
2. **Founding — “Stories people tell.”** Âu Cơ / Lạc Long Quân under a hard legend badge, paired with a *separately dated* 2012/2016 description of rice-cake offerings quoted from UNESCO and VOV. Keep the two visually distinct so the legend never borrows the inscription's authority.
3. **Dynasties — “Vessels through time.”** The dated ceramics spine (1300s → 1500s–1600s) with the 1998.285 jar as the 3D centrepiece and a real 2D equivalent. The Huế two-clock panel, clearly attributed. No imperial banquet.
4. **Regions — “Many places, many communities.”** A map of attributed dish associations (mì Quảng/Quảng Nam, bánh bèo/Huế, bánh xèo/Mekong) plus the Trà Kiệu Elephant as Champa context. State the community-evidence gap **in the exhibit**, not only in this report.
5. **Streets — “A living kitchen.”** Lead with commissioned, dated contemporary preparation documentation. If a historical street scene is wanted, build it on an identified Oger plate (PD, 1908) rather than a rendered or stock image — and label it a reconstruction.
6. **Taste Evolution — “How we argue about origin.”** The strongest chapter available: phở's four competing theories with their critics, the 1930 Khai Trí dictionary anchor, bánh mì as one documented adaptation, and the subsidy-coupon object as a narrow, honest artefact. Actively refuse the 1939 chicken-phở date and the bánh xào “French-inspired” line.
7. **Present — “An ongoing cuisine.”** Selected contemporary examples as *the authority's current selection*, not a canon; an invitation for evidence-backed additions. Whose interpretation is shown, named.
8. **Table — “Our table, today.”** B’Restaurant as a contemporary participant with its own commissioned, rights-cleared material — explicitly not the inheritor of a proven lineage. Credits remain visible; the existing order/cart/payment journeys are linked, unmodified.

Every exhibit should carry: title, place, date/range, source, confidence label, rights/credit, and a one-line “what we don't know”.

---

## Successfully retrieved sources

All retrieved **2026-12-06**. API field names and quoted fragments above come from these responses.

| Key | URL actually retrieved | Authority / what it establishes |
|---|---|---|
| S1 | https://baotanglichsu.vn/en/Articles/1004/69564/national-treasure-hoang-ha-bronze-drum.html | VNMH, Trịnh Sinh, 10/01/2019. Drum dimensions/motifs, 1937 find, calendar interpretation and its explicit uncertainty. |
| S2 | https://baotanglichsu.vn/en/Articles/1004/69561/national-treasure-dao-thinh-bronze-jar.html | VNMH, 10/01/2019. 1961 find, dimensions, tomb/storage/cremation readings with hedges. |
| S3 | https://baotanglichsu.vn/en/Articles/3181/19185/hung-kings-death-anniversary-traces-the-nations-origin.html | VNMH republication of VOV, 29/04/2016. Legend framing, bánh chưng/bánh dày offerings, 2007 holiday. |
| S4 | https://ich.unesco.org/en/RL/worship-of-hung-kings-in-phu-tho-00735 | UNESCO ICH, inscribed 2012, decision 7.COM 11.36. Rice-based offerings; media © VICAS 2011. |
| S5 | https://openaccess-api.clevelandart.org/api/artworks/1998.285 | CMA object: CC0, credit line, tombstone, `models.mobile` GLB + sha256, `sketchfab_id`. |
| S6 | https://openaccess-api.clevelandart.org/api/artworks/154784 | CMA 1989.360 stem cup: CC0, 1300s. |
| S7 | https://www.clevelandart.org/art/1998.285 | CMA page: reuse statement, dating, credit line, “ginger jar… blue and white phoenix among clouds”. |
| S8 | https://openaccess-api.clevelandart.org/api/artworks/154782 | CMA 1989.359 ewer: CC0, 1400s. |
| S9 | https://openaccess-api.clevelandart.org/api/artworks/147007 , /154780 | CMA 1972.40 storage jar (1300s), 1989.357 double ducks jar (1400s): CC0. |
| S10 | https://vietnam.travel/places-to-go/central-vietnam/hue | Tourism authority Huế guide: “capital from 1802 to 1945 under the Nguyen Dynasty”; “royal” dish language; AI-translation notice; © all rights reserved. |
| S11 | https://en.wikipedia.org/api/rest_v1/page/summary/Nguy%E1%BB%85n_dynasty | Tertiary: independent rule 1802 → French protectorate 1883. Used only to expose D2's tension. |
| S12 | https://openaccess-api.clevelandart.org/api/artworks/150549 | CMA 1982.10 Elephant, 900–950, Trà Kiệu: CC0, provenance. |
| S13 | https://vietnam.travel/things-to-do/21-must-try-vietnamese-dishes | Tourism authority: 21 dishes, regional attributions, “Chúc ngon miệng”, bánh mì/bánh xèo/cao lầu origin claims, © all rights reserved, AI-translation notice. |
| S14 | https://vietnam.travel/things-to-do/history-pho | Tourism authority phở history: sidewalk stalls, Nam Định “believed” cradle, 1930s `gánh phở`, 1954 migration, 1939 chicken phở. |
| S15 | https://tuoitre.vn/pho-viet-ky-1-khoi-nguon-cua-pho-20171208100925196.htm | Tuổi Trẻ, Trịnh Quang Dũng, 08/12/2017. Four competing origins **with critique**; 1930 Khai Trí dictionary; Oger plate claim; Nôm etymology. |
| S16 | https://commons.wikimedia.org/wiki/File:Activities_of_Tonkin.png , /File:The_front_page_of_Technique_du_peuple_annamite.png | Commons: Henri Joseph Oger, 1908, Public domain; credit cites LoC item 2021666950. |
| S17 | https://vi.wikipedia.org/w/api.php?action=parse&page=Ph%E1%BB%9F&prop=wikitext&section=1 | Vietnamese Wikipedia `Phở` origin section: Nam Định/Vân Cù, Ô Quan Chưởng, Quảng Đông, pot-au-feu, `xáo trâu` — used as a **map of competing claims**, tertiary. |
| S18 | https://api.openalex.org/works?search=The%20adaption%20of%20ph%E1%BB%9F%20in%20Vietnam%20after%201986 | Metadata + abstract of Saengul 2018 (DOI `10.58837/chula.the.2018.504`). **Abstract only — PDF retrieval timed out.** |
| S19 | https://baotanglichsu.vn/en/Articles/1005/28490/coupons-for-food-purchases-in-the-subsidy-period.html | VNMH, 11/05/2018. Coupon booklets; no dates/values. |
| S20 | https://openlibrary.org/search.json?q=Rice+and+Baguette+… | Vu Hong Lien, *Rice and Baguette*, Reaktion Books, 2016, `/works/OL28377167W`. **Metadata only — contents not read.** |
| S21 | https://api.crossref.org/works/10.1080/03068374.2017.1313632 | Review of S20, *Asian Affairs* 48(2), 2017-04-03. |
| S22 | https://api.crossref.org/works/10.1525/jvs.2018.13.1.140 | Review of S20 by Peters, *Journal of Vietnamese Studies* 13(1), 2018. |
| S23 | https://www.clevelandart.org/open-access | CMA policy: CC0 needs no attribution; no bespoke CC0 letters; 3D hosted on Sketchfab / Collection Online. |
| S24 | https://api.sketchfab.com/v3/models/38e5877fc22d4a81b28b0388b26fe4e4 | Model metadata: uploader `clevelandart`, CC0, downloadable, faces/vertices, `textureCount 8`/`materialCount 3`/`animationCount 1`. |
| S25 | https://openaccess-api.clevelandart.org/api/artworks/?q=Vietnam&cc0=1&limit=15 | 15 CC0 Vietnamese objects; 12 inspected. |
| S26 | https://commons.wikimedia.org/wiki/File:Dao_Thinh_jar_with_typical_characteristics_of_Dong_Son_culture,_Dao_Thinh_village,_Yen_Bai_province,_c._2500-2000_years_before_present,_bronze_-_National_Museum_of_Vietnamese_History_-_Hanoi,_Vietnam_-_DSC05483.JPG | Daderot, CC0, 2014; “photography was permitted… without restriction”. |
| S27 | https://commons.wikimedia.org/wiki/File:Dong_Son_Bronze_Drum_09.jpg | Gary Todd, CC0, 2012; VNMH “Dong Son Culture to Tran Dynasty Gallery”. |
| S28 | https://commons.wikimedia.org/wiki/File:Cover_of_Ngoc_Lu_jar,_from_about_2500_years_ago_-_Vietnam_National_Museum_of_Fine_Arts_-_Hanoi,_Vietnam_-_DSC04742.JPG | Daderot, CC0, 2014; Ngọc Lũ jar lid. |
| S29 | https://commons.wikimedia.org/wiki/File:HoangHa.jpg , /File:HoangHaBronzeDrum.jpg | VuThiAnh, Public domain — **caption says “Hòa Bình Province”, dimensions match Hoàng Hạ. Mislabelled; do not rely.** |
| S30 | https://openaccess-api.clevelandart.org/api/artworks/?q=Vietnam&limit=3 | 59 Vietnam records; Copyrighted Larry Burrows photographs as the per-object exception. |
| S31 | https://creativecommons.org/publicdomain/zero/1.0/ | CC0 deed: commercial reuse allowed, non-copyright rights reserved, no endorsement. Deed, not legal code. |

Also retrieved for navigation/negative checks: `https://baotanglichsu.vn/en` (object/article link discovery); `https://openaccess-api.clevelandart.org/api/artworks/?q=drum&cc0=1&limit=15` (71 hits, **no Vietnamese Đông Sơn drum** — no substitute drum selected); `https://api.github.com/repos/…/issues/66`, `/68`, `/68/comments`, `/71`.

---

## Retrieval failures and gaps (not evidence)

| Target | Result | Consequence |
|---|---|---|
| `https://www.loc.gov/item/2021666950/` and `?fo=json` | **403** Cloudflare challenge | Oger plates are PD via Commons metadata + 1908 date, **not** via a verified LoC rights statement. |
| `https://whc.unesco.org/en/list/1328/`, `/678/` | **403** | No World Heritage corroboration for Thăng Long or Huế. |
| `https://collectionapi.metmuseum.org/…/search?q=Vietnam&hasImages=true` | **410 Gone** | No Met objects or licence claims. |
| `https://api.artic.edu/api/v1/artworks/search?q=vietnam` | **403** Cloudflare | No Art Institute assets. |
| `https://api.si.edu/openaccess/api/v1.0/search?…` (with and without `DEMO_KEY`) | **403** — `API_KEY_MISSING` on the second attempt | No Smithsonian objects; free key not requested (would be an account action). |
| Chulalongkorn thesis PDF (`cuir.car.chula.ac.th`) | 301 → **connection timeout** (twice, 40 s / 60 s) | Only the OpenAlex abstract of [S18] is usable. |
| `https://link.springer.com/chapter/10.1007/978-981-13-0743-0_2` (Peters, colonial Vietnam) | **200 but JS “Client Challenge” interstitial** | Not counted as retrieved. Peters' *argument* is known only from the OpenAlex abstract; do not cite the chapter's content. |
| `https://www.bbc.com/vietnamese/vert-tra-56931022` | **Connection refused** | The Vân Cù / Nam Định factory claim rests on [S17] citing it, not on my reading it. |
| `https://vietnam.travel/terms-and-conditions` ; `…/en/Footer/1/terms-of-use.html` (VNMH) | **404** both | No explicit sheet-level terms retrieved; “all rights reserved” is the only signal. |
| VNMH 3D-exhibition paths (`/en/Exhibitions/3/3d-exhibition.html`, `/en/Exhibitions/3d-exhibition.html`) | **404** | **No VNMH 3D model licence verified.** Do not assume VNMH has downloadable models. |
| `https://vi.wikisource.org/wiki/Lĩnh_Nam_chích_quái` | **404** | The founding legend is not traced to a primary Lý-era text here. F1 rests on [S3]. |

**Substantive gaps.** No archaeobotanical or cooking-residue studies; no recipe manuscripts or royal menus; no identified period phở plate from Oger; no first-party ethnic-minority culinary testimony; no diaspora primary records; no B’Restaurant-owned contemporary media; and **no complete legal or cultural-provenance review, no visual asset inspection, and no 3D rendering/performance test.** `Rice and Baguette` [S20] was identified but not read. This report therefore does **not** clear every chapter for production, and does not settle the eight-chapter taxonomy — it should remain provisional navigation.

---

## Proposed durable findings (for the parent to record in the tracker)

1. The eight chapter names are **provisional navigation**, not proven culinary periods; #66's “restored from prior handoff, to be confirmed” stands confirmed-as-provisional.
2. **Object authority does not imply image permission.** VNMH and Vietnam Tourism are authoritative and simultaneously NOT CLEARED for media.
3. **1998.285 Covered Jar is the verified CC0 2D+3D candidate**, and the first-party GLB (`3d.clevelandart.org`, 18.7 MB, sha256-pinned, CORS-enabled) is preferable to the Sketchfab mirror.
4. **Independent photographers' CC0 Commons files clear the VNMH bronzes** — and `File:HoangHa.jpg` shows why a permissive licence still needs an identification check.
5. **Phở's origin is genuinely contested** and should be exhibited *as* a contest; no birth year, no inventor, no single-origin scene.
6. **Huế 1802–1945 needs two clocks** (imperial capital vs. independent Nguyễn rule ending 1883).
7. **No evidence establishes B’Restaurant's continuous ancient lineage**; chapter 8 must be an avowed present-day interpretation.

## Next steps

Parent can act immediately: approve the object-led prototype; select the jar plus two to three ceramics from the 15 CC0 objects; acquire only those files while archiving the API/JSON licence evidence and the GLB sha256; commission B’Restaurant's own dated photography with commercial VI/EN rights; and have a Vietnamese food historian review the exact captions and Vietnamese strings. Resolve #68's stale `Blocked by: #71` line, then ticket the remaining scene-level gaps (Oger plate identification, ethnic-community evidence, archive imagery) only where the approved storyboard needs them. Keep unverified claims and unclear rights visibly open in the tracker.

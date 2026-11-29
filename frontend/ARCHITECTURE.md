# FIDO frontend — architecture and refactor evidence

Baseline: `5b3b76fe`, branch `refactor/frontend-architecture`, 2026-11-29 (Asia/Ho_Chi_Minh).
Implementation authority: `docs/frontend-refactor/{AGENTS,FIDO_FE_REFACTOR_CONTEXT,FIDO_FE_REFACTOR_PROMPT,PROGRESS}.md`.

## Inventory before migration

168 TypeScript/TSX files, including 35 screen files. The current source, not historical counts, defines coverage.

| UI contract | Current consumers / presentation | Migration decision |
|---|---|---|
| Actions | 250 button elements; action-primary/secondary/danger dominate admin and also appear storefront; gallery/menu/quantity controls have deliberate individual geometry | One Button primitive, semantic action variants; keep custom icon/gallery layout where required. Preserve native default submit semantics and ref. |
| Fields | 104 input, 30 select, 12 textarea; field-input and repeated admin border/padding classes | Typed native primitives, shared field variants; preserve checkbox/file/number and native select semantics. |
| Labels/errors | 106 labels; product-create IDs/descriptions; address forms and recipient validation | FormField where repeated accessibility linkage is useful; do not force a wrapper around complex labels. |
| Dialogs | Modal uses native dialog with labelled heading, busy/Escape and restore focus; StorefrontDialog additionally locks scrolling, traps focus and handles backdrop | One native Dialog primitive with explicit behavior props; composites retain distinct admin/storefront presentation, not duplicated lifecycle code. |
| Feedback | Admin ApiClientError/string and loading/error/empty/forbidden; storefront string loading/error | One QueryFeedback composite with explicit variant and preserved text/DOM branches. |
| Tables | 17 native tables; server filtering/paging, distinct business columns and permissions | Table primitive parts without a generic column/config engine. Keep business columns in owner. |
| Pagination/search | Shared admin Pagination/ListSearch; catalog uses URL-driven filtering and has separate layout | Shared controls preserve server pagination and accessible labels; do not unify different filtering workflows. |
| Badge/status | Shared StatusBadge/statusLabels contains order/payment + inventory/master labels | Badge accepts presentation only; move domain label/tone mapping to features. |
| Images/icons | StorefrontImage has keyed failed-source recovery; SVG icons and artwork; Material Symbols font | Keep exact drawing/fallback/loading; move generic rendering to shared components. No icon library replacement. |
| Layout | Header/Footer root components, AdminScreen shell/nav, AppRoutes embedded guards/layout, admin static route aggregator | Feature pages and dedicated app layouts/providers/guards; real page lazy boundaries, unchanged URLs and provider order. |
| CSS | index.css theme/base/components/unlayered visual effects; admin.css loaded with admin shell; product-responsive.css after index; about.css lazy | Preserve this cascade, tokens, geometry, hover/focus, media rules and motion while moving styles. |

Actual CSS vocabulary: forest/ivory/cream/yellow palette, Playfair Display and Plus Jakarta Sans, radii xs–3xl, shadows xs–2xl, standard/emphasized easing. Keep literal-dependent paint selectors until consumer migration/visual comparison proves safe removal. DaisyUI appears only as an unused package, with no plugin or component-class consumer.

## Coverage and ownership

- Auth/profile/addresses/OTP: existing auth feature plus Auth/Profile/AccountRecovery screens; authenticated and recovery OTP flows at this HEAD must remain.
- Catalog: public browsing/detail and admin products/create/detail/master data/options; preserve integrated initial stock and supplier/cost plus create/upload recovery.
- Cart: authenticated provider, mutation queue/lock/revision and drawer; retain synchronization behavior.
- Checkout: quote/address/voucher/consent/idempotency workflow currently under orders/screens; move to its own feature, importing public Order DTOs only.
- Orders: customer list/detail/cancel and admin lifecycle/COD/return receipts/history; preserve server allowed actions.
- Inventory: availability/history/manual adjustments, stocktake, receipt/correction and supplier; inventory API currently mixes these responsibilities.
- Admin access: customers/staff/roles/permissions/audit; shared must not own role/session or domain labels.
- Promotion: voucher form/lifecycle; keep immutable-issued-term and effective-status presentation.
- Reports/dashboard: current operational API parsing already lives in report API at this HEAD; preserve SVG charts, dates/timezone and drilldowns. Move AdminWorkQueue to dashboard.
- Content/home: publication workflow, policies/about, hero/illustrations/category rails; preserve all presentation and navigation.

No backend, database, API or permission changes are part of this refactor.

## Baseline and verification

`tests/visual-regression.mjs` captures all primary routes at 375/768/1440px with existing HTTP fixture contracts, fixed time, reduced motion, actual Google font files served deterministically, screenshots and control geometry/computed style. These are frontend fixtures, not live backend certification. External font source files and full artefacts are retained outside Git at `/workspace/.fido-cloud/frontend-refactor/`; no old screenshots are substituted for the baseline.

Baseline lint/build/API/architecture/render/selection/report checks pass. Full browser baseline exposed a create-form focus failure at `admin-product-management-browser.mjs:609`; assertions remain intact. See PROGRESS for exact test outcomes and decisions. CI access and final parity are not yet established.

## Target dependency rules

- `app` composes feature pages, layouts, routes and providers.
- Level 1 `shared/ui`: UI primitives; no business DTO/API/permissions.
- Level 2 `shared/components`: reusable compositions; no feature/app imports or business transport.
- Level 3 `features/*/components`: business UI, using primitives/composites.
- Models stay pure; hooks orchestrate state/lifecycle; feature API owns requests; shared API owns transport/errors/token handling.
- Shared never imports features/app; features never import app; cross-feature interfaces must be explicit and acyclic.

## Design system implemented (stage 2)

CSS entry is `shared/styles/index.css`: Tailwind, FIDO theme/semantic aliases, base/presentation rules, then product responsive rules. Admin CSS remains lazy-loaded by the admin shell; About CSS remains lazy-loaded by its page. Original palette, typography, radius, shadows and motion tokens remain. Root/app TypeScript and Vite share `@/` resolution; components.json points source generation at shared UI/components/utils/hooks.

24 representative route/viewport comparisons preserve all measured control geometry/styles. 23 screenshots match exactly; a 21-pixel edge paint difference in the checkout mobile step circle was inspected at native resolution with no layout/content difference. No design change was introduced.

## Shared UI implemented (stages 3–4)

Primitives live under shared/ui and expose native props/ref. Button uses semantic variants and Slot for links; Input/Textarea/NativeSelect share field variants. Dialog owns native modal lifecycle; Table parts keep native DOM/overflow ownership. Card/Badge/Checkbox/Label/Pagination have concrete consumers.

Composites under shared/components own feedback, field accessibility, search, page headings, pagination, image recovery, dialog presentation and toast. Modal and StorefrontDialog intentionally differ in scroll/backdrop behavior; lifecycle is shared. Business labels/tone live in feature model files. No generic table/form engine is needed.

`npm run test:ui` checks submit/select/checkbox/disabled/ref/Slot and dialog focus/Tab/Escape/busy/scroll in both themes. `npm run test:ui-replacement` runs the same consumers with actual shadcn Button and NativeSelect source; provenance/hash/license are retained in tests/fixtures/shadcn. Adaptations stay at the UI boundary (FIDO variants, cn and direct Radix Slot package). NativeSelect upstream includes wrapper/icon DOM: contract compatibility is proven, universal drop-in visual compatibility is not claimed.

24 composite-stage captures preserve measured geometry/styles; 22 exact images, two have 15/21 edge-paint pixels inspected with no layout/content change. Existing admin UX, checkout, audit-followup and operational journeys pass. Final feature migration/CI remains pending.

This document will be updated with the final implemented tree, public interfaces and gates.

## Business migration (stage 5)

All features use the shared controls. Auth/profile, catalog create/detail, checkout/customer/admin orders, inventory/receipts/suppliers, staff/roles/permissions, vouchers, publication/policies and operational reporting have orchestration hooks where the lifecycle warrants it. Checkout owns its API/model/DTOs and recipient/summary/confirmation business UI; common order DTOs stay in orders. Inventory and access APIs are split by actual responsibility, with transport parsers shared within access.

Cohesive OTP, stocktake/correction/return-operation panels, catalog attribute helpers and short query compositions remain together; artwork/hero/SVG charts and custom search/gallery/file/report layouts remain intentional. No generic form/table DSL or per-section product components were introduced. Models retain their pure algorithms. Compact field styling is shared; width stays with the layout. Action links use Button asChild.

Visual readiness was strengthened to assert stable control metrics before/after screenshots. Dashboard baseline metrics were independently reverified on original detached source; all three original PNGs remain pixel-identical. The original baseline remains intact, with corrected metrics in a separate baseline-stable evidence directory. This does not substitute candidate images for baseline.

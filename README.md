# Catalogue of API Solutions

> A catalogue of buildable solutions that can be developed on top of the **Meta Marketing API**.

Each entry is a **blueprint** for a project: the strategic opportunity (the "why"), a
solution overview (the "what"), the API specification (the "how" — endpoints + developer docs),
and a build specification (the high-level steps to ship it). Solutions are meant to be customised
to your organisation's unique selling points, growth areas and business priorities.

---

## How to use this repo

The catalogue has two parts: Solutions Explorer, a visual demo of what the solutions could look like,
and the solution files that an LLM coding agent can build from.

### Solutions Explorer

Start with [**Solutions Explorer**](https://facebookincubator.github.io/catalogue-of-api-solutions/) to get
ideas for your own tools and a feel for how they might work.
It's an interactive demo of the catalogue's solutions, using fictional sample data. Click through a
solution to see the screens, metrics and actions it could offer and how someone might use it. Switch
on **API view** to see which API call powers each metric.

The explorer isn't connected to live accounts, and nothing in it changes a campaign.

### Using the solution files with an LLM

This document is structured so it can be loaded into Muse Code, Codex, Claude (or any LLM coding
agent) to produce **UI mock-ups** and, after review, **MVP code** for any solution below. Suggested
prompts:

- *"Create an offline UI mock-up for the Signals Health Dashboard with made-up sample data."*
- *"Mock up the Opportunity Score Dashboard — Apply, including confirmation and stale-signature states."*
- *"Build the backend for the approved Catalogue Health Dashboard mock-up, using its `solution-spec` blocks."*

Each solution is self-contained: it names the exact endpoints to call and links the official
developer documentation so generated code can be grounded in the real API.

The solution files were checked against the Meta developer documentation in November 2026, when the
current Marketing API version was v27.0. Check the docs for changes since then. Each module names
the permissions, access level and account access it needs; check them before building the backend,
because a mock-up built from sample data doesn't show that the advertiser can run it.

Where a solution is split into modules — as the Opportunity Score Dashboard and Creator Discovery &
Partnership Ads are — each module file stands on its own and can be handed to an agent by itself.
Always load the solution's `SOLUTION-DESIGN.md` alongside it, even for a single module, so the agent
honours the frameworks shared across modules.

Tools built from the catalogue append the COAS tag, such as `coas/2.0`, to the value of the
`User-Agent` HTTP request header on every request their backend sends to the Graph API, to identify
the source of the requests. [`AGENTS.md`](AGENTS.md)
has the full instruction for coding agents, and every solution file has a short line pointing to it.

#### YAML specifications

Every implementation module contains split, machine-readable `solution-spec` YAML blocks. Each
block defines one field, metric, widget or interface next to its prose explanation. These blocks are
the exact specification for the mock-up and the backend. Semantic values, such as names, IDs,
statuses, categories or error types, are `kind: field`. Measures, such as EMQ, spend or a count, are
`kind: metric`. Both can come straight from the API response or be interpreted from it.

Each field and metric has a clean name in plain English, shown in its `#### Name:` heading and as
the block's `name:`, which is what the user interface calls it. The names inside the block
(`endpoint`, `fields`) are the exact API syntax, so the backend knows what to request.

Each metric records its source fields, formula, unit, time window, grouping, missing-data behaviour
and a synthetic example with its expected result. Fields record their API value or how it's
interpreted, granularity, filtering, missing-data behaviour and example. Each widget
names its type, referenced fields or metrics, grouping and accessible label. Supported types are
`number` (a single big number), `line`, `bar`, `stacked_bar`, `pie`, `doughnut`, `scatter`,
`heatmap`, `table`, `status_list` and `form`. A form lists its `inputs` and its `submit` button
instead of fields or metrics, since what the user types in isn't API data.

Metrics and fields also declare how their visible values are represented. A scalar uses
`value_type: FLOAT|INTEGER|STRING|BOOLEAN`; a compound value uses `display_values` to name and type
each scalar that must be rendered separately. Units define the default presentation, while an
optional `format` such as `DECIMAL_1DP` or `PERCENTAGE_1DP` pins precision when the API contract
requires it. Each value is shown as plain text or numbers, never as JSON objects or arrays.

Shared requirements live in the solution design; module-specific fields, metrics, widgets and
interface states live in the module.

#### Data and how it's shown

The `solution-spec` blocks in each module come in two groups, and keeping them apart is what lets
the backend built after the mock-up match it:

- **The data: fields and metrics.** These are what the API can back, so the backend has to provide
  exactly these.
  - **Fields** (`kind: field`) are semantic values, such as names, IDs, statuses, categories or
    error types, as the API returns them or interpreted from the response. A field's possible
    values (for example `INVALID` for an error type) are its field values.
  - **Metrics** (`kind: metric`) are measures, such as EMQ, spend or a count, as the API returns
    them or calculated from the response; a calculated metric gives its formula.
- **How the data is shown: widgets and the interface.** Widget blocks (`kind: widget`) are the
  parts of the screen that show the fields and metrics. Each one's `type` says what it is, such as
  `line` for a line chart, `table` or `status_list`, and it chooses the grouping and the labels.
  The interface block (`kind: interface`) arranges them into screens with actions and states.
  Neither adds data: every value on screen comes from a field or metric.
- **Sample values are made up.** The examples in the blocks and the sample data use made-up IDs,
  names and numbers. Where the developer documentation names a field but doesn't list its possible
  values (for example `permission_status` on partnership content, or an upload session's `stage`),
  the sample data uses example values and the module says the tool shows the values as returned.
  Don't build logic that depends on those example values; check what the API returns.
- **Don't add to the mock-up** fields, metrics or states that the module doesn't specify. If the
  developer documentation doesn't support something, the backend won't be able to provide it.

#### Build workflow

1. Generate an offline user-interface mock-up from a module, with `CONVENTIONS.md` and, for a
   modular solution, its `SOLUTION-DESIGN.md`. Use made-up sample data.
2. Check the mock-up against the module's YAML blocks: its fields, metrics, widgets, interactions,
   access states and error states.
3. Have a human review and approve the user experience and workflow.
4. Create the backend only after that approval, keeping the approved behaviour when replacing the
   sample data with API calls.

#### Who does what
| Team | Owns | Catalogue section they drive |
| --- | --- | --- |
| **Media** | Defines use-cases by business demand | Strategic Opportunity |
| **Product** | Bridges media ↔ developer, shapes the solution | Solution Overview, Build Specification |
| **Developer** | Builds the API solution | API Specification |

---

## Build conventions

These conventions apply to every solution (added here as scaffolding for implementation — not part
of the original source document). Credentials and API version pinning belong in a separate
environment/config file. Solution files name the permissions and access behaviour to implement
without containing credentials.

- **Base URL:** all endpoints are relative to the Graph API base, e.g. `https://graph.facebook.com/<API_VERSION>/`. The original document prefixes relative paths with `…`; that prefix has been dropped here for clarity.
- **`act_` prefix:** business edges return ad account IDs as bare numbers; prepend `act_` for account-scoped calls (an ID of `123` is called as `act_123/...`). Store the bare ID and add the prefix at call time. Per-solution notes call out exactly which endpoints need it.
- **Placeholders:** `<BUSINESS_ID>`, `<AD_ACCOUNT_ID>` (used as `act_<AD_ACCOUNT_ID>`), `<CAMPAIGN_ID>`, `<PIXEL_ID>`, `<CATALOG_ID>`, `<APP_ID>`, `<PAGE_ID>`, etc. Replace before calling.
- **Scale pattern:** most solutions start by enumerating assets across a business portfolio (e.g. `<BUSINESS_ID>/owned_ad_accounts` and `<BUSINESS_ID>/client_ad_accounts`) then iterating.
- **Scheduling:** several solutions recommend a scheduled job (e.g. CRON) for repeated evaluation/alerts.

> **Getting started with the Marketing API:** five-part educational video series on the
> [Meta Business Partner Hub](https://www.facebook.com/fbp/api-videos) and the
> [Meta for Business YouTube Channel](https://www.youtube.com/playlist?list=PLDLOX_aRgZSBcAxBFZz-OP0FvetaeXu4t).

---

## Index

| Category | Solution |
| --- | --- |
| Foundational | [Opportunity Score Dashboard](solutions/foundational/opportunity-score-dashboard/SOLUTION-DESIGN.md) — a four-module set: [Observe](solutions/foundational/opportunity-score-dashboard/observe.md), [Specialise](solutions/foundational/opportunity-score-dashboard/specialise.md), [Apply](solutions/foundational/opportunity-score-dashboard/apply.md), [Measure](solutions/foundational/opportunity-score-dashboard/measure.md) |
| Foundational | [Quality Assurance](solutions/foundational/quality-assurance.md) |
| Performance | [Value Rules Engine](solutions/performance/value-rules-engine.md) |
| Signals | [Signals Opportunity Dashboard](solutions/signals/signals-opportunity-dashboard.md) |
| Signals | [Signals Health Dashboard](solutions/signals/signals-health-dashboard.md) |
| Signals | [Conversions API Gateway Control Panel](solutions/signals/conversions-api-gateway-control-panel.md) |
| Leads | [Leads Retrieval Set-up & Checker](solutions/leads/leads-retrieval-set-up-checker.md) |
| Catalogue | [Catalogue Health Dashboard](solutions/catalogue/catalogue-health-dashboard.md) |
| Catalogue | [Catalogue Batch & Feed Optimiser](solutions/catalogue/catalogue-batch-feed-optimiser.md) |
| Creators | [Creator Discovery and Partnership Ads Booster](solutions/creators/SOLUTION-DESIGN.md) — a five-module set: [Creator Discovery](solutions/creators/creator-discovery.md), [Organic Content Creation](solutions/creators/organic-content-creation.md), [Permissioning](solutions/creators/permissioning.md), [Advertisable Content](solutions/creators/advertisable-content.md), [Partnership Ads Creation](solutions/creators/partnership-ads-creation.md) |
| Creative | [Reels Performant Creative Dashboard](solutions/creative/reels-performant-creative-dashboard.md) |
| Creative | [AI Creative Enhancer](solutions/creative/ai-creative-enhancer.md) |
| Creative | [Creative Fatigue Notifier](solutions/creative/creative-fatigue-notifier.md) |
| Measurement | [Experiment Analysis](solutions/measurement/experiment-analysis.md) |
| Measurement | [Marketing Mix Modelling (Robyn)](solutions/measurement/marketing-mix-modelling-robyn.md) |
| Miscellaneous | [Reservation Planner](solutions/miscellaneous/reservation-planner.md) |
| Miscellaneous | [Insights Data Warehouse & Dashboard](solutions/miscellaneous/insights-data-warehouse-dashboard.md) |
| Miscellaneous | [Targeting & Reach Estimate](solutions/miscellaneous/targeting-reach-estimate.md) |
| Miscellaneous | [Audience Uploader](solutions/miscellaneous/audience-uploader.md) |

---

## License and access to developer documentation

- **License.** This catalogue's solutions are licensed under the Creative Commons
  Attribution 4.0 International (CC BY 4.0) license. The full license text is at
  [`solutions/LICENSE`](solutions/LICENSE) — read it before reusing, adapting or
  redistributing any part of this catalogue.
- **Developer documentation.** The Meta developer documentation linked from each solution's API
  Specification is available to read: no special access, approval or entitlement is needed to open
  and study the docs, and nothing in this catalogue restricts that.
- **Access to data is separate from access to docs.** Reading the documentation does not grant
  access to any data. Any access to Meta Marketing API data — whether by an advertiser, an agency,
  a partner or an application built from a blueprint in this catalogue — is subject to the applicable Meta
  developer terms, including the
  [Meta Platform Terms](https://developers.facebook.com/terms/) and the
  [Developer Policies](https://developers.facebook.com/devpolicy/). Those terms govern the data
  regardless of how the calling code was produced, including code generated by an LLM from this
  catalogue.

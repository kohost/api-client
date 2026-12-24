# @kohost/api-client

## 7.55.0

### Minor Changes

- [#1852](https://github.com/kohost/kohost/pull/1852) [`ff863df`](https://github.com/kohost/kohost/commit/ff863df35664e15b263fb5e41b7bef2c51b1b388) Thanks [@itrogers](https://github.com/itrogers)! - Ticket Follow-ups (ADR-0059): `CreateTicketFollowUp` (`POST /tickets/:id/follow-ups`) opens a new Ticket from a solved or closed one, now or as a one-time `CreateTicket` Automation. The server checks access, copies Property, location, Issue, priority, assignee and collaborators, and writes the "Follow up to ticket #N" line. The app offers it from the closed and solved footers, in the Organization view and the concierge workspace. The dialog summarizes what the new Ticket will copy and who will be on it.

  Also changes existing behaviour:

  - Scheduled and recurring Tickets fall back to the Issue's default assignee, then to unassigned, when the stored assignee can't be assigned. Collaborators who were deleted, or Facilities staff who may no longer be on the Ticket, are dropped instead of failing the run.
  - `DescribeTicket` admits the Property's Facilities Manager to Tickets they are not on. Read only.
  - A requester chosen by Kohost staff can no longer be a User with an unverified `@kohost.io` address.
  - `UpdateMessageReadStatus` (`POST /tickets/:id/readAll`) now refuses a caller who may not open the Ticket. It used to return the Ticket to anyone with the Concierge feature at its Property. It shares one check with `DescribeTicket`.
  - The Upcoming editor keeps a scheduled Ticket's stored date and priority. West of UTC it opened a day early, and it showed the Issue's priority; saving wrote both.
  - The app hides reply and edit controls from someone who can only read a Ticket, and a refused write no longer replaces a Ticket they can still open.
  - Escape closes an open mention list in the ticket composer before it closes the surrounding dialog.
  - "Close ticket" on a solved Ticket asks for confirmation before closing it.

## 7.54.0

### Minor Changes

- [#1836](https://github.com/kohost/kohost/pull/1836) [`69ba42a`](https://github.com/kohost/kohost/commit/69ba42a28815cd724183f7af0d122e05369d4bd3) Thanks [@itrogers](https://github.com/itrogers)! - Vendor catalog follow-ups: wider catalog search, business hours, staff-only Organization exclusions, and expiry flags on unverified vendors.

  **Catalog search.** The admin Vendor Catalog search matches every word of the query anywhere on the Vendor: name, address, vendor categories, description, certifications, service area, main and contact emails and phones, rates (title, description, amount), and Private Details (legal name, payment terms, notes, insurance carrier and policy number, licence type, number and issuing authority). It runs in the browser over the list the page already loads. The new-vendor duplicate check keeps the strict name / phone / email matcher.

  **Business hours.** A catalog Vendor gains `hours`: at most one `{ day (0 = Sunday), open, close }` entry per open day in the Vendor's local time, `24:00` ending the day, a close earlier than the open meaning after midnight, and `null` meaning unknown. `CreateVendor` and `UpdateVendor` validate and order it; an empty week is stored as `null`. The Company section shows and edits it. Creating a Vendor from a Google Maps pick prefills the hours from `regularOpeningHours` for staff to confirm, edit or remove before saving; nothing refreshes them afterwards. The Vendor directory does not carry `hours`.

  **Organization exclusions.** A catalog Vendor gains `organizationExclusions`: one `{ organizationId, propertyIds, reason }` entry per Organization, an empty `propertyIds` covering the whole Organization. Staff edit it on the admin vendor record through `UpdateVendor`. Where an entry applies, `DispatchManagedVendor` refuses the dispatch and `CreateTicket` / `UpdateTicket` refuse naming the managed vendor as the new assignee; a Ticket with no Property is refused by any entry for its Organization. `ConvertToManagedVendor` refuses converting a custom profile into the Vendor when the profile serves a Property the entry covers. Tickets the vendor already holds, costs, work performers, collaborators and service contracts are not gated, and custom profiles themselves are never affected. Staff reading inside an Organization get `organizationExclusion: { propertyIds }` for that Organization only, on `ListVendorDirectory` entries and on a managed profile's `vendor`, and the assignee picker shows those vendors disabled as "Excluded here". Clients never receive it.

  **Expired paperwork.** The admin Vendor Catalog checks insurance, licence and W-9 expiry on every Vendor, not only Kohost Verified ones. An unverified Vendor with an expired record reads "Needs attention" instead of "Unverified" or "Ready to verify" and counts in that filter; one that is only missing details, or has a record expiring soon, does not.

## 7.53.0

### Minor Changes

- [#1593](https://github.com/kohost/kohost/pull/1593) [`597add8`](https://github.com/kohost/kohost/commit/597add84412d34cc116604cb2b4026532c7adb42) Thanks [@itrogers](https://github.com/itrogers)! - Global vendor catalog and managed vendors (ADR-0031, ADR-0032). API and app ship in one release: the old org `/vendors` route has no compatibility alias, so a stale tab errors on vendor surfaces until reload. Deploy per `apps/api/docs/runbooks/vendor-catalog-migration.md`, which scales the API to a single instance while the migration runs.

  **Vendor profiles replace org vendors.** Every organization's vendor list is served from `/vendorProfiles` (list, describe, create, update, delete), backed by a new org-DB `vendorProfiles` collection with `{ vendorId }` (unique among live managed vendors), `{ name }` and `{ properties }` indexes; the org `/vendors` route and collection are gone. The routes keep the old auth tiers, also admitting Kohost catalog staff to writes and Billing and Facilities staff to reads, and the old `propertyId` / `myProperties` semantics, where a profile with no Properties serves every Property. A profile is either custom (`discriminator: "custom"`, `vendorId` null), which needs a name and email when created while an edit checks only the fields it writes, or managed (`discriminator: "managed"`, `vendorId` set), which stores no identity of its own. Tickets, bills, costs, service contracts, issues and the vendor assignment email read profiles by the same ids as before.

  **Vendor catalog.** A new admin-DB `vendors` collection holds one catalog Vendor per business: name (the only required field), address with Google place id and coordinates, contact, contacts (people at the business), directory blurb, capability (certifications, union status, service radius and area, emergency availability), vendor categories, the manual `kohostVerified` mark, and a staff-only `private` block: legal name, EIN, W-9, rates (title, description, amount in cents, unit `hour` / `day` / `visit` / `flat`), payment terms, staff notes, insurance records (`general-liability` / `workers-comp` / `auto` / `umbrella` / `professional` / `other`) and free-text licence records, each able to point at an uploaded document as its evidence.

  - `/vendors` CRUD is staff-only (a platform-global SuperAdmin or the `facilities` staff function). Deleting is soft, never reaches an organization's database, and is refused while any Organization holds the Vendor as a managed vendor.
  - `kohostVerified` needs legal name, EIN, W-9, insurance and a licence on file: `CreateVendor` and `UpdateVendor` refuse the mark without them, and `UpdateVendor` takes it away when a save or a document removal leaves one missing.
  - `POST /vendors/:id/documents` and `DELETE /vendors/:id/documents/:documentId` add and remove Kohost's documents, at most 20 per Vendor. Uploads go to the file store's staff-only `private` tier under the Vendor's id. A removal clears any record that named the document as evidence and deletes the stored object; a file-store failure there goes to Sentry and the request still succeeds. The file store's `DELETE /files/{key}` now destroys a `vendor-document` upload instead of refusing it.
  - A unique partial index on `vendors { placeId }` refuses a second entry for the same Google place with a 409 naming the entry that holds it (a soft-deleted entry keeps its place). An address write that names no place drops the place id and coordinates.
  - `GET /vendors/directory` (`ListVendorDirectory`) is Kohost-only (same gate) and returns every catalog Vendor, verified or not, without `private` or contacts, with `needsUpdatedInfo` set on a verified Vendor whose evidence has lapsed or is missing.

  **Vendor categories (ADR-0031).** `@kohost/api-client` defines three code-defined lists: `DIVISIONS` (5), `SERVICE_CATEGORIES` (26 kinds of work, each with a description, its Division, `managedBy` of `"facilities-concierge"` or `null`, and the vendor categories that do it) and `VENDOR_CATEGORIES` (36 kinds of business), with their schemas, types and the `isVendorCategoryKey`, `getVendorCategory`, `isServiceCategoryKey`, `getServiceCategory` and `suggestedVendorCategories` helpers; nothing consumes Divisions or service categories yet. Catalog Vendors and custom profiles carry `vendorCategories`; a write naming an unknown key is refused, and a managed profile stores none and reads the catalog's. `GET /vendors/directory` and `GET /vendorProfiles` accept `vendorCategory`, the latter matching custom profiles and managed profiles whose catalog Vendor holds it. The admin DB indexes `vendors { vendorCategories }`. `@kohost/types` adds the matching Division, service category, vendor category and vendor profile types.

  **Managed vendors (ADR-0032).** Every profile read returns the resolved profile: name, address, photo and vendor categories from the catalog Vendor, email and phone the profile's own else the catalog's, and a read-only `vendor: { id, kohostVerified, onFile, needsUpdatedInfo? } | null`, where `onFile` names which of License, Insurance and W-9 Kohost holds (presence only) and `needsUpdatedInfo` is set when the Vendor is unverified or its evidence has lapsed.

  - A managed vendor is created only by `DispatchManagedVendor` (`POST /vendorProfiles/dispatch`), `ConvertToManagedVendor` (`POST /vendorProfiles/:id/convert`) or the migration; `CreateVendorProfile` and `UpdateVendorProfile` refuse setting, changing or clearing `vendorId` for every caller. Both use cases are catalog-staff only.
  - Dispatch ensures one managed vendor per (Organization, Vendor) and adds the Property to those it serves, refusing a Property where Facilities Concierge is not effectively on.
  - Convert turns a custom profile into the managed vendor for a catalog Vendor, keeping its id, notes, Properties and Tickets and clearing its own email and phone. It refuses a profile already managed, an Organization that already holds that Vendor, a profile an Issue still auto-assigns, and a profile serving no Property with Facilities Concierge on. It takes an optional Organization to target.
  - Clients read a managed vendor's contact details and write their own notes on it (an `UpdateVendorProfile` carrying only `notes`), but cannot otherwise edit, delete or assign it (Ticket assignee, Work item performer, cost vendor), or see it, in the vendor list or the Ticket filters, where Facilities Concierge is off or outside their Properties; an update to one they cannot see answers not found. Issue routing refuses a managed vendor for everyone (`CreateIssue`, `UpdateIssue`, `BulkUpdateIssues`, `CopyIssueRouting`), and `CreateTicket` skips an Issue auto-assign that names one.
  - Kohost staff for managed vendors (catalog staff, Billing staff and the Organization's Facilities Managers) read every managed vendor with `needsUpdatedInfo` and may name one on a cost entry.
  - `RecordCostEntry` and `EditCostEntry` store a denormalized `vendorName` on the cost, so every viewer can name the vendor engaged; `DraftCostEntry` and `RecordDraftCost` do not.
  - A managed vendor's assignment email always runs a private Kohost thread (the assigning staff member, else the ticket's Facilities agent, else the KFC group inbox), never the client's ticket participants.

  **Facilities staff engage only managed vendors.** Facilities staff (the `facilities` staff function) and the Organization's Facilities Managers are refused a custom vendor profile wherever they newly name one: ticket assignee (`CreateTicket`, `UpdateTicket`), work item performer (`ScheduleWorkItem`, `RescheduleWorkItem`) and ticket cost vendor (`RecordCostEntry`, `EditCostEntry`, `DraftCostEntry`, `RecordDraftCost`). A record that already names a custom vendor keeps it on later edits and when a draft is recorded. A Facilities Manager may now name a managed vendor in those places even without the `facilities` staff function. Clients, global SuperAdmins and Billing staff are unchanged.

  **Billing bot.** `kfc-billing` reads an Organization's vendors from `GET /vendorProfiles`, so its API key needs `ListVendorProfiles` in place of `ListVendors`; until it has it, no card offers a draft cost.

  **Migration `48_VENDOR_PROFILES`** (boot-blocking) applies the hand-reviewed mapping from [#684](https://github.com/kohost/kohost/issues/684): 57 catalog vendors, 125 links, 11 intra-org merges and 61 custom profiles given vendor categories, refreshed against the 2026-10-26 production export and the vendors added by 2026-12-17.

  - It syncs the admin indexes and seeds the catalog from the mapping, skipping ids already present.
  - Per organization, it converts `vendors` into `vendorProfiles` keeping their ids. A mapped row Kohost already dispatched or billed in the org becomes a managed vendor (identity nulled, own email, phone, notes and Properties kept): a KFC agent assigned it a ticket, it performed a Work item on a ticket in an org with a KFC agent, or a non-void bill line, an ad hoc cost, a service contract or a non-voided ticket cost names it, directly or through a merged duplicate. Every other mapped row becomes a custom profile carrying the catalog Vendor's name, address, coordinates, place, photo and vendor categories (its own email and phone kept, the catalog's as fallback), and everything else stays custom with the vendor categories the mapping names for it.
  - Each mapped intra-org duplicate folds into its winner: the loser is not created, its Properties are unioned into the winner's (an empty list on either side means every Property), and every reference to it is repointed to the winner: tickets (requester, assignee, collaborators, notify and work performers, with the snapshotted name rewritten; costs), issue routing, and the org's bills, ad hoc costs and service contracts in the admin DB.
  - It names the vendor on every ticket cost and ad hoc cost that names none, then drops the old collection and ensures the org indexes, rebuilding a differing `vendorProfiles { vendorId }` index.
  - It reports to Sentry, per org, billed vendors left custom, KFC-dispatched vendors with no catalog link, Issues that route to a managed vendor, linked or merged profiles the org does not have, and bills, costs or contracts naming vendors it does not have.
  - After all orgs, it clears the concierge workspace filter, ticket and issue caches it affected and the admin bill, cost and service contract caches.
  - A mapping that links a merge loser, chains merges, links two profiles in one org to the same catalog Vendor or names an unknown vendor category is refused before anything is written; one naming a catalog Vendor that does not exist is refused before any organization is touched. Per-org failures are collected and fail the run at the end; the run is idempotent and resumable per organization.

  **Operator console.**

  - `/admin` gains a Vendor Catalog tile (catalog staff). The list shows Vendor, Contact, Status and, on wide screens, Verification details, with a search by name, phone or email, a multi-select vendor category filter, a State filter, All / Needs attention / Unverified / Verified tabs, an emergency-availability icon, 10 / 25 / 50 per page and filters kept in the URL. Add vendor searches the catalog and Google Maps side by side (stacked on phones), prefills name, address and main phone from a Maps listing, checks for duplicate names, phones and emails, and creates nothing until Add to catalog. The record has Company (with Contacts and a Google Maps address search), Service & rates, Compliance (legal name, EIN, W-9, insurance and licences, with expiry warnings and a count of what is still needed) and Additional info (notes and other documents) tabs, a "Needed to verify" banner and a "Collect updated info" badge for lapsed vendors. The vendor's name animates between its row and the record heading, respecting reduced motion.
  - An Organization's Vendors page lists managed and custom vendors in one table: the Role column becomes Type, a managed vendor carries a "Managed" badge (custom vendors sort after), the verified badge explains the mark in a tooltip, an expanded managed vendor lists what Kohost has on file with a green check, and a Vendor categories column is added. Add vendor opens the custom vendor form directly, with a vendor category picker. A managed vendor's form has only Notes editable. Catalog staff get Convert to managed vendor on a custom vendor's record. A Facilities Manager opens Users & Vendors read-only: the Users tile shows, user rows have no edit action and there is no add button, and vendor records open with every field fixed and no Save or Delete.
  - The ticket assignee picker has Users and Vendors tabs with icons and counts, puts the current assignee first, and its vendor filter also matches vendor categories. Client pickers leave managed vendors out. Facilities staff and Facilities Managers see no custom vendors there (keeping the current assignee), and the cost vendor picker likewise offers them only managed vendors (keeping one the cost already names) and starts blank on a work item a custom vendor performed; the work item performer picker offers them only managed vendors.
  - On a client ticket, catalog staff see every managed vendor in the Organization (picking one adds the Property through dispatch, then assigns) and "Pick from catalog", a fixed-height dialog that opens on alphabetical vendor category tiles with vendor counts and Hide empty on by default, a breadcrumb back, "View all", a name search that also matches categories, and phone and email links on each result. Picking a catalog vendor dispatches and assigns in one step, first offering to convert a client custom vendor that shares its email or phone or has a similar name, or to add it as a new managed vendor.

## 7.52.0

### Minor Changes

- [`eca5e7a`](https://github.com/kohost/kohost/commit/eca5e7ad7b1a8f5b731cf7d5eaa0bb96104501f1) Thanks [@itrogers](https://github.com/itrogers)! - Add `pjlink` to the driver enum (pulled from upstream api-client)

## 7.51.0

### Minor Changes

- [#1788](https://github.com/kohost/kohost/pull/1788) [`c2da785`](https://github.com/kohost/kohost/commit/c2da78537feb5846c73218b7bbe932639f91dc4c) Thanks [@itrogers](https://github.com/itrogers)! - Add "Recorded approval": Facilities staff on a Ticket, and Kohost SuperAdmins, can record the client's approval, given outside Kohost, against a pending approval with a required reason (`DecideApproval` `decision: "recordApproval"`). The approval record carries `recordedByStaff: true`, the conversation shows who recorded it, whose approval it was and why, and the approval-decided email, SMS and push say who recorded the approval.

## 7.50.0

### Minor Changes

- [#1724](https://github.com/kohost/kohost/pull/1724) [`5a1463b`](https://github.com/kohost/kohost/commit/5a1463b04f4f5fd9b09c445d4741d2bcc4679ff9) Thanks [@itrogers](https://github.com/itrogers)! - Detect Offline and Intermittent Servers (ADR-0030). Every Server now has a required Installed Property (`installedPropertyId`), backfilled by migration `47_SERVER_INSTALLED_PROPERTY` from its pinned Property, or its Organization's only live Property; CreateServer and UpdateServer reject one from another Organization or an Archived one. A recurring `SweepOfflineServers` job marks a Server Offline once its last heartbeat is 15 minutes old, and Intermittent when it goes offline again within an hour of resuming, timing each from the last heartbeat. An Offline Server raises a Ticket on its Installed Property through the `serverOffline` System Issue, notes recovery on it, and solves it after 4 hours of steady reporting. Kohost support is emailed at `SERVER_ALERT_EMAIL` on each state change, except while a Server is Intermittent. Every window is configurable under `servers.*Minutes`. A Server's Maintenance Window (`maintenanceStart`, optional `maintenanceEnd`, set on the Server page; no end means until cleared) holds back the Ticket and support emails for an outage that begins while it is in effect; the outage is still recorded (`outageHeld`), and announced by the sweep if the Server is still offline once the window is over. Server Fleet shows the Installed Property and an Online, Offline or Intermittent Connectivity status with the outage count. CreateServer, UpdateServer and DeleteServer record Activity in the Server's Organization.

## 7.49.0

### Minor Changes

- [`1326681`](https://github.com/kohost/kohost/commit/1326681a1f098caac2553295200a2db23a25979e) Thanks [@itrogers](https://github.com/itrogers)! - Add `bytello` to the driver enum (pulled from upstream api-client)

## 7.48.1

### Patch Changes

- [#1773](https://github.com/kohost/kohost/pull/1773) [`e34e6a8`](https://github.com/kohost/kohost/commit/e34e6a82078113a4a15232c5d71c4c36254d9cf7) Thanks [@itrogers](https://github.com/itrogers)! - Bump npm minor/patch dependencies and raise version ranges to the installed versions. better-auth and @better-auth/passkey to 1.7.30, Sentry to 11.27.0; vite and zod resolve to one copy each across the workspace.

## 7.48.0

### Minor Changes

- [#1739](https://github.com/kohost/kohost/pull/1739) [`4d11bdd`](https://github.com/kohost/kohost/commit/4d11bdd4ba052e90706912a5c55e707c0a209fa5) Thanks [@itrogers](https://github.com/itrogers)! - Draft costs, and the kfc-billing Investigation ([#1729](https://github.com/kohost/kohost/issues/1729)).

  A cost entry on a Ticket carries `state: "draft" | "recorded"`. A Draft cost holds the vendor's side with no customer price; it is dropped wherever the cost split is stripped and from the live broadcast, and excluded wherever a voided cost is excluded from money (do-not-exceed sum, approval state, the Pool, Bills, totals, stats). `DraftCostEntry` and `DiscardDraftCost` admit the Billing staff function and cost writers who are shown the cost split; `RecordDraftCost` admits those cost writers only and runs the same path as `RecordCostEntry` (ADR-0029, amending ADR-0024). A Ticket holding a Draft cost does not close. Migration `45_COST_STATE_RECORDED` marks every existing Ticket, Ad hoc and Contract cost recorded. The Cost ledger gains the `draftCost` stage, left out of its summary totals; the cost form saves a draft and records one; a draft's row in the cost panel opens that form, its card in the conversation records or discards it, and Tickets holding one wear a draft cost badge. Draft costs are dropped before Ticket Stages are computed.

  kfc-billing gains the Investigation: a bounded, read-only tool loop (Cost ledger search, Ticket read and search, the vendor's other invoices) through the `kfc-billing` AI Gateway, with no authority (`apps/kfc-billing` ADR-0001). Each turn asks the provider to cache its prompt. It is off until `INVESTIGATION_MODEL_INTAKE` / `INVESTIGATION_MODEL_DAILY_CHECK` are set, and builds cards only when `INVESTIGATION_MODE=cards`. Every card now lists two options at most, the rest an `others` away, whether or not an Investigation ran, and a card's link to a cost or Ticket reads "Open in Kohost"; a Property named exactly as its Organization is said once. With it on: an option the Investigation found carries a checked "why" sentence, sibling invoices add to or replace a cost's actual, the Daily check investigates Waiting items, and a card can draft a cost on a cited Ticket and follow it until it is recorded or discarded. kfc-billing never records a cost. The Offline evaluation scores matching with and without the Investigation per model, with cost and latency per run and a hand-labelled hard-case set. The replies queue now runs one message at a time. An invoice with no file (in the email's body) is attached as its actual and invoice # alone instead of being refused; a card's options sit under "Options", each titled "Match:" or "Draft:" and listing its vendor, cost, invoice and description as bullets. A card that offers a draft leaves out every cost of another vendor, and the Investigation and the Decision model are told another vendor's cost is never the invoice's.

## 7.47.0

### Minor Changes

- [#1699](https://github.com/kohost/kohost/pull/1699) [`8954e28`](https://github.com/kohost/kohost/commit/8954e283078f46692b1bcd8f2d7476adc9ddab7a) Thanks [@itrogers](https://github.com/itrogers)! - Extend Facilities Concierge Ticket Stages past resolution with the Confirm Vendor Costs Stage (`unreconciled`): a solved Ticket carries it while any of its approved costs is unreconciled; a cost awaiting or denied approval, a cost missing only its billing category, or a verified completed Work item with no cost entry, does not hold it. Tickets carrying `stages` also carry `unreconciled`, one entry per unreconciled cost with its blocker, and the queue shows one Confirm Vendor Costs chip per cost naming the vendor and what's missing. On a resolved Ticket, facilities staff get a prompt in the footer, in place of the chip, to confirm each approved cost still missing its vendor actual, opening the cost edit set to Actual. Solved Tickets carry no work Stages; Stage counts and Stage buckets read open and solved Tickets whatever `status` the query names; the Stage view marks resolution with a Resolved checkpoint. The pre-resolution Work Complete – Confirm Vendor Costs Stage is removed: the ticket `stages` enum drops `confirmCosts`, Ready to Resolve holds once every Work item is verified completed and the Ticket carries no other work Stage, whether or not vendor costs are recorded, and Awaiting Vendor Pricing holds for every live Pending cost. The app drops a stale `confirmCosts` bucket from URLs and saved queue views, and Show stages reads open and solved Tickets whatever the status filter names, while the Tickets headline counts open Tickets only.

## 7.46.0

### Minor Changes

- [#314](https://github.com/kohost/kohost/pull/314) [`ff76596`](https://github.com/kohost/kohost/commit/ff76596f67e8c7b39aa495c08c934cd2d2dddd9f) Thanks [@itrogers](https://github.com/itrogers)! - Devices move out of `space.devices[]` into a per-org `devices` collection, and Unassigned Devices replace DiscoveredDevices.

  **Devices collection (API).** A new `DeviceRepository` serves devices from the collection, assembled into spaces at read time through a two-layer cache (per-device entries plus a space skeleton with an id list). Every device use case writes the device document directly (single-doc state tick and move). Device schemas gain persistence fields (`spaceId`, timestamps) that are stripped from API and socket responses, so the contract is unchanged. Device writes no longer bump the space's `updatedAt`. `DeleteSpace` returns 409 while any device is assigned to the space, and `CreateSpace` rejects a non-empty `devices` payload with 400.

  **Migration `42_DEVICES_COLLECTION`.** Copies embedded `space.devices[]` into `devices` per org DB (copy → validate), folds `discoveredDevices` in as Unassigned Devices (a row's `ignore` flag is dropped), creates the devices indexes, and creates the unique identity index when no devices share an identity. Deleted spaces' devices are not copied; a device id shared across spaces is re-keyed along with its Property's automations, alarm credentials, device tickets and announcements; an Organization-level discovered row whose hardware an assigned device carries is not copied; a database that completed the copy under an earlier id (`25_`, `37_`, `38_` or `40_DEVICES_COLLECTION`) skips the embedded copy. The embedded arrays stay, so the release rolls back by redeploying the previous image. Draining them is `43_DRAIN_EMBEDDED_DEVICES`, in a later release; `scripts/devices-drain-preflight.ts` lists stragglers before it.

  **Unassigned Devices (API).** A device a System reports outside any Space is a Device with `spaceId: null` (Organization-level when its System has no Property), unique per Property + driver + reported id + type. `/discoveredDevices` routes and `MoveDevice` are removed. `/devices/unassigned` (list/create/describe/rename/delete), `/devices/autoAssignments`, `/devices/autoAssign` (assigns every match it can and returns those it assigned) and `POST /devices/:id/assign` (assign, move, unassign with the delete guards; unassigning runs in the device's own Property and closes the tickets its System opened for it) replace them. Describe, rename and delete are confined to the caller's Property plus the Organization. Driver reports for Unassigned Devices persist state only. `SystemEntityDeleted` deletes Unassigned Devices only and no longer deletes a space whose system id matches a device.

  **Driver System routing (API).** A Device is recorded only on its own driver System, never on whichever System of that driver comes first. A driver report records an assigned Device on the reporting System and leaves a Device another System drives alone. An Organization-level report reaches an assigned Device only when exactly one carries its driver, id and type; otherwise it becomes an Unassigned Device. `CreateDevice` and `AssignDevice` stamp only a System already carrying the device's driver id, and `AssignDevice` no longer creates a System. `ReplaceDevice` moves the Device onto the System reporting the Unassigned Device and fails with 422 when no System, or several, report it; it no longer creates a System. A device whose own driver differs from the System carrying it still has its device tickets held back while that System is offline, and keeps its own communication-failure ticket and offline state when that System comes back. A System heartbeat sets its devices' offline flag by Kohost id, so it no longer adds entity rows to the Systems of a device's own driver or clears its notifications. An entity row is stamped only when its type matches the device (or it has none) and no other Device claims it. `SetDevices` reports a device no System drives in `errors` ("No System drives this device") instead of returning nothing.

  **API client and types (breaking).** The `discoveredDevice` schema, model, `@kohost/types/discoveredDevice` and every `*DiscoveredDevice*` command are removed, as is `MoveDeviceCommand`. Device schemas allow a null `spaceId` and `propertyId`. New commands: `ListUnassignedDevices`, `CreateUnassignedDevice`, `DescribeUnassignedDevice`, `UpdateUnassignedDevice`, `DeleteUnassignedDevice`, `ListAutoAssignments`, `AutoAssignDevices` and `AssignDevice` (assign, move and unassign). `ReplaceDevice` takes `unassignedDeviceId` instead of `discoveredDeviceId`.

  **App.** The Unassigned view reads, assigns and deletes Unassigned Devices through the new `/devices` endpoints; moves go through `AssignDevice`, and assigned devices gain an Unassign action. Ignore is gone: every Unassigned Device is listed. While a space has devices, its delete dialog offers "Unassign All and Delete": it unassigns each device, then deletes the space, and stops without deleting at the first device that can't be unassigned, naming it and the reason.

## 7.45.0

### Minor Changes

- [#1675](https://github.com/kohost/kohost/pull/1675) [`8705b28`](https://github.com/kohost/kohost/commit/8705b2885007576f1f9b37c068517de7a9171d18) Thanks [@itrogers](https://github.com/itrogers)! - Security 2026-11 ([#1641](https://github.com/kohost/kohost/issues/1641)): only named Approvers decide costs over the do-not-exceed amount and never the requester, resolved from the Ticket's Property; `GET /tickets` refuses filter keys outside its allowlist; Issue routing is hidden from non-Administrators on every read and filter, and an Administrator at some Properties sees and manages only their own Properties' routing (delete and merge need a whole-Organization Administrator); `POST /issues` only creates; the timesheet routes are removed (stored data kept) and `@kohost/api-client` drops its TimeSheet commands; Bills, Service contracts and billing details go only to whole-Organization Administrators, flagged to the app as `callerCoversWholeOrganization`.

- [#1677](https://github.com/kohost/kohost/pull/1677) [`219cd82`](https://github.com/kohost/kohost/commit/219cd822bef19ee554a8d117f9b3dea0fdebb853) Thanks [@itrogers](https://github.com/itrogers)! - Security 2026-11 ([#1648](https://github.com/kohost/kohost/issues/1648)): Automation reads return `webhookUrl` only to callers who are Administrator at that Automation's Property; `POST /organizations/:id/webhook-token` lets a whole-Organization Administrator or SuperAdmin regenerate the Organization's Automation webhook token (new `RegenerateOrganizationWebhookToken` operation in `@kohost/api-client`), with the Webhook card gaining a confirmed "Regenerate URL" action; the anonymous `GET /organizations/mine` returns only `id`, `type`, `name` and `appManifest`, and the login page caches it apart from the signed-in Organization; API Sentry events no longer carry request bodies or the master-code and webhook-token headers (traces drop those headers too), nor the data/headers/query contexts or driver commands; phone magic-link sign-in refuses untrusted `callbackURL` origins and never builds a link on one; post-login redirects and the magic-link interstitial follow exact Kohost origins only.

### Patch Changes

- [#1674](https://github.com/kohost/kohost/pull/1674) [`f484461`](https://github.com/kohost/kohost/commit/f484461f087e7877aae0d6a19eaa928a445cbe0d) Thanks [@itrogers](https://github.com/itrogers)! - Security 2026-11, user management ceilings ([#1614](https://github.com/kohost/kohost/issues/1614)): refuse user edits, Organization-wide deletes and forced sign-outs that reach above the caller's role or outside their Properties; disconnect a session's sockets when it ends or expires; bound header-less user reads to an Organization; restrict phone verification codes to the caller's own phone, replace outstanding codes and limit wrong attempts; refuse API keys, bound or user-wide, for platform-global SuperAdmins. App: read-only states for users above the viewer, sibling-Property Permissions kept on save, "Log out everywhere" on user detail, and a phone verification dialog replacing the missing `/verify-phone` page.

## 7.44.0

### Minor Changes

- [#1681](https://github.com/kohost/kohost/pull/1681) [`4df7438`](https://github.com/kohost/kohost/commit/4df7438c0f567d577ac0de868a4e4cfcc5247a0e) Thanks [@itrogers](https://github.com/itrogers)! - Finish retiring Cloudflare Images: `uploadUrl` and `uploadUrlExpires` leave the MediaFile schema, migration 40 unsets them on stored `mediaFiles` and drops the `uploadUrlExpires` index, `cloudflare-images` leaves the driver enum, and the app's report-only CSP drops `images.kohost.io`, `imagedelivery.net` and `cdn.kohost.app`.

## 7.43.1

### Patch Changes

- [#1540](https://github.com/kohost/kohost/pull/1540) [`c7a2a24`](https://github.com/kohost/kohost/commit/c7a2a24adbedc5abe7259ed20026a3eec2d4cf8a) Thanks [@itrogers](https://github.com/itrogers)! - Serve legacy Cloudflare Images from R2 at `/files/public/_legacy/{imageId}/image`: hardcoded and default image URLs point at the R2 copies, `_legacy` is a reserved org id, the `imagedelivery.net`/`images.kohost.io` URL rewrite and service-worker cache are removed, and `apps/api/scripts/migrate-legacy-image-urls.ts` rewrites stored delivery URLs out of band (run by hand after deploy). The CSP keeps both old hosts until that has run.

## 7.43.0

### Minor Changes

- [#1558](https://github.com/kohost/kohost/pull/1558) [`da53985`](https://github.com/kohost/kohost/commit/da539856a891e6ba8edefcf073d2c1305e2ec0c3) Thanks [@itrogers](https://github.com/itrogers)! - Ticket messages can reference another ticket: typing `#` in the composer (including the new-ticket description) suggests tickets on the same property that the author can open (tickets people opened before system-generated ones), and the reference is stored as a `ticket` rich-text node (`{ type: "ticket", id, number }`) whose plain-text and email projection is `#number`. In the conversation it links to the ticket and shows its subject and status on hover; the back arrow on a ticket opened from a reference returns to the ticket that referenced it. The new-ticket description also allows `@` mentions again; its suggestion lists open in the top layer, anchored to the composer, so the settings drawer no longer clips them.

## 7.42.0

### Minor Changes

- [`0be04ef`](https://github.com/kohost/kohost/commit/0be04ef086a83d7ece4b3c45fb041f2dfed0344d) Thanks [@itrogers](https://github.com/itrogers)! - Add `liveStream.supportsTwoWayAudio` to the camera schema (pulled from upstream api-client)

## 7.41.0

### Minor Changes

- [`457ac16`](https://github.com/kohost/kohost/commit/457ac16af17fbd79a8c26ea6e5968c7e06a5b9bf) Thanks [@itrogers](https://github.com/itrogers)! - Add `akuvox` to the driver enum (pulled from upstream api-client)

## 7.40.0

### Minor Changes

- [#1503](https://github.com/kohost/kohost/pull/1503) [`7203b36`](https://github.com/kohost/kohost/commit/7203b363c0348912c69fdd6e1996d74b096046c1) Thanks [@itrogers](https://github.com/itrogers)! - Rename the Awaiting Vendor Quote Stage to Awaiting Vendor Pricing (`awaitingVendorQuote` → `awaitingVendorPricing`), the `awaitingQuote` pool status, cost-ledger blocker and close-blocker reason to `awaitingPricing`, and the Quote-expected date to the Pricing-expected date. A Pending cost linked to completed work that Confirm Vendor Costs picks up no longer also holds Awaiting Vendor Pricing.

## 7.39.0

### Minor Changes

- [#1407](https://github.com/kohost/kohost/pull/1407) [`1173690`](https://github.com/kohost/kohost/commit/11736909cd6f5f9d39c9b9e912c66f22184d8d43) Thanks [@itrogers](https://github.com/itrogers)! - Require a Reply-expected date when setting an Awaiting response marker. Awaiting Client Response dates its chip and age by it, counts as overdue once it passes, and splits into Overdue / Today / Upcoming / Undated bands like Awaiting Vendor Quote.

## 7.38.0

### Minor Changes

- [`5078686`](https://github.com/kohost/kohost/commit/50786861cdd4dd8055428dce36377becfdd8e7ea) Thanks [@itrogers](https://github.com/itrogers)! - OneBill can resend a sent, unpaid bill: `ResendBill` (`POST /bills/:id/resend`) emails the existing PDF to the chosen billing contacts with an optional message, without changing the bill. Bill emails now come from the configurable `onebill.email.from` (default `Kohost <customercare@kohost.io>`), reply to customer care, and blind-copy `onebill.email.bcc`.

## 7.37.0

### Minor Changes

- [#1377](https://github.com/kohost/kohost/pull/1377) [`038862f`](https://github.com/kohost/kohost/commit/038862f81cc2970a87574887f927550c4689d218) Thanks [@itrogers](https://github.com/itrogers)! - Precompile model validators at build time, one standalone module per schema, so importing models no longer compiles AJV validators (`new Function`) at load: one model imports in ~10 ms instead of ~470 ms, and models work in CSP-restricted and Worker runtimes. Models expose `schema` and `validator` as accessors, so bundles keep only the models they import. `ValidationError` messages now name each failing path and reason (`Invalid User: /email must match format "email"`); `cause` still holds the raw AJV errors. A model's `validator` is now a plain validate function with `errors` (no `.schema`); `schemaProperties` reads the model's `schema`. Schemas pass AJV strict mode at generation; a Space now rejects non-object `devices`.

## 7.36.0

### Minor Changes

- [`95ead7d`](https://github.com/kohost/kohost/commit/95ead7d77fb90b2c0bb752d946c6efaf914b7286) Thanks [@claude](https://github.com/claude)! - Add `cvte-ifp` to the driver enum (pulled from upstream api-client)

## 7.35.1

### Patch Changes

- [#1302](https://github.com/kohost/kohost/pull/1302) [`42b2bc6`](https://github.com/kohost/kohost/commit/42b2bc6bec254f635f73fc24b32acab34977e450) Thanks [@itrogers](https://github.com/itrogers)! - Reject non-OK responses without a structured error body with an `Error` that carries the HTTP status, so bodiless 401s reach session-expired handling and bodiless 403s are not retried.

- [#1299](https://github.com/kohost/kohost/pull/1299) [`52c4a4b`](https://github.com/kohost/kohost/commit/52c4a4b9b27d2a1211f68dca1b500d948f52b080) Thanks [@itrogers](https://github.com/itrogers)! - Encode path param values in generated use-case commands, so ids containing `:` (migrated `propertyId:oldId` space and media-file ids) no longer throw `Missing parameters`; only declared params with no value count as missing.

## 7.35.0

### Minor Changes

- [#1242](https://github.com/kohost/kohost/pull/1242) [`8eada05`](https://github.com/kohost/kohost/commit/8eada055dcd5471fc0b87c72556f35d6b6a8b33e) Thanks [@itrogers](https://github.com/itrogers)! - Replacing a Facilities agent (org or property) now moves Issue routing that names the old agent to the new one, and, when the writer passes `reassignTickets: true`, the old agent's open and pending tickets too, each with an assignment entry, notification and Activity record. `DescribeFacilitiesHandover` (`GET /organizations/:id/facilities-handover`) counts what would move, and both the Facilities settings card and the Staff page assignments dialog ask whether to reassign before saving. The Staff page dialog now lists every enabled org, so a member can take over an org another agent holds.

## 7.34.0

### Minor Changes

- [`7d61bdc`](https://github.com/kohost/kohost/commit/7d61bdca2c5a2437c1e6c9d8936dadb281b17329) Thanks [@itrogers](https://github.com/itrogers)! - Add `axis` to the driver enum (pulled from upstream api-client)

## 7.33.0

### Minor Changes

- [`e174924`](https://github.com/kohost/kohost/commit/e1749240a7b3cea175d10b77eeb96851818231ff) Thanks [@itrogers](https://github.com/itrogers)! - Add `hartmann` to the driver enum (pulled from upstream api-client)

## 7.32.0

### Minor Changes

- [`562edd4`](https://github.com/kohost/kohost/commit/562edd4e30045276e7bb54a933f0364d46208f7b) Thanks [@itrogers](https://github.com/itrogers)! - Add `genetec` to the driver enum (pulled from upstream api-client)

## 7.31.0

### Minor Changes

- [#1179](https://github.com/kohost/kohost/pull/1179) [`cf21608`](https://github.com/kohost/kohost/commit/cf2160837447cb8f6596d7f65b153e90e8b2550a) Thanks [@itrogers](https://github.com/itrogers)! - Org Concierge ticket list: group by (Priority, Vendor, Issue, Requester, Assigned to, and Property when the user has more than one Concierge Property), server-side sorts by Issue, Location, Requester and Assigned to name, and multiple people per Requester/Assigned To filter (OR within a filter). Saved filters store grouping, and a bare Concierge URL restores the last-used view, sort, filters and grouping. "Back to tickets" keeps the list's scroll position, the save-filter button scrolls with the filter bar, and the phone header wraps instead of overlapping the tabs. Back arrows that fall back to a parent page replace the entry instead of pushing it, fixing a loop between pages (e.g. Smart Building and Doors). Device settings drawer wraps long System Device IDs instead of overflowing on phones.

## 7.30.0

### Minor Changes

- [`2600f4f`](https://github.com/kohost/kohost/commit/2600f4f205d15d8603baa0db28118a87e9f25e83) Thanks [@itrogers](https://github.com/itrogers)! - Add `go2rtc` to the camera driver enum (pulled from upstream api-client)

## 7.29.0

### Minor Changes

- [#1173](https://github.com/kohost/kohost/pull/1173) [`b4293b0`](https://github.com/kohost/kohost/commit/b4293b0ae9b24f42e1d08b8b014260f71e7595d2) Thanks [@itrogers](https://github.com/itrogers)! - Archived Properties: a SuperAdmin can archive a closed campus (once its blockers are cleared) and unarchive it. Its Tickets, Costs and Bill lines keep naming it, but it takes no new work and is never chosen on anyone's behalf. Archiving disables its Automations and stops listening to its Systems, which are kept. Delete Property now refuses a Property with Tickets, Costs or Bills.

## 7.28.0

### Minor Changes

- [#1154](https://github.com/kohost/kohost/pull/1154) [`9e89991`](https://github.com/kohost/kohost/commit/9e89991989eee51d06b283b84c255c1ff4d33b16) Thanks [@itrogers](https://github.com/itrogers)! - Saved filters: a User can save, apply, rename and delete named Tickets list filters, stored on their own User record and never returned to anyone else.

## 7.27.1

### Patch Changes

- [#1147](https://github.com/kohost/kohost/pull/1147) [`6401a42`](https://github.com/kohost/kohost/commit/6401a42708c8411ed3d5d348a983aa3f5ccff169) Thanks [@itrogers](https://github.com/itrogers)! - Issue routing names the Organization's assigned Facilities agent and offers them in the Issue editor's pickers, through a new `DescribeConciergeFacilitiesAgents` read that returns each scope's agent as an id and branded name; `ListUsers` still hides Kohost staff.

## 7.27.0

### Minor Changes

- [`6434473`](https://github.com/kohost/kohost/commit/6434473f54415653b17c04d14acd03b57b271d56) Thanks [@itrogers](https://github.com/itrogers)! - Add `2n` to the driver definitions schema (pulled from upstream api-client)

## 7.26.0

### Minor Changes

- [#1099](https://github.com/kohost/kohost/pull/1099) [`ec39b3a`](https://github.com/kohost/kohost/commit/ec39b3a9c305398406916fbcb026eea6c484dab5) Thanks [@itrogers](https://github.com/itrogers)! - API keys act as their User (optionally user-wide, limited to allowed operations, managed only by global SuperAdmins) and authenticate `/auth/validate` and file-store uploads; concurrent Ticket cost and vendor-invoice writes no longer drop each other's changes.

## 7.24.0

### Minor Changes

- [#1067](https://github.com/kohost/kohost/pull/1067) [`8a5c0df`](https://github.com/kohost/kohost/commit/8a5c0dfee4fbc1eed2eb4b59c5ee704b3a1bab88) Thanks [@itrogers](https://github.com/itrogers)! - OneBill cost rows (ticket cost entries, ad hoc and Contract costs, Manual lines) carry a Ledger note (`note`) and a Vendor payment (`vendorPayment: { paidOn }`), editable in any state through `EditCostEntry`, `EditCost` and `UpdateBillLine`. A Vendor payment needs a vendor actual above zero; while set, the actual can't be cleared or zeroed and the row can't be voided or deleted. Both ride every Cost ledger source and never reach an Organization-facing response.

## 7.23.1

### Patch Changes

- [#1058](https://github.com/kohost/kohost/pull/1058) [`9bae115`](https://github.com/kohost/kohost/commit/9bae1157b9a5c941cc6b69645a50ffe3835f2154) Thanks [@itrogers](https://github.com/itrogers)! - Bump in-range dependencies to latest (Sentry 10.75.3, socket.io 4.8.4, tiptap 3.31.4, TanStack Query 5.104.0, vite 8.3.1, wrangler 4.145.0, sharp 0.35.5, etc.), upgrade remark-mdx-frontmatter to v6, and apply npm audit fixes (ip-address, moment, fast-uri, brace-expansion).

## 7.23.0

### Minor Changes

- [#1048](https://github.com/kohost/kohost/pull/1048) [`014d303`](https://github.com/kohost/kohost/commit/014d30383f2ef6361c9fa628203990d86c56d7ba) Thanks [@itrogers](https://github.com/itrogers)! - OneBill Cost ledger: `GET /concierge/cost-ledger` (`ListConciergeCostLedger`) lists every cost entry and bill line across the KFC organizations at every stage (unreconciled with its blocker, ready, on a draft, sent, paid, written off, including write-offs no surface listed before, and reconciled) and every kind (ticket cost, ad hoc, Contract cost, manual line), with server-side filters, search, sort, pagination and a summary of the filtered set: the revenue of its sent and paid rows against their vendor cost plus the vendor cost of its $0-price Contract costs (by line period start, unreconciled or reconciled), which no bill line carries. It replaces `ListConciergeWorkspaceBillLines` (`GET /concierge/bill-lines`) and `DescribeConciergeBillsSummary` (`GET /concierge/bills/summary`), both removed; the ledger's `summary` replaces the period summary. `ListServiceContractCosts` now names the organization and gives each entry its ledger stage, blocker, Property and Billing category. A claimed cost's vendor actual can be changed but not cleared, now one shared rule (`refusesActualWithdrawal`). Migration 36 adds a partial `tickets` index on written-off costs.

- [#1048](https://github.com/kohost/kohost/pull/1048) [`014d303`](https://github.com/kohost/kohost/commit/014d30383f2ef6361c9fa628203990d86c56d7ba) Thanks [@itrogers](https://github.com/itrogers)! - Service contracts: Kohost staff holding the Facilities or Billing Staff function record a recurring vendor service once from the OneBill Reconcile page. One term bounds three independent parts, each with its own start: a customer stream split across Properties or org-wide, an optional vendor stream (its own total, cadence, start on any day, Vendor, and advance or arrears invoicing) whose amount each customer split mirrors, and Ticket schedules with their own first-ticket day. Each period of the more frequent stream mints one Contract cost per split into the Pool, carrying the customer price and the vendor cost whose anchor days land in it, whole. A Contract cost bills like a Ticket cost once it carries an actual; a $0-price one is never billed and becomes Reconciled, a new terminal Cost stage, once its vendor actual is recorded. Contract costs skip below-cost warnings. Activation requires written approval and split vendor amounts that add up to the vendor total, asks per stream whether to backdate missed periods, and mints every due period immediately. After that, billing staff add due Contract costs per Organization with `POST /service-contracts/due-costs` (Add due contract costs on the Reconcile page), which catches up every due period and ends contracts whose term has passed; there is no scheduled pass. The contract list reports what is due per active contract, the contract's costs list its due periods, and cancelling a contract with due periods requires `dueCosts: "add" | "drop"`. Organization Administrators get a read-only view of the customer stream. `GET /concierge/service-contracts` lists contracts across every KFC-enabled organization, filtered, searched, sorted and paged, with the due, ending-soon and monthly totals of the filtered set, behind a new Contracts tab in OneBill for the staff who manage contracts. Contracts live in the admin-database `serviceContracts` collection (ADR-0043, ADR-0044).

## 7.22.0

### Minor Changes

- [`0ba85cb`](https://github.com/kohost/kohost/commit/0ba85cba975323abfeb3ae9e7933ab22f0de5ae5) Thanks [@itrogers](https://github.com/itrogers)! - System gains `supportedEmergencies` (unique array of `lockdown`, `evacuate`), required when `categories` contains `access` (pulled from upstream api-client)

## 7.21.0

### Minor Changes

- [`92f4388`](https://github.com/kohost/kohost/commit/92f4388de3b132b38f554f17547cd19b58bb33d3) Thanks [@itrogers](https://github.com/itrogers)! - Add `isonas-pure-access` to the driver definitions schema (pulled from upstream api-client)

## 7.20.0

### Minor Changes

- [#1020](https://github.com/kohost/kohost/pull/1020) [`d2a1285`](https://github.com/kohost/kohost/commit/d2a12852a6cf3ee1bff2e6a1f01edc2d71b88bee) Thanks [@itrogers](https://github.com/itrogers)! - Add `SystemUpdated` event so drivers can publish their System record.

## 7.19.0

### Minor Changes

- [`7b124ee`](https://github.com/kohost/kohost/commit/7b124eeb58cd4f99c609550ca20b8fc59625cbb4) Thanks [@itrogers](https://github.com/itrogers)! - System replaces `discriminator` with `categories` (array of `access`, `climate`, `irrigation`, `lighting`, `media`, `security`, `sis`; defaults to `[]`). `emergency` is now required when `categories` contains `access`.

## 7.18.0

### Minor Changes

- [`2fe26a5`](https://github.com/kohost/kohost/commit/2fe26a582bc359ecbd00201d3fbd1f6a1b3c047a) Thanks [@itrogers](https://github.com/itrogers)! - System gains `discriminator` (`accessControl`, `lighting`, `hvac`, `av`, `alarm`, `camera`) and `emergency` (`lockdown`, `evacuate`, or `null`). `emergency` is required when `discriminator` is `accessControl`.

## 7.17.0

### Minor Changes

- [#968](https://github.com/kohost/kohost/pull/968) [`0f5c428`](https://github.com/kohost/kohost/commit/0f5c4288472ec6ca16c3b7e0d89bf72ab8c2757a) Thanks [@itrogers](https://github.com/itrogers)! - Adds the `PreviewAnnouncement` use case (`POST /announcements/preview`).

- [#968](https://github.com/kohost/kohost/pull/968) [`0f5c428`](https://github.com/kohost/kohost/commit/0f5c4288472ec6ca16c3b7e0d89bf72ab8c2757a) Thanks [@itrogers](https://github.com/itrogers)! - `SystemUser` and `User.preferences[]` gain `messaging` (per-channel `sms`/`email` opt-out state). Delivery counts gain `optedOut`. `EmergencyContactPerson` gains optional `optedOut: { sms, email }`.

- [#968](https://github.com/kohost/kohost/pull/968) [`0f5c428`](https://github.com/kohost/kohost/commit/0f5c4288472ec6ca16c3b7e0d89bf72ab8c2757a) Thanks [@itrogers](https://github.com/itrogers)! - System gains `syncedAt` (last successful roster sync) and Group gains `propertyId`. New `SyncSISRoster` and `DescribeSISSync` HTTP use cases, a `GetGroups` command beside `GetUsers`, and `SISSyncState` / `SISSyncResult` response types (also re-exported from `@kohost/types/sis`). `ListSISPeople` and `ListSISHouseholds` HTTP use cases with `SISPeople`, `SISPerson`, `SISHouseholds`, `SISHouseholdMember` and `SISBucket` response types.

  `SISBucket` gains `staff`, last in `SIS_BUCKETS`.

### Patch Changes

- [#968](https://github.com/kohost/kohost/pull/968) [`0f5c428`](https://github.com/kohost/kohost/commit/0f5c4288472ec6ca16c3b7e0d89bf72ab8c2757a) Thanks [@itrogers](https://github.com/itrogers)! - Announcement `result.external` gains optional `sent`, `failed` and `optedOut`.

## 7.16.0

### Minor Changes

- [#934](https://github.com/kohost/kohost/pull/934) [`a089c54`](https://github.com/kohost/kohost/commit/a089c54838d973f95aa8679425ca3bbe3d07a020) Thanks [@itrogers](https://github.com/itrogers)! - Ticket schema gains `stages`, `awaitingResponse`, Work item `verification`, and the awaiting-response and verification conversation events; cost entries allow a Pending (unpriced) entry with nullable money; bill cost lines carry the vendor cost snapshot, ticket number, and property. New use cases: `SetAwaitingResponse`, `ClearAwaitingResponse`, `VerifyWorkItem`, `ClearWorkItemVerification`, `DescribeConciergeStageCounts`, `ListConciergeWorkspaceBillLines`, `DescribeConciergeBillsSummary`.

## 7.15.0

### Minor Changes

- [`d240020`](https://github.com/kohost/kohost/commit/d240020f6ffde0fd0d864712bbec6ff3b313125b) Thanks [@itrogers](https://github.com/itrogers)! - Add `unifi-access` to the supported system ids

## 7.14.1

### Patch Changes

- [`3a03b33`](https://github.com/kohost/kohost/commit/3a03b3313e29f64159fa45b55c2e14d3519258af) Thanks [@itrogers](https://github.com/itrogers)! - Bump dependencies (Dependabot npm-minor-patch group, fast-uri); adapt `merge()` call sites to es-toolkit 1.52 return type.

## 7.14.0

### Minor Changes

- [#854](https://github.com/kohost/kohost/pull/854) [`31a9eb8`](https://github.com/kohost/kohost/commit/31a9eb8f97d6e9a2af7bb6084a76eadd62299276) Thanks [@itrogers](https://github.com/itrogers)! - When a KFC agent assigns a vendor, the vendor email Reply-To is that agent only and the agent is CC'd, keeping vendor correspondence private. Email messages now carry optional `cc`/`bcc` recipients through the send pipeline.

## 7.13.0

### Minor Changes

- [#831](https://github.com/kohost/kohost/pull/831) [`f2d1f96`](https://github.com/kohost/kohost/commit/f2d1f96b6ed0a490eeb01a69da6ebac0842546f2) Thanks [@itrogers](https://github.com/itrogers)! - Add `honeywell-total-connect` to the driver definitions schema (pulled from upstream api-client)

## 7.12.0

### Minor Changes

- [#819](https://github.com/kohost/kohost/pull/819) [`4279599`](https://github.com/kohost/kohost/commit/4279599b4eff1a325ba5a67c49a133d924401cad) Thanks [@itrogers](https://github.com/itrogers)! - Pull upstream standalone-repo changes: add `hanwha` to the driver enum; Group schema replaces `kind` ("Social"/"Department") with a required `discriminator` ("social"/"department"). Fixes the upstream commit that left the removed `kind` property in `required`, which made the Group schema unsatisfiable.

## 7.11.0

### Minor Changes

- [#795](https://github.com/kohost/kohost/pull/795) [`6b80e0c`](https://github.com/kohost/kohost/commit/6b80e0c418c2e175f567e4a404e2d7a1d5570532) Thanks [@itrogers](https://github.com/itrogers)! - Ticket and concierge stats now use a per-metric basis under the single `from`/`to` range. Opened stats stay on the created date; resolved stats (count, resolution time, resolved-by breakdowns) use the solved date, so work opened before the period but solved inside it is counted. Closed tickets are guaranteed a `solvedAt`: a migration backfills it and normalizes legacy string timestamps. The `solvedFrom`/`solvedTo`, `basis` and `resolvedRange` params are removed. The maximum stats window grows from one year to three. The admin concierge stats breakdown picker drops Location, Department, and Tag.

- [#796](https://github.com/kohost/kohost/pull/796) [`65ba27d`](https://github.com/kohost/kohost/commit/65ba27dd9d2c12e9709f5f1e21008a8d240fd3c3) Thanks [@itrogers](https://github.com/itrogers)! - Ticket costs can be voided; voided costs clear the approval gate and financial completion

### Patch Changes

- [#602](https://github.com/kohost/kohost/pull/602) [`1c764e5`](https://github.com/kohost/kohost/commit/1c764e50891ba07877c9b38ff4329b63ba2418d8) Thanks [@itrogers](https://github.com/itrogers)! - Move the monorepo to Node 24 and npm 12: new Docker base image for the API, Node 24 across CI and the Netlify builds for app and web.

## 7.10.0

### Minor Changes

- [#457](https://github.com/kohost/kohost/pull/457) [`0f47376`](https://github.com/kohost/kohost/commit/0f473761b2f5b882c5b81443e01661c5074ef485) Thanks [@itrogers](https://github.com/itrogers)! - **Announcements.** Send a one-time message from a property to the people and places that need to hear it.

  - Pick who hears it: everyone, specific users, roles, departments, or the school's External Users groups (students and parents from your SIS).
  - Pick how it reaches them: SMS, email, and the PA system — narrowed by space, system, or zone. Play a PA preset instead of, or in addition to, a spoken message.
  - Save a setup as a named preset and reuse it next time. Browse every past send and load one back into the composer.
  - Recipients missing a phone number or email are skipped on that channel instead of blocking the send.

  Announcements is enabled on every property. Administrators can use it immediately; other roles need `feature:Announcements` allowed in a policy.

- [#457](https://github.com/kohost/kohost/pull/457) [`0f47376`](https://github.com/kohost/kohost/commit/0f473761b2f5b882c5b81443e01661c5074ef485) Thanks [@itrogers](https://github.com/itrogers)! - **SOS incident record, updates, and reporting.** Every SOS activation is now a durable incident with a full timeline.

  - **Send updates mid-incident.** Administrators can broadcast an update to staff by SMS, email, and the PA system, or post a log-only note that notifies no one. Opt in students and parents (from the SIS roster) when they need to hear it too.
  - **End with a final message.** Ending an SOS opens a drawer to send an all-clear to the same audiences and channels — or end silently.
  - **See who got it.** Each timeline entry shows live sent/delivered/failed counts per audience and channel, with opt-outs and carrier failures called out.
  - **One email thread per incident.** Every email about an SOS — automation alerts, updates, the all-clear — threads into a single conversation.
  - **Automation runs on the timeline.** Each automation that fired on activation or deactivation appears in the timeline with per-action success or failure.
  - **Post-incident notes.** Add internal, attributed notes to a closed incident.
  - **Incident history report.** Under Reports, browse every past and present incident, filter by date and status, open a read-only view of the full timeline, and export an incident as a PDF.

## 7.9.0

### Minor Changes

- [#718](https://github.com/kohost/kohost/pull/718) [`258ed29`](https://github.com/kohost/kohost/commit/258ed2973601e7679a18f33cdfaf35d4173590a4) Thanks [@itrogers](https://github.com/itrogers)! - Forward-port the additive api-client schemas from the SOS event record branch so master tolerates data written by it, enabling switching between the two deploys. Property gains `SOS.currentEventId` and `Features.Announcements`; `smsMessage`/`emailMessage` gain an optional raw `errorCode`; `systemUser` gains `propertyId`/`syncedAt`; new `sosEvent` entity schema plus shared `audience`/`deliveryCounts` definitions; new lib helpers (`sisDrivers`, `sosAudiences`, `messageErrorCodes`, `deliveryStatus`, `emergencyContacts`); new client use cases (`ListSOSEvents`, `DescribeSOSEvent`, `SendSOSUpdate`, `FetchEmergencyContacts`, `SendAnnouncement`) that are inert until the API ships their routes. The unused legacy `announcement` schema is replaced with the audience/channels/surfaces shape.

- [#714](https://github.com/kohost/kohost/pull/714) [`7664dc5`](https://github.com/kohost/kohost/commit/7664dc593b762fcd6abb08c652d7cd8d100ecc73) Thanks [@itrogers](https://github.com/itrogers)! - Seed KFC defaults at enablement: turning on Facilities Concierge seeds a $1,500 do-not-exceed amount when none is configured and requires at least one approver, and the default markup table becomes 15% dropping to 10% at $3,000

- [#703](https://github.com/kohost/kohost/pull/703) [`8354894`](https://github.com/kohost/kohost/commit/8354894f999a26dd737359e2d979332a810fe6bd) Thanks [@itrogers](https://github.com/itrogers)! - Replace Device: claim a discovered device into an existing Device (keeps id/name/space, overwrites hardware fields, consumes the discovered row) via POST /spaces/:spaceId/devices/:id/replace and a per-row Replace picker in the Devices tab

- [#711](https://github.com/kohost/kohost/pull/711) [`f9c469f`](https://github.com/kohost/kohost/commit/f9c469f7bdb28701a5bd99dbb9445f04f2e72648) Thanks [@itrogers](https://github.com/itrogers)! - Validate a ticket's new issue on reassignment and record the change in the ticket conversation as an `issueChanged` entry

## 7.8.2

### Patch Changes

- [`b4b0ce2`](https://github.com/kohost/kohost/commit/b4b0ce28b8a25594e83f6157e0938f68532281a5) Thanks [@itrogers](https://github.com/itrogers)! - Replace empty-header-deletes-ambient convention with explicit property targeting: cross-org ticket reads now name the ticket's own property id instead of unsetting X-Property-Id

## 7.8.1

### Patch Changes

- [#676](https://github.com/kohost/kohost/pull/676) [`8ec51b5`](https://github.com/kohost/kohost/commit/8ec51b5ae164e86703af1b088f7e0410c7830849) Thanks [@itrogers](https://github.com/itrogers)! - Stop leaking the ambient X-Property-Id into cross-org requests: an empty/nullish per-request header now deletes the client's ambient header, and targeted headers strip the property explicitly when a request names an organization without one, fixing intermittent "Unavailable" tickets in the global concierge workspace.

## 7.8.0

### Minor Changes

- [#398](https://github.com/kohost/kohost/pull/398) [`f176c3b`](https://github.com/kohost/kohost/commit/f176c3b783fda4dc7a3decd4d31b1abcedcf7c58) Thanks [@itrogers](https://github.com/itrogers)! - feat: Concierge stats — internal and org-facing. One canonical Ticket Stats report engine powers two surfaces. The superadmin `/admin/concierge-stats` page reports KFC-wide across every enabled org over a federated Mongo connection: KPI tiles, money metrics (vendor cost, revenue, profit, margin), trend charts with previous-period comparison, a trailing-year heatmap, full breakdown dimensions, URL-carried filters, and a paginated drill-down table with CSV export. Organizations get their own Admin-gated stats page on the concierge surface, computed over their own tickets with spend redacted to the customer price — vendor cost, profit, and margin stay internal-only.

- [#398](https://github.com/kohost/kohost/pull/398) [`f176c3b`](https://github.com/kohost/kohost/commit/f176c3b783fda4dc7a3decd4d31b1abcedcf7c58) Thanks [@itrogers](https://github.com/itrogers)! - feat: unified KFC Concierge Workspace. `/admin/concierge` queues every KFC ticket across organizations with server-side filtering, sorting, and pagination. Two pinned sections track the 15-minute first-reply target and the needs-response backlog, longest-waiting first; a flyout opens any ticket in place under its owning org, and a live needs-response badge rides the nav tile. Reads push sort/limit/count into per-org Mongo queries with bounded fan-out and a cached badge digest.

- [#398](https://github.com/kohost/kohost/pull/398) [`f176c3b`](https://github.com/kohost/kohost/commit/f176c3b783fda4dc7a3decd4d31b1abcedcf7c58) Thanks [@itrogers](https://github.com/itrogers)! - feat: Kohost Facilities Concierge program. Organizations can be enrolled in KFC — per-org and per-property enablement, an assigned facilities agent, and markup tiers, managed from a superadmin card on the org's Concierge Settings and the admin org detail page. Kohost staff gain platform-level Billing and Facilities functions, a branded "Kohost Facilities Concierge" identity across ticket surfaces, and a SuperAdmin-gated `/admin/staff` roster page with staff-account create, edit, and delete. Kohost staff are hidden from customer-org user listings while staying mentionable and notified on tickets. `/admin` is gated by Kohost staff with per-tile authorization.

- [#398](https://github.com/kohost/kohost/pull/398) [`f176c3b`](https://github.com/kohost/kohost/commit/f176c3b783fda4dc7a3decd4d31b1abcedcf7c58) Thanks [@itrogers](https://github.com/itrogers)! - feat: OneBill — cross-org invoicing for Kohost Facilities Concierge. A reconciliation pool federates every KFC org's unbilled ticket costs for inline preparation (billing category, vendor invoice attachments, actual cost, write-off/reinstate), and a composer turns claimed lines into bills with a draft → sent → paid lifecycle, tax with org exemption, shipping & handling, manual and credit lines, and full cost history. Invoice numbers are system-assigned (`KB-…`) at send. Mark-sent mints a PDF via the new `apps/docugen` worker (HTML → PDF over Cloudflare Browser Rendering) and emails every billing contact; the file-store gains a Kohost-staff-only `private` tier for vendor paperwork. A cross-org Invoices ledger sits beside the pool with status, aging callouts, and outstanding/collected totals. Organizations get billing addresses, managed billing contacts, an org-level currency, and an Administrator-gated Invoices section in settings with per-bill detail and PDF download. A one-off importer retires the legacy billing spreadsheet as native bills.

- [#398](https://github.com/kohost/kohost/pull/398) [`f176c3b`](https://github.com/kohost/kohost/commit/f176c3b783fda4dc7a3decd4d31b1abcedcf7c58) Thanks [@itrogers](https://github.com/itrogers)! - feat: platform groundwork. Shared domain rules (money, rich-text projection, stats date windows) hoisted into `@kohost/api-client/lib` as a single implementation for API and app. Lazy use-case loading cuts API boot time. The organization switcher gains an Admin link and immediate selection, home pages gain Reports tiles, and ticket search matches ticket numbers.

- [#398](https://github.com/kohost/kohost/pull/398) [`f176c3b`](https://github.com/kohost/kohost/commit/f176c3b783fda4dc7a3decd4d31b1abcedcf7c58) Thanks [@itrogers](https://github.com/itrogers)! - feat: ticket costs and the do-not-exceed approval workflow. Tickets carry vendor costs — estimate and actual phases, markup tiers, and an explicit customer price — recorded and edited from the ticket with a confirm step, an approver picker, and price-change events on the conversation thread. Crossing the do-not-exceed sends the ticket for approval with notified approvers, first-decision-wins, and deny-requires-comment. Org-side viewers see only the derived customer price; the vendor split stays on the Kohost side, and KFC-priced costs are immutable to org users. Costs can name their Vendor and the Work item that produced them. A solved ticket cannot close until every cost lands on a sent bill or is written off and every work item is billed or dispositioned no-charge; closing is an explicit action with a legible refusal. Cost writing is open to org users at role Agent and above.

- [#398](https://github.com/kohost/kohost/pull/398) [`f176c3b`](https://github.com/kohost/kohost/commit/f176c3b783fda4dc7a3decd4d31b1abcedcf7c58) Thanks [@itrogers](https://github.com/itrogers)! - feat: Work items on tickets. Schedule a visit from a vendor or a staff member — a performer, a wall-clock date, an optional time, and an optional scope description — then reschedule or cancel it. Every booking, move, and cancellation mints a requester-visible conversation event and notifies the thread's subscribers through their channel preferences. Visits list in a Work section above the conversation, with past visits dimmed.

## 7.7.1

### Patch Changes

- Add apex-american-audio driver to the driver enum

## 7.7.0

### Minor Changes

- [#414](https://github.com/kohost/kohost/pull/414) [`1fce585`](https://github.com/kohost/kohost/commit/1fce585da0a90443f74f5d2ad0bab189fb9c6f09) Thanks [@itrogers](https://github.com/itrogers)! - The legacy Cloudflare Images upload path is retired (kohost/kohost#142) in favor of the new `file-store` worker. Objects live in R2 under four read-scope tiers — public (unauthenticated read: org logos/icons in emails, TV media images, notification images, camera snapshots; ADR 0014), shared (any authenticated user: profile photos), org (org members), and property (ticket attachments) — and uploads carry a purpose label in object metadata. The two `/mediaFiles/*` upload endpoints and the AMQP image-service upload role are removed; the API re-hosts inbound MMS media and base64 camera snapshots itself via a service-token upload (`FILE_STORE_SERVICE_TOKEN` / worker secret `SERVICE_AUTH_TOKEN`), and a service-token-only `POST /files/metadata` endpoint lets the API stamp the ticket id onto attachment objects once the ticket or message they belong to is written. Existing Cloudflare Images delivery URLs keep rendering.

  Hardening: uploads enforce the 25 MB cap while reading the body, aborting with 413 the moment the multipart stream exceeds it, so an absent or lying `Content-Length` can no longer buffer an oversized body into isolate memory. Serves canonicalize image transforms and use the canonical URL as the edge cache key, bounding cache cardinality and billable unique transforms; cold reads serve native R2 range and conditional requests (206/304/416), and authorization always runs before any private cache access. Auth-gated tiers are served with `Cache-Control: private, no-cache` so browsers revalidate (and re-authorize) on every use, the public tier gets `public, max-age=86400`, and the app service worker excludes `/files/*` from its CacheStorage image cache, closing a gap where private attachment bytes stayed readable from the cache after logout or user switch. The API↔file-store wire contract (R2 key grammar, signed-read signature, shared field/header names) lives in a single `file-contract.ts` vendored byte-for-byte into both deployables so a change to one side cannot silently break the other.

  Fixes that fell out of the migration: admin organization logo/icon uploads target the organization being created or edited rather than the URL-derived one (so branding uploads work from `/admin/organizations/new`), a SuperAdmin can upload public-tier branding for an organization that does not exist until the same request creates it, inbound Twilio MMS media fetches attach HTTP Basic auth when Twilio credentials are configured, and notification snapshot re-hosting no longer drops media when the context carries `organizationId` without a hydrated `organization`. `npm run dev` now runs the file-store worker locally on Miniflare-simulated R2/KV, so uploads can be tested without real Cloudflare resources.

- [#414](https://github.com/kohost/kohost/pull/414) [`1fce585`](https://github.com/kohost/kohost/commit/1fce585da0a90443f74f5d2ad0bab189fb9c6f09) Thanks [@itrogers](https://github.com/itrogers)! - Ticket conversation messages now carry multiple attachments — images and common documents (PDF, Word, Excel, PowerPoint, txt, csv) — instead of a single image. Files upload through a new authenticated Cloudflare Worker, `file-store`, backed by R2 (ADR 0013). The conversation `message` schema gains `attachments: mediaFile[]`, superseding the singular `media`; legacy documents are normalized to a one-element `attachments` list at read time, with no bulk migration (ADR api-0029).

  In the app, attaching is consolidated into the message composer — replacing the camera icon and the single image-only "Photo" field in the ticket settings drawer — and works when creating a ticket, not just when replying, including attachment-only tickets with no body. Each message accepts up to 15 files, with the cap defined once as a shared `@kohost/api-client` constant rather than in the schema, so it can be tuned without a contract change. At most 5 files upload concurrently while the rest wait as queued chips, duplicate files (same name, size, and last-modified date) are skipped, and a failed send keeps the draft and its uploaded attachments so the user can retry.

  Messages render their attachments in a grid that adds columns as the count grows (up to 10) so nothing is hidden. Tapping a tile opens a lightbox that pages through the message's images with chevrons and arrow keys, shows an "n of N" counter, offers Download for the full-size original, and adds "Download all", which bundles the message's files into a zip named after the ticket, built in a web worker so a large download never blocks the main thread. PDF attachments show a real preview of the document's first page, rasterized to PNG at upload time with PDFium and stored beside the original in R2; preview generation is soft-fail, so a corrupt or unrenderable PDF uploads normally with a type-icon fallback.

  The API rejects a ticket message whose attachment points at a file-store object in a different organization or property than the ticket, so a notification can never mint a signed link to a cross-scope file.

- [#414](https://github.com/kohost/kohost/pull/414) [`1fce585`](https://github.com/kohost/kohost/commit/1fce585da0a90443f74f5d2ad0bab189fb9c6f09) Thanks [@itrogers](https://github.com/itrogers)! - Ticket messages support rich text (ADR 0012). The ticket schema accepts an optional `parsedBody.content` node tree (paragraphs, bullet/ordered lists, bold/italic/underline text, hard breaks, @-mentions); the API derives the plain-text `body` projection from the tree, extracts mention collaborators from mention nodes (legacy offset-based mentions still honored) so they receive mention notifications, and validates all appended conversation messages against the schema. Unknown nodes and marks are rejected, so the API must deploy before the app. Mention extraction on both sides guards malformed or forward-versioned trees, falling back to the plain-text `body` instead of throwing, and internal-note notification suppression reuses the read-path visibility predicate so an administrator who is the requester is notified about notes they can read.

  The app composes messages with a Tiptap editor (bold, italic, underline, lists, hard breaks, ⌘-shortcut formatting, @-mentions), replacing the legacy contenteditable input and its offset-based mention tokens, and renders rich-text trees client-side with a plain-text fallback for unrecognized nodes. The composer is a single surface with an always-visible toolbar — attach, reply/internal-note, @, formatting, and send — using Material Symbols at WCAG AA contrast; internal notes tint the composer amber so a hidden note cannot be mistaken for a public reply after the warning banner is dismissed. The new-ticket drawer's Description field embeds the same composer and shares the ticket's draft state via a `useTicketDraft` hook, so scheduled and recurring tickets carry rich-text descriptions (without attachments — they fire in the future). Conversation messages render through shadcn-style Message primitives with a stick-to-bottom scroller and a scroll-to-bottom button.

## 7.6.1

### Patch Changes

- [#437](https://github.com/kohost/kohost/pull/437) [`8ee2d2b`](https://github.com/kohost/kohost/commit/8ee2d2baa6120d6bc639c4c51caeeea203f21246) Thanks [@itrogers](https://github.com/itrogers)! - Speed up builds: incremental declaration emit (drop `tsc -b --force`, scope tsdown's clean away from `.d.ts` outputs), skip prettier in the model generator by default (`GENERATE_PRETTY=1` re-enables), and compile declarations with TypeScript 7. Emitted `.d.ts` now use TS7's output shape (`export declare class`, preserved `Command`/`CommandName` aliases in `./client`, and static getters on event classes that TS6 omitted).

## 7.6.0

### Minor Changes

- [#38](https://github.com/kohost/kohost/pull/38) [`34ab9d2`](https://github.com/kohost/kohost/commit/34ab9d28d869c1b52a0ec4a42c3a91fe4704ea31) Thanks [@kohost-bot](https://github.com/apps/kohost-bot)! - Customizable ticket notification preferences.

  - Admins get a new settings page at `/organizations/:slug/settings/notifications` to set org-wide channel defaults (email, SMS, push) for each ticket event and to lock events. Locked events still let users pick channels but require at least one.
  - Users get a matching matrix on their profile that inherits from org defaults, with column select-all and clear locked/blocked states. Overrides are deduped on save so later admin default changes flow through.
  - On the API, every ticket notification now flows through a single preference-aware dispatcher: effective channels are the user's preference for the event, falling back to the org default. Org defaults are stored on the Organization document at `features.Concierge.tickets.notifications` and served via `GET`/`PUT /v3/notifications/defaults` (writes gated to Administrator and above), with a seeded starter set when unset.
  - Event and channel enums are single-sourced in `@kohost/api-client` and re-exported through `@kohost/types`. The app reaches the new endpoints through shared api-client use cases instead of hand-rolled fetches, inheriting auth, org/property headers, and envelope handling.
  - Removes the legacy `Property.features.Concierge.newMessageChannel` field (migration `24_NOTIFICATION_PREFERENCES` unsets it), the requester ticket-confirmation SMS it gated, and the alarm-tag SMS escalation, which is now owned by Automations.

- [#318](https://github.com/kohost/kohost/pull/318) [`32fe1e6`](https://github.com/kohost/kohost/commit/32fe1e67376bb0a029815eaca8a014f158a086e4) Thanks [@itrogers](https://github.com/itrogers)! - Fix system-offline tickets being silently skipped when system entities lack a device type ([#317](https://github.com/kohost/kohost/issues/317)). `createSystemOfflineTicket` now derives the SystemCategory from the resolved space devices when `system.entities` can't produce one, and falls back to a generic `"other"` category (issue name "System: Communication Failure") instead of skipping ticket creation when neither entities nor devices resolve a category — a confirmed outage always opens a ticket. `UpsertSystemDevices` persists `type`/`discriminator` on new system entities and backfills them on existing type-less entities at driver startup. Adds `"other"` to the api-client system category enum.

- [#38](https://github.com/kohost/kohost/pull/38) [`34ab9d2`](https://github.com/kohost/kohost/commit/34ab9d28d869c1b52a0ec4a42c3a91fe4704ea31) Thanks [@kohost-bot](https://github.com/apps/kohost-bot)! - Rework ticket notification events around involvement. Preference matrices (org defaults and per-user) group events into **Directly involved** (requester, assignee, collaborator) and **Observing** (on the notify list), with plain-language labels spelling out when each fires.

  - New `ticketCreated`: at creation, collaborators and the requester (when the ticket is opened on their behalf) are notified. Copy never names you to yourself: recipients read "A new ticket was created by {requester}" while the requester reads "You created a new ticket", identical across email, SMS, and push.
  - New `addedAsCollaborator`: fires when a user is explicitly added as a collaborator on a ticket (email + push by default).
  - New `messageAsObserver`: observers get their own toggle for replies on tickets they watch, separate from the direct new-reply event.
  - `ticketResolvedAsAssignee` becomes `ticketResolved`: resolution now notifies everyone directly involved, mirroring creation.
  - Nobody is notified about their own action.

## 7.5.0

### Minor Changes

- [#313](https://github.com/kohost/kohost/pull/313) [`46ee45e`](https://github.com/kohost/kohost/commit/46ee45eaf5bad2573fccadbba780ac7426f2def1) Thanks [@itrogers](https://github.com/itrogers)! - Auto-close solved tickets after a per-organization grace period and make `closed` a terminal, locked status ([#192](https://github.com/kohost/kohost/issues/192), [#193](https://github.com/kohost/kohost/issues/193), [#194](https://github.com/kohost/kohost/issues/194), [#195](https://github.com/kohost/kohost/issues/195), [#196](https://github.com/kohost/kohost/issues/196), [#197](https://github.com/kohost/kohost/issues/197)).

  `solved` is now provisional and `closed` terminal (ADR 0022): `closed → open/pending` is rejected, a message on a closed ticket is rejected with `TICKET_CLOSED` (the app disables replying and offers "Start a new request"), and reopen-on-message stays for solved/pending tickets. Solving a ticket schedules a unique-per-ticket close job at `solvedAt + Organization.features.Concierge.tickets.autoCloseAfterMinutes` (new schema field, stored in minutes, default 10080 = 7 days, min 5 minutes; the Concierge settings UI edits it with a minutes/hours/days unit selector and shows the saved value in its largest evenly-dividing unit); the job closes still-solved tickets through `UpdateTicket` with a system "Ticket automatically closed" event, emitting `TICKET_UPDATED` but not `TICKET_RESOLVED`. A migration backfills the existing solved backlog (aged tickets close in bulk, within-grace tickets get scheduled jobs, `updatedAt` fallback when `solvedAt` is absent) and stamps the default grace onto every tickets-enabled organization that lacks it, so the effective policy is readable from the org document rather than implied by the code default. The dead `autoCloseAt` field, `AutoCloseTickets` use case, and `POST /tickets/autoClose` route are removed.

## 7.4.0

### Minor Changes

- [#294](https://github.com/kohost/kohost/pull/294) [`f3c11d1`](https://github.com/kohost/kohost/commit/f3c11d1ff9393872722dd6cd2c353ead269a076a) Thanks [@itrogers](https://github.com/itrogers)! - Add CopyIssueRouting use case (POST /v3/issues/copy-routing) that mirrors an Issue's department and default routing onto many distinct Issues (all Issue types, source survives), with a CopyIssueRoutingCommand in @kohost/api-client and a "Copy routing to..." action in the Concierge issue editor and settings list.

- [#294](https://github.com/kohost/kohost/pull/294) [`f3c11d1`](https://github.com/kohost/kohost/commit/f3c11d1ff9393872722dd6cd2c353ead269a076a) Thanks [@itrogers](https://github.com/itrogers)! - Add MergeIssue use case (POST /v3/issues/merge) that repoints every Ticket from source Issues onto a target across all properties, then hard-deletes the sources, with a MergeIssueCommand in @kohost/api-client.

- [#294](https://github.com/kohost/kohost/pull/294) [`f3c11d1`](https://github.com/kohost/kohost/commit/f3c11d1ff9393872722dd6cd2c353ead269a076a) Thanks [@itrogers](https://github.com/itrogers)! - Track ticket reopens as first-class data instead of parsing audit text ([#282](https://github.com/kohost/kohost/issues/282), [#281](https://github.com/kohost/kohost/issues/281)).

  `TicketRepository.update` is now the single choke point for status transitions: every status-write path (`UpdateTicket` and the `CreateTicketMessage` auto-reopen) maintains a denormalized `reopenCount` and emits the `statusChanged` conversation entry, so no use case can forget. Reopens via posting a message — previously invisible in `conversation[]` — are now recorded.

  - Adds `reopenCount` to the ticket: incremented on each transition back to `open` from `solved`/`closed`. `reopenCount > 0` answers "was this ticket reopened?" in O(1); missing on legacy tickets reads as `0`.
  - Adds structured `{ from, to }` fields to `statusChanged` conversation entries so consumers detect reopens without regex-matching the body string.
  - Removes the unused `UpdateTicketStatus` use case and `PUT /tickets/:id/status` route (status is written through `UpdateTicket`), plus the `TicketRepository.updateStatus` wrapper.

## 7.3.0

### Minor Changes

- [#39](https://github.com/kohost/kohost/pull/39) [`6d6eb96`](https://github.com/kohost/kohost/commit/6d6eb96a0db9f787195820531dce2843daa23cf6) Thanks [@kohost-bot](https://github.com/apps/kohost-bot)! - Add customizable, organization-scoped SOS type libraries that replace the fixed `activeEmergencies` emergency enum. Property `features.SOS` now carries `selectedSOSTypeIds` (the property's configured tiles) and `activeSOSTypeIds` (the tiles active during an incident); the legacy `activeEmergencies` enum is removed from the api-client property schema. SOS types live in each organization's own database under per-org databases, with per-property tile selection and reordering, organization-wide bulk assignment, automation integration, and standard-type seeding on organization creation. Includes the `17_SOS_TYPES` startup migration that seeds the standard types per organization, rewrites each property's `features.SOS` to the ID-array shape, and migrates automation trigger filters, `StartSOS` action params, and `SendNotification` template references off the legacy emergency strings. Restores email/SMS default SOS notifications with per-tile name interpolation.

- [#39](https://github.com/kohost/kohost/pull/39) [`6d6eb96`](https://github.com/kohost/kohost/commit/6d6eb96a0db9f787195820531dce2843daa23cf6) Thanks [@kohost-bot](https://github.com/apps/kohost-bot)! - Promote `SOSType` to a first-class `@kohost/api-client` entity. The JSON schema now lives in `packages/api-client/src/schemas/sosType.ts` and is registered in the schema index, so the build generates a shared `Models.SOSType` class + validator alongside every other domain entity (`Department`, `Issue`, etc.). The API's `SOSTypeRepository` and SOS Type use cases now consume `SOSType`/`SOSTypeData` from `@kohost/api-client/models`, and the duplicate `apps/api/src/lib/domain/sos-types/{model,schema}.ts` are removed. `@kohost/types` re-exports the entity (`@kohost/types/sosType`), which the app now uses in place of its divergent local `SOSTypeData` (previously carried a phantom `organizationId` and lacked `nameKey`). No behavior or wire-format change.

- [#39](https://github.com/kohost/kohost/pull/39) [`6d6eb96`](https://github.com/kohost/kohost/commit/6d6eb96a0db9f787195820531dce2843daa23cf6) Thanks [@kohost-bot](https://github.com/apps/kohost-bot)! - Org-wide SOS Type ordering. Org admins can drag SOS Types into a custom order in the org SOS library (dnd-kit, optimistic + debounced), persisted once on the Organization at `features.SOS.types.order` through the existing admin-gated `UpdateOrganizationFeatures` endpoint (reconciled on every write: unknown/duplicate IDs dropped, eligible-but-omitted IDs appended). `DescribeSOS` now renders each Property's subset (own-selected ∪ org-wide) in that order server-side — ordered IDs first, remaining SOS Types alphabetically by name, deleted IDs skipped. No per-property ordering, no backfill migration; both read and write paths self-heal. Reordering never changes a SOS Type's ID, so automations keep firing. Adds an `SOS` branch to the Organization schema, generalizes the shared `sortByConciergeOrder` util to `sortByPersistedOrder`, and standardizes user-facing copy on "SOS Type" (was "tile").

- [#39](https://github.com/kohost/kohost/pull/39) [`6d6eb96`](https://github.com/kohost/kohost/commit/6d6eb96a0db9f787195820531dce2843daa23cf6) Thanks [@kohost-bot](https://github.com/apps/kohost-bot)! - Move SOS Type availability onto the type itself as a `scope` object that mirrors an Issue's routing: an org-wide `default` plus a sparse map of per-Property overrides (`{ default, properties }`). This replaces the old two-sided membership model (`SOSType.appliesToAllProperties` + `Property.features.SOS.selectedSOSTypeIds`), both of which are removed. The `sosType` schema is now strict: `scope` is required and unknown fields are rejected (`additionalProperties: false`), so legacy-shaped documents fail validation instead of passing silently. `resolveScope(scope, propertyId)` returns a Property's override when present, otherwise the default — so `default: true` offers a type everywhere (including Properties added later), `properties[id]: false` opts one out, and `properties[id]: true` opts one in when the default is off.

  `DescribeSOS` now resolves each Property's offered subset from scope and returns it as `offeredSOSTypeIds` (renamed from `selectedSOSTypeIds`), ordered by the organization's curated `features.SOS.types.order`. The fixed 1–9 tile cap and the per-Property "at least one tile" minimum are gone — a Property offers as many types as its scope resolves to. Editing or deleting a SOS Type is still blocked while any Property in the organization has an active SOS incident (now a coarse, type-agnostic guard). Narrowing a type's scope is gated the same way deleting it is: a scope change that removes a Property's coverage while automations at that Property still reference the type is rejected with `SOS_TYPE_HAS_REFERENCES` listing the referencing automations, so scope removal can't orphan live automations. Migration `19_SOS_TYPES` seeds the standard types org-wide (`scope.default: true`) and drops the retired `selectedSOSTypeIds` from Property SOS state.

## 7.2.0

### Minor Changes

- [#180](https://github.com/kohost/kohost/pull/180) [`13d897b`](https://github.com/kohost/kohost/commit/13d897ba750099f39d8707a58ca23817eed5bc7a) Thanks [@itrogers](https://github.com/itrogers)! - Add server-side sort presets to the Concierge ticket list. Staff can order tickets by Priority (high to low, the default, or low to high), Created (newest/oldest), or Reply (newest/oldest) from a sort dropdown; the choice lives in the URL (shareable, survives refresh) and drives MongoDB ordering across the whole organization rather than the legacy client-side sort over a capped fetch. Two denormalized, indexed keys — `priorityRank` and `lastMessageAt` (last human reply, excluding bookkeeping events) — are maintained by `TicketRepository` and backfilled across all organization databases. The client sends a closed-set preset key that the server validates and maps to a sort spec; an invalid or absent value falls back to the Priority high to low composite default.

## 7.1.1

### Patch Changes

- [#222](https://github.com/kohost/kohost/pull/222) [`a9970fb`](https://github.com/kohost/kohost/commit/a9970fb67f4fa84e3c8eeed14e58e124280b47eb) Thanks [@itrogers](https://github.com/itrogers)! - Speed up API client builds by emitting declarations with TypeScript, and migrate JavaScript emit from the deprecated tsup to its successor tsdown.

## 7.1.0

### Minor Changes

- [#213](https://github.com/kohost/kohost/pull/213) [`c9158f1`](https://github.com/kohost/kohost/commit/c9158f1841d487132a4a940b50bc55d829e399e8) Thanks [@itrogers](https://github.com/itrogers)! - Add denormalized `priorityRank` and `lastMessageAt` fields to the ticket schema (additive, optional, never set by clients). These are not yet read or written by the API or app — shipping the schema ahead of the Concierge sort-presets feature lets existing tickets be safely backfilled while the current code tolerates the new fields.

## 7.0.0

### Major Changes

- [#67](https://github.com/kohost/kohost/pull/67) [`8af8d3b`](https://github.com/kohost/kohost/commit/8af8d3b94be7ece0dfb56737da00005fc8d21aad) Thanks [@kohost-bot](https://github.com/apps/kohost-bot)! - Restructure `Issue` and `Vendor` for the org-DBs cutover; add optional `propertyId` to every Tier A entity schema.

  - `Issue`: `departmentId` stays flat at the top level (org-level, one value per issue). System-Issue fields are grouped under a new `system` block (`category`, `notification`, and `excludedEntities` — the device IDs muted for this issue, replacing the old flat `excludedResources`). All ticket-routing moves under a new `routing: { default, properties: { [propertyId]: {...} } }` block: `routing.default` is the org-level default and `routing.properties` holds sparse per-property overrides that fall back to it. A `null` at `routing.default` or at a per-property entry means routing is **suppressed** (replacing the old boolean `autoCreateTicket`). Each routing override carries `assignedTo` (a discriminated `{ id, discriminator: "user" | "vendor" }` matching the shape `ticket.assignedTo` already uses, replacing the legacy `autoAssign.{ userId, vendorId }` pair), `priority`, `tags`, and `notify`.
  - `Vendor`: new `properties: string[]` field — list of `propertyId`s where the vendor is enabled. Contact fields (name, phone, email, address, photo) stay flat at the top level; no per-property contact overrides.
  - Tier A entities (`Space`, every device discriminator — `alarm`, `camera`, `dimmer`, `lock`, `motionSensor`, `switch`, `thermostat`, `windowCovering`, `mediaSource` — plus `Automation`, `Ticket`, `Reservation`, `MediaFile`, `EnergyReport`, `Announcement`, `Log`, `Notification`, `EmailMessage`, `SmsMessage`, `ShortLink`, `Order`, `Payment`, `Product`, `TimeSheet`, `Category`, `Gateway`, `Courtesy`) accept optional `propertyId` for org-DB residency.

  Breaking — consumers of `Issue`/`Vendor` must update their payload shapes; consumers of any Tier A entity must accept the new optional `propertyId` field on read.

- [#67](https://github.com/kohost/kohost/pull/67) [`8af8d3b`](https://github.com/kohost/kohost/commit/8af8d3b94be7ece0dfb56737da00005fc8d21aad) Thanks [@kohost-bot](https://github.com/apps/kohost-bot)! - Rename the property `appFeatures` field to `features` and the `RoomControl` app-feature to `SmartBuilding` on the `Property` schema. The `@kohost/types` `SOS` type follows the rename (`PropertyData["features"]`).

  Breaking — consumers reading `property.appFeatures` or the `RoomControl` feature key must switch to `property.features` / `SmartBuilding`.

### Minor Changes

- [#67](https://github.com/kohost/kohost/pull/67) [`8af8d3b`](https://github.com/kohost/kohost/commit/8af8d3b94be7ece0dfb56737da00005fc8d21aad) Thanks [@kohost-bot](https://github.com/apps/kohost-bot)! - Add user-tied API keys: replace the per-Property shared secret with an `apiKey` Credential scoped to a `(User, Organization)` pair. Adds `CreateApiKey`, `RotateApiKey`, and `RevokeApiKey` use cases gated to SuperAdmin. Rotation is a hard cutover — minting a new secret invalidates the old one immediately; revocation deletes the Credential.

  `@kohost/api-client` gains the `GetApiKey`, `CreateApiKey`, `RotateApiKey`, and `RevokeApiKey` use cases. `@kohost/app` adds an API Keys card to the user-detail view (profile and edit-User), shown to SuperAdmins, with a one-time secret reveal modal on create and rotate.

- [#67](https://github.com/kohost/kohost/pull/67) [`8af8d3b`](https://github.com/kohost/kohost/commit/8af8d3b94be7ece0dfb56737da00005fc8d21aad) Thanks [@kohost-bot](https://github.com/apps/kohost-bot)! - Add `apiKey` Credential discriminator and `keyHash` field for user-tied API keys.

- [#67](https://github.com/kohost/kohost/pull/67) [`8af8d3b`](https://github.com/kohost/kohost/commit/8af8d3b94be7ece0dfb56737da00005fc8d21aad) Thanks [@kohost-bot](https://github.com/apps/kohost-bot)! - Add an optional `notes` field to Vendors (free text, max 1000 chars). Editable via a textarea on the vendor form and shown in the users/vendors detail panel.

## 6.5.0

### Minor Changes

- [`1ed00b4`](https://github.com/kohost/kohost/commit/1ed00b4a47147235ec3dd1416c1b3ba08bc0bd91) Thanks [@itrogers](https://github.com/itrogers)! - Add the `linortek` device driver to the driver definitions enum, and mark server-reported switch schema fields (`type`, `discriminator`, `driver`, `offline`, `systemId`, `watts`, `manufacturer`, `modelNumber`, `serialNumber`, `firmwareVersion`) as `readOnly`.

## 6.4.1

### Patch Changes

- [`7992cc8`](https://github.com/kohost/kohost/commit/7992cc8b4a04a5b6ded18c6555e07e58a2f3dfc7) Thanks [@itrogers](https://github.com/itrogers)! - Restrict every Server management use case (Create/Describe/List/Update/Delete) to SuperAdmins and scope servers to the request's property: CreateServer stamps `propertyId` from the request context and ListServers filters by it so a per-org database only surfaces the active property's servers. The server schema's date fields now reference the shared `date` definition instead of inlining `string`/`date-time`.

## 6.4.0

### Minor Changes

- [`0c9627c`](https://github.com/kohost/kohost/commit/0c9627c552e1176cffff9b9a5772eff7af187f5a) Thanks [@itrogers](https://github.com/itrogers)! - Add ONVIF driver and integration

## 6.3.2

### Patch Changes

- [`6e1b069`](https://github.com/kohost/kohost/commit/6e1b069156970089fd7a96e8eec66bf6374d0032) Thanks [@itrogers](https://github.com/itrogers)! - Move json-schema-to-ts to a production dependency so the published package's type imports resolve for consumers.

## 6.3.1

### Patch Changes

- [`cfde09b`](https://github.com/kohost/kohost/commit/cfde09b9d18939c702c1ca43985fea9f7c7d755a) Thanks [@itrogers](https://github.com/itrogers)! - Mark server-reported thermostat schema fields (`id`, `type`, `driver`, `offline`, `currentTemperature`, `currentHumidity`, `hvacState`) as `readOnly`.

## 6.3.0

### Minor Changes

- [`8d44fbf`](https://github.com/kohost/kohost/commit/8d44fbf7babbe314cecc76d4ab2cc24b9dc0707e) Thanks [@itrogers](https://github.com/itrogers)! - Add `Button` and `Motion` alert types (and `Cost`) to the alert definitions enum, and reference `alerts` from the camera schema.

## 6.2.1

### Patch Changes

- [`19b66de`](https://github.com/kohost/kohost/commit/19b66dee3779dec255f4b1c557020e389e63a5f1) Thanks [@itrogers](https://github.com/itrogers)! - Add `honeywell-resideo` to the driver definitions schema.

## 6.2.0

### Minor Changes

- [`2dd8ae1`](https://github.com/kohost/kohost/commit/2dd8ae1074af1c9c579039436a61cc49299fdd3a) Thanks [@itrogers](https://github.com/itrogers)! - Add `mock` to the driver enum and register the Kohost Mock system.

## 6.1.0

### Minor Changes

- [`c9599ae`](https://github.com/kohost/kohost/commit/c9599aef7977ff92ff0f13cb39a35c9dc8af58b4) Thanks [@itrogers](https://github.com/itrogers)! - Migrate `@kohost/api-client` into the kohost-mono workspace. Publishing now flows through changesets in the monorepo via npm trusted publishing; `kohost/api-client` becomes a read-only mirror kept in sync by CI. Bumps the package's TypeScript devDependency to `^6.0.3` to align with the rest of the monorepo.

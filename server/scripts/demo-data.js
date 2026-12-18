/**
 * Pure demo dataset for the fictional company "TechNova Solutions".
 *
 * Nothing here touches the database. build(now) returns plain objects that use
 * symbolic keys (user keys, issue codes) so the seed script can map them to real
 * ObjectIds and the unit tests can validate every reference without MongoDB.
 * All identities are fictional and use the reserved ".example" domain.
 */
const DAY = 864e5;
const HOUR = 36e5;
const DEMO_DOMAIN = "technova.example";
const WORKSPACE_NAME = "TechNova Solutions";
const WORKSPACE_AGE_DAYS = 80; // the workspace is created this many days before the anchor time


const USERS = [
    { key: "amara", name: "Amara Okafor", role: "owner", title: "Chief Technology Officer" },
    { key: "liam", name: "Liam Carter", role: "admin", title: "Product Manager" },
    { key: "priya", name: "Priya Raman", role: "admin", title: "Engineering Manager" },
    { key: "kenji", name: "Kenji Watanabe", role: "member", title: "Senior Software Engineer" },
    { key: "nadia", name: "Nadia Hussain", role: "member", title: "QA Engineer" }
].map((u) => ({ ...u, email: `${u.name.toLowerCase().replace(" ", ".")}@${DEMO_DOMAIN}` }));

// start/due are day offsets from today (negative = past).
const PROJECTS = [
    { key: "ECOM", name: "E-commerce Platform", status: "Active", priority: "High", start: -75, due: 45,
        description: "Customer-facing web store: catalog, search, cart and checkout, including new wallet payment options." },
    { key: "CRM", name: "CRM Dashboard", status: "Active", priority: "Medium", start: -60, due: 60,
        description: "Sales pipeline, lead scoring and reporting dashboards for the account management team." },
    { key: "MBANK", name: "Mobile Banking App", status: "Active", priority: "Critical", start: -50, due: 25,
        description: "iOS and Android banking app for retail customers. Release 2.4 is in final testing." },
    { key: "HRP", name: "Internal HR Portal", status: "Active", priority: "Low", start: -40, due: 75,
        description: "Self-service portal for leave requests, onboarding and the employee directory." }
];

// [title, type, priority, status, assignee, reporter, due (days) | null, created (days ago), description]
const ISSUES = {
    ECOM: [
        ["Checkout fails when promo code contains lowercase letters", "Bug", "Critical", "Done", "kenji", "nadia", -12, 34, "Customers entering a valid code in lowercase get a 400 at the final checkout step. Codes should be case-insensitive."],
        ["Add Apple Pay and Google Pay at checkout", "Feature", "High", "In Progress", "kenji", "liam", 9, 21, "Offer wallet payments on the payment step. Scope is limited to Apple Pay and Google Pay for the first release."],
        ["Product search returns stale results after catalog update", "Bug", "High", "In Review", "kenji", "nadia", 2, 14, "Archived or renamed products still appear in search until the index is rebuilt overnight."],
        ["Optimise product image loading on category pages", "Improvement", "Medium", "In Progress", "priya", "amara", 6, 18, "Largest Contentful Paint on category pages is above 4s on mid-range phones. Use responsive images and lazy loading."],
        ["Set up automated regression suite for the cart flow", "Task", "Medium", "Todo", "nadia", "priya", 14, 10, "Cover add, remove, quantity change, promo codes and guest checkout in the end-to-end suite."],
        ["Wishlist: allow sharing a list via public link", "Feature", "Low", "Backlog", null, "liam", null, 25, "Customers want to share wishlists for birthdays and registries. Needs a privacy review before work starts."],
        ["Order confirmation emails show wrong currency for EU customers", "Bug", "High", "Todo", "kenji", "nadia", -3, 9, "Orders placed from Germany display GBP in the confirmation email even though the customer was charged in EUR."],
        ["Migrate product catalog to the new search index", "Task", "High", "Done", "priya", "amara", -20, 45, "Move the catalog to the new search cluster and retire the legacy index."],
        ["Guest checkout: reduce the form to a single page", "Improvement", "Medium", "Backlog", "liam", "liam", 30, 7, "Analytics show a 22% drop-off between the address and payment steps. Prototype a single-page flow."],
        ["Stock count goes negative on concurrent orders", "Bug", "Critical", "In Progress", "priya", "nadia", -1, 5, "A load test with 50 simultaneous checkouts of the same item left the stock at -3. Needs an atomic decrement."]
    ],
    CRM: [
        ["Pipeline board: drag-and-drop loses deal order after refresh", "Bug", "High", "In Review", "kenji", "nadia", 1, 12, "Deal positions within a stage are not persisted, so the order resets when the page is reloaded."],
        ["Lead scoring rules editor", "Feature", "High", "In Progress", "priya", "liam", 11, 28, "Let sales ops define weighted scoring rules and preview the score for a sample lead."],
        ["Dashboard widgets load slowly for accounts with 50k+ contacts", "Improvement", "High", "Todo", "kenji", "priya", 7, 8, "Aggregate queries run on every page load. Add caching and pre-computed summaries."],
        ["Import contacts from CSV", "Feature", "Medium", "Done", "kenji", "liam", -15, 40, "Allow users to upload a CSV, map columns and review errors before importing."],
        ["CSV import rejects files with a UTF-8 BOM", "Bug", "Medium", "Done", "kenji", "nadia", -8, 20, "Excel on Windows exports a byte-order mark that makes the first column header unrecognised."],
        ["Write API documentation for the reports endpoints", "Task", "Low", "Done", "liam", "priya", -5, 15, "Document request and response formats, filters and rate limits for the reporting API."],
        ["Email sync duplicates messages after reconnect", "Bug", "Critical", "Todo", "priya", "nadia", -2, 6, "After an IMAP connection drop, the same messages are imported again and appear twice on contact timelines."],
        ["Role-based visibility for sales team dashboards", "Feature", "Medium", "Backlog", "amara", "liam", 40, 4, "Managers should see their team's numbers only; executives see everything."],
        ["Upgrade charting library and fix tooltip clipping", "Task", "Low", "In Progress", "kenji", "priya", 15, 3, "Move to the latest major version and fix tooltips being cut off at the edge of cards."]
    ],
    MBANK: [
        ["Biometric login fails on Android 14 devices", "Bug", "Critical", "In Progress", "kenji", "nadia", 1, 7, "Fingerprint prompt appears twice and the second result cancels the login on Android 14."],
        ["Implement transaction history with infinite scroll", "Feature", "High", "Done", "kenji", "liam", -10, 38, "Show the full transaction history with lazy loading, search and date filters."],
        ["Security review of token storage on device", "Task", "Critical", "In Review", "amara", "amara", 3, 11, "Move tokens to hardware-backed secure storage and review how they are refreshed and revoked."],
        ["Add spending insights by category", "Feature", "Medium", "Todo", "priya", "liam", 20, 16, "Monthly breakdown of spending by merchant category with comparison to the previous month."],
        ["Balance flickers to zero while refreshing", "Bug", "High", "Done", "kenji", "nadia", -6, 19, "The account balance briefly shows 0.00 during pull-to-refresh, which alarmed several testers."],
        ["Penetration test remediation: certificate pinning", "Task", "Critical", "Todo", "kenji", "amara", -4, 13, "The external pen-test flagged missing certificate pinning on the transfers API. Required for compliance sign-off."],
        ["Improve error messages for failed transfers", "Improvement", "Medium", "Done", "priya", "liam", -2, 9, "Replace generic failure messages with clear reasons and next steps."],
        ["Support dark mode across all screens", "Improvement", "Low", "Backlog", null, "liam", null, 30, "Follow the system appearance setting. Needs design tokens for every screen first."],
        ["Regression test pass for release 2.4", "Task", "High", "In Progress", "nadia", "priya", 2, 4, "Run the full manual and automated regression plan on iOS and Android before release."],
        ["Scheduled transfers: handle month-end dates", "Bug", "Medium", "Backlog", "kenji", "nadia", 25, 2, "A transfer scheduled for the 31st is skipped in months with fewer days."]
    ],
    HRP: [
        ["Leave request approval workflow", "Feature", "High", "In Progress", "priya", "liam", 10, 22, "Employees request leave, managers approve or decline, and balances update automatically."],
        ["Employee directory search ignores accents", "Bug", "Low", "Todo", "kenji", "nadia", 16, 9, "Searching for 'Jose' does not find 'José'. Normalise diacritics when indexing names."],
        ["Single sign-on with the company identity provider", "Feature", "High", "Backlog", "amara", "priya", 45, 14, "Replace separate portal passwords with SSO. Depends on the identity team's rollout date."],
        ["Onboarding checklist template for new hires", "Task", "Medium", "Done", "liam", "liam", -9, 33, "Create the standard first-week checklist with owners for IT, HR and the hiring manager."],
        ["Payslip PDF layout breaks on long job titles", "Bug", "Medium", "In Review", "kenji", "nadia", 3, 8, "Titles longer than 45 characters overflow into the salary column."],
        ["Audit logging for profile changes", "Improvement", "Medium", "Todo", "priya", "amara", 12, 6, "Record who changed which profile field and when, visible to HR admins only."],
        ["Migrate employee records from the legacy spreadsheet", "Task", "High", "Done", "priya", "liam", -18, 42, "One-off import of 240 employee records with validation and a reconciliation report."],
        ["Accessibility audit of the portal (WCAG 2.2 AA)", "Task", "Medium", "Todo", "nadia", "liam", -2, 11, "Run automated scans and manual screen reader checks, then file findings as issues."],
        ["Manager dashboard: team availability calendar", "Feature", "Low", "Backlog", null, "liam", null, 5, "Show who is out of office this week and next for each manager's team."]
    ]
};

// [issue code, author, text]  (sent in order, spread across the life of the issue)
const COMMENTS = [
    ["ECOM-1", "nadia", "Reproduced on staging: SAVE10 works but save10 returns a 400 at the final step."],
    ["ECOM-1", "kenji", "Found it. The promo lookup is case-sensitive while the cart validation upper-cases the code. I'll normalise on input and in the lookup."],
    ["ECOM-1", "nadia", "Verified on staging, both spellings apply the discount now. Good to close from QA's side."],
    ["ECOM-1", "liam", "Thanks both. Marketing can restart the weekend campaign."],
    ["ECOM-2", "liam", "Finance confirmed we can launch with wallet support through our existing payment provider. Please keep scope to Apple Pay and Google Pay."],
    ["ECOM-2", "kenji", "Google Pay works in the sandbox. Apple Pay still needs the domain verification file deployed. Can someone from infra help?"],
    ["ECOM-2", "priya", "I'll raise it with DevOps today and update this thread."],
    ["ECOM-3", "nadia", "Searching for 'running shoes' still shows products we archived on Monday."],
    ["ECOM-3", "kenji", "The index isn't invalidated on archive events. PR is up and needs a review."],
    ["ECOM-3", "priya", "Reviewed. One small comment on the retry logic, otherwise good to merge."],
    ["ECOM-7", "nadia", "Seen on three orders from Germany. Customers were charged in EUR but the email shows GBP."],
    ["ECOM-7", "kenji", "The email takes its currency from the locale header instead of the order. I'll fix it after the wallet payments work."],
    ["ECOM-7", "amara", "This is customer-facing and now overdue. Can we move it ahead of the wallet work?"],
    ["ECOM-7", "kenji", "Agreed, picking it up first thing tomorrow."],
    ["ECOM-10", "nadia", "Load test with 50 concurrent checkouts took the stock to -3."],
    ["ECOM-10", "priya", "I'm adding an atomic decrement with a guard on the stock value, plus a concurrency test."],
    ["ECOM-10", "amara", "Please also check the reservation timeout path, it could have the same problem."],
    ["CRM-1", "nadia", "The order is only lost after a full page refresh, not when navigating inside the app."],
    ["CRM-1", "kenji", "Positions were only stored client-side. Persisting the sort index on drop is done, in review now."],
    ["CRM-2", "liam", "Sales wants weights per field and a preview of the score for a sample lead."],
    ["CRM-2", "priya", "Draft UI is ready for review. The weight editor works, the preview is next."],
    ["CRM-5", "nadia", "Excel exports from Windows often include a BOM, so this will hit many customers."],
    ["CRM-5", "kenji", "Fixed by stripping the BOM before parsing. Added a fixture file to the tests."],
    ["CRM-7", "nadia", "A customer reported duplicates after their IMAP connection dropped overnight."],
    ["CRM-7", "priya", "We re-fetch from the last UID but don't dedupe by Message-ID. I'll fix it once the scoring editor lands."],
    ["CRM-7", "liam", "Support escalated this: two enterprise accounts are affected."],
    ["MBANK-1", "nadia", "Reproduced on a Pixel 8 and a Galaxy S23, both on Android 14."],
    ["MBANK-1", "kenji", "The biometric callback fires twice on 14. Adding a guard and testing on the device farm."],
    ["MBANK-1", "amara", "Top priority this sprint, it blocks the 2.4 release."],
    ["MBANK-3", "amara", "Tokens now live in hardware-backed secure storage. Review welcome."],
    ["MBANK-3", "priya", "Looks solid. Can we also rotate the refresh token on every use?"],
    ["MBANK-3", "amara", "Yes, that is already in the backend. I'll document it in the review notes."],
    ["MBANK-6", "amara", "The pen-test report flagged missing pinning on the transfers API."],
    ["MBANK-6", "kenji", "I need the new certificate fingerprints from the platform team before I can ship this."],
    ["MBANK-6", "priya", "Fingerprints requested, they promised them this week."],
    ["MBANK-6", "amara", "This is overdue and tied to compliance sign-off. Let's unblock it this week."],
    ["MBANK-9", "priya", "Please include the scheduled-transfer cases in the regression plan."],
    ["MBANK-9", "nadia", "Added. 142 of 180 cases passed so far, and the 2 failures are known issues."],
    ["HRP-1", "liam", "HR wants two levels of approval for leave longer than 10 days."],
    ["HRP-1", "priya", "Understood. I'll model approvals as a configurable chain."],
    ["HRP-5", "nadia", "Titles over 45 characters overflow into the salary column."],
    ["HRP-5", "kenji", "Switching to a wrapping layout. PR coming shortly."],
    ["HRP-8", "liam", "Legal needs the audit report before the next compliance review."],
    ["HRP-8", "nadia", "Automated scans are done, manual screen reader checks are next. This slipped behind the release regression pass."]
];

// Status path an issue takes before reaching its current status, with the fraction of its life each step happens at.
const PATH = {
    Backlog: [],
    Todo: [["Todo", 0.3]],
    "In Progress": [["In Progress", 0.4]],
    "In Review": [["In Progress", 0.3], ["In Review", 0.7]],
    Done: [["In Progress", 0.25], ["Done", 0.75]]
};

/** `now` is the anchor time all dates are relative to. The seeder pins it to the workspace's creation date so re-runs produce identical records. */
function build(now = Date.now()) {
    const today = new Date(now);
    const dayAt = (offset) => new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + offset));
    const ago = (days, jitterMinutes = 0) => new Date(now - days * DAY - jitterMinutes * 60000);
    const unreadAfter = now - 3 * DAY;
    const memberKeys = new Set(USERS.map((u) => u.key));

    const workspaceCreatedAt = ago(WORKSPACE_AGE_DAYS);
    const projects = PROJECTS.map((p, i) => ({
        key: p.key, name: p.name, description: p.description, status: p.status, priority: p.priority,
        startDate: dayAt(p.start), dueDate: dayAt(p.due), createdAt: new Date(workspaceCreatedAt.getTime() + (i + 1) * DAY)
    }));

    const issues = [];
    let n = 0;
    for (const p of PROJECTS) {
        ISSUES[p.key].forEach(([title, type, priority, status, assignee, reporter, due, createdAgo, description], idx) => {
            n += 1;
            issues.push({
                code: `${p.key}-${idx + 1}`, project: p.key, title, description, type, priority, status, assignee, reporter,
                dueDate: due === null ? null : dayAt(due), createdAt: ago(createdAgo, (n * 7919) % 720)
            });
        });
    }
    const byCode = new Map(issues.map((i) => [i.code, i]));
    const at = (issue, fraction) => new Date(issue.createdAt.getTime() + (now - issue.createdAt.getTime()) * fraction);

    const comments = [];
    const perIssue = {};
    for (const [code] of COMMENTS) perIssue[code] = (perIssue[code] || 0) + 1;
    const seen = {};
    for (const [code, author, text] of COMMENTS) {
        const issue = byCode.get(code);
        seen[code] = (seen[code] || 0) + 1;
        comments.push({ code, author, text, createdAt: at(issue, 0.15 + (0.8 * seen[code]) / (perIssue[code] + 1)) });
    }

    // One timeline of events drives both the activity feed and the notifications,
    // mirroring what the application's own routes record and who they notify.
    const events = [];
    const owner = USERS.find((u) => u.role === "owner").key;
    projects.forEach((p) => events.push({ actor: owner, issue: null, message: `created project ${p.name}`, createdAt: p.createdAt, notify: [] }));
    USERS.filter((u) => u.role !== "owner").forEach((u, i) =>
        events.push({ actor: owner, issue: null, message: `added ${u.name} as ${u.role}`, createdAt: new Date(workspaceCreatedAt.getTime() + (i + 1) * HOUR), notify: [u.key] }));
    for (const i of issues) {
        events.push({ actor: i.reporter, issue: i.code, message: `created ${i.code}`, createdAt: i.createdAt, notify: [i.assignee] });
        const actor = i.assignee || i.reporter;
        for (const [status, fraction] of PATH[i.status]) {
            events.push({ actor, issue: i.code, message: `changed status to ${status} on ${i.code}`, createdAt: at(i, fraction), notify: [i.assignee, i.reporter] });
        }
    }
    for (const c of comments) {
        const i = byCode.get(c.code);
        events.push({ actor: c.author, issue: c.code, message: `commented on ${c.code}`, createdAt: c.createdAt, notify: [i.assignee, i.reporter] });
    }
    events.sort((a, b) => a.createdAt - b.createdAt);

    const notifications = [];
    for (const e of events) {
        for (const user of [...new Set(e.notify.filter(Boolean))]) {
            if (user === e.actor || !memberKeys.has(user)) continue;
            notifications.push({ user, issue: e.issue, message: e.message, createdAt: e.createdAt, read: e.createdAt.getTime() < unreadAfter });
        }
    }

    return {
        domain: DEMO_DOMAIN,
        users: USERS,
        workspace: { name: WORKSPACE_NAME, createdAt: workspaceCreatedAt },
        projects, issues, comments, events, notifications
    };
}

module.exports = { build, DEMO_DOMAIN, WORKSPACE_NAME, WORKSPACE_AGE_DAYS };

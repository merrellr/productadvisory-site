# The Product Advisory Agreement: one combined Terms of Use and Privacy Policy for productadvisory.co and every
# current or future subdomain. Built into /agreement by build.py; /terms-of-use, /privacy-policy, /terms and
# /privacy now point there.
#
# WHEN YOU CHANGE A MATERIAL SECTION (anything in AGREEMENT below):
#   1. set AGREEMENT_VERSION to the next number and AGREEMENT_EFFECTIVE_DATE to the day it takes effect,
#   2. say what changed in AGREEMENT_CHANGES (people see it when they are asked to accept again),
#   3. run python3 scripts/check_agreement_version.py --update to record the new text fingerprint,
#   4. copy the new version, date and changes into each app's gate (see AGREEMENT_APPS below).
# CI (scripts/check_agreement_version.py) fails if the text changes but the fingerprint, and so the version, does not.
# The vendor list lives in subprocessors.py and changing it never needs a new version.
# Visible text uses no hyphens or dashes.

AGREEMENT_VERSION = "Version 5"
AGREEMENT_EFFECTIVE_DATE = "December 31, 2026"
AGREEMENT_EFFECTIVE_ISO = "2026-12-31"   # the same date, for structured data
AGREEMENT_TEXT_HASH = "eb5015642b39d6cc"

# What changed in this version, in plain words. Shown at the top of the Agreement and in every app's sign in gate.
AGREEMENT_CHANGES = [
    "When a paid workspace ends, its admins still have 30 days to export its data. We no longer promise to delete it automatically after that. An admin can ask us to delete it at any time.",
    "Our Terms of Use and Privacy Policy are now one Agreement that covers every Product Advisory website and app.",
    "New sections on intellectual property, limits of liability, and refunds, billing and cancellation.",
    "Enterprise customers can sign an Order Form with custom pricing and invoicing.",
    "A public Subprocessors page lists the vendors that process data for us.",
    "We ask you to accept each new version of the Agreement when you next sign in.",
]

# Where the gate lives in each app, for step 4 above.
AGREEMENT_APPS = [
    "PAAssessment: agreement-core.js (Learning) and off-the-clock: index.html AGREEMENT (Games), both saved on progress/{uid}",
    "guided-lms: apps/web-portal/src/platform/agreement.ts (Guide), saved on progress/{uid}",
    "reporting-tool: backend/terms.py (Datum), saved on datum_prefs",
]

AGREEMENT = """
<div class="summary">
<h2 id="summary">The short version</h2>
<ul>
<li>This one Agreement covers every Product Advisory website and app. Using any of them, or creating an account, means you agree to it.</li>
<li>We collect only what you choose to give us or what the services need to run, and we never sell personal information.</li>
<li>Filling in a Toolkit PDF happens on your own device. We never see what you type into it.</li>
<li>AI features send only the text and data each request needs to an AI provider, and nothing you send is used to train our own models.</li>
<li>A company keeps ownership of the business data it brings to Datum, and has 30 days after cancelling to export it.</li>
<li>The vendors that process data for us are listed on our <a href="/subprocessors">Subprocessors</a> page.</li>
<li>You can ask us to see, correct, or delete your information at any time: email <a href="mailto:info@productadvisory.co">info@productadvisory.co</a></li>
</ul>
</div>

<h2 id="scope">Scope</h2>
<p>This Agreement is between you and Product Advisory, LLC ("Product Advisory," "we," "us," or "our"). It combines our Terms of Use and our Privacy Policy, and it applies to every website, app, and service we run on productadvisory.co or on any of its current or future subdomains, including our toolkits, assessment, learning content, and the apps we offer, such as Datum, Games, Build, and Guide (together, the "Services"). A new subdomain or app is covered from the day it launches, without a change to this Agreement.</p>
<p>If you do not agree, please do not use the Services. You must be at least 18 to use them, except that a child may use a family mode when a parent or guardian sets it up and supervises it, and the parent or guardian accepts this Agreement for the child. If you use the Services for a company, you accept this Agreement for that company and confirm you may do so. A signed Order Form or other written agreement with us adds to this Agreement as described in <a href="#enterprise">Enterprise Order Form and Custom Invoicing</a>.</p>

<h2 id="accounts">Accounts and Login Re Acceptance</h2>
<p>If you create an account, give us accurate information and keep your sign in details private. You are responsible for activity under your account. Tell us promptly if you think someone else has used it. One account can work across several of our apps.</p>
<p><b>Re acceptance at sign in.</b> Each version of this Agreement has a version number and an effective date, shown at the top of this page. We record the version you accepted and when. When we make a material change, we publish a new version, and the next time you sign in to any of our apps we show you what changed and ask you to accept it before you continue. Until you do, signed in features are paused, and you can still read this Agreement, sign out, or ask us to delete your account. Changes that are not material, such as updates to the Subprocessors page or corrections that do not change your rights, take effect when we post them.</p>
<p><b>Company accounts.</b> If you join through your company, its admins can see what you share with them: your name, email, latest assessment, lesson progress, and when you were last active. If your company assigns you a role, its admins can also see your skills shape against that role, meaning your estimated level in each competency and how much evidence is behind it, and you are told on My Learning and My Profile when a role is assigned. Your practice answers, private reflections, and notes are never shared. Skills shapes and levels are estimates for development, not a performance rating.</p>
<p><b>Datum workspaces and roles.</b> Each Datum workspace belongs to one organization, and its members have one of these roles: Viewer (reads dashboards and asks questions), Builder (makes dashboards, metrics, reports, and agents), or Admin (manages people, connections, budgets, and settings). Admins can see each member's role, orientation progress and earned badges, the report change requests members send, and the Work log approval audit log, which records who approved each item, their role, and when. Product Advisory staff may hold a Super Admin role, limited to operational health (Client health) and to support the organization authorizes. We never share data between organizations.</p>

<h2 id="data">Data Categories and AI Features</h2>
<p>What we hold depends on which Services you use.</p>
<ul>
<li><b>Account data:</b> your email address, name if you give it, sign in details, and settings.</li>
<li><b>Contact and booking data:</b> your name, email, message, and the details you give when you book a call, such as your company and what you want to discuss.</li>
<li><b>Assessment and learning data:</b> your name, email, company, job title, company size, and industry if you give them, your answers and results, course progress, badges, and notes.</li>
<li><b>Usage and device data:</b> pages viewed, approximate location, device and browser, and basic server logs kept by our hosting providers.</li>
<li><b>Content you create:</b> what you make in our apps, such as scores and challenges in Games, designs in Build, guides and courses in Guide, and items, notes, and updates in a company's Team Knowledge Workspace.</li>
<li><b>Customer Data in Datum:</b> the business datasets an organization connects or uploads, including spreadsheets, the dashboards, metrics, reports, and notebooks built from them, member roles, preferences (datum_prefs), profile pictures and GIFs (datum_avatars), report change requests, table links and label merges, and the Work log approval audit log.</li>
<li><b>Votes, suggestions, and Ask questions:</b> an anonymous browser based ID, your votes, the text of any suggestion or question, and an email address only if you choose to give one.</li>
<li><b>Email sign ups:</b> your email address, the date, and the page you signed up from, used only to send what you asked for. Every email has a link to unsubscribe, which takes effect right away.</li>
</ul>
<p>In a family mode, a parent or guardian creates the account with their own email address, and children join with an invite code and a nickname. We do not ask children for their name or email address.</p>
<p><b>How we use it.</b> We use your information to run the Services and your account, reply to messages and run the calls you book, deliver the assessment and save your progress, decide what to build next, improve the Services, send you what you asked for, keep the Services secure, and meet legal obligations. We process it to perform our services, for our legitimate interests in running and improving the business, and with your consent where you give it.</p>
<p><b>AI features.</b> Where a Service offers an AI feature, such as grading a written assessment answer, answering an Ask question, writing a note from a booking, or answering a question in Datum, the text and data needed for that request are sent to an AI inference provider to write the result. In Datum, a request can include the rows a query returns from the organization's data, limited to what that person's role may see. A Datum admin can turn AI features off for the workspace or choose which provider it uses. We do not use your content, or any company's business data, to train our own models. AI outputs can be wrong, incomplete, or out of date, so check them before you rely on them. Please keep confidential information and personal information about other people out of public forms, written assessment answers, and Ask.</p>
<p><b>Published results.</b> We may publish aggregate assessment results, such as average scores by industry or company size. These never include your name, email, or company, and we show a group only when enough people are in it that no one can be picked out.</p>

<h2 id="cookies">Cookies and analytics</h2>
<p>We use Google Analytics and PostHog to count visits, see which pages and tools people use, and find where they get stuck. They set cookies and collect data such as your approximate location and device. PostHog can also record how a page is used (clicks, scrolling, and page changes) so we can find what is confusing or broken. Anything you type, and names and email addresses shown on the page, are hidden from these recordings. When you are signed in, PostHog links your visits by your account number, never by your name or email. We use them for measurement only, not for advertising. Our apps use browser storage to keep you signed in and remember your place. One small preference cookie on productadvisory.co remembers your Make it yours choices, such as dark mode or text size. It holds no personal information and is not used for analytics.</p>
<p><b>Your choice.</b> If you visit from the European Economic Area, the United Kingdom, or Switzerland, Google Analytics does not set cookies unless you click Accept on the cookie banner, and until then PostHog does not load. Elsewhere, both are on by default. Creating an account on a Service counts as accepting, because you accept this Agreement when you create it. Wherever you are, you can accept or decline at any time with Cookie settings at the bottom of the page. If your browser sends a Do Not Track or Global Privacy Control signal, Google Analytics does not set cookies, PostHog does not load, and we do not ask. You can also opt out with the <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener">Google Analytics opt out browser add on</a> or by blocking cookies in your browser settings.</p>

<h2 id="sharing">Who we share it with and Subprocessors</h2>
<p>We share information only with the vendors that run the Services, and only as needed for them to do that job. We do not sell personal information or share it for cross context advertising. The current list of these vendors (our subprocessors), with what each one does, the data it handles, and where it is hosted, is on our <a href="/subprocessors">Subprocessors</a> page. We update that page when the list changes, and an update to it does not require a new version of this Agreement.</p>
<ul>
<li><b>Your company, if you joined Product Advisory Learning through it:</b> as described in Company accounts above. If you take DISC Work Styles, your name, style, and its four scores (never your answers) are shared only as your company chooses, and you are told which before you take it.</li>
<li><b>Your company, if you use its Datum workspace:</b> as described in Datum workspaces and roles above. Other members see the dashboards and data their role allows.</li>
<li><b>Slack, if you or your company connect it:</b> we send you messages about your learning, and your company may choose a channel for course celebrations and weekly summaries. You choose what you get, or turn it off, in My Profile.</li>
</ul>
<p>We may also disclose information if the law requires it, to protect our rights or safety, or as part of a sale or merger of the business, in which case we will tell you if your information is affected.</p>

<h2 id="customer-data">Customer Data in Datum</h2>
<p>"Customer Data" means the Datum data described in Data Categories above. The organization keeps full ownership of its Customer Data. It gives Product Advisory a limited, non exclusive license to host, process, and display Customer Data solely to provide Datum to that organization, including sending the parts needed for an AI feature to an AI inference provider. We do not use Customer Data for any other purpose, and the license for submissions in Intellectual Property does not apply to it. Each company's workspace is kept separate from every other company's.</p>

<h2 id="use">Toolkits, submissions, and acceptable use</h2>
<p><b>Toolkits.</b> Our toolkits are free to download and use. You may use them for yourself and inside your own organization, adapt them, and share them with colleagues, as long as you keep the Product Advisory branding on unmodified copies. You may not sell them, charge for access to them, or present them as your own work. Their outputs depend entirely on the inputs you give them.</p>
<p><b>Votes and suggestions.</b> Votes and suggestions help us decide what to build, but they are not a promise. We review suggestions before they appear publicly and may edit or remove any that are unlawful, offensive, or off topic.</p>
<p><b>Assessment and learning.</b> The assessment and learning content are for professional development. They are not a certification, license, or credential, and results are estimates based on your answers.</p>
<p>Please do not:</p>
<ul>
<li>Break the law or use the Services to harm others.</li>
<li>Try to access accounts, data, or systems you are not authorized to use.</li>
<li>Interfere with the Services, including by scraping at a scale that affects performance, or by manipulating votes or assessment results.</li>
<li>Copy, resell, or republish our content, other than as the toolkit license allows.</li>
<li>Use the Services to build a competing product or to train an AI model.</li>
</ul>

<h2 id="ip">Intellectual Property</h2>
<p><b>Ours.</b> The Services, their software, content, toolkits, assessments, courses, logos, and branding belong to Product Advisory, LLC and its licensors and are protected by copyright, trademark, and other laws. Except for the toolkit license, your right to use the Services under this Agreement, and personal, non commercial viewing of our websites, we grant no rights in them.</p>
<p><b>Yours.</b> You keep ownership of what you submit, including written answers, reflections, suggestions, messages, and content you create in our apps, and an organization keeps ownership of its Customer Data. Apart from Customer Data, you give us a non exclusive, worldwide, royalty free license to host, use, and display what you submit to run, review, and improve the Services. Feedback and suggestions about the Services can be used by us without owing you credit or payment.</p>
<p><b>AI outputs.</b> As between you and us, you may use the outputs that AI features create for you, subject to this Agreement and the law. Similar outputs may be created for other people, and we make no promise that an output is unique or free of third party rights.</p>

<h2 id="billing">Refunds, Billing, and Cancellation</h2>
<p><b>Free and paid Services.</b> Many Services are free. Paid plans, subscriptions, and add ons show their price, billing period, and what is included when you buy them or in an Order Form. Fees are billed in advance for each billing period, are stated in US dollars unless an Order Form says otherwise, and do not include taxes, which you pay where they apply.</p>
<p><b>Renewal and price changes.</b> Subscriptions renew for the same billing period until cancelled. We will tell you at least 30 days before a price change takes effect, and the new price applies from your next billing period.</p>
<p><b>Cancellation.</b> You can cancel a subscription at any time, and the cancellation takes effect at the end of the billing period you have paid for. You keep access until then.</p>
<p><b>Refunds.</b> Fees are not refundable, and we do not give refunds or credits for a partly used billing period, except where the law requires it, where an Order Form says otherwise, or where we end a paid Service without cause, in which case we refund the prepaid fees for the unused part of the period.</p>
<p><b>30 day export window.</b> After a paid workspace or subscription ends, its admins have 30 days to export its data. After those 30 days we may delete it. An admin can ask us to delete it at any time.</p>
<p><b>Late payment.</b> If a payment fails or is overdue, we may pause the paid Service after telling you and giving you a reasonable time to pay.</p>

<h2 id="enterprise">Enterprise Order Form and Custom Invoicing</h2>
<p><b>Order Forms.</b> An organization may sign an Enterprise Order Form with us. An Order Form can set custom pricing, the number of seats or workspaces, the subscription term, custom invoicing, service levels, data handling terms, and other commercial terms. Each Order Form becomes part of this Agreement for that organization. If an Order Form conflicts with this Agreement, the Order Form controls, but only for the matters it covers and only for that organization.</p>
<p><b>Custom invoicing.</b> Where an Order Form provides for invoicing, we invoice the organization on the schedule it states, and invoices are due within the payment terms it states, or within 30 days of the invoice date if it states none. The organization may add a purchase order number, a billing contact, or a billing address to its invoices. Terms printed on a purchase order or the organization's own forms do not apply unless both parties sign them.</p>
<p><b>Invoice questions.</b> If the organization disputes an invoice in good faith, it should tell us in writing within 15 days of receiving it and pay any part that is not in dispute. We will work with it to resolve the question promptly. Overdue amounts that are not in dispute may accrue interest at the lower of 1 percent per month or the highest rate the law allows, and we may pause the Service after written notice and 10 days to pay.</p>
<p><b>Renewal and cancellation.</b> An Order Form's term renews only as the Order Form states. Refunds, cancellation, and the 30 day export window in Refunds, Billing, and Cancellation apply unless the Order Form says otherwise.</p>

<h2 id="liability">Warranties and Limitation of Liability</h2>
<p><b>No professional advice.</b> Content in the Services is general information about product management. It is not legal, financial, tax, medical, or other professional advice, and using the Services does not create a consulting relationship. That begins only when we both sign a written agreement.</p>
<p><b>Disclaimer.</b> The Services and everything in them are provided "as is" and "as available," without warranties of any kind, express or implied, including fitness for a particular purpose, accuracy, and uninterrupted availability. The Services rely on and link to services we do not control, and their terms and privacy practices apply when you use them.</p>
<p><b>Limitation of Liability.</b> To the fullest extent the law allows, Product Advisory, LLC and its owners will not be liable for indirect, incidental, special, consequential, or punitive damages, or for lost profits, data, or business, arising from or related to the Services or this Agreement. Our total liability for all claims is limited to the fees you or your organization paid us for the specific Service involved in the 12 months before the claim arose, which is $0 for free Services, unless an Order Form sets a different limit. Paid consulting work is covered by its own written agreement. Some places do not allow these limits, so they may not apply to you.</p>
<p><b>Indemnity.</b> You agree to cover claims, losses, and costs that arise from your misuse of the Services or your breach of this Agreement.</p>

<h2 id="privacy-rights">Retention, security, and your rights</h2>
<p><b>Retention.</b> We keep messages and booking details as long as needed to follow up, then delete them within 24 months of our last contact. Account, assessment, and learning records are kept while your account is active, and we delete them within 12 months after you ask or stop using the account. Paid workspaces follow the 30 day export window above. Vote and suggestion records are kept in anonymous form for as long as they are useful for planning.</p>
<p><b>Security.</b> We rely on the security of our subprocessors, restrict access to the records we hold, and use sign in protection on accounts. No system is perfectly secure, so we cannot promise absolute protection.</p>
<p><b>Your rights.</b> You can ask us to tell you what we hold about you, correct it, delete it, or export a copy. Email <a href="mailto:info@productadvisory.co">info@productadvisory.co</a> and we will respond within 45 days. We may need to confirm it is you first. Use the unsubscribe link in any email to stop marketing email, and clear your browser storage to remove the anonymous voting ID from your device. US state residents, including in California, Colorado, and Virginia, have rights to access, correct, delete, and opt out of sale or targeted advertising, and you will not be treated differently for using them. People in the EEA and UK can also object to or restrict processing and complain to their local data protection authority.</p>
<p><b>Children.</b> Apart from a supervised family mode, the Services are not directed to anyone under 18, and we do not knowingly collect information from them. If you think we have, tell us and we will delete it.</p>
<p><b>International transfers.</b> We are based in the United States, and our subprocessors process data in the United States and other countries. If you use the Services from elsewhere, your information will be transferred there.</p>

<h2 id="law">Termination and Governing Law</h2>
<p><b>Termination.</b> We may suspend or end your access or account if you break this Agreement or misuse the Services. You can stop using the Services or ask us to delete your account at any time. Sections that by their nature should survive, such as ownership, payment owed, disclaimers, and limits of liability, will.</p>
<p><b>Governing Law.</b> This Agreement is governed by the laws of the State of Illinois, without regard to conflict of law rules. Disputes will be handled in the state or federal courts located in Illinois, and both parties consent to their jurisdiction.</p>

<h2 id="changes">Changes and contact</h2>
<p><b>Changes.</b> When we make a material change to this Agreement, we publish a new version with a new effective date and ask you to accept it when you next sign in, as described in Accounts and Login Re Acceptance. If you use the Services without an account, the version posted here applies from its effective date.</p>
<p><b>Contact.</b> Product Advisory, LLC. Email <a href="mailto:info@productadvisory.co">info@productadvisory.co</a></p>
"""

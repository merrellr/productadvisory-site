# The vendors that process data for Product Advisory, shown at /subprocessors (and /subprocessors.json).
# This list is kept apart from the Agreement (legal.py) on purpose: adding, removing or editing a vendor here does
# not change AGREEMENT_VERSION, and nobody is asked to accept again. The Agreement links to the page instead.
# Visible text uses no hyphens or dashes. Keep the rows in alphabetical order by vendor.

SUBPROCESSORS_UPDATED = "December 31, 2026"

SUBPROCESSORS = [
    {"vendor": "Anthropic", "purpose": "AI inference (Claude) for AI features, and the default provider for Datum",
     "data": "The text sent with each AI request, which in Datum can include rows a request needs from a company's data",
     "region": "United States", "notes": "Requests are not used to train our own models."},
    {"vendor": "GitHub Pages (GitHub)", "purpose": "Hosts our static websites",
     "data": "Standard request data, such as IP address and browser", "region": "United States, served worldwide",
     "notes": "No account data is stored here."},
    {"vendor": "Google Analytics (Google)", "purpose": "Counts visits and measures how pages are used",
     "data": "Pages viewed, device and browser, approximate location", "region": "United States",
     "notes": "In the EEA, UK and Switzerland it sets cookies only after you accept."},
    {"vendor": "Google Cloud and Firebase (Google)", "purpose": "Sign in, app databases, file storage and app hosting",
     "data": "Account details, learning and assessment records, app content and workspace records",
     "region": "United States", "notes": "Covers Firebase Authentication, Cloud Firestore, Cloud Storage, Cloud Functions and Firebase Hosting."},
    {"vendor": "Google Gemini API (Google)", "purpose": "AI inference in Datum, only when a company's admin chooses it",
     "data": "The text sent with each AI request, including rows a request needs from that company's data",
     "region": "United States", "notes": "Off unless a Datum admin selects it for the workspace."},
    {"vendor": "Google Workspace (Google)", "purpose": "Assessment results, contact forms, call scheduling and video calls",
     "data": "Name, email, company, booking details and assessment answers", "region": "United States",
     "notes": "Covers Drive, Sheets, Calendar, Meet and Apps Script."},
    {"vendor": "Groq", "purpose": "AI inference for assessment grading, Ask and other AI features",
     "data": "The text sent with each AI request", "region": "United States",
     "notes": "A Datum admin can also choose it for the workspace."},
    {"vendor": "OpenAI", "purpose": "AI inference in Datum, only when a company's admin chooses it",
     "data": "The text sent with each AI request, including rows a request needs from that company's data",
     "region": "United States", "notes": "Off unless a Datum admin selects it for the workspace."},
    {"vendor": "PostHog", "purpose": "Product analytics, error reports and session recordings",
     "data": "Usage events, device and browser, and an account number when signed in", "region": "United States",
     "notes": "Typed text, names and email addresses are hidden from recordings."},
    {"vendor": "Render", "purpose": "Hosts the Datum app and its server APIs",
     "data": "Datum Customer Data and workspace records, and standard request data", "region": "United States (Oregon)",
     "notes": "Each company's workspace is kept separate."},
    {"vendor": "Resend", "purpose": "Sends Datum email, such as invitations, alerts and digests",
     "data": "Recipient email address and the message content", "region": "United States",
     "notes": "Used only when a workspace sends email."},
    {"vendor": "Slack", "purpose": "Learning notifications, only if you or your company connect it",
     "data": "The email on your learning account, used to find you, and the message text", "region": "United States",
     "notes": "You choose what you get, or turn it off, in My Profile."},
]

COLUMNS = [("vendor", "Vendor Name"), ("purpose", "Purpose"), ("data", "Data Handled"), ("region", "Hosting Region"), ("notes", "Notes")]

# Agreement backlog

The Agreement lives in `src/legal.py` (Version 4, effective December 31, 2026). Vendors live in `src/subprocessors.py`.

## Open

1. **Advance email notice before material updates.** Email every account holder (Learning, Games, Guide, Datum)
   before a new Agreement version takes effect, with the summary from `AGREEMENT_CHANGES` and a link to
   /agreement. Until this ships, the login re acceptance gate stays on in every app and is the notice of record.
   Needs: a send list per app (accounts only, honouring unsubscribes), a sender (Resend for Datum, Apps Script
   for Learning), and a lead time to agree with counsel (for example 30 days for paid customers).
2. **Datum metadata first AI setting.** A workspace setting, off by default for row values: AI features see only
   metadata (table and column names, types, counts and summary statistics) until an admin turns on row sampling.
   When it ships, update the Data Categories and AI Features section, bump the version, and let the gate ask again.
3. **Confirm hosting regions** in `src/subprocessors.py` against each vendor's account settings (Firestore
   location, Resend region, Anthropic and Groq processing locations).
4. **Payments vendor.** When paid plans take card payments, add the payment processor to `src/subprocessors.py`.

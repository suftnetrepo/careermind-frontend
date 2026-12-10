# careermind-frontend

## Journey analytics

Collection defaults to off. On the live site, keep
`NEXT_PUBLIC_ANALYTICS_TEST_MODE=false` and leave the Firebase web configuration
in place. An admin can open `/admin` and select **Start analytics test**.
The dashboard opens in the same tab. That tab can send GA4 debug events for
30 minutes while the admin is signed in. Return to `/admin` and select
**Stop analytics test** to end the test early. Use a test interview and avoid
real payments when exercising the live flow.

To validate in a separate test environment, copy the
analytics variables from `.env.example`, set the Firebase web app values, and
set `NEXT_PUBLIC_ANALYTICS_TEST_MODE=true` before building or starting Next.js.

Disable Enhanced Measurement on the CareerMind GA4 web stream before testing.
The app sends its own page views with sanitized URLs. Check that a visit sends
one app-generated `page_view` with `journey_step` and that the event appears in
DebugView. In browser network requests, verify that analytics requests contain
no query strings in page or referrer URLs, verification tokens, interview
IDs, or form contents.

Walk landing → registration → verification → sign-in → dashboard, then test
the free and paid interview paths through setup, preview, device checks, live
interview, feedback, study tools, history, and sign-out. Also test a failed
microphone check, a failed sign-in, a payment return that is still pending,
and a cancelled and completed account deletion. With test mode disabled,
confirm that the browser makes no Analytics requests.

The paid return event reports what the browser saw from the backend. A
conversion that is counted once even without a browser return needs separate
server-side instrumentation.

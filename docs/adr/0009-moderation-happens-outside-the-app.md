# Moderation happens outside the app

A Report is stored and emailed to moderation@animavita.pet. The maintainer reads it there and acts by hand, through the database or a script: removing a Pet, banning a User. The app has no screen for reviewing Reports and no way to act on one.

ADR-0006 still stands: there is no Admin role, and designing one needs its own grilling. Until then, the maintainer is the moderator, and email is the cheapest way to reach them without building an admin surface. Every Report is stored as well as emailed, so a lost email does not lose the Report.

The intended future is that new content is checked before it is published: AI evaluates it, and anything the AI cannot decide on, or finds suspicious, waits for an Admin to approve it. That is out of scope here. A Report has no status field yet; one can be added when something exists to read it.

## Consequences

- Nothing in the app happens because of a Report, except that the reported Pet stops appearing in that Adopter's Nearest Pets. Everyone else still sees it until the maintainer acts.
- Moderation depends on email delivery. Production needs `RESEND_API_KEY`, and the `animavita.pet` domain needs Resend's SPF and DKIM records. Without a key, the backend refuses to start in production and logs emails to the console elsewhere.
- A failed email is logged, not retried. The stored Reports are the history.

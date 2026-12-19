# Legal pages, per country

The Terms of Use, the Privacy Policy and the "delete your account" page are static HTML,
one folder per country, shipped with the web build (Cloudflare Pages, `animavita.pet`):

```
apps/mobile/public/
  legal.css              shared by every country
  _redirects             /privacy, /terms, /delete-account → the default country's pages
  br/                    Brazil (pt-BR, LGPD)
    privacy.html  terms.html  delete-account.html
```

URLs look like `https://animavita.pet/br/privacy`. The country-less URLs (`/privacy` and so on)
redirect to the default country and are the ones to give to Play Console and the store listings.

## Add a country

1. Copy `apps/mobile/public/br/` to `apps/mobile/public/<country>/` (lowercase ISO 3166-1 code, e.g. `pt`).
   Rewrite the texts for that country's law and language, and change the links inside the pages
   from `/br/...` to `/<country>/...`.
2. Backend: add the country and its version date to `TERMS_VERSIONS` in
   `apps/backend/src/core/domain/user/terms.ts`.
3. App: add the code to `LegalCountry` in `apps/mobile/src/config/legal-urls.ts`, and add the
   app copy for that locale (`src/i18n/locales/`).
4. Choosing the country for a user (from their location or locale) is not built yet: both the app
   (`LEGAL_COUNTRY`) and the backend (`DEFAULT_COUNTRY`) use Brazil today. Build it when the
   second country launches.
5. A maintainer reviews the new texts before they ship. They are drafts, not legal advice.

## Change a text

Edit the page, then bump that country's date in `TERMS_VERSIONS` and the "Versão de ..." date on
the page. The accepted version is stored on the User as `<country>:<date>`.

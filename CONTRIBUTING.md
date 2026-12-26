> **Important note:** we've been improving our docs for v2. Please refer to our discord or to [this discussion](https://github.com/animavita/animavita/discussions/120) if you face any problems while setting up the project.
>
> **Thanks! :heart:**

## Contributing

### Pre-requisites

- Linux based distro or MacOS (we don't recommend Windows due to compatibility issues)
- _Node:_ see `.nvmrc`.
- _Npm:_ `10.5.2` or higher.
- _Pnpm:_ `12.18.0` — `packageManager` in the root `package.json` pins it, so a different local pnpm switches itself to this version automatically. CI and the backend Docker image run the same version.

### Getting started
> The `master` and `next` are stale branches, please do not use them.
>

Fork the project, then clone it. Make sure you're cloning v2 branch:

```sh
git clone --branch v2 git@github.com:[your-github-user]/animavita.git
cd animavita
```

Install dependencies:

```sh
$ pnpm install
```

[Click here if you want to work only on the mobile app](#developing-with-staging-backend)

### Running the infra & backend with docker

We have a `docker-compose` file that sets up a mongodb database and the backend app for you. Just run:

```sh
$ docker-compose up -d
```

#### MongoDB runs as a single-node replica set

MongoDB only supports transactions (several writes that all succeed or all fail) on a **replica set**: a group of servers that hold the same data. The accept-a-request flow needs this. So the local database runs as a replica set with one member. There is no extra container and no redundancy.

You do nothing by hand. `docker-compose up -d` starts MongoDB, sets up the replica set the first time, and only then starts the backend (the backend waits for MongoDB's healthcheck). If you already have a local database volume, just recreate the container: `docker-compose up -d --force-recreate mongodb`. Your data is kept.

Connection strings:
- **Inside docker** (the backend): `...@animavita_mongo/?authMechanism=DEFAULT&replicaSet=rs0` (already set in `docker-compose.yml`).
- **From your machine** (backend without docker, seed script, a GUI): add `directConnection=true`, as in `apps/backend/.env.example`. Without it the driver tries the hostname `animavita_mongo`, which only exists inside docker, and fails with `ENOTFOUND animavita_mongo`.

The in-memory MongoDB used by the backend tests is also a single-node replica set, so nothing to set up there.

**If MongoDB does not start properly.** A half-set-up replica set gives confusing errors such as `ENOTFOUND animavita_mongo`, `not primary`, `Transaction numbers are only allowed on a replica set member`, or the backend never starting. Check, in this order:

```sh
$ docker-compose ps mongodb          # should say "healthy"
$ docker-compose logs mongodb        # look for keyfile or replica set errors
$ docker exec animavita_mongo mongosh -u mongo -p mongo --quiet --eval 'rs.status().ok'   # should print 1
```

If it is stuck and you do not need the local data, reset it: `docker-compose down -v && docker-compose up -d` (`-v` deletes the database volume, so re-run the seed afterwards).

#### Seeding the database

For development, it's useful to have some initial data to work with. We provide a seed script that creates:
- An owner account (`owner@email.com` / `Password123`)
- An adopter account (`adopter@email.com` / `Password123`)
- 5 pets associated with the owner

To seed the database:

```sh
$ docker-compose exec backend pnpm seed
```

This can be run at any time and is safe to run multiple times (it will recreate the seed data).

See [apps/backend/scripts/README.md](apps/backend/scripts/README.md) for more details about the seeded data.

### 📦 Dependency Caching Strategy

We're using an anonymous volume for node_modules to ensure consistent, cross-platform dependency management. This means the container handles installing and storing node_modules, rather than relying on your local system.
When the container starts for the first time, Docker creates an anonymous volume for /app/node_modules. This allows the container to manage dependencies internally, without interference from the host file system.

> [!WARNING]  
> Rebuilding After Dependency Changes
> Whenever you add, remove, or update dependencies (e.g. using pnpm add), you'll need to rebuild the container and discard the old volume, so that dependencies can be reinstalled cleanly:

```sh
$ docker-compose up --build --force-recreate -V
```

### Running without docker

Alternatively you can setup your own mongo database without docker. Then, from the backend app level, copy the env file:

```sh
$ cp apps/backend/.env.example apps/backend/.env
```

To use the geolocation service when running the mobile app on the web version, you need to have an API key from Opencage. You can obtain an API key for free by registering on their website, and there is no need to register a payment method for this. After obtaining the API key, add it to the `OPENCAGE_KEY` environment variable.

Then, run the app:

```sh
$ pnpm backend start
```

### Running the mobile app

Copy the env file:

```sh
$ cp apps/mobile/.env.example apps/mobile/.env
```

The `.env` file includes:
- `APP_ENV=staging` - Default value pointing the mobile app to the hosted staging backend. Change this to `dev` if you want to use your local backend instead
- `EXPO_PUBLIC_POSTHOG_API_KEY=dev`

Then, run the app:

```sh
$ pnpm mobile start
```

> **Note:** `APP_ENV` is baked into the bundle at build time and Metro caches it. If you change `APP_ENV` and rebuild (for example `APP_ENV=staging pnpm mobile web:build`), the output may still point at the old API (such as `localhost:3000`). Add `--clear` to the build command when you switch environments.

> **Note:** During development, you can bypass the phone number verification step by entering any fake/random OTP code when prompted.

#### Feature flags in development

Feature flags are controlled by PostHog. In development mode:
- **If you have a valid `EXPO_PUBLIC_POSTHOG_API_KEY`:** Feature flags will be fetched from PostHog unless overridden locally
- **If `EXPO_PUBLIC_POSTHOG_API_KEY` is `dev`:** PostHog will not initialize, so feature flags will fall back to local overrides or return `false` by default

To override specific flags for local testing, edit `apps/mobile/src/config/local-feature-flags.ts`:

```typescript
export const LOCAL_FEATURE_FLAGS: Record<string, boolean | undefined> = {
  require_phone_number: false,  // Set to true/false to override PostHog value
};
```

Local overrides take precedence over PostHog values in development mode.

### Developing with staging backend

In this case, you don't need to worry about the backend part.  We have a hosted staging environment you can use while developing locally. Keep in mind it might be unstable, so in case you face any problems follow the above steps to get the backend running locally as well.

To point the app to staging, create a .env file and set the `APP_ENV` variable to `staging`.

```sh
cp .env.example .env
```

Then, run the app:

```sh
pnpm mobile start
```

### End-to-end tests

Maestro smoke tests drive the Android or iOS app against your local backend. Run them before a production deployment, after upgrading dependencies, or after a risky change:

```sh
$ pnpm e2e start   # backend + emulator + app build
$ pnpm e2e test    # seed + run every flow
```

For iOS: `pnpm e2e start:ios`, then `pnpm e2e test:ios`.

See [e2e/README.md](e2e/README.md) for the one-time setup and how to write flows.

### Deployments

Every push to `v2` that touches the mobile app deploys the web app to the **staging** Cloudflare Pages project (`.github/workflows/deploy-web.yml`). You can also run it by hand from **Actions → Web Deploy (Cloudflare Pages)**.

It needs these settings (GitHub → Settings → Secrets and variables → Actions):

| Where | Name |
| --- | --- |
| Repo secret | `EXPO_PUBLIC_POSTHOG_API_KEY` |
| Repo variable | `CLOUDFLARE_ACCOUNT_ID` (shared by all environments) |
| `staging` environment secret | `CLOUDFLARE_API_TOKEN` (with Cloudflare Pages edit access) |
| `staging` environment variable | `CLOUDFLARE_PAGES_PROJECT` (the Pages project name) |

### Why we have contribution rules

Animavita is mainly a place to learn, try ideas on a real project and have fun. Bots make that boring, and these rules keep it a project for people.

### Getting assigned to an issue

**We only review pull requests from the person assigned to the issue.** Before writing code:

1. Comment on the issue with 2–3 sentences on how you plan to solve it.
2. Wait for a maintainer to assign it to you.

- You can have **one assigned issue at a time**.
- If there is no pull request or update from you within **14 days**, we may give the issue to someone else.
- Typo and documentation fixes don't need an issue or assignment. Maintainers and Dependabot are exempt too.

We may close pull requests that don't follow these rules.

### Using AI

You're welcome to use AI tools to write code. You are still the author of the pull request, so:

- **Understand the issue first.** Read the issue and its comments, and the business rules in the [README](README.md), before writing any code. If something is unclear, ask on the issue.
- **Understand your change.** You should be able to explain what every part of it does and why, without asking the AI.
- **Test it yourself.** Run the app or the endpoint and check that it works. Passing tests are not enough.
- **Write your own replies.** Answer review comments and questions yourself. Don't paste AI answers or let a bot reply for you. Imperfect English is fine.
- **No unattended bots.** Don't open pull requests with a tool that picks up issues and submits code without you reviewing it.

We may close pull requests that don't follow these rules.

### Sending a pull request

#### **PR description**

- Prefer small pull requests focused on one change.
- Verify that typescript, eslint and all tests are passing.
- Preview the documentation to make sure it looks good.
- Follow the pull request template when opening a pull request.

<p align="center">
  <img src="https://raw.githubusercontent.com/Nitrajsinh-Solanki/hourbit/master/public/icon-512.png" alt="Hour Bit app icon" width="88" />
</p>

<h1 align="center">Hour Bit</h1>

<p align="center">
  <strong>Make every hour count.</strong><br />
  A calm, practical workspace for your workday, personal routines, learning and everyday finances.
</p>

<p align="center">
  <a href="https://hourbit-web.vercel.app/"><img src="https://img.shields.io/badge/Live%20app-hourbit--web.vercel.app-4F46E5?style=flat-square" alt="Live app" /></a>
  <a href="https://github.com/Nitrajsinh-Solanki/hourbit/blob/master/LICENSE"><img src="https://img.shields.io/badge/License-Apache%202.0-blue?style=flat-square" alt="Apache 2.0 license" /></a>
  <a href="https://github.com/Nitrajsinh-Solanki/hourbit/actions/workflows/indigo-focus-ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/Nitrajsinh-Solanki/hourbit/indigo-focus-ci.yml?branch=master&style=flat-square&label=checks" alt="GitHub Actions checks" /></a>
</p>

<p align="center">
  <a href="https://hourbit-web.vercel.app/">Open Hour Bit</a> ·
  <a href="https://hourbit-web.vercel.app/leave-time-calculator">Try the leave-time calculator</a> ·
  <a href="https://nitrajsinh-solanki.vercel.app/">Meet the creator</a>
</p>

---

## What is Hour Bit?

Hour Bit brings everyday productivity tools together in one web app. Track how your workday is progressing, estimate when you can finish, organise tasks, understand your spending, keep a diary, practise typing and challenge yourself with quizzes.

The goal is simple: make useful personal tools easy to reach, without spreading your daily records across a collection of unrelated apps.

**Live website:** [https://hourbit-web.vercel.app](https://hourbit-web.vercel.app)

## Explore the tools

### Workday and time

- **Work Hours Tracker** — record clock-in and clock-out times, add breaks, set a productive-hours target and follow your workday progress.
- **Attendance history and analytics** — revisit date-wise work records, correct entries, mark holidays and review work patterns.
- **Leave-Time Calculator** — estimate your finish time from your start time, excluded break duration and productive-hours target. The public calculator runs without an account and also handles shifts that finish on a later day.

### Planning and personal records

- **Daily To-Do List** — organise tasks for today and tomorrow, mark work complete and revisit recent task history.
- **Personal Diary** — write dated entries, organise writing with headings and mood labels, and search your saved entries.

### Learning and practice

- **Brain Quiz** — practise with questions arranged by category and level, use hints, earn XP and review your quiz results.
- **Typing Speed Test** — practise with timed passages, measure words per minute (WPM) and accuracy, and review saved results.

### Money and insights

- **Expense Tracker** — record money in and out, organise transactions and categories, and review your personal spending summaries.
- **AI Spending Review** — request a monthly review of recorded expenses, including a summary, comparisons, areas to pay attention to and practical suggestions. Treat AI output as a starting point and check it against your actual records.

### Hourbit AI

The dashboard includes a conversational assistant that can answer questions using relevant information from your Hour Bit activity, such as work records, tasks, expenses, diary entries and learning progress. It is designed to help you understand your own records—not to replace your judgement.

> **Access note:** The leave-time calculator and selected sample/practice experiences are available publicly. An account is needed to save and use your personal dashboard records, such as attendance, tasks, expenses, diary entries and progress.

## Public pages

You can explore the public product pages before creating an account:

| Page | What it covers |
| --- | --- |
| [Home](https://hourbit-web.vercel.app/) | Product overview and tool directory |
| [Work Hours Tracker](https://hourbit-web.vercel.app/work-hours-tracker) | Work sessions, breaks, attendance and analytics |
| [Leave-Time Calculator](https://hourbit-web.vercel.app/leave-time-calculator) | Free finish-time calculation |
| [Daily To-Do List](https://hourbit-web.vercel.app/todo-list) | Daily task planning |
| [Expense Tracker](https://hourbit-web.vercel.app/expense-tracker) | Expense and transaction tracking |
| [Online Diary](https://hourbit-web.vercel.app/online-diary) | Personal journaling |
| [Typing Speed Test](https://hourbit-web.vercel.app/typing-speed-test) | Typing practice and measurement |
| [Brain Quiz](https://hourbit-web.vercel.app/brain-quiz) | Quiz categories and sample practice |
| [Privacy Policy](https://hourbit-web.vercel.app/privacy-policy) | Privacy and data-handling information |
| [Terms](https://hourbit-web.vercel.app/terms) | Service terms |

## Technology

Hour Bit is built with a modern TypeScript web stack.

| Area | Technology |
| --- | --- |
| Application framework | [Next.js](https://nextjs.org/) App Router |
| UI | [React](https://react.dev/) and [Tailwind CSS](https://tailwindcss.com/) |
| Language | [TypeScript](https://www.typescriptlang.org/) |
| Database | [MongoDB](https://www.mongodb.com/) with [Mongoose](https://mongoosejs.com/) |
| Authentication | JWT-based sessions using `jsonwebtoken` and `jose` |
| Email | [Nodemailer](https://nodemailer.com/) with Gmail transport for verification emails |
| AI features | [Groq API](https://console.groq.com/) using its OpenAI-compatible chat completions API |
| Charts and analytics | [Recharts](https://recharts.org/) and [Vercel Analytics](https://vercel.com/analytics) |
| Tests | Node.js built-in test runner |

## Run Hour Bit locally

### Prerequisites

- **Node.js 22 or later** (the repository's GitHub Actions checks use Node.js 22).
- npm.
- A MongoDB database, either local or hosted.
- A Gmail account configured for app-password access if you want to test account-verification emails.
- A Groq API key if you want to use Hourbit AI and AI Spending Review locally.

### 1. Clone the repository

```bash
git clone https://github.com/Nitrajsinh-Solanki/hourbit.git
cd hourbit
```

### 2. Install dependencies

```bash
npm ci
```

### 3. Configure environment variables

Create a `.env.local` file in the project root:

```dotenv
# Required: MongoDB connection string.
# Hour Bit connects to the "hourbit" database.
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/<database>

# Required: use a long, random value and keep it private.
JWT_SECRET=replace-with-a-long-random-secret

# Required for account verification and OTP email.
# The mailer currently uses Gmail transport.
EMAIL_USER=your-gmail-address
EMAIL_PASS=your-gmail-app-password

# Required only for AI features.
GROQ_API_KEY=your-groq-api-key

# Optional: model override. Defaults to openai/gpt-oss-120b.
GROQ_MODEL=openai/gpt-oss-120b

# Optional: used to generate canonical URLs and verification links.
# Set this to the local origin while developing locally.
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Keep real credentials in your local environment or deployment secret manager. **Never commit `.env.local`, database credentials, email app passwords or API keys.** Do not expose server secrets through client-side code or `NEXT_PUBLIC_*` variables.

The core app needs MongoDB and a JWT secret. Email credentials are needed for registration verification and other OTP email flows. The Groq key enables the AI assistant and AI spending review; the rest of the workspace can be developed without it.

### 4. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run lint` | Run ESLint |
| `npm test` | Run the Node.js test suite |
| `npm run typecheck` | Run TypeScript type checking |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server (after building) |

Before submitting a change, run the checks relevant to your work. The GitHub Actions workflow on `master` runs lint-regression checks, type checking, tests and a production build with Node.js 22.

## Project structure

The main application areas are organised as follows:

```text
hourbit/
├── app/
│   ├── (public)/       # Public landing page and product information pages
│   ├── admin/          # Administrative workspace
│   ├── api/            # Next.js route handlers and application APIs
│   ├── auth/           # Sign-in, registration and account recovery pages
│   ├── components/     # Shared UI and public-facing components
│   ├── dashboard/      # Authenticated productivity workspace
│   ├── lib/            # Database, auth, date, email and feature utilities
│   └── models/         # Mongoose data models
├── docs/               # Product specifications and engineering notes
├── public/             # App icons and public static assets
├── tests/              # Automated regression and feature tests
├── .github/workflows/  # CI checks
├── LICENSE
├── package.json
└── README.md
```

## Data, privacy and AI

Hour Bit stores personal workspace records in MongoDB and protects dashboard/API access with authenticated sessions. Keep your account credentials private and use the [Privacy Policy](https://hourbit-web.vercel.app/privacy-policy) for the product's published data-handling details.

When you use **Hourbit AI** or **AI Spending Review**, relevant information from your account may be sent to Groq to generate the requested response. Do not submit information you are not comfortable having processed by the AI provider. AI-generated summaries and suggestions can be inaccurate; verify important details against your own records.

The work-hours and leave-time calculations are planning aids. They do not replace an employer's official attendance, payroll, overtime or leave policies.

## Contributing

Bug reports, thoughtful suggestions and improvements are welcome.

1. Check existing issues before opening a new one.
2. Keep changes focused and avoid including credentials, personal data or generated secrets.
3. Add or update tests when changing behaviour.
4. Run the relevant lint, test, type-check and build commands before opening a pull request.
5. Explain the problem being solved and the behaviour changed.

## License

Copyright © 2026 Nitrajsinh Solanki.

Hour Bit is licensed under the **Apache License 2.0**. You may use, modify and distribute the project under the terms of that license. Read the complete [LICENSE](LICENSE) before using or redistributing the code.

SPDX identifier: `Apache-2.0`.

## Author

**Nitrajsinh Solanki**

- Portfolio: [nitrajsinh-solanki.vercel.app](https://nitrajsinh-solanki.vercel.app/)
- GitHub: [@Nitrajsinh-Solanki](https://github.com/Nitrajsinh-Solanki)
- Project: [github.com/Nitrajsinh-Solanki/hourbit](https://github.com/Nitrajsinh-Solanki/hourbit)
- Feedback: [nrsolanki2005@gmail.com](mailto:nrsolanki2005@gmail.com)

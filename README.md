# Hour Bit

Hour Bit is a web-based productivity workspace created by [Nitrajsinh Solanki](https://nitrajsinh-solanki.vercel.app/).

**Live website:** https://hourbit-web.vercel.app/

**Try the free leave-time calculator:** https://hourbit-web.vercel.app/leave-time-calculator

## What you can do

- **Work hours tracker:** record clock-in time, breaks, productive hours, past attendance and holidays.
- **Leave-time calculator:** estimate your finish time from your start time, breaks and productive-hours target. No account is needed.
- **Brain Quiz:** practise across categories and levels, use hints, earn XP and review results.
- **Personal diary:** write dated entries, organise headings and moods, and search your history.
- **Typing speed test:** take timed tests and review WPM, accuracy and saved results.
- **Expense tracker:** record money in and expenses, add categories and review personal summaries.
- **Daily To-Do List:** organise today and tomorrow, mark tasks complete and review recent history.

Most dashboard tools require an account because they save personal records. The leave-time calculator is publicly available without signing in.

## Technology

Next.js App Router, React, TypeScript, Tailwind CSS, MongoDB and Mongoose.

## Run locally

Requirements: Node.js and access to a MongoDB database.

1. Install dependencies with `npm install`.
2. Create a local `.env.local` file.
3. Configure the environment variables listed below.
4. Start the development server with `npm run dev`.

Required environment variable names:

- `MONGODB_URI` — MongoDB connection string.
- `JWT_SECRET` — secret used to sign and verify session tokens.
- `EMAIL_USER` — account used by the configured email sender.
- `EMAIL_PASS` — email sender credential or app password.
- `GROQ_API_KEY` — server-side Groq API key used by Hourbit AI.
- `GROQ_MODEL` — optional Groq model override (defaults to `openai/gpt-oss-120b`).

Never commit real credentials or secret values to this repository.

## Useful commands

```bash
npm run dev
npm run lint
npm test
npm run typecheck
npm run build
npm run start
```

## License

Copyright © 2026 Nitrajsinh Solanki.

Hourbit is licensed under the Apache License, Version 2.0. See [LICENSE](LICENSE) for the complete license text. The SPDX license identifier is `Apache-2.0`.

## Author

Nitrajsinh Solanki — https://nitrajsinh-solanki.vercel.app/

Feedback and project questions: nrsolanki2005@gmail.com.

## Hourbit AI

The signed-in dashboard includes **Hourbit AI** at `/dashboard/ai`. Its Node.js route (`POST /api/ai/chat`) uses the existing JWT-cookie authentication and queries only the authenticated user's recent MongoDB records. Diary entries are loaded only when the latest question is about diary or journal content. Configure `GROQ_API_KEY` in the deployment's server environment; never expose it to browser code. Requests are sent to Groq's OpenAI-compatible chat-completions API. The endpoint allows 60 authenticated requests per client IP in each fixed one-hour window, enforced with an atomic MongoDB counter and a TTL index so the limit is shared across serverless instances. Relevant account data is sent to Groq to generate answers; send only information you are comfortable processing through the AI provider.

Run the focused input-safety tests with `npm test`.

<!-- Trigger Vercel production deployment -->

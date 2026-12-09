export interface PageTable {
  caption: string;
  headers: string[];
  rows: string[][];
}

export interface PageSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  steps?: string[];
  table?: PageTable;
}

export interface PublicPage {
  slug: string;
  title: string;
  description: string;
  eyebrow: string;
  heading: string;
  intro: string;
  sections: PageSection[];
  faqs?: { question: string; answer: string }[];
  related?: string[];
  kind?: "feature" | "calculator" | "trust" | "typing" | "quiz";
  updated?: string;
}

export const PUBLIC_PAGES: Record<string, PublicPage> = {
  "leave-time-calculator": {
    slug: "leave-time-calculator",
    updated: "2026-12-08",
    title: "Work Hours & Leave Time Calculator",
    description: "Calculate your workday finish time from your start time, break duration and productive-hours target. Free calculator, no account needed.",
    eyebrow: "Free online calculator",
    heading: "Work Hours & Leave Time Calculator",
    intro: "To find your leave time, add your productive-hours target and your total excluded break time to your clock-in time. For example, a 9:30 AM start with 8.5 productive hours and a 60-minute break gives a 7:00 PM finish. Try your own times below: this calculator runs in your browser and needs no account.",
    kind: "calculator",
    sections: [
      {
        heading: "How to calculate your leave time",
        paragraphs: [
          "The calculator adds your required productive time and your break duration to your clock-in time. For example, a 9:30 AM start, 60 minutes of breaks and an 8.5-hour productive target gives an expected finish time of 7:00 PM.",
          "The result is an estimate based on the values you enter. It assumes the break minutes are outside your productive-hours target and that your workday follows one continuous shift. The calculator also identifies results that fall on a later day.",
          "The formula is: finish time = clock-in time + excluded break minutes + target productive minutes. For example, 10:15 AM + 45 minutes of breaks + 8 hours of productive time gives a 7:00 PM finish. You can use the same calculation for part-time shifts or longer targets by changing the inputs."
        ],
        bullets: ["Choose your actual clock-in time", "Add the total duration of breaks excluded from work", "Enter your daily productive-hours target", "Read the calculated office out-time"]
      },
      {
        heading: "Examples for common workday targets",
        paragraphs: [
          "With a 9:00 AM start and a 30-minute break, an 8-hour productive target ends at 5:30 PM. With the same start and break, an 8.5-hour target ends at 6:00 PM. A 9-hour target ends at 6:30 PM.",
          "These examples are arithmetic illustrations, not workplace policy. Your employer may define paid breaks, attendance rounding, overtime or shift rules differently. Enter the break time that your own policy excludes from productive hours.",
          "For an overnight shift, use the actual start time and let the calculator show a finish on the following day when the total duration crosses midnight. If your workday includes several breaks, add their durations together before entering the total. Do not add a break that your workplace counts as paid productive time. As another example, an 8:45 AM start, a 45-minute excluded break and a 7.5-hour productive target gives a 5:00 PM finish. Check whether your team rounds clock times before using the result for a timesheet."
        ]
      },
      {
        heading: "Leave time for common shifts",
        paragraphs: [
          "The table assumes one continuous workday and a 60-minute break that is excluded from productive time. For a 30-minute excluded break, subtract 30 minutes from each result; for a 45-minute break, subtract 15 minutes. The calculation is based on time arithmetic, not an employer's attendance or payroll rules."
        ],
        table: {
          caption: "Illustrative finish times with a 60-minute break excluded from the productive-hours target",
          headers: ["Clock-in", "8 h productive", "8.5 h productive", "9 h productive"],
          rows: [
            ["8:00 AM", "5:00 PM", "5:30 PM", "6:00 PM"],
            ["8:30 AM", "5:30 PM", "6:00 PM", "6:30 PM"],
            ["9:00 AM", "6:00 PM", "6:30 PM", "7:00 PM"],
            ["9:30 AM", "6:30 PM", "7:00 PM", "7:30 PM"],
            ["10:00 AM", "7:00 PM", "7:30 PM", "8:00 PM"],
            ["10:30 AM", "7:30 PM", "8:00 PM", "8:30 PM"]
          ]
        }
      },
      {
        heading: "Productive hours versus time at the office",
        paragraphs: [
          "Productive hours are the time counted toward your work target. Gross time at the office includes both productive work and any breaks taken during the shift. A 9:30 AM start and a 7:00 PM finish is 9.5 hours at the workplace. When a 60-minute break is excluded, the productive portion is 8.5 hours.",
          "Break rules differ between workplaces. Some employers count short breaks as paid working time, while others exclude lunch or other breaks. Enter only the minutes your own policy excludes from the productive-hours target. When a shift crosses midnight, the calculator keeps the clock time and identifies that the result falls on the next day."
        ]
      },
      {
        heading: "How to use the calculator",
        paragraphs: [
          "The estimate is only as accurate as the times and break duration you enter. Add together separate excluded breaks before entering the total. For example, a 30-minute lunch and two 10-minute breaks add up to 50 minutes. If the employer counts one of those breaks as working time, leave those minutes out of the total.",
          "You can use the same formula for part-time shifts, longer targets and overnight schedules. A target of 7.5 hours is entered as 7.5, while 8 hours and 30 minutes is entered as 8.5. The result is an estimate for planning your day; use the official timekeeping system and workplace policy for payroll or attendance decisions."
        ],
        steps: [
          "Enter the time you started work.",
          "Enter the total minutes of breaks that do not count toward productive time.",
          "Enter the productive-hours target for the day, such as 8 or 8.5.",
          "Read the estimated finish time and check whether it falls on the next day."
        ]
      },
      {
        heading: "Use Hour Bit to track the whole day",
        paragraphs: [
          "A one-time calculation is useful when you only need an answer for today. Hour Bit's account-based work-hours tracker is designed for people who want to record clock-in and break activity, see productive time update during the day, and keep attendance history.",
          "The calculator on this page is public and runs without signing in. Saving work logs, reviewing earlier dates, managing holidays and using personal analytics require an Hour Bit account."
        ]
      }
    ],
    faqs: [
      { question: "What time can I leave if I start at 9:30 AM and need 8.5 hours?", answer: "You can leave at 7:00 PM when a 60-minute break is excluded from your 8.5 productive hours, or at 6:30 PM with a 30-minute excluded break." },
      { question: "How do I calculate office out-time?", answer: "Add your productive-hours target and excluded break time to your clock-in time. For example, 9:00 AM + 8 productive hours + 60 minutes of breaks = 6:00 PM." },
      { question: "Do breaks count toward my productive hours?", answer: "Not in this calculator: excluded break minutes are added on top of the productive-hours target. Enter only the breaks your workplace does not count as work." },
      { question: "How do I calculate a 9-hour workday?", answer: "Add 9 productive hours and your excluded break time to your start time. A 9:00 AM start with a 60-minute break ends at 7:00 PM." },
      { question: "Can I use the calculator without creating an account?", answer: "Yes. The calculator runs in your browser without registration. An account is only needed to save work logs and use the dashboard." },
      { question: "Can I calculate an overnight shift?", answer: "Yes. When the total duration crosses midnight, the calculator shows the finish time and labels it as the next day or a later day." }
    ],
    related: ["work-hours-tracker", "todo-list", "about"]
  },
  "work-hours-tracker": {
    slug: "work-hours-tracker",
    updated: "2026-12-08",
    title: "Free Work Hours Tracker with Leave Prediction",
    description: "Learn how Hour Bit tracks clock-in time, breaks, productive hours, leave-time estimates, attendance history and workday analytics.",
    eyebrow: "Attendance and time tracking",
    heading: "A Work Hours Tracker for Flexible Workdays",
    intro: "Hour Bit tracks your clock-in time, breaks and productive hours, then estimates when you will meet your daily work target. It also lets you correct earlier work records and review workday patterns from your account.",
    kind: "feature",
    sections: [
      {
        heading: "Track productive time, not just time at your desk",
        paragraphs: [
          "A workday includes more than the time between arrival and departure. Breaks change the amount of productive time completed, and a fixed office schedule does not suit every employee. Hour Bit records clock-in and clock-out information alongside break activity so the productive-hours total is easier to understand.",
          "Set a default daily target in your account and use a per-day target when a particular date has different requirements. The dashboard updates the current work session and estimates when the target will be reached. For example, a 9:30 AM clock-in, 60 minutes of recorded breaks and an 8.5-hour productive target gives an estimated 7:00 PM finish. This estimate changes when you add or edit break time, so keep break records up to date."
        ],
        bullets: ["Clock-in and clock-out records", "Break entries and total break duration", "Daily productive-hours target", "Live progress and estimated finish time"]
      },
      {
        heading: "Keep attendance history organised",
        paragraphs: [
          "The date-wise area lets you add or edit a previous day's work record. This is useful when you forgot to start a timer, need to correct a break entry or want to complete a record after a holiday. Holiday records can be marked so they are treated separately in work summaries. Before comparing days, check that the selected date, start time, exit time and break durations are correct; the summary is only as reliable as the entries behind it.",
          "The analytics area brings logged workdays together for review. You can compare productive time with daily targets, review break totals and inspect date-wise patterns. Use the date-wise view to correct a missed or inaccurate record before relying on the monthly summary."
        ]
      },
      {
        heading: "A personal tracker, not an employer attendance system",
        paragraphs: [
          "Hour Bit is intended as a personal productivity and attendance-organising tool. It does not verify physical presence, connect to an employer's payroll system or replace official attendance policies. Check your workplace rules for overtime, rounding, paid breaks and holiday treatment.",
          "The tracker and saved attendance history are available after account registration and sign-in. For a quick calculation without an account, use the public leave-time calculator."
        ]
      },
      {
        heading: "An example workday",
        paragraphs: [
          "A simple example shows how break time changes the finish estimate. Suppose you clock in at 9:30 AM, take an excluded one-hour break from 1:30 PM to 2:30 PM, and have an 8.5-hour productive target. You complete four productive hours before the break and need another four and a half afterwards, giving an estimated 7:00 PM finish.",
          "This timeline is illustrative, not a prescribed schedule. Your actual break time and target may be different. The estimate moves when the times or break records change, so record breaks as they happen or correct them in the date-wise area."
        ],
        table: {
          caption: "Illustrative 8.5-hour productive workday",
          headers: ["Stage", "Example time", "Productive time completed"],
          rows: [
            ["Clock in", "9:30 AM", "0 h"],
            ["Start break", "1:30 PM", "4 h"],
            ["Resume work", "2:30 PM", "4 h"],
            ["Expected finish", "7:00 PM", "8.5 h"]
          ]
        }
      },
      {
        heading: "Keep work records useful",
        paragraphs: [
          "A daily estimate is most useful when the underlying record is complete. Check that the correct date is selected, that the clock-in time is right and that every excluded break is represented. If you return to a past date to correct a missed break or an incorrect start time, review the resulting total before relying on the analytics view.",
          "Targets can differ from one workday to another. A default target gives you a starting point, while a per-day override is useful for a shorter day, a different shift or a planned schedule change. Hour Bit organises the information you enter; it does not validate it against an employer's attendance or payroll system."
        ]
      },
    ],
    faqs: [
      { question: "Can I use my own daily work-hours target?", answer: "Yes. You can set a default work-hours target and use a per-day target override when a date has different requirements." },
      { question: "Can I correct a previous workday?", answer: "Yes. The date-wise feature lets you add or update earlier attendance records, including entry time, breaks and exit time." },
      { question: "Does Hour Bit automatically verify attendance?", answer: "No. It stores the times and details that you enter. It is a personal tracker, not an employer-verified time clock." },
      { question: "How are breaks used in the leave-time estimate?", answer: "Break durations are taken into account when calculating productive time. Keep your break entries accurate so the predicted finish time is useful." },
      { question: "Do I need an account to save work records?", answer: "Yes. Saved attendance records and workday analytics are part of the signed-in Hour Bit dashboard." }
    ],
    related: ["leave-time-calculator", "todo-list", "expense-tracker"]
  },
  "brain-quiz": {
    slug: "brain-quiz",
    updated: "2026-12-08",
    title: "Free Brain Quiz with XP, Levels & Leaderboard",
    description: "Try a short sample brain quiz without signing in, then explore Hour Bit's categories, levels, hints, XP rewards and leaderboard.",
    eyebrow: "Knowledge and daily practice",
    heading: "Brain Quiz with Categories, Levels and XP",
    intro: "The Hour Bit Brain Quiz lets you practise knowledge questions by category and level, review submitted answers and build XP progress in your account. A ten-question sample is available on this page without signing in, but sample scores are not saved and do not award XP.",
    kind: "quiz",
    sections: [
      {
        heading: "Practise by category and level",
        paragraphs: [
          "The signed-in quiz area organises questions into categories and subcategories, with levels that create a clear progression path. This structure helps you focus on a topic rather than moving through an unrelated stream of questions.",
          "Each level has its own rules and question set. Your result records the questions attempted, the answers submitted and the outcome, so you can review how a session went after you finish. Use the answer review to identify a topic you want to practise again rather than treating one quiz score as a complete measure of knowledge."
        ]
      },
      {
        heading: "Hints, attempts and experience points",
        paragraphs: [
          "Hints can help when you are unsure, but using a hint has an XP cost. Correctly completing a level can award XP, while exhausting the available attempts may lead to a reduced award according to that level's configured rules. The XP balance is maintained by the application rather than relying only on a number shown in the browser.",
          "The sample quiz above is independent of your account and does not award XP or save a result. Create an account to use the full quiz levels, saved attempts and leaderboard."
        ],
        bullets: ["Category and subcategory navigation", "Progressive level-based quizzes", "Hints with XP deductions", "Attempt history and answer review", "Leaderboard and total XP"]
      },
      {
        heading: "Try the public sample before signing in",
        paragraphs: [
          "The sample quiz is a short way to see the question-and-answer interaction. Select one option for each question, submit the set and review the explanations shown with the results. You can restart the sample and try it again, but the sample runs only in your browser.",
          "The public sample is intentionally separate from the signed-in quiz system. It does not create an attempt record, change your XP balance or place a result on the leaderboard. Treat it as a practice activity rather than an official account score."
        ],
        steps: [
          "Read each question and its available answer choices.",
          "Choose one answer for every question.",
          "Submit the completed sample to see the score and explanations.",
          "Restart the sample to practise again, or sign in to use the full quiz area."
        ]
      },
      {
        heading: "What the signed-in quiz adds",
        paragraphs: [
          "The full quiz area keeps account-based attempt information, so you can revisit submitted answers and compare results from different sessions. The level result screen brings the score and review together after you finish a set of questions.",
          "Use the category and level history to choose what to practise next. This makes the saved quiz record useful as a learning log rather than just a running XP total."
        ],
        table: {
          caption: "Difference between the public sample and the signed-in quiz",
          headers: ["Feature", "Public sample", "Signed-in quiz"],
          rows: [
            ["Question practice", "Ten sample questions", "Category and level question sets"],
            ["Answer review", "Explanations after submission", "Attempt and answer review"],
            ["XP and levels", "No XP or level progress", "XP and progressive levels"],
            ["Saved history", "Not saved", "Account-based attempts"]
          ]
        }
      },
      {
        heading: "Use results as a guide for what to practise",
        paragraphs: [
          "A quiz result tells you how you performed on one set of questions. It does not measure every part of a subject or replace deeper study. Review incorrect answers, note the topic that needs attention and return to the relevant category when you practise again.",
          "For a fair comparison, use similar categories and levels rather than comparing unrelated question sets. Your saved account history is more useful as a record of practice over time than as a single final judgement about what you know."
        ]
      },
    ],
    faqs: [
      { question: "Does the public sample quiz award XP?", answer: "No. The ten-question sample runs in your browser and does not save results or add XP to your account." },
      { question: "How does XP work in the full Brain Quiz?", answer: "XP is recorded for signed-in quiz activity. The amount depends on the level result and can be affected by hints or exhausted attempts." },
      { question: "Do hints affect my XP?", answer: "Yes. The current quiz rules deduct XP for hints, and the application calculates the final award." },
      { question: "Can I review my quiz answers?", answer: "Yes. The signed-in quiz records attempts and provides an answer review after a level is completed." },
      { question: "Do I need an account for the full quiz?", answer: "Yes. Categories, levels, saved attempts, XP progress and the leaderboard are part of the signed-in quiz experience." }
    ],
    related: ["typing-speed-test", "todo-list", "work-hours-tracker"]
  },
  "typing-speed-test": {
    slug: "typing-speed-test",
    updated: "2026-12-08",
    title: "Free Typing Speed Test - Check Your WPM",
    description: "Take a free guest typing speed test, measure words per minute and accuracy, then sign in to save your Hour Bit typing history.",
    eyebrow: "Typing practice and progress",
    heading: "Free Typing Speed Test with WPM and Accuracy",
    intro: "A typing speed test estimates how quickly and accurately you type. Hour Bit reports words per minute (WPM) and character accuracy, offers a public guest exercise with one-, three- and five-minute modes, and keeps saved typing history in the signed-in dashboard.",
    kind: "typing",
    sections: [
      {
        heading: "Understand words per minute",
        paragraphs: [
          "Words per minute (WPM) is a common measure of typing pace. Accuracy is a separate measure of how closely your entered text matches the displayed passage. Looking at both numbers gives a more useful picture than speed alone.",
          "A single result is only a snapshot. Typing speed can change with text difficulty, punctuation, familiarity with the keyboard, interruptions and the duration of the test. Use the same test length when comparing sessions, and look at accuracy alongside WPM: a faster score with many missed characters may not represent more reliable typing."
        ]
      },
      {
        heading: "Save your progress with an account",
        paragraphs: [
          "The signed-in Hour Bit dashboard stores completed typing results, including timer duration, typing mode, WPM, accuracy, errors and characters typed. The history and analytics views help compare sessions and best scores across supported timer settings.",
          "The guest test on this page stays in your browser and does not create a typing-history record. Create an account to use the full dashboard test and keep your results over time."
        ],
        bullets: ["Choose a one-, three- or five-minute exercise", "View WPM and accuracy as you type", "See the final result when the timer ends", "Use the account dashboard to save history"]
      },
      {
        heading: "How the WPM calculation works",
        paragraphs: [
          "This test uses the common five-character word convention. It counts correctly typed characters, divides that count by five and then divides by the elapsed time in minutes. For example, 250 correct characters in one minute equals 50 WPM. This makes scores easier to compare than counting spaces or visible words in a passage of different lengths.",
          "Accuracy is a separate measure: it compares the characters entered with the characters at the same positions in the displayed passage. A high WPM score with lower accuracy may mean you are typing quickly but making more mistakes. Check both numbers when judging a practice session."
        ],
        table: {
          caption: "Worked examples using five correct characters per standard word",
          headers: ["Correct characters", "Elapsed time", "Calculated WPM"],
          rows: [
            ["250", "1 minute", "50 WPM"],
            ["300", "2 minutes", "30 WPM"],
            ["500", "5 minutes", "20 WPM"]
          ]
        }
      },
      {
        heading: "Build a consistent typing routine",
        paragraphs: [
          "Choose a test duration that fits the practice you want to do. A one-minute round is a quick check, while three- and five-minute rounds give you a longer sample. Use the same duration and similar conditions when comparing scores, and avoid judging progress from a single unusually good or difficult passage.",
          "Start by aiming for accurate keystrokes and a comfortable pace. Keep your hands relaxed, look at the text rather than the keyboard when you are ready to do so, and take a break if your hands feel uncomfortable. Short, regular practice sessions can make it easier to notice changes than occasional long sessions."
        ],
        steps: [
          "Choose the one-, three- or five-minute test duration.",
          "Read the displayed passage before you begin typing.",
          "Type the passage as accurately as you can; the timer starts with your first input.",
          "Review WPM, accuracy and errors together when the test finishes."
        ]
      },
      {
        heading: "Guest results and saved history",
        paragraphs: [
          "The guest test is designed for a quick try-out. Its typed text and result stay in the current browser session and are not saved to an Hour Bit account. The signed-in dashboard stores completed test summaries, including duration, mode, WPM, accuracy, errors and characters typed, so you can review earlier practice.",
          "A saved history helps you compare sessions, but the test conditions still matter. Changes in passage difficulty, punctuation, keyboard layout or interruptions can affect a result. Use the figures as a personal progress guide rather than as a formal typing certification."
        ]
      },
    ],
    faqs: [
      { question: "What does WPM mean?", answer: "WPM means words per minute, a standard way to compare typing pace across tests. Hour Bit uses the same scoring convention for each guest-test duration." },
      { question: "How is typing accuracy calculated?", answer: "Accuracy compares the characters you typed with the characters at the matching positions in the displayed passage." },
      { question: "Does the guest typing test save my result?", answer: "No. The guest exercise runs in your browser and does not save the typed text or score to your account." },
      { question: "Which test durations are available?", answer: "The guest test offers one-, three- and five-minute modes." },
      { question: "Can I track typing progress over time?", answer: "Yes. Sign in to the Hour Bit dashboard to save completed tests and review your typing history and statistics." }
    ],
    related: ["brain-quiz", "todo-list", "work-hours-tracker"]
  },
  "expense-tracker": {
    slug: "expense-tracker",
    updated: "2026-12-08",
    title: "Free Daily Expense Tracker with Wallet",
    description: "Explore Hour Bit's personal expense tracker for recording spending, adding money, categorising transactions and reviewing summaries.",
    eyebrow: "Personal expense records",
    heading: "A Simple Daily Expense Tracker",
    intro: "A daily expense tracker records money added and money spent so you can review personal transactions in one place. Hour Bit lets you add wallet funds, log expenses, choose a payment method and category, and review summaries from your signed-in account.",
    kind: "feature",
    sections: [
      {
        heading: "Record money in and money out",
        paragraphs: [
          "The tracker distinguishes money added to your wallet from expenses. Each transaction stores an amount, date and payment method, with optional details such as category and note. Keeping these entries together helps you review what you recorded without searching through separate notes.",
          "Categories can make transaction history easier to scan. Add context in the note field when you need to remember what a particular payment was for."
        ],
        bullets: ["Add money to your wallet", "Record an expense and amount", "Choose cash or online as the payment method", "Assign a category and optional note", "Review transaction history"]
      },
      {
        heading: "Use summaries to spot patterns",
        paragraphs: [
          "The dashboard includes analysis views and category-based summaries to help you understand your recorded transactions. These are personal records, not bank statements. The app does not connect to your bank account or independently verify that a transaction happened.",
          "For a more useful summary, enter transactions consistently and use the correct date and category. You can review the records you have entered and use the available dashboard actions to manage them. A simple routine is to log a purchase soon after it happens, add a short note when the category is not obvious, and review the week before drawing conclusions from a monthly chart. The totals reflect only the transactions you entered."
        ]
      },
      {
        heading: "Keep your financial records private",
        paragraphs: [
          "Expense data is attached to your Hour Bit account and is intended for your own workspace. Sign in to access the tracker and its transaction history. Do not enter card numbers, bank passwords, one-time codes or other payment credentials into the note field."
        ]
      },
      {
        heading: "Example transaction records",
        paragraphs: [
          "A transaction record is more useful when it includes the date, amount and enough context to recognise it later. The examples below are illustrative only; they are not real user transactions or a claim about a recommended budget. Add a category or note when that information helps you understand the entry.",
          "The available summaries reflect the records you enter. If you miss a cash purchase or enter an incorrect amount, the totals will not represent all of your spending. Review the history and correct entries where the dashboard allows it before using a summary to make a decision."
        ],
        table: {
          caption: "Illustrative entries showing how a personal transaction log can be organised",
          headers: ["Entry type", "Example", "Why record it"],
          rows: [
            ["Money added", "₹2,000 added to wallet", "Record money placed into the wallet"],
            ["Cash expense", "₹150 lunch purchase", "Record a cash payment and its category"],
            ["Online expense", "₹499 online purchase", "Record the payment method and purchase note"]
          ]
        }
      },
      {
        heading: "A simple transaction-recording routine",
        paragraphs: [
          "Logging a transaction soon after it happens can reduce forgotten details. Use the date that applies to the purchase, choose the payment method that matches how you paid and add a short note when the item name or category might be unclear later. Keep the note factual and avoid writing down card numbers, bank credentials or one-time codes.",
          "At the end of a week or month, review the recorded transactions and category summaries. Look for patterns in the records you actually entered, not assumptions about spending that is missing from the app. Hour Bit is a personal record-keeping tool and does not independently reconcile your entries with a bank or payment provider."
        ],
        steps: [
          "Open the expense tracker after signing in.",
          "Choose whether you are adding money or recording an expense.",
          "Enter the amount, date and payment method.",
          "Add a category or note when useful, then review the saved transaction in your history."
        ]
      },
    ],
    faqs: [
      { question: "Does Hour Bit connect to my bank?", answer: "No. The expense tracker stores transactions that you enter; it does not connect to or verify activity with a bank." },
      { question: "Can I record cash and online transactions?", answer: "Yes. The transaction form supports cash and online payment methods." },
      { question: "Can I add money as well as record expenses?", answer: "Yes. The wallet area supports adding money as well as logging money spent." },
      { question: "Do I need to sign in to use the expense tracker?", answer: "Yes. Wallet information and expense records are private account data in the Hour Bit dashboard." },
      { question: "Are the spending summaries bank statements?", answer: "No. Summaries are based only on the transactions you enter and are not independently verified bank records." }
    ],
    related: ["todo-list", "online-diary", "work-hours-tracker"]
  },
  "online-diary": {
    slug: "online-diary",
    updated: "2026-12-08",
    title: "Free Private Online Diary with Mood & Search",
    description: "Explore Hour Bit's private online diary with dated entries, custom headings, mood labels, search and an after-work writing prompt.",
    eyebrow: "Private journaling",
    heading: "A Private Online Diary for Daily Notes",
    intro: "An online diary gives you a place to write dated personal entries and return to them later. Hour Bit's account-based diary supports headings, mood labels, date navigation, search and a PDF export action for your saved writing.",
    kind: "feature",
    sections: [
      {
        heading: "Write entries by date",
        paragraphs: [
          "A dated diary makes it easier to connect an entry with a particular day. Hour Bit stores diary content alongside the entry date and optional heading, text colour and mood. The diary interface also provides date-based navigation so you can return to a previous entry.",
          "Entries can be edited or deleted subject to limits, which helps protect the continuity of a dated journal. Review an entry before saving it, and keep a separate copy of anything you cannot afford to lose."
        ],
        bullets: ["Date-based diary entries", "Custom headings and mood labels", "Search across previous entries", "Diary settings and an after-work writing prompt", "Export action from the diary area"]
      },
      {
        heading: "Account-based access and personal content",
        paragraphs: [
          "Diary entries are associated with the account that created them. The app requires authentication to access diary APIs and dashboard pages. Do not write down passwords, banking credentials, payment-card details or other secrets in a journal entry.",
          "The privacy page explains the categories of information Hour Bit stores and how to contact the operator with a data request. As with any online service, use a strong, unique password and sign out on shared devices. Avoid entering sensitive account credentials or payment information in diary text. If a note is important, keep a separate backup rather than relying on an online journal as the only copy."
        ]
      },
      {
        heading: "A simple writing habit",
        paragraphs: [
          "A few lines at the end of the day can help you remember decisions, capture ideas or reflect on what went well. You do not need to write a long entry every time. Use the date and headings to make later search more effective. After a work session is recorded with both a start and an end time, Hour Bit can show a prompt to visit the diary when no entry exists for that date."
        ]
      },
      {
        heading: "What a diary entry can include",
        paragraphs: [
          "A dated entry connects your writing with the day it belongs to. Hour Bit stores the entry date and text, with optional presentation and organisation details such as a heading, text colour and mood. Date navigation helps you move between entries, while search helps locate earlier writing when you remember a word or phrase.",
          "Use headings that describe the subject rather than trying to summarise the whole day. A short note about a decision, an idea or something you want to remember can be useful later. If an entry matters for work, legal or personal records, keep a separate backup instead of relying on an online diary as the only copy."
        ],
        table: {
          caption: "Information supported by the diary entry interface",
          headers: ["Entry detail", "How it helps"],
          rows: [
            ["Date and text", "Connects the writing with a particular day"],
            ["Optional heading", "Makes an entry easier to recognise"],
            ["Mood label", "Adds a personal reflection tag"],
            ["Text colour", "Provides a display preference"],
            ["Search and date navigation", "Helps return to previous writing"]
          ]
        }
      },
      {
        heading: "A simple way to keep a journal",
        paragraphs: [
          "A small routine can make journaling easier to maintain. You might write a few lines after work, note one important event or capture a task that should not be forgotten. You do not need to write a long entry each day; the purpose is to create a personal record that is understandable when you revisit it.",
          "When a work session has both a start and an end time and no diary entry exists for that date, Hour Bit can show an after-work prompt to visit the diary. The prompt is a reminder in the workflow, not a scheduled notification sent outside the application. Keep entries focused on information you are comfortable storing in an online account."
        ],
        steps: [
          "Open the diary while signed in and select the date for the entry.",
          "Write the entry text and add a heading or mood label if useful.",
          "Save the entry, then use search or date navigation to return to it later.",
          "Use the diary export action when you need a copy of your saved writing."
        ]
      },
    ],
    faqs: [
      { question: "Can other users see my diary entries?", answer: "Diary entries are stored against your account and the diary API requires authentication. Keep your sign-in credentials private, especially on shared devices." },
      { question: "Can I search old entries?", answer: "Yes. The diary includes search and date-based navigation for your saved entries." },
      { question: "What can I add to a diary entry?", answer: "An entry includes a date and text, with optional heading, text colour and mood details." },
      { question: "Can I export my diary?", answer: "The diary area provides a PDF export action for your saved writing." },
      { question: "Does the diary work without signing in?", answer: "No. Diary content is personal account data and requires an Hour Bit account." }
    ],
    related: ["todo-list", "expense-tracker", "about"]
  },
  "todo-list": {
    slug: "todo-list",
    updated: "2026-12-08",
    title: "Free Daily To-Do List for Today & Tomorrow",
    description: "Discover Hour Bit's daily to-do list for organising today's and tomorrow's tasks, marking completion and reviewing task history.",
    eyebrow: "Tasks and daily planning",
    heading: "A Daily To-Do List for Your Workday",
    intro: "A daily to-do list helps turn a broad plan into actions you can complete. Hour Bit lets signed-in users add, edit and remove tasks for today or tomorrow, mark tasks complete and adjust the day's plan, with a limit of 20 tasks per day.",
    kind: "feature",
    sections: [
      {
        heading: "Keep today's tasks visible",
        paragraphs: [
          "A daily task list turns a broad plan into a few clear actions. Hour Bit lets you organise up to 20 items per day, mark work complete and adjust the plan as the day moves forward. The limit helps keep the view focused rather than becoming an unlimited backlog.",
          "Decide which tasks are time-sensitive or blocking before working through the list. Put work that affects another person or a deadline where you can see it, then fit smaller tasks around those priorities."
        ],
        bullets: ["Add, edit and remove tasks", "Mark tasks as complete", "Plan tomorrow's tasks", "See daily completion totals", "Track daily completion"]
      },
      {
        heading: "Plan today and tomorrow",
        paragraphs: [
          "The To-Do List has separate views for today's tasks and tomorrow's tasks, so you can prepare the next day before you finish the current one. Choose the view that matches when each task needs attention.",
          "This is a lightweight personal planner. It is not a shared team project board and does not currently advertise collaboration, assignment or external calendar synchronisation."
        ]
      },
      {
        heading: "Use it alongside the rest of Hour Bit",
        paragraphs: [
          "The task list sits alongside the work-hours tracker, diary, typing practice, quiz and expense tools. You can keep the day's priority actions near your attendance record without switching to another planning service. Task data is associated with your signed-in account."
        ]
      },
      {
        heading: "Build a short plan for the day",
        paragraphs: [
          "Estimate how much time remains in your workday before adding tasks. Keep the list realistic, and split anything too large for one sitting into a smaller action that can be completed or reviewed today.",
          "The daily limit of 20 tasks encourages a focused list. It is not intended to replace a large project-management backlog. Keep broader plans in the tool you use for project planning, then move a small number of practical next actions into the daily list."
        ],
        steps: [
          "Open the To-Do List in your signed-in Hour Bit dashboard.",
          "Choose today's view or tomorrow's view.",
          "Write one actionable next step, then edit or remove it if your priorities change.",
          "Mark a task complete when it is finished and review recent history when planning again."
        ]
      },
      {
        heading: "Use tomorrow's list to prepare",
        paragraphs: [
          "The tomorrow view lets you capture a next-day priority before you finish the current day. This can reduce the need to reconstruct your plan the following morning. Keep the list realistic: add the tasks you are likely to act on, not every possible idea or long-term project.",
          "Use tomorrow's list for work that will become actionable after today is finished, rather than automatically copying every unfinished item. Check deadlines and dependencies, and leave room for new requests that may arrive before the next workday."
        ]
      },
    ],
    faqs: [
      { question: "Can I plan tomorrow's tasks?", answer: "Yes. The task area includes a tomorrow view so you can add items for the next day." },
      { question: "How many tasks can I add per day?", answer: "The current interface sets a limit of 20 tasks for a day." },
      { question: "Can I edit or remove a task?", answer: "Yes. The task list supports adding, editing and removing tasks, as well as marking them complete." },
      { question: "Are tasks shared with a team?", answer: "No. The current To-Do List is a personal account feature and does not claim shared team collaboration." },
      { question: "Can I review completed tasks?", answer: "Yes. The recent task history view helps you look back at daily task lists and completion totals." }
    ],
    related: ["work-hours-tracker", "online-diary", "leave-time-calculator"]
  },
  "about": {
    slug: "about",
    title: "About Hour Bit",
    description: "Learn about Hour Bit, a productivity workspace created by Nitrajsinh Solanki for work-hour tracking and everyday personal tools.",
    eyebrow: "About the product",
    heading: "About Hour Bit",
    intro: "Hour Bit is a web-based productivity workspace created by Nitrajsinh Solanki. It brings work-hour tracking and several everyday personal tools into one account.",
    kind: "trust",
    sections: [
      {
        heading: "Why Hour Bit exists",
        paragraphs: [
          "A workday can involve attendance tracking, personal tasks, learning, journaling and small expense records. These activities often end up in separate apps or spreadsheets. Hour Bit brings a set of focused tools together so a person can organise parts of the day from one signed-in workspace.",
          "The work-hours tracker is designed around productive time and break entries, rather than assuming every person follows the same fixed schedule. The public leave-time calculator also lets visitors estimate a finish time without creating an account."
        ]
      },
      {
        heading: "What is included",
        paragraphs: [
          "The current workspace includes a work-hours tracker, Brain Quiz, personal diary, typing test, expense tracker and daily To-Do List. Some tools store personal records and therefore require sign-in. The leave-time calculator is the public tool that visitors can try directly on this website."
        ],
        bullets: ["Work-hours tracking and leave-time estimates", "Brain Quiz with categories and XP", "Private diary and typing practice", "Expense records and daily tasks"]
      },
      {
        heading: "Creator and contact",
        paragraphs: [
          "Hour Bit is created and maintained by Nitrajsinh Solanki. You can learn more about the creator through the portfolio website or contact the project by email with questions, feedback or privacy requests."
        ]
      }
    ],
    related: ["leave-time-calculator", "work-hours-tracker", "contact"]
  },
  "privacy-policy": {
    slug: "privacy-policy",
    title: "Privacy Policy",
    description: "Read how Hour Bit handles account details, authentication data, work logs, diary entries, tasks, quiz records and expense information.",
    eyebrow: "Your information",
    heading: "Hour Bit Privacy Policy",
    intro: "This page explains the types of information the Hour Bit application stores to provide account-based productivity features, protect accounts and deliver email verification. Do not enter highly sensitive credentials or payment information into the app.",
    kind: "trust",
    sections: [
      {
        heading: "Information you provide",
        paragraphs: [
          "Account information may include your name, email address, optional company name and default work-hours target. Authentication data includes a password hash, account verification and one-time-code state, and account security status. Passwords are hashed with bcrypt before being saved by the application.",
          "When you use the tools, the service stores the information needed for them to work: work dates, clock-in and clock-out times, breaks, work-hour targets and notes; diary dates, headings, entry content and mood labels; task descriptions and completion status; typing-test duration, mode, WPM, accuracy and error totals; quiz answers, results and XP; and expense transaction amounts, dates, payment method, category and notes."
        ]
      },
      {
        heading: "Device, session and technical information",
        paragraphs: [
          "For account security and device management, the application can store a device identifier, IP address, browser user-agent string and last-login time. Authentication uses a signed session token stored in a browser cookie. A separate device identifier cookie helps recognise a browser during login.",
          "The app also uses rate limiting on selected authentication and one-time-code endpoints to reduce automated login and verification attempts. This does not mean every API endpoint has an independent rate limit."
        ]
      },
      {
        heading: "How information is used and shared",
        paragraphs: [
          "Information is used to operate your account, save and display the tools you choose to use, calculate summaries, provide authentication and protect the service. The application is hosted on Vercel and stores application records in a MongoDB database. Account verification and security emails are sent through the configured email delivery service, currently using Gmail SMTP.",
          "The public website layout is configured to use Vercel Web Analytics when the feature is enabled for this Vercel project. When enabled, Vercel states that Web Analytics records anonymized page-view and event data and does not use cookies. Depending on the event, data points may include the event time, page URL and route, referrer, filtered query parameters, approximate geolocation, device type, operating system and browser information. The Analytics component is mounted only on public website routes, not on signed-in dashboard or administration routes. Web Analytics must be enabled in the Vercel project dashboard before page-view data is collected. See Vercel's current Web Analytics privacy information at https://vercel.com/docs/analytics/privacy-policy.",
          "These infrastructure and delivery providers may process information as needed to host the website, store data or deliver messages. Hour Bit does not publish your private diary, personal work records or expenses as public pages."
        ]
      },
      {
        heading: "Retention, security and your choices",
        paragraphs: [
          "Account and feature records are retained while they are needed to provide the service, maintain your history and support account security. The current application does not provide a self-service account-deletion flow. To ask about access, correction or deletion of your information, contact the project by email. Requests may require enough information to identify the relevant account safely.",
          "The application uses password hashing, signed authentication tokens and account/device checks. No internet service can promise perfect security. Use a unique password, protect access to your email account, sign out on shared devices and avoid putting bank credentials, payment-card details or other secrets in diary or note fields."
        ]
      },
      {
        heading: "Changes and contact",
        paragraphs: [
          "This policy may be updated when the product, its providers or its data practices change. Contact the project if you have questions about this policy or how the application handles your information."
        ]
      }
    ],
    related: ["terms", "contact", "about"]
  },
  "terms": {
    slug: "terms",
    title: "Terms of Use",
    description: "Review the basic terms for using Hour Bit, including account responsibility, acceptable use, personal records and service limitations.",
    eyebrow: "Using the service",
    heading: "Hour Bit Terms of Use",
    intro: "These terms describe the basic conditions for using Hour Bit. By creating an account or using the website, you agree to use the service lawfully and take responsibility for the information you enter.",
    kind: "trust",
    sections: [
      {
        heading: "Accounts and account security",
        paragraphs: [
          "Some Hour Bit features require an account and email verification. Provide information that is accurate enough to operate your account, keep your password confidential and tell the project if you believe someone has accessed your account without permission. You are responsible for activity carried out through your valid session unless applicable law says otherwise."
        ]
      },
      {
        heading: "Acceptable use",
        paragraphs: [
          "Use Hour Bit for lawful personal productivity and record-keeping. Do not attempt to disrupt the service, bypass authentication, access another person's information, upload malicious content, abuse email or verification flows, or use the application in a way that violates another person's rights or applicable law.",
          "Do not store payment-card numbers, bank passwords, government identifiers or other highly sensitive secrets in diary entries, task descriptions or transaction notes."
        ]
      },
      {
        heading: "Personal records and calculations",
        paragraphs: [
          "Work logs, diary entries, tasks, quiz results and expense entries are records that you submit. Hour Bit does not independently verify clock-in times, attendance, bank transactions, quiz knowledge or other information entered by users. The leave-time calculator provides an estimate based on the values entered and does not determine employment rights, payroll, overtime or paid-break treatment.",
          "Keep separate copies of any records that you need for official, financial, employment or compliance purposes. Do not treat the application as a payroll, banking, accounting, medical or legal service."
        ]
      },
      {
        heading: "Availability and changes",
        paragraphs: [
          "The service is provided as a web application and may change as features are improved, repaired or retired. We may temporarily limit or suspend access to protect the service, respond to abuse or carry out maintenance. We do not guarantee uninterrupted availability, error-free operation or permanent availability of every feature.",
          "The application is currently free to use. That statement does not promise that every future feature or service will remain free indefinitely. Any material pricing or access changes will be reflected in the product."
        ]
      },
      {
        heading: "Limitation and contact",
        paragraphs: [
          "To the extent permitted by applicable law, Hour Bit is provided without warranties beyond those that cannot legally be excluded. Nothing in these terms limits rights that applicable consumer or other laws do not allow a service provider to limit. These general terms should be reviewed for the laws that apply to the operator and its users.",
          "For questions about these terms, account access or the service, contact the project using the address on the Contact page. These terms may be updated as the application changes."
        ]
      }
    ],
    related: ["privacy-policy", "contact", "about"]
  },
  "contact": {
    slug: "contact",
    title: "Contact Hour Bit",
    description: "Contact the Hour Bit project for product questions, feedback, account support or privacy-related requests.",
    eyebrow: "Get in touch",
    heading: "Contact Hour Bit",
    intro: "Have a question about Hour Bit, found a problem or need to make a privacy-related request? Contact the project by email and include enough context for the issue to be understood.",
    kind: "trust",
    sections: [
      {
        heading: "Email support",
        paragraphs: [
          "For product questions, bug reports, feedback and account-support requests, email nrsolanki2005@gmail.com. For privacy requests, mention that clearly in the subject and describe the request without sending passwords, one-time codes or other authentication secrets."
        ],
        bullets: ["Product questions and feature feedback", "Bug reports with the page and steps to reproduce", "Account access and sign-in problems", "Requests about personal information"]
      },
      {
        heading: "What to include in a support message",
        paragraphs: [
          "Include the page or feature involved, what you expected to happen and what happened instead. If the issue is time-related, include the date and timezone. Never include your password, OTP, session token, bank credentials or payment-card details in a support message."
        ]
      },
      {
        heading: "Project information",
        paragraphs: [
          "Hour Bit is created by Nitrajsinh Solanki. You can also visit the creator's portfolio for additional project information. Messages are handled through the project contact address; response times may vary."
        ]
      }
    ],
    related: ["about", "privacy-policy", "terms"]
  }
};

export const PUBLIC_PAGE_SLUGS = Object.keys(PUBLIC_PAGES);

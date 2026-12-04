import Link from "next/link";
import ThemeToggle from "./ThemeToggle";
import Logo from "./components/Logo";
import { getSessionUser } from "./lib/auth";
import {
  ArrowRightIcon,
  LanguageIcon,
  ClipboardDocumentCheckIcon,
  CircleStackIcon,
  BookOpenIcon,
  ArrowsRightLeftIcon,
  QueueListIcon,
  ChevronDownIcon,
  CheckCircleIcon,
  DocumentArrowUpIcon,
  ArrowDownTrayIcon,
  ShieldCheckIcon,
  CodeBracketIcon,
} from "@heroicons/react/24/outline";

const capabilities = [
  {
    icon: LanguageIcon,
    color: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    title: "JSON Translation",
    points: [
      "Translate nested JSON structures.",
      "Preserve keys and data structure.",
      "Validate and format JSON.",
    ],
  },
  {
    icon: ClipboardDocumentCheckIcon,
    color: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    title: "Translation Review",
    points: [
      "Review source and translated strings.",
      "Edit translations inline.",
      "Track translated, pending, failed, and reviewed entries.",
    ],
  },
  {
    icon: CircleStackIcon,
    color: "bg-amber-500/15 text-amber-400 border-amber-500/30",
    title: "Translation Memory",
    points: [
      "Reuse previously translated phrases.",
      "Reduce repeated translation work.",
      "Manage saved translation entries.",
    ],
  },
  {
    icon: BookOpenIcon,
    color: "bg-orange-500/15 text-orange-400 border-orange-500/30",
    title: "OCR & Multi-Format Input",
    points: [
      "Upload .json and .csv files.",
      "Extract text from images into JSON via OCR.",
      "Fetch JSON directly from public URLs.",
    ],
  },
  {
    icon: ArrowsRightLeftIcon,
    color: "bg-teal-500/15 text-teal-400 border-teal-500/30",
    title: "History & Smart Settings",
    points: [
      "Restore up to 20 recent projects from IndexedDB.",
      "Protect placeholders, HTML tags, URLs, and emails.",
      "Configure tone and request concurrency.",
    ],
  },
  {
    icon: QueueListIcon,
    color: "bg-rose-500/15 text-rose-400 border-rose-500/30",
    title: "Batch Localization",
    points: [
      "Translate into multiple languages.",
      "Monitor individual language progress.",
      "Export organized locale files in ZIP format.",
    ],
  },
];

const workflowSteps = [
  {
    step: "01",
    color: "text-emerald-400",
    icon: DocumentArrowUpIcon,
    title: "Import Your Content",
    description: "Paste JSON, upload files, or fetch JSON from a public URL.",
  },
  {
    step: "02",
    color: "text-orange-400",
    icon: LanguageIcon,
    title: "Translate and Review",
    description: "Choose your languages, translate content, and review every string.",
  },
  {
    step: "03",
    color: "text-emerald-400",
    icon: ArrowDownTrayIcon,
    title: "Export and Integrate",
    description: "Download your translated JSON or export multiple locale files.",
  },
];

const demoLanguages = [
  { name: "Spanish", code: "es", pct: 100, bar: "bg-emerald-500" },
  { name: "French", code: "fr", pct: 92, bar: "bg-teal-500" },
  { name: "German", code: "de", pct: 85, bar: "bg-amber-500" },
  { name: "Japanese", code: "ja", pct: 74, bar: "bg-rose-500" },
];

const techStack = [
  "JSON",
  "TypeScript",
  "JavaScript",
  "React",
  "Next.js",
  "i18next",
  "next-intl",
];

const safeguards = [
  "JSON validation with detailed error locations",
  "Schema validation",
  "Request cancellation",
  "Timeout handling",
  "Retry and backoff handling",
  "Protected placeholders and URLs",
  "Persistent local translation data",
  "External translation service disclosure",
];

const plans = [
  {
    name: "Starter",
    price: "₹0",
    period: "/ month",
    description: "Free JSON & Plain Text translation with 20k monthly AI chars + Unlimited BYOK.",
    features: [
      "20,000 built-in AI chars / month",
      "Unlimited translations with BYOK",
      "Up to 100 keys per JSON file",
      "Batch export (up to 2 languages)",
      "Up to 3 saved cloud projects",
    ],
    cta: "Start Free",
    highlighted: false,
  },
  {
    name: "Pro Studio",
    price: "₹999",
    period: "/ month",
    description: "For shipping multi-language apps with OCR, URL import, and 500k AI chars.",
    features: [
      "500,000 built-in AI chars / month",
      "Unlimited translations with BYOK",
      "Up to 1,000 keys per JSON file",
      "OCR-to-JSON & URL Import unlocked",
      "Batch ZIP export (up to 15 languages)",
      "Up to 50 saved cloud projects",
    ],
    cta: "Get Pro Studio",
    highlighted: true,
  },
  {
    name: "Team",
    price: "₹2,999",
    period: "/ month",
    description: "For growing engineering teams & high-volume localization.",
    features: [
      "5,000,000 built-in AI chars / month",
      "Unlimited translations with BYOK",
      "Up to 10,000 keys per JSON file",
      "Batch ZIP export (up to 50 languages)",
      "Unlimited saved cloud projects",
    ],
    cta: "Get Team",
    highlighted: false,
  },
];

const faqs = [
  {
    q: "What is JSON Translator Studio?",
    a: "JSON Translator Studio is a developer-focused web workspace for translating, reviewing, comparing, and exporting JSON localization files across multiple languages.",
  },
  {
    q: "Can I translate nested JSON objects?",
    a: "Yes. The translation engine recursively traverses nested objects and arrays while keeping your exact JSON hierarchy intact.",
  },
  {
    q: "Does it preserve JSON keys?",
    a: "Yes. Only string values are translated. Object keys, numbers, booleans, and null values are never modified.",
  },
  {
    q: "Can I translate multiple languages at once?",
    a: "Yes. In the Batch Localization tab, you can queue multiple target languages, monitor individual progress, pause/resume, and export all locales as a ZIP archive.",
  },
  {
    q: "What is Translation Memory?",
    a: "Translation Memory stores previously translated phrases in your browser's IndexedDB so repeated phrases are reused automatically without extra API requests.",
  },
  {
    q: "Can I protect placeholders and URLs?",
    a: "Yes. Placeholders like {{name}}, {count}, %s, %d, HTML tags, URLs, emails, and custom patterns can be preserved automatically.",
  },
  {
    q: "Can I review translations before exporting?",
    a: "Yes. The Translation Review tab lets you inspect source and target strings side-by-side, edit inline, revert individual values, and track review status.",
  },
  {
    q: "Does the application support CSV and image uploads?",
    a: "Yes. You can upload .json and .csv files, or upload images to extract text into JSON using OCR.",
  },
  {
    q: "Where is my translation history stored?",
    a: "Your last 20 translation projects, along with Translation Memory and Glossary rules, are stored locally in your browser via IndexedDB (with localStorage fallback).",
  },
  {
    q: "Does translation use external APIs?",
    a: "Yes. Translation requests are sent to Google Translate's public endpoint, language lists are fetched from LibreTranslate, and image OCR uses OCR.space.",
  },
];

export default async function LandingPage() {
  const currentYear = new Date().getFullYear();
  const sessionUser = await getSessionUser();

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] font-sans scroll-smooth">
      {/* Section 1: Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between px-5 sm:px-8 h-16">
          <Link href="/" className="flex items-center">
            <Logo className="h-12 w-auto" />
          </Link>

          <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-6 text-xs font-medium text-[var(--text-secondary)]">
            <a href="#features" className="hover:text-[var(--text-primary)] transition">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[var(--text-primary)] transition">
              How It Works
            </a>
            <a href="#developer-tools" className="hover:text-[var(--text-primary)] transition">
              Developer Tools
            </a>
            <a href="#plans" className="hover:text-[var(--text-primary)] transition">
              Plans
            </a>
            <a href="#faq" className="hover:text-[var(--text-primary)] transition">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            {!sessionUser && (
              <Link
                href="/login"
                className="hidden sm:inline-flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition"
              >
                Sign In
              </Link>
            )}
            <Link
              href="/translate"
              className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-3.5 py-1.5 text-xs font-medium text-white transition"
            >
              <span>Open Translator</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1360px] px-5 sm:px-8">
        {/* Section 2: Hero Section */}
        <section className="py-16 sm:py-24">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] mb-5">
                <CodeBracketIcon className="w-4 h-4 text-[var(--accent)]" />
                <span>Developer-First Localization</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[52px] font-semibold tracking-tight leading-[1.1]">
                Localize Your JSON.
                <br />
                <span className="bg-gradient-to-r from-emerald-400 via-teal-400 to-green-400 bg-clip-text text-transparent">
                  Build for the World.
                </span>
              </h1>
              <p className="mt-5 text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed">
                Translate, manage, review, and export your application content across multiple languages with a developer-first JSON localization workspace.
              </p>

              <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
                <Link
                  href="/translate"
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-6 py-3 text-sm font-semibold text-white shadow-sm transition"
                >
                  <span>Open Translator</span>
                  <ArrowRightIcon className="w-4 h-4" />
                </Link>
                <a
                  href="#features"
                  className="inline-flex items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] px-5 py-3 text-sm font-medium text-[var(--text-primary)] transition"
                >
                  Explore Features
                </a>
              </div>

              <div className="mt-8 grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs text-[var(--text-secondary)]">
                {[
                  "Free JSON & Plain Text",
                  "Bring Your Own Key (BYOK)",
                  "Translation memory",
                  "Batch ZIP localization",
                ].map((item) => (
                  <span key={item} className="inline-flex items-center gap-1.5">
                    <CheckCircleIcon className="w-4 h-4 text-[var(--accent)] shrink-0" />
                    {item}
                  </span>
                ))}
              </div>
            </div>

            {/* Realistic Product UI Preview */}
            <div className="lg:col-span-7 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] overflow-hidden shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4 py-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 font-medium">
                    English (en)
                  </span>
                  <span className="text-[var(--text-muted)]">→</span>
                  <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 font-medium text-[var(--accent)]">
                    Spanish (es)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-emerald-500 font-medium">Translated (100%)</span>
                  <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1">
                    Copy
                  </span>
                  <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1">
                    Export
                  </span>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
                <pre className="p-4 sm:p-5 text-xs font-mono text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap break-words">
                  {`{
  "welcome": "Welcome to our application",
  "dashboard": {
    "title": "Your Dashboard",
    "settings": "Settings"
  },
  "actions": {
    "save": "Save Changes",
    "cancel": "Cancel"
  }
}`}
                </pre>
                <pre className="p-4 sm:p-5 text-xs font-mono text-emerald-500 leading-relaxed whitespace-pre-wrap break-words">
                  {`{
  "welcome": "Bienvenido a nuestra aplicación",
  "dashboard": {
    "title": "Tu Panel",
    "settings": "Configuración"
  },
  "actions": {
    "save": "Guardar Cambios",
    "cancel": "Cancelar"
  }
}`}
                </pre>
              </div>
              <div className="h-1.5 w-full bg-[var(--bg-secondary)]">
                <div className="h-full w-full bg-emerald-500" />
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Product Capabilities */}
        <section id="features" className="py-16 border-t border-[var(--border-subtle)]">
          <div className="mb-10">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              Everything You Need for JSON Localization
            </h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              From your first translation to managing multiple language files, everything lives in one workspace.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {capabilities.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.title}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 min-h-[176px] hover:-translate-y-0.5 hover:border-[var(--border-strong)] transition-all"
                >
                  <div className={`flex h-9 w-9 items-center justify-center rounded-md border mb-4 ${cap.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-semibold text-[var(--text-primary)]">{cap.title}</h3>
                  <ul className="mt-2.5 space-y-1.5 text-sm text-[var(--text-secondary)] leading-relaxed">
                    {cap.points.map((pt) => (
                      <li key={pt}>• {pt}</li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 4: Advanced Developer Tools */}
        <section id="developer-tools" className="py-16 border-t border-[var(--border-subtle)]">
          <div className="mb-10">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              More Than Just a JSON Translator
            </h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              Built-in developer utilities for editing, inspecting, and managing localization workflows.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
              <h3 className="text-sm font-semibold">JSON Editor</h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Syntax-aware editing, line/column validation errors, format &amp; minify, alphabetical key sorting, and undo/redo.
              </p>
              <div className="mt-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 font-mono text-[11px] text-rose-500">
                Syntax Error (Line 4, Col 12): Unexpected token
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
              <h3 className="text-sm font-semibold">Flexible JSON Views</h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Switch seamlessly between Raw JSON, Interactive Tree View with path copying, and an Editable Key-Value Table.
              </p>
              <div className="mt-3 flex gap-1.5 text-[11px]">
                <span className="rounded bg-[var(--accent)] px-2.5 py-1 text-white">JSON</span>
                <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2.5 py-1 text-[var(--text-secondary)]">
                  Tree View
                </span>
                <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2.5 py-1 text-[var(--text-secondary)]">
                  Key-Value Table
                </span>
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
              <h3 className="text-sm font-semibold">Smart Translation Controls</h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Configure translation tone, context instructions, placeholder protection, HTML &amp; URL preservation, and ignored JSON paths.
              </p>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
              <h3 className="text-sm font-semibold">Localization Management</h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Track translation history (up to 20 projects), live progress, multi-language exports, and persistent IndexedDB memory &amp; glossary.
              </p>
            </div>
          </div>
        </section>

        {/* Section 5: How It Works */}
        <section id="how-it-works" className="py-16 border-t border-[var(--border-subtle)]">
          <div className="mb-10">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              From JSON to Localized in Three Steps
            </h2>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            {workflowSteps.map((s) => {
              const Icon = s.icon;
              return (
                <div
                  key={s.step}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className={`text-[11px] font-mono font-semibold ${s.color}`}>
                      STEP {s.step}
                    </span>
                    <Icon className={`w-4 h-4 ${s.color}`} />
                  </div>
                  <h3 className="text-sm font-semibold">{s.title}</h3>
                  <p className="mt-1.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                    {s.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 6: Localization Workflow Preview */}
        <section className="py-16 border-t border-[var(--border-subtle)]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                Stay in Control of Every Translation
              </h2>
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                Monitor key completion, review progress, and failed strings in one dashboard.
              </p>
            </div>
            <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-mono text-[var(--text-muted)]">
              Illustrative Demo Data
            </span>
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                { label: "Total JSON Keys", value: "120" },
                { label: "Translated", value: "106" },
                { label: "Pending", value: "10" },
                { label: "Reviewed", value: "84" },
                { label: "Failed", value: "4" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2.5"
                >
                  <div className="text-[11px] text-[var(--text-muted)]">{stat.label}</div>
                  <div className="mt-0.5 text-lg font-semibold">{stat.value}</div>
                </div>
              ))}
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              {demoLanguages.map((lang) => (
                <div key={lang.code} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium">
                      {lang.name} <span className="font-mono text-[var(--text-muted)]">({lang.code})</span>
                    </span>
                    <span className="font-mono text-[var(--text-secondary)]">{lang.pct}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[var(--bg-secondary)] overflow-hidden">
                    <div
                      className={`h-full ${lang.bar}`}
                      style={{ width: `${lang.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 7: Built for Modern Development Workflows */}
        <section className="py-16 border-t border-[var(--border-subtle)]">
          <div className="mb-8">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              Designed for the Way Developers Work
            </h2>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              Compatible with standard JSON and CSV localization workflows across modern stacks.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {techStack.map((tech) => (
              <span
                key={tech}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-mono font-medium text-[var(--text-primary)]"
              >
                {tech}
              </span>
            ))}
          </div>
        </section>

        {/* Section 8: Privacy and Reliability */}
        <section className="py-16 border-t border-[var(--border-subtle)]">
          <div className="mb-8">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              Built with Reliability in Mind
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {safeguards.map((item) => (
              <div
                key={item}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-3 text-xs text-[var(--text-secondary)] flex items-center gap-2"
              >
                <ShieldCheckIcon className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>

          <p className="mt-5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4 py-3 text-xs text-[var(--text-secondary)]">
            Translation and OCR requests may be processed by external providers depending on your selected service. Review the configured provider before sending sensitive content.
          </p>
        </section>

        {/* Section 9: Plans */}
        <section id="plans" className="py-16 border-t border-[var(--border-subtle)]">
          <div className="mb-10">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              Simple, Transparent Plans
            </h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              Choose the plan that fits your localization workflow.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-5">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`rounded-lg border p-6 flex flex-col justify-between transition ${
                  plan.highlighted
                    ? "border-[var(--accent)] bg-[var(--bg-card)] shadow-sm"
                    : "border-[var(--border-subtle)] bg-[var(--bg-card)]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold text-[var(--text-primary)]">
                      {plan.name}
                    </h3>
                    {plan.highlighted && (
                      <span className="rounded bg-[var(--accent)]/15 px-2 py-0.5 text-[11px] font-medium text-[var(--accent)]">
                        Popular
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="text-3xl font-semibold text-[var(--text-primary)]">
                      {plan.price}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">{plan.period}</span>
                  </div>
                  <p className="mt-2 text-xs text-[var(--text-secondary)] leading-relaxed">
                    {plan.description}
                  </p>

                  <ul className="mt-5 space-y-2 text-xs text-[var(--text-secondary)]">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-center gap-2">
                        <CheckCircleIcon className="w-4 h-4 text-[var(--accent)] shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/translate"
                  className={`mt-6 inline-flex items-center justify-center rounded-md px-4 py-2.5 text-xs font-semibold transition ${
                    plan.highlighted
                      ? "bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white"
                      : "border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] text-[var(--text-primary)]"
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* Section 10: FAQ */}
        <section id="faq" className="py-16 border-t border-[var(--border-subtle)]">
          <div className="mb-8 text-center">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3 max-w-4xl mx-auto">
            {faqs.map((faq) => (
              <details
                key={faq.q}
                className="group rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-5 py-4"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between text-sm sm:text-base font-medium text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded">
                  <span>{faq.q}</span>
                  <ChevronDownIcon className="w-4 h-4 text-[var(--text-muted)] transition-transform group-open:rotate-180 shrink-0 ml-4" />
                </summary>
                <p className="mt-3 text-sm text-[var(--text-secondary)] leading-relaxed">
                  {faq.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Section 10: Final CTA */}
        <section className="py-16 border-t border-[var(--border-subtle)] text-center">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
            Your Next Release Can Speak Every Language.
          </h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Bring your JSON localization workflow into one organized workspace.
          </p>
          <div className="mt-6">
            <Link
              href="/translate"
              className="inline-flex items-center gap-2 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-6 py-2.5 text-sm font-medium text-white transition"
            >
              <span>Start Translating</span>
              <ArrowRightIcon className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </main>

      {/* Section 11: Footer */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)] py-10">
        <div className="mx-auto flex max-w-[1360px] flex-col sm:flex-row items-start sm:items-center justify-between gap-4 px-5 sm:px-8 text-xs text-[var(--text-muted)]">
          <div className="flex items-center gap-3">
            <Logo className="h-9 w-auto" />
            <div className="text-[var(--text-muted)]">
              © {currentYear} Developer-first JSON localization.
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a href="#features" className="hover:text-[var(--text-primary)] transition">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[var(--text-primary)] transition">
              How It Works
            </a>
            <a href="#faq" className="hover:text-[var(--text-primary)] transition">
              FAQ
            </a>
            <Link href="/translate" className="hover:text-[var(--text-primary)] transition">
              Open Translator
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

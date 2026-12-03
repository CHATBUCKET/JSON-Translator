import Link from "next/link";
import ThemeToggle from "./ThemeToggle";
import {
  GlobeAltIcon,
  ArrowRightIcon,
  CodeBracketSquareIcon,
  BoltIcon,
  LanguageIcon,
  DocumentArrowUpIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";

const features = [
  {
    icon: LanguageIcon,
    color: "bg-indigo-500/15 text-indigo-300",
    title: "Dynamic Language Support",
    description:
      "Automatically loads supported languages from the API and lets you enter any custom ISO language code.",
  },
  {
    icon: CodeBracketSquareIcon,
    color: "bg-violet-500/15 text-violet-300",
    title: "Structure Preserved",
    description:
      "Nested objects, arrays, numbers, booleans, and all JSON keys remain untouched—only string values are translated.",
  },
  {
    icon: DocumentArrowUpIcon,
    color: "bg-sky-500/15 text-sky-300",
    title: "Upload or Paste JSON",
    description:
      "Drop in an existing .json file or paste raw JSON directly into the editor with instant syntax validation.",
  },
  {
    icon: SparklesIcon,
    color: "bg-amber-500/15 text-amber-300",
    title: "Multi-Sentence Accuracy",
    description:
      "Handles multi-sentence strings cleanly without truncating, keeping your UI copy natural and complete.",
  },
  {
    icon: BoltIcon,
    color: "bg-emerald-500/15 text-emerald-300",
    title: "Instant Copy & Export",
    description:
      "Copy formatted JSON to your clipboard in one click or download the localized file as translated_<lang>.json.",
  },
  {
    icon: ShieldCheckIcon,
    color: "bg-rose-500/15 text-rose-300",
    title: "Client-Side Workflow",
    description:
      "Runs directly in your browser with no account required and no server-side storage of your localization files.",
  },
];

const steps = [
  {
    step: "01",
    title: "Upload or Paste JSON",
    description:
      "Load your source .json file or paste your localization object into the Source JSON editor.",
  },
  {
    step: "02",
    title: "Select Target Language",
    description:
      "Search and pick a language from the dropdown, or type any custom ISO language code.",
  },
  {
    step: "03",
    title: "Translate & Export",
    description:
      "Click Translate JSON, watch live progress, then copy the output or download the .json file.",
  },
];

const stats = [
  { label: "Supported Languages", value: "40+" },
  { label: "Key Preservation", value: "100%" },
  { label: "Server Storage", value: "Zero" },
  { label: "Export Format", value: ".json" },
];

const useCases = [
  {
    framework: "Next.js & React",
    library: "next-intl / react-i18next",
    description:
      "Translate your messages/en.json files into multiple locales in seconds without breaking nested namespaces.",
  },
  {
    framework: "Vue & Nuxt",
    library: "vue-i18n",
    description:
      "Keep all component-scoped translation keys intact while localizing UI labels and error messages.",
  },
  {
    framework: "Node.js & APIs",
    library: "Backend Localization",
    description:
      "Localize email templates, notification payloads, and API response messages with zero manual copy-pasting.",
  },
  {
    framework: "Mobile & Desktop",
    library: "React Native / Electron",
    description:
      "Generate ready-to-bundle locale files for iOS, Android, and desktop apps in one workflow.",
  },
];

const popularLanguages = [
  { name: "English", code: "en" },
  { name: "Spanish", code: "es" },
  { name: "French", code: "fr" },
  { name: "German", code: "de" },
  { name: "Japanese", code: "ja" },
  { name: "Chinese", code: "zh-CN" },
  { name: "Arabic", code: "ar" },
  { name: "Hindi", code: "hi" },
  { name: "Portuguese", code: "pt" },
  { name: "Korean", code: "ko" },
  { name: "Italian", code: "it" },
  { name: "Russian", code: "ru" },
];

const faqs = [
  {
    q: "Are my JSON keys modified during translation?",
    a: "No. Only string values are translated. Every key, nested object, array, number, and boolean is preserved exactly as in your source file.",
  },
  {
    q: "Can I translate into a language not listed in the dropdown?",
    a: "Yes. Use the Custom Language Code field to enter any valid ISO language code (for example: haw, ps, or lo).",
  },
  {
    q: "What happens if my JSON has invalid syntax?",
    a: "The editor validates your JSON before translating and notifies you immediately if there is a syntax error.",
  },
  {
    q: "Is my JSON data stored anywhere?",
    a: "No. Everything runs in your browser—your files are never saved to a database.",
  },
];

export default function LandingPage() {
  return (
    <div className="relative min-h-screen bg-[#09090b] text-zinc-100 font-sans overflow-hidden">
      {/* Ambient background glow */}
      <div className="pointer-events-none fixed -top-40 left-1/2 -translate-x-1/2 h-96 w-[44rem] rounded-full bg-indigo-600/20 blur-[130px]" />
      <div className="pointer-events-none fixed -bottom-40 right-1/4 h-80 w-96 rounded-full bg-violet-600/15 blur-[130px]" />

      {/* Navbar */}
      <header className="relative z-10 border-b border-white/10 bg-zinc-950/60 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 sm:px-6 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <img src="/logo.svg" alt="JSON Translator Logo" className="h-8 w-8 rounded-lg shadow-md shadow-indigo-500/20" />
            <span className="text-base font-bold tracking-tight text-white">
              JSON Translator
            </span>
          </Link>

          <nav className="hidden sm:flex items-center gap-6 text-sm text-zinc-400">
            <a href="#about" className="hover:text-white transition">
              About
            </a>
            <a href="#how-it-works" className="hover:text-white transition">
              How It Works
            </a>
            <a href="#faq" className="hover:text-white transition">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href="/translate"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs sm:text-sm font-semibold text-white transition shadow-lg shadow-indigo-500/20"
            >
              <span>Open Translator</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
        {/* Hero */}
        <section className="py-16 sm:py-24 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-300 mb-6">
            <GlobeAltIcon className="w-4 h-4" />
            <span>i18n Localization Studio</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight bg-gradient-to-r from-white via-zinc-200 to-indigo-300 bg-clip-text text-transparent">
            Translate JSON Files
            <br />
            in Seconds
          </h1>
          <p className="mt-5 text-base sm:text-lg text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            Effortlessly localize your app&apos;s nested JSON keys into 40+ languages while keeping every key, array, and structure intact.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/translate"
              className="inline-flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 px-7 py-3.5 text-sm sm:text-base font-semibold text-white shadow-lg shadow-indigo-500/25 transition"
            >
              <span>Start Translating</span>
              <ArrowRightIcon className="w-4 h-4" />
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex items-center rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-6 py-3.5 text-sm sm:text-base font-medium text-zinc-200 transition"
            >
              How It Works
            </a>
          </div>

          {/* Stats Bar */}
          <div className="mt-12 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-white/10 bg-zinc-900/50 px-4 py-3.5 backdrop-blur-xl"
              >
                <div className="text-xl sm:text-2xl font-bold text-white">{stat.value}</div>
                <div className="mt-0.5 text-[11px] uppercase tracking-wider text-zinc-400">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>

          {/* Live Example Preview */}
          <div className="mt-14 grid sm:grid-cols-2 gap-4 text-left max-w-4xl mx-auto">
            <div className="rounded-2xl border border-white/10 bg-zinc-900/70 overflow-hidden backdrop-blur-xl">
              <div className="flex items-center justify-between border-b border-white/10 bg-zinc-900/80 px-4 py-2.5">
                <span className="text-xs font-medium text-zinc-300">Source (English)</span>
                <span className="text-[11px] font-mono text-zinc-500">en.json</span>
              </div>
              <pre className="p-4 text-xs font-mono text-zinc-300 leading-relaxed overflow-x-auto">
{`{
  "nav": {
    "home": "Home",
    "pricing": "Pricing"
  },
  "hero": {
    "title": "Welcome to our app",
    "cta": "Get Started"
  }
}`}
              </pre>
            </div>

            <div className="rounded-2xl border border-emerald-500/20 bg-zinc-900/70 overflow-hidden backdrop-blur-xl">
              <div className="flex items-center justify-between border-b border-white/10 bg-zinc-900/80 px-4 py-2.5">
                <span className="text-xs font-medium text-emerald-300">Translated (Spanish)</span>
                <span className="text-[11px] font-mono text-zinc-500">translated_es.json</span>
              </div>
              <pre className="p-4 text-xs font-mono text-emerald-300/90 leading-relaxed overflow-x-auto">
{`{
  "nav": {
    "home": "Inicio",
    "pricing": "Precios"
  },
  "hero": {
    "title": "Bienvenido a nuestra app",
    "cta": "Comenzar"
  }
}`}
              </pre>
            </div>
          </div>
        </section>

        {/* About */}
        <section id="about" className="py-16 border-t border-white/10">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              About JSON Translator Studio
            </h2>
            <p className="mt-2 text-sm text-zinc-400 max-w-2xl mx-auto">
              A developer-focused localization workspace built to translate nested JSON, CSV, and image-extracted text into 40+ languages while keeping your structure intact.
            </p>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="py-16 border-t border-white/10">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Built for Developers &amp; Teams
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              Everything you need to localize your JSON files fast and accurately.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-white/10 bg-zinc-900/60 p-6 backdrop-blur-xl hover:border-white/20 transition"
                >
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl mb-4 ${item.color}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-semibold text-zinc-100">{item.title}</h3>
                  <p className="mt-1.5 text-xs text-zinc-400 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="py-16 border-t border-white/10">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">How It Works</h2>
            <p className="mt-2 text-sm text-zinc-400">
              Three simple steps from source file to localized JSON.
            </p>
          </div>

          <div className="grid sm:grid-cols-3 gap-5">
            {steps.map((s) => (
              <div
                key={s.step}
                className="rounded-2xl border border-white/10 bg-zinc-900/60 p-6 backdrop-blur-xl"
              >
                <span className="text-xs font-mono font-semibold text-indigo-400">
                  STEP {s.step}
                </span>
                <h3 className="mt-2 text-base font-semibold text-zinc-100">{s.title}</h3>
                <p className="mt-2 text-xs text-zinc-400 leading-relaxed">
                  {s.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Use Cases */}
        <section className="py-16 border-t border-white/10">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Works With Your Stack
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              Drop the exported JSON files straight into any modern i18n setup.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {useCases.map((uc) => (
              <div
                key={uc.framework}
                className="rounded-2xl border border-white/10 bg-zinc-900/60 p-5 backdrop-blur-xl"
              >
                <span className="text-[11px] font-mono text-indigo-300">{uc.library}</span>
                <h3 className="mt-1.5 text-sm font-semibold text-zinc-100">{uc.framework}</h3>
                <p className="mt-2 text-xs text-zinc-400 leading-relaxed">
                  {uc.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Popular Languages */}
        <section className="py-16 border-t border-white/10">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Popular Target Languages
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              And many more loaded dynamically—plus custom ISO code support.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 max-w-3xl mx-auto">
            {popularLanguages.map((lang) => (
              <span
                key={lang.code}
                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-zinc-900/70 px-3.5 py-1.5 text-xs text-zinc-200"
              >
                <span>{lang.name}</span>
                <span className="font-mono text-[11px] text-indigo-300">{lang.code}</span>
              </span>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="py-16 border-t border-white/10">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 max-w-4xl mx-auto">
            {faqs.map((faq) => (
              <div
                key={faq.q}
                className="rounded-2xl border border-white/10 bg-zinc-900/60 p-5 backdrop-blur-xl"
              >
                <h3 className="text-sm font-semibold text-zinc-100">{faq.q}</h3>
                <p className="mt-2 text-xs text-zinc-400 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>

          <div className="mt-14 text-center">
            <Link
              href="/translate"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition"
            >
              <span>Launch JSON Translator</span>
              <ArrowRightIcon className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10 bg-zinc-950/60 py-8 mt-8">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 text-xs text-zinc-500">
          <span>JSON Translator — i18n Localization Studio</span>
          <div className="flex items-center gap-5">
            <Link href="/" className="hover:text-zinc-300 transition">
              Home
            </Link>
            <Link href="/translate" className="hover:text-zinc-300 transition">
              Translator
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

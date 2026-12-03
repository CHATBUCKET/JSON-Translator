"use client";

export default function Logo({ className = "h-12 w-auto" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1300 245"
      role="img"
      aria-labelledby="logo-title logo-desc"
      className={className}
    >
      <title id="logo-title">JSON Translator Studio</title>
      <desc id="logo-desc">
        A modern developer logo combining JSON braces, a globe, and translation symbols.
      </desc>
      <defs>
        <linearGradient id="brand" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F43F5E" />
          <stop offset="0.5" stopColor="#FB923C" />
          <stop offset="1" stopColor="#10B981" />
        </linearGradient>
        <linearGradient id="word" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#F43F5E" />
          <stop offset="0.5" stopColor="#F59E0B" />
          <stop offset="1" stopColor="#10B981" />
        </linearGradient>
      </defs>

      <g transform="translate(24 24)">
        {/* Left & Right JSON Braces */}
        <path
          d="M77 12H57C40 12 31 22 31 40V75C31 91 24 99 10 103C24 107 31 115 31 131V166C31 184 40 194 57 194H77"
          fill="none"
          stroke="url(#brand)"
          strokeWidth="13"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M157 12H177C194 12 203 22 203 40V75C203 91 210 99 224 103C210 107 203 115 203 131V166C203 184 194 194 177 194H157"
          fill="none"
          stroke="url(#brand)"
          strokeWidth="13"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Globe */}
        <circle
          cx="117"
          cy="103"
          r="65"
          fill="none"
          stroke="var(--text-secondary, #64748B)"
          strokeWidth="5"
        />
        <path
          d="M52 103H182M117 38C96 57 86 79 86 103S96 149 117 168M117 38C138 57 148 79 148 103S138 149 117 168"
          fill="none"
          stroke="var(--text-secondary, #64748B)"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M62 75C96 89 138 89 172 75M62 131C96 117 138 117 172 131"
          fill="none"
          stroke="var(--text-secondary, #64748B)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* Translation Badges */}
        <rect
          x="53"
          y="30"
          width="48"
          height="42"
          rx="10"
          fill="#111827"
          stroke="url(#brand)"
          strokeWidth="3"
        />
        <text
          x="77"
          y="59"
          textAnchor="middle"
          fontFamily="Arial, sans-serif"
          fontSize="26"
          fontWeight="700"
          fill="#FFFFFF"
        >
          A
        </text>

        <rect
          x="133"
          y="134"
          width="48"
          height="42"
          rx="10"
          fill="#111827"
          stroke="url(#brand)"
          strokeWidth="3"
        />
        <text
          x="157"
          y="163"
          textAnchor="middle"
          fontFamily="Arial, sans-serif"
          fontSize="25"
          fontWeight="700"
          fill="#FFFFFF"
        >
          文
        </text>

        {/* Swap Arrows */}
        <path
          d="M100 13C120 -2 148 0 163 16M155 5L166 17L150 20"
          fill="none"
          stroke="#F43F5E"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M135 193C115 207 87 205 72 190M80 201L69 189L85 186"
          fill="none"
          stroke="#10B981"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Brand Wordmark */}
      <g transform="translate(275 0)">
        <text
          x="20"
          y="164"
          fontFamily="Arial, Helvetica, sans-serif"
          fontSize="108"
          fontWeight="800"
          letterSpacing="-1"
        >
          <tspan fill="var(--text-primary, #111827)">JSON </tspan>
          <tspan fill="url(#word)">Translator</tspan>
        </text>
      </g>
    </svg>
  );
}

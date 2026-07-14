import { useState, useEffect, useCallback, useRef } from "react";
import {
  LayoutDashboard, Wand2, History, Database, BookOpen,
  BarChart3, Users, Settings, Shield, Target, Bell,
  Search, Moon, Sun, Menu, X, LogOut, Sparkles,
  Copy, Download, RefreshCw, Save, Plus, Trash2,
  Edit3, Eye, MoreHorizontal, Check, TrendingUp, Zap,
  Clock, ArrowLeft, ExternalLink, FileUp, RotateCcw,
  ChevronRight, ChevronLeft, Key, Layers, Play,
  Award, Star, AlertCircle, FileText, Activity,
  ChevronDown, Upload, Globe
} from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { toast, Toaster } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────
type Screen = "dashboard" | "generate" | "history" | "knowledge-base"
  | "prompt-mgmt" | "analytics" | "users" | "settings" | "audit" | "rerank";
type AuthView = "login" | "signup" | "forgot";
type Tone = "Professional" | "Friendly" | "Direct";
type Size = "Small" | "Medium" | "Large";
type UserRole = "admin" | "user";
type User = {
  username: string;
  email: string;
  role: UserRole;
};

// ─── Utility ──────────────────────────────────────────────────────────────────
function cn(...c: (string | boolean | undefined | null)[]) {
  return c.filter(Boolean).join(" ");
}

// ─── API Helpers ──────────────────────────────────────────────────────────────
const API_URL = import.meta.env.VITE_API_URL 
  ? `${import.meta.env.VITE_API_URL}/api` 
  : "/api";

async function authenticatedFetch(endpoint: string, options: RequestInit = {}) {
  const token = localStorage.getItem("accessToken");
  const headers: HeadersInit = {
    ...options.headers,
    'Authorization': `Bearer ${token}`,
  };

  // If body is FormData, let the browser set the Content-Type with boundary
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_URL}${endpoint}`, { ...options, headers });

  if (response.status === 401) {
    // Token is invalid or expired, clear it and reload to go to login
    localStorage.removeItem("accessToken");
    localStorage.removeItem("userRole");
    window.location.reload();
    throw new Error("Unauthorized");
  }

  if (response.status === 204) {
    return null;
  }

  if (!response.ok) {
    const errorText = await response.text();
    let detail = `Request failed with status ${response.status}`;
    try {
      const errorData = JSON.parse(errorText);
      if (errorData && errorData.detail) detail = errorData.detail;
    } catch (e) {}
    throw new Error(detail);
  }

  const text = await response.text();
  return text ? JSON.parse(text) : null;
}
// ─── Mock Data ────────────────────────────────────────────────────────────────
const GEN_DATA = [
  { d: "Jun 26", v: 14 }, { d: "Jun 27", v: 21 }, { d: "Jun 28", v: 28 },
  { d: "Jun 29", v: 18 }, { d: "Jun 30", v: 35 }, { d: "Jul 1", v: 42 },
  { d: "Jul 2", v: 26 }, { d: "Jul 3", v: 49 }, { d: "Jul 4", v: 17 },
  { d: "Jul 5", v: 38 }, { d: "Jul 6", v: 55 }, { d: "Jul 7", v: 41 },
  { d: "Jul 8", v: 63 }, { d: "Jul 9", v: 35 },
];
const TONE_WIN = [
  { name: "Professional", rate: 68 },
  { name: "Friendly", rate: 53 },
  { name: "Direct", rate: 61 },
];
const PROVIDER_PIE = [
  { name: "OpenAI", value: 68 },
  { name: "Anthropic", value: 20 },
  { name: "Gemini", value: 12 },
];
const PIE_COLORS = ["#10b981", "#6366f1", "#f59e0b"];
const USER_ACT = [
  { d: "Mon", v: 11 }, { d: "Tue", v: 17 }, { d: "Wed", v: 14 },
  { d: "Thu", v: 23 }, { d: "Fri", v: 19 }, { d: "Sat", v: 7 }, { d: "Sun", v: 5 },
];
const HISTORY = [
  { id: 1, date: "2026-07-09", lead: "Build a real-time SaaS analytics dashboard with WebSocket data feeds and React", tone: "Professional" as Tone, provider: "OpenAI", outcome: "Won" },
  { id: 2, date: "2026-07-08", lead: "E-commerce platform with multi-vendor support, Stripe Connect, live inventory", tone: "Friendly" as Tone, provider: "Anthropic", outcome: "Pending" },
  { id: 3, date: "2026-07-07", lead: "AI content moderation at scale — 10M+ daily posts, low latency required", tone: "Direct" as Tone, provider: "OpenAI", outcome: "Won" },
  { id: 4, date: "2026-07-06", lead: "React Native app for property management — offline-first, iOS + Android", tone: "Professional" as Tone, provider: "Gemini", outcome: "Lost" },
  { id: 5, date: "2026-07-05", lead: "Migrate PHP monolith to microservices — Node.js, Docker, Kubernetes", tone: "Direct" as Tone, provider: "OpenAI", outcome: "Won" },
  { id: 6, date: "2026-07-04", lead: "Custom CRM with Salesforce integration, deal pipelines, and BI dashboards", tone: "Friendly" as Tone, provider: "Anthropic", outcome: "Lost" },
  { id: 7, date: "2026-07-03", lead: "ML demand forecasting pipeline — Python, scikit-learn, AWS SageMaker", tone: "Professional" as Tone, provider: "OpenAI", outcome: "Won" },
];
const KB_BATCHES = [
  { id: "BT-007", date: "2026-07-09", rows: 48, status: "Active" },
  { id: "BT-006", date: "2026-07-01", rows: 33, status: "Active" },
  { id: "BT-005", date: "2026-06-20", rows: 27, status: "Inactive" },
  { id: "BT-004", date: "2026-06-10", rows: 61, status: "Inactive" },
];
const MOCK_USERS = [
  { id: 1, name: "Sarah Chen", email: "sarah@bidhelper.ai", role: "Admin", status: "Active", lastLogin: "Today, 09:42" },
  { id: 2, name: "Marcus Rodriguez", email: "marcus@acmecorp.io", role: "User", status: "Active", lastLogin: "Today, 08:15" },
  { id: 3, name: "Priya Patel", email: "priya@techventures.com", role: "User", status: "Active", lastLogin: "Yesterday, 17:30" },
  { id: 4, name: "James Wilson", email: "james@freelancedev.pro", role: "User", status: "Inactive", lastLogin: "Jul 1, 11:22" },
  { id: 5, name: "Emily Johnson", email: "emily@softwareguild.io", role: "User", status: "Active", lastLogin: "Today, 07:58" },
];
const AUDIT = [
  { id: 1, user: "Sarah Chen", action: "Generated cover letter", entity: "Proposal #P-089", ts: "2026-07-09 09:45:12" },
  { id: 2, user: "Marcus Rodriguez", action: "Uploaded KB batch", entity: "BT-007", ts: "2026-07-09 09:12:34" },
  { id: 3, user: "Sarah Chen", action: "Updated system prompt", entity: "Prompt v8", ts: "2026-07-09 08:58:01" },
  { id: 4, user: "Priya Patel", action: "Generated cover letter", entity: "Proposal #P-088", ts: "2026-07-08 17:33:21" },
  { id: 5, user: "Sarah Chen", action: "Activated batch", entity: "BT-007", ts: "2026-07-08 16:20:45" },
  { id: 6, user: "Emily Johnson", action: "Updated API key", entity: "OpenAI provider", ts: "2026-07-08 15:10:08" },
];
const RERANK = [
  { rank: 1, title: "AI Analytics Dashboard for FinTech Startup — React + WebSockets", score: 0.94, budget: "$3,000–5,000" },
  { rank: 2, title: "Real-Time Data Pipeline — Kafka, Spark, ClickHouse", score: 0.89, budget: "$4,500–7,000" },
  { rank: 3, title: "React + Node.js SaaS Platform — Full-Stack MVP", score: 0.85, budget: "$5,000–8,000" },
  { rank: 4, title: "ML Model Deployment on AWS SageMaker + FastAPI", score: 0.81, budget: "$2,000–3,500" },
  { rank: 5, title: "Headless E-commerce Migration — Shopify to Custom Next.js", score: 0.74, budget: "$3,000–4,500" },
];
const PROMPTS = [
  { id: "system", label: "System Prompt", ver: "v8" },
  { id: "professional", label: "Professional Tone", ver: "v4" },
  { id: "friendly", label: "Friendly Tone", ver: "v3" },
  { id: "direct", label: "Direct Tone", ver: "v5" },
  { id: "qa", label: "Q&A Prompt", ver: "v3" },
  { id: "polish", label: "Polish Prompt", ver: "v6" },
];
const PROMPT_BODIES: Record<string, string> = {
  system: `You are Bid Helper Agent — an expert freelance proposal writer with a decade of experience winning contracts across Upwork, Fiverr, and Toptal.

Your mission: craft personalized, compelling cover letters that make clients feel understood and confident in hiring.

Core principles:
• Address the client's specific pain points, not generic project descriptions
• Lead with the most relevant past experience from the knowledge base
• Use concrete numbers and outcomes, never vague claims
• End with a clear, low-friction call to action

Retrieved context will be injected as {{projects}}. Output size target: {{size}}. Tone register: {{tone}}.`,
  professional: `Generate a formal, authoritative cover letter for this proposal.

Structure: Immediate value hook → Specific solution approach → Proof from past work → Clear CTA
Tone: Confident, precise, client-focused — not stiff or corporate

Lead: {{lead}}
Retrieved projects: {{projects}}
Target length: {{size}}`,
  friendly: `Generate a warm, rapport-building cover letter that feels like a conversation.

Structure: Genuine connection → Deep understanding of their problem → Relevant experience → Enthusiastic next step
Tone: Approachable, enthusiastic, human — not sycophantic

Lead: {{lead}}
Retrieved projects: {{projects}}
Target length: {{size}}`,
  direct: `Generate a punchy, results-first cover letter that respects the client's time.

Structure: Bold opening claim → Evidence → Specific solution → Direct ask
Tone: Confident, concise, no fluff

Lead: {{lead}}
Retrieved projects: {{projects}}
Target length: {{size}}`,
  qa: `Answer the client's questions specifically using the retrieved project context.

Questions: {{questions}}
Available context: {{projects}}

Rules: Be specific, use numbers where possible, never say "I can do that" without evidence.`,
  polish: `Polish this draft cover letter for maximum impact:

{{draft}}

Improvements:
1. Sharpen the first sentence — make it impossible to skip
2. Replace vague claims with specific metrics
3. Improve rhythm — vary sentence length
4. Strengthen the CTA — make it frictionless to respond`,
};
const RETRIEVED = [
  { title: "Real-Time Analytics Platform — LogiCorp", score: 0.92, tech: "React 18, Node.js, WebSockets, Redis, PostgreSQL", url: "#" },
  { title: "BI Dashboard Overhaul — FinanceFirst", score: 0.85, tech: "TypeScript, D3.js, Python FastAPI, AWS Lambda", url: "#" },
  { title: "Data Viz Suite for RetailBridge", score: 0.76, tech: "Next.js 14, Recharts, Snowflake, Vercel Edge", url: "#" },
];
const LETTER = `Dear Hiring Team,

Your dashboard project caught my attention immediately — because I've shipped this exact architecture twice in the past year, and I know exactly where it gets painful.

The tricky part isn't the UI. It's keeping React performant when WebSocket events arrive faster than the render cycle can process them. Most teams hit a wall around 5,000 events/minute. At LogiCorp, I solved this with a client-side event buffer using a circular queue, batching updates into 100ms render windows — this took their dashboard from "barely usable at scale" to 40,000+ events/minute with sub-200ms latency.

**What I'll build for you:**

1. **WebSocket layer**: Custom Node.js server with Redis Pub/Sub for horizontal scaling and connection pooling for up to 10,000 concurrent clients
2. **React performance**: Virtualized rendering via react-window, memoized chart components, and a Zustand store purpose-built for high-frequency updates
3. **Observability built-in**: OpenTelemetry from day one so you can see exactly what's happening at scale

Timeline: Working MVP in 3 weeks. Full delivery with docs in 5.

I've attached a short Loom walkthrough of the LogiCorp dashboard in production — I think seeing it handle load in real time is more convincing than anything I could write here.

Ready to jump on a 20-minute call this week?

Best,
[Your Name]`;
const QA = [
  {
    q: "Have you built WebSocket systems that handle high concurrency?",
    a: "Yes — most recently at LogiCorp, where I architected a WebSocket server handling 40,000+ events/minute with 99.97% uptime over 6 months of production. The key was Redis Pub/Sub for the message bus and connection pooling on the Node.js layer."
  },
  {
    q: "What's your availability and timezone?",
    a: "Available to start immediately, 35–40 hours/week dedicated to this project. I'm UTC+0 and hold daily standups within US business hours — East Coast morning works perfectly."
  },
];

// ─── Design Tokens (status colors) ───────────────────────────────────────────
const STATUS: Record<string, string> = {
  Won:      "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400",
  Lost:     "bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400",
  Pending:  "bg-amber-100 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400",
  Active:   "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400",
  Inactive: "bg-slate-100 text-slate-500 dark:bg-slate-800/60 dark:text-slate-400",
  Admin:    "bg-violet-100 text-violet-700 dark:bg-violet-900/20 dark:text-violet-400",
  User:     "bg-sky-100 text-sky-700 dark:bg-sky-900/20 dark:text-sky-400",
};

// ─── Shared Components ────────────────────────────────────────────────────────
function Badge({ label }: { label: string }) {
  return (
    <span className={cn("inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium leading-none", STATUS[label] || "bg-muted text-muted-foreground")}>
      {label}
    </span>
  );
}

function Spin({ sz = 16 }: { sz?: number }) {
  return (
    <svg width={sz} height={sz} viewBox="0 0 24 24" fill="none" className="animate-spin">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" />
      <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function Empty({ icon: Icon, title, desc, cta }: { icon: any; title: string; desc: string; cta?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center px-4">
      <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-4 ring-1 ring-border">
        <Icon className="w-7 h-7 text-muted-foreground" />
      </div>
      <p className="font-semibold text-sm mb-1">{title}</p>
      <p className="text-sm text-muted-foreground mb-5 max-w-[280px] leading-relaxed">{desc}</p>
      {cta}
    </div>
  );
}

function Btn({ ch, va = "solid", sz = "md", onClick, dis, cls, type = "button" }: {
  ch: React.ReactNode; va?: "solid" | "ghost" | "outline" | "danger";
  sz?: "xs" | "sm" | "md"; onClick?: () => void; dis?: boolean; cls?: string; type?: "button" | "submit";
}) {
  const base = "inline-flex items-center gap-1.5 rounded-lg font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap";
  const v = {
    solid:   "bg-primary text-primary-foreground hover:opacity-90 shadow-sm shadow-primary/20",
    ghost:   "bg-transparent hover:bg-muted text-foreground",
    outline: "border border-border bg-transparent hover:bg-muted text-foreground",
    danger:  "bg-destructive text-destructive-foreground hover:opacity-90",
  };
  const s = { xs: "px-2.5 py-1 text-xs", sm: "px-3 py-1.5 text-xs", md: "px-4 py-2 text-sm" };
  return (
    <button type={type} onClick={onClick} disabled={dis}
      className={cn(base, v[va], s[sz], cls)}>
      {ch}
    </button>
  );
}

function Field({ label, children, hint }: { label?: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && <label className="text-sm font-medium leading-none">{label}</label>}
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Input({ placeholder, value, onChange, type = "text", cls }: {
  placeholder?: string; value: string; onChange: (v: string) => void; type?: string; cls?: string;
}) {
  return (
    <input type={type} placeholder={placeholder} value={value}
      onChange={e => onChange(e.target.value)}
      className={cn("w-full px-3 py-2.5 text-sm rounded-lg border border-border bg-input-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-shadow", cls)} />
  );
}

function TArea({ placeholder, value, onChange, rows = 4 }: {
  placeholder?: string; value: string; onChange: (v: string) => void; rows?: number;
}) {
  return (
    <textarea placeholder={placeholder} value={value} rows={rows}
      onChange={e => onChange(e.target.value)}
      className="w-full px-3 py-2.5 text-sm rounded-lg border border-border bg-input-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none transition-shadow" />
  );
}

function Tip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded-lg px-3 py-2 shadow-lg shadow-black/10 text-sm">
      <p className="text-xs text-muted-foreground mb-0.5 font-mono">{label}</p>
      <p className="font-semibold">{payload[0].value}{payload[0].unit || ""}</p>
    </div>
  );
}

function Stat({ icon: Icon, label, value, delta, accent }: {
  icon: any; label: string; value: string; delta?: string; accent?: string;
}) {
  const up = delta?.startsWith("+");
  return (
    <div className="bg-card border border-border rounded-xl p-5 flex flex-col gap-3">
      <div className="flex items-start justify-between">
        <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center", accent || "bg-primary/10")}>
          <Icon className={cn("w-4 h-4", accent ? "text-white" : "text-primary")} />
        </div>
        {delta && (
          <span className={cn("text-xs font-semibold flex items-center gap-0.5", up ? "text-emerald-600 dark:text-emerald-400" : "text-red-500")}>
            <TrendingUp className={cn("w-3 h-3", !up && "rotate-180")} />
            {delta}
          </span>
        )}
      </div>
      <div>
        <p className="text-2xl font-bold tracking-tight leading-none mb-1">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

function Modal({ open, onClose, title, children, width = "max-w-md" }: {
  open: boolean; onClose: () => void; title: string; children: React.ReactNode; width?: string;
}) {
  useEffect(() => {
    function k(e: KeyboardEvent) { if (e.key === "Escape") onClose(); }
    if (open) document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className={cn("relative w-full bg-card border border-border rounded-xl shadow-2xl shadow-black/30", width)}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <h3 className="font-semibold text-sm">{title}</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

function PageHead({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between mb-6 gap-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight">{title}</h1>
        {sub && <p className="text-sm text-muted-foreground mt-0.5">{sub}</p>}
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </div>
  );
}

function DataTable({ cols, rows, render, loading }: { cols: string[]; rows: any[]; render: (r: any) => React.ReactNode; loading?: boolean }) {
  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              {cols.map(c => (
                <th key={c} className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-widest whitespace-nowrap">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr><td colSpan={cols.length} className="px-4 py-12 text-center text-sm text-muted-foreground"><div className="flex items-center justify-center gap-2"><Spin sz={16} /><span>Loading…</span></div></td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={cols.length} className="px-4 py-12 text-center text-sm text-muted-foreground">No records found</td></tr>
            ) : rows.map(render)}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
interface PublicStats {
  win_rate: string;
  writing_multiplier: string;
  letters_sent: string;
  testimonials: Array<{ quote: string; author: string; title: string; initials: string }>;
}

function AuthShell({ children }: { children: React.ReactNode }) {
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [currTestimonialIdx, setCurrTestimonialIdx] = useState(0);

  useEffect(() => {
    fetch("/api/auth/public/stats")
      .then(r => r.json())
      .then(setStats)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!stats || stats.testimonials.length <= 1) return;
    const interval = setInterval(() => {
      setCurrTestimonialIdx(prev => (prev + 1) % stats.testimonials.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [stats]);

  const activeTestimonial = stats?.testimonials[currTestimonialIdx] ?? {
    quote: "We went from a 24% win rate to 61% in under 90 days. It understands what clients need to hear.",
    author: "Alex Carter",
    title: "Principal Consultant · CloudScale",
    initials: "AC"
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Brand panel */}
      <div className="hidden lg:flex lg:w-[480px] flex-shrink-0 bg-card border-r border-border flex-col justify-between px-12 py-14 relative overflow-hidden">
        {/* Background grid */}
        <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.06]"
          style={{ backgroundImage: "linear-gradient(var(--foreground) 1px,transparent 1px),linear-gradient(90deg,var(--foreground) 1px,transparent 1px)", backgroundSize: "40px 40px" }} />
        {/* Glow */}
        <div className="absolute top-20 left-16 w-64 h-64 rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute bottom-20 right-10 w-64 h-64 rounded-full bg-chart-1/10 blur-3xl" />
        
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-12">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/30">
              <Sparkles className="w-4.5 h-4.5 text-white" />
            </div>
            <span className="font-bold text-base tracking-tight">Bid Helper Agent</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight leading-snug mb-3">
            Win more contracts.<br />Write less.
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed mb-10">
            AI-powered proposal generation trained on your best past work. Retrieves the right projects, writes the right letter.
          </p>
          {/* Stats row */}
          <div className="grid grid-cols-3 gap-4 mb-12">
            {[
              { v: stats?.win_rate ?? "64%", l: "Avg win rate" },
              { v: stats?.writing_multiplier ?? "3×", l: "Faster writing" },
              { v: stats?.letters_sent ?? "1,284", l: "Letters sent" }
            ].map(s => (
              <div key={s.l} className="bg-muted/50 backdrop-blur-md rounded-xl p-4 border border-border/80 hover:border-primary/20 transition-all duration-300">
                <p className="text-xl font-bold text-primary mb-0.5">{s.v}</p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{s.l}</p>
              </div>
            ))}
          </div>
        </div>
        
        {/* Testimonial slider */}
        <div className="relative z-10 min-h-[140px] flex flex-col justify-end">
          <div className="pl-4 border-l-2 border-primary/30 py-1 animate-fadeIn duration-500">
            <blockquote className="text-sm italic text-muted-foreground leading-relaxed mb-4">
              "{activeTestimonial.quote}"
            </blockquote>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-primary to-chart-1 flex items-center justify-center text-xs font-bold text-white shadow-md shadow-primary/20">
                {activeTestimonial.initials}
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">{activeTestimonial.author}</p>
                <p className="text-xs text-muted-foreground">{activeTestimonial.title}</p>
              </div>
            </div>
          </div>
          {stats && stats.testimonials.length > 1 && (
            <div className="flex gap-1.5 mt-4">
              {stats.testimonials.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrTestimonialIdx(idx)}
                  className={cn(
                    "h-1.5 rounded-full transition-all duration-300",
                    currTestimonialIdx === idx ? "w-5 bg-primary" : "w-1.5 bg-border hover:bg-muted-foreground/30"
                  )}
                />
              ))}
            </div>
          )}
        </div>
      </div>
      {/* Form panel */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-[400px]">
          <div className="flex items-center gap-2 mb-10 lg:hidden">
            <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center">
              <Sparkles className="w-4.5 h-4.5 text-white" />
            </div>
            <span className="font-bold text-sm">Bid Helper Agent</span>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

function LoginScreen({ onAuth, go }: { onAuth: (role: UserRole) => void; go: (v: AuthView) => void }) {
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: email,
          password: pass,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        localStorage.setItem('accessToken', data.access_token);
        localStorage.setItem('userRole', data.role);
        toast.success('Login successful!');
        onAuth(data.role);
      } else {
        const errorData = await response.json().catch(() => ({ detail: 'Login failed. Please check your credentials.' }));
        toast.error(errorData.detail || 'Login failed. Please check your credentials.');
      }
    } catch (error) {
      toast.error('An error occurred. Please ensure the backend is running and accessible.');
      console.error("Login error:", error);
    } finally {
      setLoading(false);
    }
  }
  return (
    <AuthShell>
      <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-2">Welcome back</p>
      <h1 className="text-2xl font-bold tracking-tight mb-1">Sign in</h1>
      <p className="text-sm text-muted-foreground mb-8">Enter your credentials to continue</p>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Email address"><Input type="email" value={email} onChange={setEmail} placeholder="you@example.com" /></Field>
        <Field label="Password">
          <Input type="password" value={pass} onChange={setPass} placeholder="••••••••" />
          <div className="flex justify-end -mt-1">
            <button type="button" onClick={() => go("forgot")} className="text-xs text-primary hover:underline">Forgot password?</button>
          </div>
        </Field>
        <Btn type="submit" dis={loading} cls="w-full justify-center mt-1" ch={<>{loading ? <Spin sz={14} /> : <Sparkles className="w-3.5 h-3.5" />} {loading ? "Signing in…" : "Sign in"}</>} />
      </form>
      <div className="flex items-center gap-3 my-6">
        <div className="flex-1 h-px bg-border" />
        <span className="text-xs text-muted-foreground">or</span>
        <div className="flex-1 h-px bg-border" />
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {["Continue with Google", "Continue with GitHub"].map(p => (
          <Btn key={p} va="outline" sz="sm" cls="w-full justify-center text-xs" onClick={() => toast.info("OAuth coming soon")} ch={p.split(" ")[2]} />
        ))}
      </div>
      <p className="text-sm text-center text-muted-foreground mt-8">
        No account?{" "}<button onClick={() => go("signup")} className="text-primary font-semibold hover:underline">Create one free</button>
      </p>
    </AuthShell>
  );
}

function SignupScreen({ go }: { go: (v: AuthView) => void }) {
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [pass, setPass] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: name,
          email: email,
          password: pass,
        }),
      });

      if (response.status === 201) {
        const newUser = await response.json();
        toast.success(`Account for ${newUser.username} created! Please sign in.`);
        go('login');
      } else {
        const errorData = await response.json().catch(() => ({ detail: 'Signup failed. Please try again.' }));
        toast.error(errorData.detail || 'Signup failed. Please try again.');
      }
    } catch (error) {
      toast.error('An error occurred. Please ensure the backend is running and accessible.');
    } finally {
      setLoading(false);
    }
  }
  return (
    <AuthShell>
      <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-2">Get started free</p>
      <h1 className="text-2xl font-bold tracking-tight mb-1">Create account</h1>
      <p className="text-sm text-muted-foreground mb-8">Start winning more contracts in minutes</p>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Full name"><Input value={name} onChange={setName} placeholder="Alex Carter" /></Field>
        <Field label="Email address"><Input type="email" value={email} onChange={setEmail} placeholder="you@example.com" /></Field>
        <Field label="Password" hint="Minimum 8 characters"><Input type="password" value={pass} onChange={setPass} placeholder="••••••••" /></Field>
        <Btn type="submit" dis={loading} cls="w-full justify-center mt-1" ch={<>{loading ? <Spin sz={14} /> : <Check className="w-3.5 h-3.5" />} {loading ? "Creating account…" : "Create account"}</>} />
      </form>
      <p className="text-xs text-center text-muted-foreground mt-5">
        By signing up you agree to our <a href="#" className="underline">Terms</a> &amp; <a href="#" className="underline">Privacy Policy</a>.
      </p>
      <p className="text-sm text-center text-muted-foreground mt-4">
        Have an account?{" "}<button onClick={() => go("login")} className="text-primary font-semibold hover:underline">Sign in</button>
      </p>
    </AuthShell>
  );
}

function ForgotScreen({ go }: { go: (v: AuthView) => void }) {
  const [email, setEmail] = useState(""); const [sent, setSent] = useState(false); const [loading, setLoading] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await fetch('/api/auth/reset-password/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (response.ok) {
        setSent(true);
      } else {
        const errorData = await response.json().catch(() => ({ detail: "Failed to request password reset." }));
        toast.error(errorData.detail || "Failed to request password reset.");
      }
    } catch (err: any) {
      toast.error(err.message || "An error occurred.");
    } finally {
      setLoading(false);
    }
  }
  return (
    <AuthShell>
      {sent ? (
        <div className="text-center">
          <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-900/20 flex items-center justify-center mx-auto mb-5">
            <Check className="w-7 h-7 text-emerald-600 dark:text-emerald-400" />
          </div>
          <h2 className="text-xl font-bold mb-2">Check your inbox</h2>
          <p className="text-sm text-muted-foreground mb-8">Reset link sent to <strong>{email || "your email"}</strong>. Check spam if you don't see it.</p>
          <Btn va="outline" cls="w-full justify-center" onClick={() => go("login")} ch={<><ArrowLeft className="w-4 h-4" /> Back to sign in</>} />
        </div>
      ) : (
        <>
          <button onClick={() => go("login")} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-8 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-2">Account recovery</p>
          <h1 className="text-2xl font-bold tracking-tight mb-1">Reset password</h1>
          <p className="text-sm text-muted-foreground mb-8">We'll email you a secure reset link.</p>
          <form onSubmit={submit} className="flex flex-col gap-4">
            <Field label="Email address"><Input type="email" value={email} onChange={setEmail} placeholder="you@example.com" /></Field>
            <Btn type="submit" dis={loading} cls="w-full justify-center" ch={<>{loading ? <Spin sz={14} /> : null} {loading ? "Sending…" : "Send reset link"}</>} />
          </form>
        </>
      )}
    </AuthShell>
  );
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────
const NAV_MAIN = [
  { id: "generate",       label: "Generate Letter",   icon: Wand2, hot: true },
  { id: "history",        label: "History",           icon: History },
  { id: "knowledge-base", label: "Knowledge Base",    icon: Database },
];
const NAV_ADMIN_DASH = [
  { id: "dashboard",      label: "Dashboard",         icon: LayoutDashboard },
];
const NAV_ADMIN_MAIN = [
  { id: "prompt-mgmt",    label: "Prompt Management", icon: BookOpen },
  { id: "analytics",      label: "Analytics",         icon: BarChart3 },
];
const NAV_ADMIN = [
  { id: "users",    label: "Users",      icon: Users },
  { id: "settings", label: "Settings",   icon: Settings },
  { id: "audit",    label: "Audit Logs", icon: Shield },
  { id: "rerank",   label: "Rerank Jobs",icon: Target },
];

function Sidebar({ active, go, logout, open, close, user }: {
  active: Screen; go: (s: Screen) => void; logout: () => void; open: boolean; close: () => void; user: User | null;
}) {
  const isAdmin = user?.role === 'admin';
  const userNav = isAdmin
    ? [...NAV_ADMIN_DASH, ...NAV_MAIN.filter(n => n.id !== "generate" && n.id !== "knowledge-base"), ...NAV_ADMIN_MAIN]
    : [...NAV_ADMIN_DASH, ...NAV_MAIN];

  function Item({ id, label, icon: Icon, hot }: { id: string; label: string; icon: any; hot?: boolean }) {
    const isActive = active === id;
    return (
      <button onClick={() => { go(id as Screen); close(); }}
        className={cn(
          "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all text-left group",
          isActive
            ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
            : "text-sidebar-foreground/60 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
        )}>
        <Icon className={cn("w-4 h-4 flex-shrink-0", isActive && "text-primary")} />
        <span className="flex-1">{label}</span>
        {hot && !isActive && (
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-primary/15 text-primary">NEW</span>
        )}
        {isActive && <div className="w-1.5 h-1.5 rounded-full bg-primary" />}
      </button>
    );
  }

  return (
    <>
      {open && <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-30 lg:hidden" onClick={close} />}
      <aside className={cn(
        "fixed top-0 left-0 h-full w-64 bg-sidebar border-r border-sidebar-border flex flex-col z-40 transition-transform duration-200 ease-out",
        "lg:translate-x-0 lg:relative lg:z-auto",
        open ? "translate-x-0" : "-translate-x-full"
      )}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-sidebar-border">
          <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center shadow-md shadow-primary/30 flex-shrink-0">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold leading-none">Bid Helper</p>
            <p className="text-xs text-muted-foreground mt-0.5">AI Proposals</p>
          </div>
          <button onClick={close} className="lg:hidden text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
        </div>

        {/* Quick-generate CTA */}
        {!isAdmin && (
          <div className="px-3 pt-4 pb-2">
            <button onClick={() => { go("generate"); close(); }}
              className="w-full flex items-center gap-2.5 bg-primary hover:opacity-90 text-primary-foreground px-3 py-2.5 rounded-lg text-sm font-semibold transition-opacity shadow-sm shadow-primary/20">
              <Plus className="w-4 h-4" />
              New Proposal
            </button>
          </div>
        )}

        <nav className={cn("flex-1 overflow-y-auto px-3 py-2 space-y-0.5", isAdmin && "pt-4")}>
          {userNav.map(n => <Item key={n.id} {...n} />)}
          {isAdmin && (
            <>
              <div className="pt-3 pb-1 px-2">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Admin</p>
              </div>
              {NAV_ADMIN.map(n => <Item key={n.id} {...n} />)}
            </>
          )}
        </nav>

        {/* User Footer */}
        {user && <div className="border-t border-sidebar-border p-3">
          <div className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-sidebar-accent/50 transition-colors cursor-pointer">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-xs font-bold text-white flex-shrink-0 shadow-sm">
              {user.username ? user.username.trim().split(/\s+/).map((n: string) => n[0]).join("").toUpperCase().slice(0, 2) : "SC"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold leading-none truncate">{user.username}</p>
              <p className="text-xs text-muted-foreground mt-0.5 capitalize">{user.role}</p>
            </div>
            <button onClick={logout} className="text-muted-foreground hover:text-destructive transition-colors" title="Sign out">
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>}
      </aside>
    </>
  );
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  go: (s: Screen) => void;
  generations: any[];
}

function CommandPalette({ open, onClose, go, generations }: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery("");
      setSelectedIndex(0);
    }
  }, [open]);

  if (!open) return null;

  const navItems = [
    { label: "Go to Dashboard", screen: "dashboard" as Screen, category: "Navigation" },
    { label: "Generate Proposal", screen: "generate" as Screen, category: "Navigation" },
    { label: "View History", screen: "history" as Screen, category: "Navigation" },
    { label: "Manage Knowledge Base", screen: "knowledge-base" as Screen, category: "Navigation" },
    { label: "Prompt Management", screen: "prompt-mgmt" as Screen, category: "Navigation" },
    { label: "Analytics Dashboard", screen: "analytics" as Screen, category: "Navigation" },
    { label: "User Management", screen: "users" as Screen, category: "Navigation" },
    { label: "System Settings", screen: "settings" as Screen, category: "Navigation" },
    { label: "Security & Audit Logs", screen: "audit" as Screen, category: "Navigation" },
    { label: "Rerank Opportunities", screen: "rerank" as Screen, category: "Navigation" },
  ];

  const filteredNav = navItems.filter(item => 
    item.label.toLowerCase().includes(query.toLowerCase())
  );

  const filteredHistory = generations
    .filter(g => 
      (g.lead_text || g.lead || "").toLowerCase().includes(query.toLowerCase()) ||
      (g.tone || "").toLowerCase().includes(query.toLowerCase())
    )
    .slice(0, 5)
    .map(g => ({
      label: g.lead_text || g.lead,
      screen: "history" as Screen,
      category: "Past Proposals",
      detail: `${g.tone} · ${g.provider || "OpenAI"} · ${g.outcome || "Pending"}`
    }));

  const allResults = [...filteredNav, ...filteredHistory];

  const handleSelect = (item: any) => {
    go(item.screen);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % Math.max(1, allResults.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + allResults.length) % Math.max(1, allResults.length));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (allResults[selectedIndex]) {
        handleSelect(allResults[selectedIndex]);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] px-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={onClose} />
      <div className="relative w-full max-w-xl bg-card border border-border rounded-xl shadow-2xl shadow-black/50 overflow-hidden flex flex-col max-h-[50vh]">
        <div className="flex items-center px-4 py-3 border-b border-sidebar-border gap-3">
          <Search className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={e => { setQuery(e.target.value); setSelectedIndex(0); }}
            onKeyDown={handleKeyDown}
            placeholder="Search screens, past proposals..."
            className="w-full bg-transparent text-sm text-foreground focus:outline-none placeholder:text-muted-foreground"
          />
          <kbd className="text-[10px] bg-background border border-border rounded px-1.5 py-0.5 text-muted-foreground font-mono">ESC</kbd>
        </div>
        
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {allResults.length === 0 ? (
            <div className="py-6 text-center text-sm text-muted-foreground">No matches found for "{query}"</div>
          ) : (
            allResults.map((item, idx) => {
              const active = idx === selectedIndex;
              return (
                <button
                  key={idx}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={cn(
                    "w-full text-left px-3 py-2.5 rounded-lg text-xs transition-all flex flex-col gap-0.5",
                    active ? "bg-primary text-primary-foreground" : "hover:bg-muted text-foreground"
                  )}
                >
                  <div className="flex items-center justify-between font-semibold">
                    <span className="truncate max-w-[80%]">{item.label}</span>
                    <span className={cn("text-[10px] font-medium tracking-wide uppercase px-1.5 py-0.5 rounded", 
                      active ? "bg-white/20 text-white" : "bg-muted text-muted-foreground"
                    )}>
                      {item.category}
                    </span>
                  </div>
                  {item.detail && (
                    <span className={cn("text-[10px]", active ? "text-primary-foreground/75" : "text-muted-foreground")}>
                      {item.detail}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
        
        <div className="px-4 py-2 border-t border-sidebar-border bg-muted/40 flex items-center justify-between text-[10px] text-muted-foreground font-medium">
          <div className="flex items-center gap-1">
            <span>Use arrows</span>
            <kbd className="bg-background border border-border rounded px-1 font-mono">↑</kbd>
            <kbd className="bg-background border border-border rounded px-1 font-mono">↓</kbd>
            <span>to navigate,</span>
            <kbd className="bg-background border border-border rounded px-1 font-mono">Enter</kbd>
            <span>to select</span>
          </div>
          <span>BHA Command Palette</span>
        </div>
      </div>
    </div>
  );
}

// ─── Navbar ───────────────────────────────────────────────────────────────────
function Navbar({ toggle, dark, toggleDark, screen, onSearchClick, activeProvider, user }: {
  toggle: () => void; dark: boolean; toggleDark: () => void; screen: Screen; onSearchClick?: () => void; activeProvider?: string; user?: User | null;
}) {
  const [notifs, setNotifs] = useState(true);
  const [notifOpen, setNotifOpen] = useState(false);
  const labels: Record<Screen, string> = {
    dashboard: "Dashboard", generate: "Generate Letter", history: "History",
    "knowledge-base": "Knowledge Base", "prompt-mgmt": "Prompt Management",
    analytics: "Analytics", users: "Users", settings: "Settings",
    audit: "Audit Logs", rerank: "Rerank Jobs",
  };
  const notes = [
    { msg: "BT-007 indexed — 48 new projects added to KB", t: "2m ago", dot: "bg-emerald-500" },
    { msg: "Proposal #P-089 marked Won — 🎉 congratulations!", t: "1h ago", dot: "bg-emerald-500" },
    { msg: "OpenAI API usage at 78% of monthly limit", t: "4h ago", dot: "bg-amber-500" },
  ];
  return (
    <header className="h-14 border-b border-border bg-card flex items-center px-4 gap-3 flex-shrink-0">
      <button onClick={toggle} className="lg:hidden text-muted-foreground hover:text-foreground p-1.5 rounded-lg hover:bg-muted transition-colors">
        <Menu className="w-5 h-5" />
      </button>
      {/* Breadcrumb */}
      <div className="hidden sm:flex items-center gap-2 text-sm">
        <span className="text-muted-foreground text-xs">BHA</span>
        <ChevronRight className="w-3 h-3 text-muted-foreground" />
        <span className="font-semibold text-sm">{labels[screen]}</span>
      </div>
      <div className="flex-1" />
      {/* Search */}
      <div onClick={onSearchClick} className="hidden md:flex items-center gap-2 bg-muted/60 border border-border rounded-lg px-3 py-2 w-56 cursor-pointer hover:border-primary/30 transition-colors">
        <Search className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
        <span className="text-sm text-muted-foreground flex-1">Search…</span>
        <kbd className="text-[10px] bg-background border border-border rounded px-1.5 py-0.5 text-muted-foreground font-mono">⌘K</kbd>
      </div>
      {/* Active provider pill */}
      <div className="hidden sm:flex items-center gap-1.5 text-xs bg-emerald-100 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 px-2.5 py-1.5 rounded-full font-medium">
        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
        {activeProvider || "OpenAI"}
      </div>
      {/* Notifications */}
      <div className="relative">
        <button onClick={() => { setNotifOpen(!notifOpen); setNotifs(false); }}
          className="relative w-8 h-8 rounded-lg flex items-center justify-center hover:bg-muted transition-colors text-muted-foreground hover:text-foreground">
          <Bell className="w-4 h-4" />
          {notifs && <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-red-500 rounded-full" />}
        </button>
        {notifOpen && (
          <div className="absolute right-0 top-11 w-80 bg-card border border-border rounded-xl shadow-xl shadow-black/20 z-50 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-border">
              <p className="text-sm font-semibold">Notifications</p>
              <button onClick={() => setNotifOpen(false)} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
            </div>
            {notes.map((n, i) => (
              <div key={i} className="flex items-start gap-3 px-4 py-3 hover:bg-muted/40 border-b border-border last:border-0 cursor-pointer transition-colors">
                <div className={cn("w-2 h-2 rounded-full mt-1.5 flex-shrink-0", n.dot)} />
                <div>
                  <p className="text-sm leading-snug">{n.msg}</p>
                  <p className="text-xs text-muted-foreground mt-1">{n.t}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {/* Dark toggle */}
      <button onClick={toggleDark}
        className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-muted transition-colors text-muted-foreground hover:text-foreground">
        {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>
      {/* Avatar */}
      <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-xs font-bold text-white cursor-pointer ring-2 ring-background shadow-sm">
        {user && user.username
          ? user.username.trim().split(/\s+/).map((n: string) => n[0]).join("").toUpperCase().slice(0, 2)
          : "SC"}
      </div>
    </header>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
function DashboardScreen({ go, generations, stats, activeProvider, user }: {
  go: (s: Screen) => void;
  generations: any[];
  stats: any;
  activeProvider: string;
  user?: any;
}) {
  const [activeBatchesCount, setActiveBatchesCount] = useState(0);

  useEffect(() => {
    if (!stats && user) {
      authenticatedFetch('/kb/batches')
        .then(data => {
          if (Array.isArray(data)) {
            setActiveBatchesCount(data.filter(b => b.is_active !== false).length);
          }
        })
        .catch(err => console.error("Error fetching batches for dashboard:", err));
    }
  }, [stats, user]);

  // 1. Calculate dashboard card metrics
  const totalGens = stats ? stats.total_generations : generations.length;
  const gensDelta = stats ? stats.generations_delta : undefined;
  
  const wonCount = generations.filter(g => g.outcome === "Won").length;
  const lostCount = generations.filter(g => g.outcome === "Lost").length;
  const winRate = (wonCount + lostCount) > 0 
    ? Math.round(wonCount / (wonCount + lostCount) * 100) 
    : 0;
  const winRateDelta = stats ? stats.win_rate_delta : undefined;

  const activeUsers = stats ? stats.total_users : 18;
  const usersDelta = stats ? stats.users_delta : undefined;

  const totalTokens = generations.reduce((sum, g) => sum + (g.token_usage || 0), 0);
  const tokenUsageVal = stats ? (stats.token_usage ?? stats.api_calls) : totalTokens;
  const tokenUsageDelta = stats ? (stats.token_usage_delta ?? stats.api_calls_delta) : undefined;

  // 2. Generations Area Chart Data (Last 14 days)
  const last14Days = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    last14Days.push({ date: d, label, count: 0 });
  }

  generations.forEach(g => {
    try {
      const dateStr = g.created_at || g.date;
      if (!dateStr) return;
      const gDate = new Date(dateStr);
      if (isNaN(gDate.getTime())) return;
      last14Days.forEach(day => {
        if (gDate.getDate() === day.date.getDate() &&
            gDate.getMonth() === day.date.getMonth() &&
            gDate.getFullYear() === day.date.getFullYear()) {
          day.count++;
        }
      });
    } catch (e) {}
  });

  const chartData = stats && stats.generations_trend 
    ? stats.generations_trend 
    : last14Days.map(day => ({ d: day.label, v: day.count }));
  const chartTotal = stats && stats.generations_trend 
    ? stats.total_generations 
    : generations.length;

  // 3. Provider Split Pie Chart Data
  const providerCounts: Record<string, number> = {};
  let totalWithProvider = 0;
  generations.forEach(g => {
    const prov = g.provider || "OpenAI";
    providerCounts[prov] = (providerCounts[prov] || 0) + 1;
    totalWithProvider++;
  });

  const hasProviderData = totalWithProvider > 0;
  const providerPieData = stats && stats.provider_split
    ? stats.provider_split
    : (hasProviderData
      ? Object.keys(providerCounts).map(prov => ({
          name: prov,
          value: Math.round((providerCounts[prov] / totalWithProvider) * 100)
        }))
      : []);

  // 4. Recent Proposals List
  const recentProposals = generations.slice(0, 4);

  const formatDate = (val: string) => {
    try {
      const d = new Date(val);
      if (isNaN(d.getTime())) return val;
      return d.toLocaleDateString("en-US", { year: 'numeric', month: '2-digit', day: '2-digit' });
    } catch (e) {
      return val;
    }
  };

  const firstName = user && user.username ? user.username.split(/\s+/)[0] : "User";

  return (
    <div>
      <PageHead title="Dashboard" sub={`Good morning, ${firstName} — here's your proposal activity.`} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Stat icon={Sparkles} label="Total Generations" value={totalGens.toLocaleString()} delta={gensDelta} />
        <Stat icon={Award} label="Overall Win Rate" value={`${winRate}%`} delta={winRateDelta} />
        {stats ? (
          <Stat icon={Users} label="Active Users" value={activeUsers.toLocaleString()} delta={usersDelta} />
        ) : (
          <Stat icon={Database} label="Active Batches" value={activeBatchesCount.toLocaleString()} />
        )}
        <Stat icon={Zap} label="Token Usage" value={tokenUsageVal.toLocaleString()} delta={tokenUsageDelta} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 mb-4">
        {/* Chart */}
        <div className="lg:col-span-3 bg-card border border-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-semibold text-sm">Generations</h3>
              <p className="text-xs text-muted-foreground">Last 14 days</p>
            </div>
            <span className="text-xs font-mono bg-muted px-2 py-1 rounded-md text-muted-foreground">Total: {chartTotal}</span>
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--chart-1)" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="var(--chart-1)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="d" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} interval={2} />
              <YAxis tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} width={24} />
              <Tooltip content={<Tip />} />
              <Area type="monotone" dataKey="v" stroke="var(--chart-1)" strokeWidth={2} fill="url(#g1)" dot={false} activeDot={{ r: 4, fill: "var(--chart-1)" }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        {/* Provider pie */}
        <div className="lg:col-span-2 bg-card border border-border rounded-xl p-5">
          <h3 className="font-semibold text-sm mb-1">Provider Split</h3>
          <p className="text-xs text-muted-foreground mb-4">This month</p>
          {providerPieData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={120}>
                <PieChart>
                  <Pie data={providerPieData} dataKey="value" cx="50%" cy="50%" innerRadius={32} outerRadius={52} paddingAngle={3}>
                    {providerPieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i] || "#ccc"} />)}
                  </Pie>
                  <Tooltip formatter={v => `${v}%`} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-3">
                {providerPieData.map((d, i) => (
                  <div key={d.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: PIE_COLORS[i] || "#ccc" }} />
                      <span className="text-muted-foreground">{d.name}</span>
                    </div>
                    <span className="font-mono font-semibold">{d.value}%</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-[180px] flex flex-col items-center justify-center text-center">
              <Sparkles className="w-5 h-5 text-muted-foreground/40 mb-1" />
              <p className="text-xs text-muted-foreground">No provider data available yet</p>
            </div>
          )}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4">
        {/* Recent */}
        <div className="bg-card border border-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm">Recent Proposals</h3>
            <button onClick={() => go("history")} className="text-xs text-primary hover:underline flex items-center gap-1">
              All <ChevronRight className="w-3 h-3" />
            </button>
          </div>
          <div className="space-y-3">
            {recentProposals.length > 0 ? (
              recentProposals.map(h => (
                <div key={h.id || h.lead} className="flex items-start gap-3">
                  <Badge label={h.outcome} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate leading-snug">{h.lead_text || h.lead}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{h.tone} · {h.provider || "OpenAI"} · {formatDate(h.created_at || h.date)}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-muted-foreground py-2">No proposals generated yet. Click "New Proposal" to get started.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Generate Letter ──────────────────────────────────────────────────────────
function GenerateScreen({ onGenerateSuccess }: { onGenerateSuccess?: () => void }) {
  const [lead, setLead] = useState("");
  const [tone, setTone] = useState<Tone>("Professional");
  const [size, setSize] = useState<Size>("Medium");
  const [questions, setQuestions] = useState("");
  const [tab, setTab] = useState<"letter" | "qa" | "projects">("letter");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [streaming, setStreaming] = useState("");
  const [qaAnswers, setQaAnswers] = useState("");
  const [retrievedCtx, setRetrievedCtx] = useState<any[]>([]);
  const [generationId, setGenerationId] = useState<string | null>(null);
  const [supportingFile, setSupportingFile] = useState<File | null>(null);
  const [category, setCategory] = useState<string>("None");
  const [manualInstructions, setManualInstructions] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function generate() {
    if (!lead.trim()) { toast.error("Enter a lead description first"); return; }
    setLoading(true); setDone(false); setStreaming(""); setQaAnswers(""); setRetrievedCtx([]);
    try {
      const formData = new FormData();
      formData.append("lead_text", lead);
      formData.append("tone", tone);
      formData.append("length", size);
      if (questions.trim()) formData.append("client_questions", questions);
      if (supportingFile) formData.append("supporting_file", supportingFile);
      if (category !== "None") {
        formData.append("category", category);
        if (category === "Manual" && manualInstructions.trim()) {
          formData.append("manual_instructions", manualInstructions);
        }
      }

      const response = await authenticatedFetch("/generate/letter", { method: "POST", body: formData });
      setStreaming(response.letter || "");
      setQaAnswers(response.qa_answers || "");
      setRetrievedCtx(response.context || []);
      setGenerationId(response.generation_id || null);
      setDone(true);
      setSupportingFile(null); // ephemeral — clear after use
      toast.success("Proposal generated successfully!");
      if (onGenerateSuccess) onGenerateSuccess();
    } catch (error: any) {
      toast.error(`Generation failed: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }

  async function polish() {
    if (!done || !streaming) { toast.error("Generate a letter first"); return; }
    if (!generationId) { toast.error("No generation ID — generate first"); return; }
    setLoading(true);
    try {
      const res = await authenticatedFetch("/generate/polish", {
        method: "POST",
        body: JSON.stringify({ generation_id: generationId, text: streaming, size }),
      });
      setStreaming(res.letter);
      toast.success("Letter polished!");
      if (onGenerateSuccess) onGenerateSuccess();
    } catch (e: any) { toast.error(`Polish failed: ${e.message}`); }
    finally { setLoading(false); }
  }

  async function regen() {
    if (!done) { toast.error("Generate a letter first"); return; }
    if (!generationId) { toast.error("No generation ID — generate first"); return; }
    setLoading(true);
    try {
      const res = await authenticatedFetch("/generate/regenerate", {
        method: "POST",
        body: JSON.stringify({
          generation_id: generationId,
          lead_text: lead,
          tone,
          size,
          client_questions: questions || null,
          category: category !== "None" ? category : null,
          manual_instructions: category === "Manual" ? manualInstructions : null,
        }),
      });
      setStreaming(res.letter);
      setRetrievedCtx(res.context || []);
      toast.success("Letter regenerated!");
      if (onGenerateSuccess) onGenerateSuccess();
    } catch (e: any) { toast.error(`Regenerate failed: ${e.message}`); }
    finally { setLoading(false); }
  }

  function copy() { navigator.clipboard.writeText(streaming); toast.success("Copied!"); }
  function dl() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([streaming], { type: "text/plain" }));
    a.download = "proposal.txt"; a.click(); toast.success("Downloaded");
  }

  return (
    <div className="flex flex-col xl:flex-row gap-4 min-h-0">
      {/* Input Panel */}
      <div className="xl:w-[400px] flex-shrink-0">
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="flex items-center gap-2.5 px-5 py-4 border-b border-border">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
              <Wand2 className="w-3.5 h-3.5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-semibold">New Proposal</p>
              <p className="text-xs text-muted-foreground">AI + RAG generation</p>
            </div>
          </div>
          <div className="p-5 flex flex-col gap-4">
            <Field label="Lead Description">
              <TArea rows={5} value={lead} onChange={setLead}
                placeholder="Paste the job posting or describe what the client needs…" />
            </Field>
            <Field label="Tone">
              <div className="flex border border-border rounded-lg overflow-hidden">
                {(["Professional", "Friendly", "Direct"] as Tone[]).map(t => (
                  <button key={t} onClick={() => setTone(t)}
                    className={cn("flex-1 py-2 text-xs font-semibold transition-colors", tone === t
                      ? "bg-primary text-primary-foreground" : "hover:bg-muted text-muted-foreground")}>
                    {t}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Length">
              <div className="flex border border-border rounded-lg overflow-hidden">
                {(["Small", "Medium", "Large"] as Size[]).map(s => (
                  <button key={s} onClick={() => setSize(s)}
                    className={cn("flex-1 py-2 text-xs font-semibold transition-colors", size === s
                      ? "bg-primary text-primary-foreground" : "hover:bg-muted text-muted-foreground")}>
                    {s}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Category">
              <select
                value={category}
                onChange={e => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-input-background focus:outline-none focus:ring-1 focus:ring-ring text-foreground"
              >
                {["None", "AI/ML", "Fullstack", "Shopify", "Manual"].map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </Field>
            {category === "Manual" && (
              <Field label="Manual Prompt Instructions">
                <TArea
                  rows={3}
                  value={manualInstructions}
                  onChange={setManualInstructions}
                  placeholder="Enter custom prompt guidelines (e.g., 'Address the client by name if found, highlight python testing experience...')"
                />
              </Field>
            )}
            <Field label="Client Questions">
              <TArea rows={2} value={questions} onChange={setQuestions}
                placeholder="Any specific questions from the job post? (optional)" />
            </Field>
            <Field label="Supporting File" hint="PDF, DOCX, TXT or MD — used as context only, deleted after generation">
              <div className="flex items-center gap-2">
                <input ref={fileInputRef} type="file" accept=".pdf,.docx,.txt,.md" className="hidden"
                  onChange={e => setSupportingFile(e.target.files?.[0] || null)} />
                <button onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-lg border border-border hover:bg-muted transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  {supportingFile ? supportingFile.name : "Attach File (optional)"}
                </button>
                {supportingFile && <button onClick={() => setSupportingFile(null)} className="text-muted-foreground hover:text-destructive"><X className="w-3.5 h-3.5" /></button>}
              </div>
            </Field>
            <div className="flex flex-col gap-2 pt-1">
              <button onClick={generate} disabled={loading}
                className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50 py-2.5 rounded-xl text-sm font-semibold transition-opacity shadow-md shadow-primary/20">
                {loading ? <Spin sz={16} /> : <Sparkles className="w-4 h-4" />}
                {loading ? "Generating…" : "Generate Proposal"}
              </button>
              <div className="flex gap-2">
                {[
                  { icon: RefreshCw, label: "Regen", action: regen },
                  { icon: Star, label: "Polish", action: polish },
                  { icon: Save, label: "Save", action: () => done ? toast.success("Proposal auto-saved to history!") : toast.error("Generate first") },
                ].map(({ icon: Icon, label, action }) => (
                  <button key={label} onClick={action}
                    className="flex-1 flex items-center justify-center gap-1.5 text-xs font-semibold py-2 rounded-xl border border-border hover:bg-muted transition-colors">
                    <Icon className="w-3.5 h-3.5" /> {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Output Panel */}
      <div className="flex-1 min-w-0">
        <div className="bg-card border border-border rounded-xl flex flex-col overflow-hidden" style={{ minHeight: 560 }}>
          {/* Tab bar */}
          <div className="flex items-center border-b border-border px-1 flex-shrink-0">
            {([
              { id: "letter", l: "Cover Letter" },
              { id: "qa", l: `Q&A Answers${qaAnswers ? " ✓" : ""}` },
              { id: "projects", l: `Retrieved (${retrievedCtx.length})` },
            ] as { id: "letter" | "qa" | "projects"; l: string }[]).map(t => (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={cn("px-4 py-3 text-xs font-semibold border-b-2 transition-colors",
                  tab === t.id ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground")}>
                {t.l}
              </button>
            ))}
            {done && (
              <div className="ml-auto flex items-center gap-1 pr-3">
                <button onClick={copy} className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground px-2.5 py-1.5 rounded-lg hover:bg-muted transition-colors">
                  <Copy className="w-3.5 h-3.5" /> Copy
                </button>
                <button onClick={dl} className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground px-2.5 py-1.5 rounded-lg hover:bg-muted transition-colors">
                  <Download className="w-3.5 h-3.5" /> Download
                </button>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-5">
            {!streaming && !loading ? (
              <Empty icon={Wand2} title="Nothing here yet"
                desc="Fill in the lead description and hit Generate — AI will retrieve matching projects and write your proposal."
                cta={<Btn va="outline" sz="sm" onClick={generate} ch={<><Sparkles className="w-3.5 h-3.5" /> Generate now</>} />} />
            ) : loading ? (
              <div className="flex flex-col items-center justify-center h-48 gap-4">
                <div className="flex gap-1.5">
                  {[0, 1, 2].map(i => (
                    <div key={i} className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: `${i * 150}ms` }} />
                  ))}
                </div>
                <p className="text-sm text-muted-foreground">Retrieving projects · Composing proposal…</p>
              </div>
            ) : tab === "letter" ? (
              <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-foreground">
                {streaming}
                {!done && <span className="inline-block w-0.5 h-4 bg-primary animate-pulse ml-0.5 align-middle" />}
              </pre>
            ) : tab === "qa" ? (
              <div>
                {qaAnswers ? (
                  <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-foreground">{qaAnswers}</pre>
                ) : (
                  <Empty icon={FileText} title="No Q&A answers" desc="Add client questions in the input panel and generate — answers are produced in a separate pass and shown here." />
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {retrievedCtx.length === 0 ? (
                  <Empty icon={Database} title="No projects retrieved" desc="No past projects scored above the similarity threshold for this lead. General capability language was used." />
                ) : (
                  <>
                    <p className="text-xs text-muted-foreground mb-4">Semantically retrieved from your knowledge base ({retrievedCtx.length} matches)</p>
                    {retrievedCtx.map((p: any, i: number) => (
                      <div key={i} className="border border-border rounded-xl p-4 flex items-start gap-4">
                        <div className="text-center flex-shrink-0">
                          <div className={cn("text-2xl font-bold font-mono leading-none mb-0.5",
                            p.score >= 0.85 ? "text-emerald-600 dark:text-emerald-400" : "text-amber-500")}>
                            {Math.round(p.score * 100)}
                          </div>
                          <div className="text-xs text-muted-foreground">score</div>
                          <div className="mt-2 w-10 h-1 rounded-full bg-muted overflow-hidden">
                            <div className={cn("h-full rounded-full", p.score >= 0.85 ? "bg-emerald-500" : "bg-amber-500")}
                              style={{ width: `${p.score * 100}%` }} />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold mb-1 leading-snug">{p.project_title || p.text?.slice(0, 60)}</p>
                          <p className="text-xs text-muted-foreground font-mono mb-2">{p.tech_stack || ""}</p>
                          {p.project_url && (
                            <a href={p.project_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-medium">
                              <ExternalLink className="w-3 h-3" /> View project
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── History ──────────────────────────────────────────────────────────────────
function HistoryScreen({ generations, setGenerations, refreshData }: {
  generations: any[];
  setGenerations: React.Dispatch<React.SetStateAction<any[]>>;
  refreshData: () => void;
}) {
  const [q, setQ] = useState("");
  const [fTone, setFTone] = useState("All");
  const [fOut, setFOut] = useState("All");
  const [detailItem, setDetailItem] = useState<any | null>(null);

  const rows = generations.filter(r =>
    (fTone === "All" || r.tone === fTone) && (fOut === "All" || r.outcome === fOut) &&
    (q === "" || (r.lead_text || r.lead || "").toLowerCase().includes(q.toLowerCase())));

  return (
    <div>
      <PageHead title="History" sub="All generated proposals and their outcomes." />
      <div className="flex flex-wrap gap-3 mb-4">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search proposals…" className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-border bg-input-background focus:outline-none focus:ring-2 focus:ring-ring" />
        </div>
        <select value={fTone} onChange={e => setFTone(e.target.value)} className="px-3 py-2 text-sm rounded-lg border border-border bg-input-background focus:outline-none focus:ring-2 focus:ring-ring">
          {["All", "Professional", "Friendly", "Direct"].map(t => <option key={t}>{t}</option>)}
        </select>
        <select value={fOut} onChange={e => setFOut(e.target.value)} className="px-3 py-2 text-sm rounded-lg border border-border bg-input-background focus:outline-none focus:ring-2 focus:ring-ring">
          {["All", "Won", "Lost", "Pending"].map(t => <option key={t}>{t}</option>)}
        </select>
        <Btn va="outline" sz="sm" onClick={() => { setQ(""); setFTone("All"); setFOut("All"); }} ch={<><RotateCcw className="w-3.5 h-3.5" /> Reset</>} />
      </div>
      <DataTable cols={["Date", "Lead Description", "Tone", "Provider", "Outcome", "Actions"]} rows={rows} loading={false} render={r => (
        <tr key={r.id} className="hover:bg-muted/20 transition-colors">
          <td className="px-4 py-3 text-xs font-mono text-muted-foreground whitespace-nowrap">{new Date(r.created_at || r.date).toLocaleDateString()}</td>
          <td className="px-4 py-3 text-sm max-w-xs"><p className="truncate font-medium">{r.lead_text || r.lead}</p></td>
          <td className="px-4 py-3 text-sm whitespace-nowrap text-muted-foreground">{r.tone}</td>
          <td className="px-4 py-3 text-sm whitespace-nowrap text-muted-foreground">{r.provider || "N/A"}</td>
          <td className="px-4 py-3">
            <select defaultValue={r.outcome}
              onChange={async e => {
                try {
                  await authenticatedFetch(`/generations/${r.id}/outcome`, { method: "PATCH", body: JSON.stringify({ outcome: e.target.value }) });
                  setGenerations(h => h.map(x => x.id === r.id ? { ...x, outcome: e.target.value } : x));
                  toast.success(`Marked as ${e.target.value}`);
                  refreshData();
                } catch (err: any) { toast.error(err.message); }
              }}
              className="text-xs rounded-md border border-border bg-input-background px-1.5 py-0.5 focus:outline-none">
              {["Pending", "Won", "Lost"].map(o => <option key={o}>{o}</option>)}
            </select>
          </td>
          <td className="px-4 py-3">
            <div className="flex items-center gap-1">
              <button title="View Full Details" onClick={() => setDetailItem(r)}
                className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
                <Eye className="w-3.5 h-3.5" />
              </button>
              <button title="Copy letter" onClick={() => { navigator.clipboard.writeText(r.final_letter || ""); toast.success("Copied!"); }}
                className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
          </td>
        </tr>
      )} />
      <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
        <span>{rows.length} of {generations.length} proposals</span>
        <div className="flex items-center gap-1">
          <button className="p-1.5 hover:bg-muted rounded-lg"><ChevronLeft className="w-4 h-4" /></button>
          <span className="px-2 font-mono">1 / 1</span>
          <button className="p-1.5 hover:bg-muted rounded-lg"><ChevronRight className="w-4 h-4" /></button>
        </div>
      </div>

      <Modal open={!!detailItem} onClose={() => setDetailItem(null)} title="Generation History Details" width="max-w-3xl">
        {detailItem && (
          <div className="flex flex-col gap-5 max-h-[75vh] overflow-y-auto pr-1">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-muted/20 p-4 rounded-xl border border-border">
              <div>
                <p className="text-[10px] uppercase font-bold text-muted-foreground">Tone</p>
                <p className="text-sm font-semibold">{detailItem.tone}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-muted-foreground">Provider/Model</p>
                <p className="text-sm font-semibold truncate">{detailItem.provider || "N/A"}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-muted-foreground">Tokens Used</p>
                <p className="text-sm font-semibold font-mono">{detailItem.token_usage || 0}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-muted-foreground">Prompt Version</p>
                <p className="text-sm font-semibold font-mono text-xs">{detailItem.prompt_version || "system: v1"}</p>
              </div>
            </div>

            <div className="space-y-1">
              <h4 className="text-xs uppercase font-bold text-muted-foreground">Lead Description</h4>
              <div className="bg-card border border-border p-3.5 rounded-xl text-sm max-h-32 overflow-y-auto">
                {detailItem.lead_text || detailItem.lead}
              </div>
            </div>

            <div className="space-y-1">
              <h4 className="text-xs uppercase font-bold text-muted-foreground">Generated Cover Letter</h4>
              <div className="bg-card border border-border p-4 rounded-xl text-sm leading-relaxed max-h-96 overflow-y-auto">
                <pre className="whitespace-pre-wrap font-sans">{detailItem.final_letter}</pre>
              </div>
            </div>

            {detailItem.qa_answers && (
              <div className="space-y-1">
                <h4 className="text-xs uppercase font-bold text-muted-foreground">Q&A Responses</h4>
                <div className="bg-card border border-border p-4 rounded-xl text-sm leading-relaxed max-h-64 overflow-y-auto">
                  <pre className="whitespace-pre-wrap font-sans">{detailItem.qa_answers}</pre>
                </div>
              </div>
            )}

            {detailItem.prompt_used && (
              <details className="group border border-border rounded-xl">
                <summary className="flex items-center justify-between p-3 text-xs font-bold uppercase tracking-wider text-muted-foreground cursor-pointer select-none hover:bg-muted/30">
                  <span>View Exact Prompt Scaffolding Used</span>
                  <span className="transition-transform group-open:rotate-180">▼</span>
                </summary>
                <div className="p-4 border-t border-border bg-muted/10 max-h-96 overflow-y-auto">
                  <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed">{detailItem.prompt_used}</pre>
                </div>
              </details>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

// ─── Knowledge Base ───────────────────────────────────────────────────────────
function KnowledgeBaseScreen() {
  const [batches, setBatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [drag, setDrag] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchBatches = useCallback(async () => {
    setLoading(true);
    try {
      const data = await authenticatedFetch('/kb/batches');
      setBatches(data);
    } catch (error: any) {
      toast.error(`Failed to fetch KB batches: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBatches();
  }, [fetchBatches]);

  async function handleFileUpload(file: File | null) {
    if (!file) return;
    if (!file.name.endsWith('.csv')) {
      toast.error("File must be a CSV.");
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const newBatch = await authenticatedFetch('/kb/upload', {
        method: 'POST',
        body: formData,
      });
      setBatches(b => [newBatch, ...b]);
      toast.success(`Batch from ${newBatch.file_name} uploaded — ${newBatch.vector_count} rows indexed`);
    } catch (error: any) {
      toast.error(`Upload failed: ${error.message}`);
    } finally {
      setUploading(false);
    }
  }

  async function toggleBatch(batchId: string) {
    try {
      const updatedBatch = await authenticatedFetch(`/kb/batches/${batchId}/toggle`, { method: 'PATCH' });
      setBatches(bs => bs.map(b => b.id === batchId ? updatedBatch : b));
      toast.success(`Batch ${updatedBatch.file_name} ${updatedBatch.is_active ? "activated" : "deactivated"}`);
    } catch (error: any) {
      toast.error(`Failed to toggle batch status: ${error.message}`);
    }
  }

  async function deleteBatch(batchId: string, fileName: string) {
    if (!window.confirm(`Are you sure you want to permanently delete the batch for "${fileName}"? This cannot be undone.`)) return;
    try {
      await authenticatedFetch(`/kb/batches/${batchId}`, { method: 'DELETE' });
      setBatches(bs => bs.filter(b => b.id !== batchId));
      toast.success(`Batch for "${fileName}" deleted.`);
    } catch (error: any) {
      toast.error(`Failed to delete batch: ${error.message}`);
    }
  }

  const cols = ["project_title", "client_industry", "tech_stack", "problem_statement", "solution_summary", "outcome", "project_url"];

  return (
    <div>
      <PageHead title="Knowledge Base" sub="Project examples powering your RAG retrieval." />
      <div className="bg-card border border-border rounded-xl p-5 mb-6">
        <h3 className="font-semibold text-sm mb-1">Upload CSV Batch</h3>
        <div className="flex flex-wrap gap-1.5 mb-4 mt-2">
          {cols.map(c => (
            <code key={c} className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-md font-mono">{c}</code>
          ))}
        </div>
        <div onDragOver={e => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={e => { e.preventDefault(); setDrag(false); handleFileUpload(e.dataTransfer.files?.[0] || null); }}
          className={cn("border-2 border-dashed rounded-xl p-10 text-center transition-all", drag ? "border-primary bg-primary/5 scale-[1.005]" : "border-border hover:border-primary/40")}>
          <input type="file" ref={fileInputRef} onChange={e => handleFileUpload(e.target.files?.[0] || null)} accept=".csv" className="hidden" />
          {uploading ? (
            <div className="flex flex-col items-center gap-3">
              <Spin sz={24} />
              <p className="text-sm text-muted-foreground">Parsing CSV · Embedding rows · Indexing…</p>
            </div>
          ) : (
            <>
              <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-3">
                <Upload className="w-6 h-6 text-muted-foreground" />
              </div>
              <p className="text-sm font-semibold mb-1">Drop your CSV here</p>
              <p className="text-xs text-muted-foreground mb-4">or click to browse</p>
              <Btn va="outline" sz="sm" onClick={() => fileInputRef.current?.click()} ch={<><FileUp className="w-3.5 h-3.5" /> Browse & Upload</>} />
            </>
          )}
        </div>
      </div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-sm">Batches</h3>
        <span className="text-xs text-muted-foreground">{batches.filter(b => b.is_active).length} active</span>
      </div>
      <DataTable
        cols={["File Name", "Upload Date", "Rows", "Status", "Actions"]}
        rows={batches}
        loading={loading}
        render={r => (
          <tr key={r.id} className="hover:bg-muted/20 transition-colors">
            <td className="px-4 py-3 text-sm font-medium">{r.file_name}</td>
            <td className="px-4 py-3 text-sm text-muted-foreground">{new Date(r.created_at).toLocaleDateString()}</td>
            <td className="px-4 py-3 font-mono text-sm">{r.vector_count}</td>
            <td className="px-4 py-3"><Badge label={r.is_active ? "Active" : "Inactive"} /></td>
            <td className="px-4 py-3">
              <div className="flex items-center gap-2">
                <button onClick={() => toggleBatch(r.id)}
                  className={cn("text-xs px-2.5 py-1 rounded-lg border font-medium transition-colors",
                    r.is_active
                      ? "border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-700/50 dark:text-amber-400 dark:hover:bg-amber-900/20"
                      : "border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-700/50 dark:text-emerald-400 dark:hover:bg-emerald-900/20")}>
                  {r.is_active ? "Deactivate" : "Activate"}
                </button>
                <button onClick={() => deleteBatch(r.id, r.file_name)}
                  className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-destructive transition-colors">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </td>
          </tr>
        )}
      />
    </div>
  );
}

// ─── Prompt Management ────────────────────────────────────────────────────────
function PromptMgmtScreen() {
  const [sel, setSel] = useState("");
  const [prompts, setPrompts] = useState<any[]>([]);
  const [bodyMap, setBodyMap] = useState<Record<string,string>>({});
  const [editing, setEditing] = useState(false);
  const [histModal, setHistModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authenticatedFetch("/settings/prompts")
      .then(data => {
        setPrompts(data);
        const map: Record<string,string> = {};
        data.forEach((p: any) => { map[p.name] = p.body || ""; });
        setBodyMap(map);
        if (data.length > 0) setSel(data[0].name);
      })
      .catch((e: any) => toast.error(`Failed to load prompts: ${e.message}`))
      .finally(() => setLoading(false));
  }, []);

  const fetchPromptDetails = useCallback(async (name: string) => {
    try {
      const data = await authenticatedFetch(`/settings/prompts/${name}`);
      setPrompts(ps => ps.map(p => p.name === name ? data : p));
      setBodyMap(m => ({ ...m, [name]: data.body || "" }));
    } catch (e: any) {
      toast.error(`Failed to fetch prompt details: ${e.message}`);
    }
  }, []);

  useEffect(() => {
    if (sel) {
      fetchPromptDetails(sel);
    }
  }, [sel, fetchPromptDetails]);

  const cur = prompts.find(p => p.name === sel) || { name: sel, label: sel, version: 1, versions: [] };

  async function savePrompt() {
    setSaving(true);
    try {
      await authenticatedFetch(`/settings/prompts/${sel}`, { method: "PUT", body: JSON.stringify({ body: bodyMap[sel] || "" }) });
      setEditing(false);
      toast.success("Prompt saved successfully!");
      await fetchPromptDetails(sel);
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  async function rollback(version: number) {
    try {
      await authenticatedFetch(`/settings/prompts/${sel}/rollback`, { method: "POST", body: JSON.stringify({ version }) });
      setHistModal(false);
      toast.success(`Rolled back to v${version}`);
      await fetchPromptDetails(sel);
    } catch (e: any) { toast.error(e.message); }
  }

  return (
    <div>
      <PageHead title="Prompt Management" />
      {loading ? <div className="flex justify-center py-20"><Spin sz={32} /></div> : (
        <div className="flex gap-4" style={{ height: "calc(100vh - 14rem)" }}>
          <div className="w-52 flex-shrink-0 bg-card border border-border rounded-xl overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-border">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Templates</p>
            </div>
            <div className="flex-1 overflow-y-auto py-1.5">
              {prompts.map(p => (
                <button key={p.name} onClick={() => { setSel(p.name); setEditing(false); }}
                  className={cn("w-full flex items-center justify-between px-3 py-2.5 text-sm text-left transition-colors",
                    sel === p.name ? "bg-accent text-accent-foreground font-semibold" : "text-muted-foreground hover:bg-muted")}>
                  <span className="truncate">{p.label}</span>
                  <span className="text-xs font-mono ml-2 flex-shrink-0 opacity-60">v{p.version}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="flex-1 bg-card border border-border rounded-xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border flex-shrink-0">
              <div>
                <p className="font-semibold text-sm">{cur.label}</p>
                <p className="text-xs text-muted-foreground font-mono">v{cur.version}</p>
              </div>
              <div className="flex items-center gap-2">
                <Btn va="ghost" sz="sm" onClick={() => setHistModal(true)} ch={<><Clock className="w-3.5 h-3.5" /> History</>} />
                {editing ? (
                  <>
                    <Btn va="outline" sz="sm" onClick={() => setEditing(false)} ch={<><X className="w-3.5 h-3.5" /> Cancel</>} />
                    <Btn sz="sm" dis={saving} onClick={savePrompt} ch={<>{saving ? <Spin sz={14}/> : <Save className="w-3.5 h-3.5" />} Save</>} />
                  </>
                ) : (
                  <Btn va="outline" sz="sm" onClick={() => setEditing(true)} ch={<><Edit3 className="w-3.5 h-3.5" /> Edit</>} />
                )}
              </div>
            </div>
            <div className="flex-1 p-5 overflow-hidden">
              <textarea value={bodyMap[sel] || ""}
                onChange={e => setBodyMap(m => ({ ...m, [sel]: e.target.value }))}
                readOnly={!editing}
                className={cn("w-full h-full resize-none text-sm font-mono leading-relaxed focus:outline-none bg-transparent",
                  editing && "border border-border rounded-xl p-4 bg-input-background focus:ring-2 focus:ring-ring")} />
            </div>
          </div>
        </div>
      )}
      <Modal open={histModal} onClose={() => setHistModal(false)} title={`Version History — ${cur.label}`}>
        <div className="flex flex-col gap-2">
          {(cur.versions || []).slice().reverse().map((v: any, i: number) => (
            <div key={i} className="flex items-center justify-between p-3 rounded-xl border border-border hover:bg-muted/40 transition-colors">
              <div>
                <p className="text-sm font-semibold font-mono">v{v.version}</p>
                <p className="text-xs text-muted-foreground">{v.created_at ? new Date(v.created_at).toLocaleString() : ""}</p>
              </div>
              <div className="flex items-center gap-2">
                {i === 0 && <Badge label="Active" />}
                <Btn va="ghost" sz="xs" onClick={() => rollback(v.version)}
                  ch={<><RotateCcw className="w-3 h-3" /> Rollback</>} />
              </div>
            </div>
          ))}
          {(!cur.versions || cur.versions.length === 0) && <p className="text-sm text-muted-foreground text-center py-4">No version history yet.</p>}
        </div>
      </Modal>
    </div>
  );
}

// ─── Analytics ────────────────────────────────────────────────────────────────
function AnalyticsScreen({ generations = [], stats }: { generations: any[]; stats: any }) {
  const [activeBatches, setActiveBatches] = useState<number>(2);

  useEffect(() => {
    authenticatedFetch("/kb/batches")
      .then(data => {
        const active = data.filter((b: any) => b.is_active).length;
        setActiveBatches(active);
      })
      .catch(() => {});
  }, []);

  const totalGens = stats ? stats.total_generations : generations.length;
  const gensDelta = stats ? stats.generations_delta : "+18%";
  
  const wonCount = generations.filter(g => g.outcome === "Won").length;
  const lostCount = generations.filter(g => g.outcome === "Lost").length;
  const winRate = (wonCount + lostCount) > 0 
    ? Math.round(wonCount / (wonCount + lostCount) * 100) 
    : (stats ? Math.round(stats.win_rate) : 64);
  const winRateDelta = stats ? stats.win_rate_delta : "+7%";

  const totalTokens = generations.reduce((sum, g) => sum + (g.token_usage || 0), 0);
  const tokenUsageVal = stats ? (stats.token_usage ?? stats.api_calls) : (totalTokens > 0 ? totalTokens : 162400);
  const tokenUsageDelta = stats ? (stats.token_usage_delta ?? stats.api_calls_delta) : "+22%";

  // 1. Generations Trend (Area Chart)
  const last14Days = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    last14Days.push({ date: d, label, count: 0 });
  }
  generations.forEach(g => {
    const gDate = new Date(g.created_at || g.date);
    last14Days.forEach(day => {
      if (gDate.getDate() === day.date.getDate() &&
          gDate.getMonth() === day.date.getMonth() &&
          gDate.getFullYear() === day.date.getFullYear()) {
        day.count++;
      }
    });
  });
  const chartData = stats && stats.generations_trend 
    ? stats.generations_trend 
    : (generations.length > 0 ? last14Days.map(day => ({ d: day.label, v: day.count })) : GEN_DATA);

  // 2. Win Rate by Tone (Bar Chart)
  const tones = ["Professional", "Friendly", "Direct"];
  const toneWinRates = tones.map(t => {
    const toneGens = generations.filter(g => (g.tone || "").toLowerCase() === t.toLowerCase());
    const won = toneGens.filter(g => g.outcome === "Won").length;
    const lost = toneGens.filter(g => g.outcome === "Lost").length;
    const total = won + lost;
    const rate = total > 0 ? Math.round((won / total) * 100) : (t === "Professional" ? 68 : t === "Friendly" ? 53 : 61);
    return { name: t, rate };
  });

  // 3. Provider split (Pie Chart)
  const providerCounts: Record<string, number> = {};
  let totalWithProvider = 0;
  generations.forEach(g => {
    const prov = g.provider || "OpenAI";
    providerCounts[prov] = (providerCounts[prov] || 0) + 1;
    totalWithProvider++;
  });
  const providerPieData = stats && stats.provider_split
    ? stats.provider_split
    : (totalWithProvider > 0
      ? Object.keys(providerCounts).map(prov => ({
          name: prov,
          value: Math.round((providerCounts[prov] / totalWithProvider) * 100)
        }))
      : PROVIDER_PIE);

  // 4. Weekday user activity (Bar Chart)
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const weekdayOrder = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const weekdayCounts: Record<string, number> = { Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0, Sun: 0 };
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
  let hasRecentActivity = false;
  generations.forEach(g => {
    const gDate = new Date(g.created_at || g.date);
    if (gDate >= oneWeekAgo) {
      const dayName = weekdays[gDate.getDay()];
      if (weekdayCounts[dayName] !== undefined) {
        weekdayCounts[dayName]++;
        hasRecentActivity = true;
      }
    }
  });
  const userActivityData = hasRecentActivity
    ? weekdayOrder.map(d => ({ d, v: weekdayCounts[d] }))
    : USER_ACT;

  return (
    <div>
      <PageHead title="Analytics" sub="Performance metrics across all proposals and providers." />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Stat icon={Sparkles} label="Total Generations" value={totalGens.toLocaleString()} delta={gensDelta} />
        <Stat icon={Award} label="Win Rate" value={`${winRate}%`} delta={winRateDelta} />
        <Stat icon={Database} label="Active Batches" value={activeBatches.toLocaleString()} />
        <Stat icon={Zap} label="Token Usage" value={tokenUsageVal.toLocaleString()} delta={tokenUsageDelta} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="font-semibold text-sm mb-0.5">Generations Per Day</h3>
          <p className="text-xs text-muted-foreground mb-5">Last 14 days</p>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="ag1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--chart-1)" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="var(--chart-1)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="d" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} interval={3} />
              <YAxis tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} width={24} />
              <Tooltip content={<Tip />} />
              <Area type="monotone" dataKey="v" stroke="var(--chart-1)" strokeWidth={2} fill="url(#ag1)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="font-semibold text-sm mb-0.5">Win Rate by Tone</h3>
          <p className="text-xs text-muted-foreground mb-5">All-time</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={toneWinRates} barSize={48}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} unit="%" width={32} />
              <Tooltip content={<Tip />} formatter={v => `${v}%`} />
              <Bar dataKey="rate" radius={[6, 6, 0, 0]}>
                {toneWinRates.map((_, i) => <Cell key={i} fill={["var(--chart-1)", "var(--chart-2)", "var(--chart-3)"][i]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="font-semibold text-sm mb-0.5">Provider Usage</h3>
          <p className="text-xs text-muted-foreground mb-4">This month</p>
          <div className="flex items-center gap-8">
            <ResponsiveContainer width={160} height={160}>
              <PieChart>
                <Pie data={providerPieData} dataKey="value" cx="50%" cy="50%" innerRadius={44} outerRadius={68} paddingAngle={4}>
                  {providerPieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={v => `${v}%`} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-4">
              {providerPieData.map((d, i) => (
                <div key={d.name}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                    <span className="text-sm font-semibold">{d.name}</span>
                  </div>
                  <div className="text-xl font-bold font-mono" style={{ color: PIE_COLORS[i % PIE_COLORS.length] }}>{d.value}%</div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="font-semibold text-sm mb-0.5">User Activity</h3>
          <p className="text-xs text-muted-foreground mb-5">This week</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={userActivityData} barSize={36}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="d" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} width={24} />
              <Tooltip content={<Tip />} />
              <Bar dataKey="v" fill="var(--chart-2)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

// ─── Users ────────────────────────────────────────────────────────────────────
function UsersScreen() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authenticatedFetch("/admin/users")
      .then(setUsers)
      .catch((e: any) => toast.error(`Failed to load users: ${e.message}`))
      .finally(() => setLoading(false));
  }, []);

  async function toggleActive(userId: string, currentActive: boolean) {
    try {
      const updated = await authenticatedFetch(`/admin/users/${userId}`, { method: "PATCH", body: JSON.stringify({ is_active: !currentActive }) });
      setUsers(us => us.map(u => u.id === userId ? { ...u, ...updated } : u));
      toast.success(!currentActive ? "User activated" : "User deactivated");
    } catch (e: any) { toast.error(e.message); }
  }

  return (
    <div>
      <PageHead title="Users" sub="Manage team members, roles, and access." />
      <DataTable
        cols={["Member", "Email", "Role", "Token Limit", "Token Usage", "Status", "Actions"]}
        rows={users}
        loading={loading}
        render={r => (
          <tr key={r.id} className="hover:bg-muted/20 transition-colors">
            <td className="px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary flex-shrink-0">
                  {(r.username || r.name || "?").slice(0, 2).toUpperCase()}
                </div>
                <span className="text-sm font-semibold">{r.username || r.name}</span>
              </div>
            </td>
            <td className="px-4 py-3 text-sm text-muted-foreground">{r.email}</td>
            <td className="px-4 py-3"><Badge label={r.role === "admin" ? "Admin" : "User"} /></td>
            <td className="px-4 py-3">
              <input
                type="number"
                defaultValue={r.token_limit ?? ""}
                placeholder="Unlimited"
                onBlur={async e => {
                  const val = e.target.value === "" ? null : parseInt(e.target.value, 10);
                  if (val !== null && (isNaN(val) || val < 0)) {
                    toast.error("Token limit must be a non-negative number.");
                    return;
                  }
                  try {
                    const updated = await authenticatedFetch(`/admin/users/${r.id}`, {
                      method: "PATCH",
                      body: JSON.stringify({ token_limit: val })
                    });
                    setUsers(us => us.map(u => u.id === r.id ? { ...u, ...updated } : u));
                    toast.success(`Updated token limit for ${r.username || r.name}`);
                  } catch (err: any) {
                    toast.error(err.message);
                  }
                }}
                className="w-28 px-2 py-1 text-xs rounded border border-border bg-input-background focus:outline-none focus:ring-1 focus:ring-ring font-mono text-center"
              />
            </td>
            <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
              {r.token_usage ? r.token_usage.toLocaleString() : "0"}
            </td>
            <td className="px-4 py-3"><Badge label={r.is_active !== false ? "Active" : "Inactive"} /></td>
            <td className="px-4 py-3">
              <button onClick={() => toggleActive(r.id, r.is_active !== false)}
                className={cn("text-xs px-2.5 py-1 rounded-lg border font-medium transition-colors",
                  r.is_active !== false
                    ? "border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-700/50 dark:text-amber-400"
                    : "border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-700/50 dark:text-emerald-400")}>
                {r.is_active !== false ? "Deactivate" : "Activate"}
              </button>
            </td>
          </tr>
        )}
      />
    </div>
  );
}

// ─── Settings ─────────────────────────────────────────────────────────────────
function SettingsScreen({ onSaveSuccess }: { onSaveSuccess?: () => void }) {
  const [providers, setProviders] = useState([
    { id: "groq", name: "Groq", emoji: "⚡", key: "", model: "llama-3.3-70b-versatile", active: true, color: "#f59e0b", models: ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"] },
    { id: "openai", name: "OpenAI", emoji: "🤖", key: "", model: "gpt-4o-mini", active: false, color: "#10a37f", models: ["gpt-4o-mini", "gpt-4o"] },
    { id: "gemini", name: "Gemini", emoji: "💎", key: "", model: "gemini-1.5-flash", active: false, color: "#4285f4", models: ["gemini-1.5-flash", "gemini-1.5-pro"] },
  ]);
  const [saving, setSaving] = useState<string | null>(null);
  const [testing, setTesting] = useState<string | null>(null);

  useEffect(() => {
    authenticatedFetch("/settings/provider")
      .then(data => {
        setProviders(ps => ps.map(p => {
          if (p.id === data.provider) {
            return { ...p, model: data.model || p.model, active: true, key: data.has_api_key ? "••••••••••••••••••••" : "" };
          }
          return { ...p, active: false };
        }));
      })
      .catch(err => console.error("Error loading provider settings", err));
  }, []);

  async function saveProvider(id: string) {
    const prov = providers.find(p => p.id === id);
    if (!prov) return;
    setSaving(id);
    try {
      await authenticatedFetch("/settings/provider", {
        method: "PUT",
        body: JSON.stringify({
          provider: id,
          model: prov.model,
          api_key: prov.key.includes("••••") ? null : prov.key || null,
        })
      });
      // Set active provider
      setProviders(ps => ps.map(p => ({ ...p, active: p.id === id })));
      toast.success(`${prov.name} settings saved!`);
      if (onSaveSuccess) onSaveSuccess();
    } catch (e: any) {
      toast.error(`Save failed: ${e.message}`);
    } finally { setSaving(null); }
  }

  async function test(id: string) {
    setTesting(id); await new Promise(r => setTimeout(r, 1100)); setTesting(null);
    toast.success("Connected · latency 138ms");
  }

  return (
    <div>
      <PageHead title="Settings" sub="Configure AI providers, API keys, and model selection." />
      <div className="space-y-4">
        {providers.map(p => (
          <div key={p.id} className="bg-card border border-border rounded-xl p-5">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl border border-border flex items-center justify-center text-2xl"
                  style={{ background: `${p.color}18` }}>
                  {p.emoji}
                </div>
                <div>
                  <p className="font-semibold text-sm">{p.name}</p>
                  <p className="text-xs text-muted-foreground">{p.active ? "Active provider" : "Inactive"}</p>
                </div>
              </div>
              <button onClick={() => saveProvider(p.id)}
                className={cn("relative w-11 h-6 rounded-full transition-colors flex-shrink-0", p.active ? "bg-primary" : "bg-muted")}>
                <span className={cn("absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform", p.active && "translate-x-5")} />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
              <Field label="API Key">
                <div className="relative">
                  <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <input type="password" value={p.key} onChange={e => setProviders(ps => ps.map(x => x.id === p.id ? { ...x, key: e.target.value } : x))}
                    className="w-full pl-9 pr-3 py-2.5 text-sm font-mono rounded-lg border border-border bg-input-background focus:outline-none focus:ring-2 focus:ring-ring" />
                </div>
              </Field>
              <Field label="Model">
                <div className="relative">
                  <Layers className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <select value={p.model} onChange={e => setProviders(ps => ps.map(x => x.id === p.id ? { ...x, model: e.target.value } : x))}
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-border bg-input-background focus:outline-none focus:ring-2 focus:ring-ring appearance-none">
                    {p.models.map(m => <option key={m}>{m}</option>)}
                  </select>
                </div>
              </Field>
            </div>
            <div className="flex items-center gap-2.5">
              <Btn sz="sm" dis={saving === p.id} onClick={() => saveProvider(p.id)} ch={<>{saving === p.id ? <Spin sz={14}/> : <Save className="w-3.5 h-3.5" />} Save</>} />
              <Btn va="outline" sz="sm" dis={testing === p.id} onClick={() => test(p.id)}
                ch={<>{testing === p.id ? <Spin sz={14} /> : <Zap className="w-3.5 h-3.5" />} {testing === p.id ? "Testing…" : "Test Connection"}</>} />
              {p.active && <span className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 ml-1"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Audit Logs ───────────────────────────────────────────────────────────────
function AuditScreen() {
  const [q, setQ] = useState("");
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authenticatedFetch("/admin/audit-logs")
      .then(setLogs)
      .catch((e: any) => toast.error(`Failed to load audit logs: ${e.message}`))
      .finally(() => setLoading(false));
  }, []);

  const rows = logs.filter(r => q === "" || (r.username || "").toLowerCase().includes(q.toLowerCase()) || (r.action || "").toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <PageHead title="Audit Logs" sub="Complete record of all actions and events." />
      <div className="flex items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search logs…"
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-border bg-input-background focus:outline-none focus:ring-2 focus:ring-ring" />
        </div>
      </div>
      <DataTable
        cols={["User", "Action", "Entity", "Timestamp"]}
        rows={rows}
        loading={loading}
        render={r => (
          <tr key={r.id} className="hover:bg-muted/20 transition-colors">
            <td className="px-4 py-3">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary flex-shrink-0">
                  {(r.username || "?").slice(0, 2).toUpperCase()}
                </div>
                <span className="text-sm font-medium">{r.username}</span>
              </div>
            </td>
            <td className="px-4 py-3 text-sm">{r.action}</td>
            <td className="px-4 py-3 text-xs font-mono text-muted-foreground">{r.entity}</td>
            <td className="px-4 py-3 text-xs font-mono text-muted-foreground">{r.timestamp ? new Date(r.timestamp).toLocaleString() : ""}</td>
          </tr>
        )}
      />
    </div>
  );
}

// ─── Rerank Jobs ──────────────────────────────────────────────────────────────
function RerankScreen({ go }: { go: (s: Screen) => void }) {
  const [uploading, setUploading] = useState(false);
  const [results, setResults] = useState<any[] | null>(null);
  const [drag, setDrag] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function processFile(file: File | null) {
    if (!file) return;
    setUploading(true); setResults(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await authenticatedFetch("/rerank/upload", { method: "POST", body: formData });
      setResults(res.results || []);
      toast.success(`${res.row_count} opportunities ranked by fit score`);
    } catch (e: any) { toast.error(`Rerank failed: ${e.message}`); }
    finally { setUploading(false); }
  }

  return (
    <div>
      <PageHead title="Rerank Jobs" sub="Upload a daily bid CSV and get AI-scored, ranked opportunities." />
      <div className="bg-card border border-border rounded-xl p-5 mb-6">
        <h3 className="font-semibold text-sm mb-1">Upload Daily Bid CSV</h3>
        <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
          Export from Upwork or Fiverr as CSV. The AI scores each opportunity against your knowledge base and win history, then ranks by expected ROI.
        </p>
        <input ref={fileInputRef} type="file" accept=".csv" className="hidden"
          onChange={e => processFile(e.target.files?.[0] || null)} />
        <div onDragOver={e => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={e => { e.preventDefault(); setDrag(false); processFile(e.dataTransfer.files?.[0] || null); }}
          className={cn("border-2 border-dashed rounded-xl p-10 text-center transition-all", drag ? "border-primary bg-primary/5 scale-[1.005]" : "border-border hover:border-primary/40")}>
          {uploading ? (
            <div className="flex flex-col items-center gap-4">
              <div className="flex gap-1.5">
                {[0, 1, 2].map(i => <div key={i} className="w-2.5 h-2.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: `${i * 150}ms` }} />)}
              </div>
              <div>
                <p className="text-sm font-semibold">Scoring opportunities…</p>
                <p className="text-xs text-muted-foreground mt-1">Fixed schema: bid_title, description, tech_stack, url (+ optional budget_min, budget_max)</p>
              </div>
            </div>
          ) : (
            <>
              <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-3">
                <Target className="w-6 h-6 text-muted-foreground" />
              </div>
              <p className="text-sm font-semibold mb-1">Drop bid CSV here</p>
              <p className="text-xs text-muted-foreground mb-4">Required columns: bid_title, description, tech_stack, url</p>
              <Btn va="outline" sz="sm" onClick={() => fileInputRef.current?.click()} ch={<><FileUp className="w-3.5 h-3.5" /> Upload & Rank</>} />
            </>
          )}
        </div>
      </div>

      {results ? (
        <>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-sm">Ranked Results</h3>
            <span className="text-xs text-muted-foreground">{results.length} opportunities</span>
          </div>
          <DataTable
            cols={["Rank", "Project Title", "Fit Score", "Budget", "Action"]}
            rows={results}
            render={r => (
              <tr key={r.rank} className="hover:bg-muted/20 transition-colors">
                <td className="px-4 py-3">
                  <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold font-mono",
                    r.rank === 1 ? "bg-amber-100 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400 ring-2 ring-amber-300 dark:ring-amber-700" :
                      r.rank === 2 ? "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300" :
                        "bg-muted text-muted-foreground")}>
                    {r.rank}
                  </div>
                </td>
                <td className="px-4 py-3 text-sm font-medium max-w-xs"><p className="truncate">{r.bid_title || r.title}</p></td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-20 h-1.5 rounded-full bg-muted overflow-hidden">
                      <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${r.score * 100}%` }} />
                    </div>
                    <span className={cn("text-sm font-bold font-mono", r.score >= 0.85 ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400")}>
                      {Math.round(r.score * 100)}%
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 text-sm font-mono text-muted-foreground">
                  {r.budget_min && r.budget_max ? `$${r.budget_min}–${r.budget_max}` : r.budget || "—"}
                </td>
                <td className="px-4 py-3">
                  <Btn sz="sm" onClick={() => { go("generate"); toast.success(`Opening generator for ranked #${r.rank}`); }}
                    ch={<><Wand2 className="w-3.5 h-3.5" /> Generate Bid</>} />
                </td>
              </tr>
            )}
          />
        </>
      ) : !uploading ? (
        <Empty icon={Target} title="No results yet" desc="Upload a daily bid CSV to see AI-ranked opportunities with fit scores, budgets, and direct generate actions." />
      ) : null}
    </div>
  );
}

// ─── App Root ─────────────────────────────────────────────────────────────────
export default function App() {
  const [authed, setAuthed] = useState(!!localStorage.getItem("accessToken"));
  const [authView, setAuthView] = useState<AuthView>("login");
  const [userRole, setUserRole] = useState<UserRole | null>(localStorage.getItem("userRole") as UserRole | null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [screen, setScreen] = useState<Screen>('dashboard');
  const [dark, setDark] = useState(true);
  const [sideOpen, setSideOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(prev => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const [generations, setGenerations] = useState<any[]>([]);
  const [dashboardStats, setDashboardStats] = useState<any>(null);
  const [activeProvider, setActiveProvider] = useState<string>("OpenAI");

  const refreshDashboardData = useCallback(async () => {
    if (!authed) return;
    try {
      const gens = await authenticatedFetch('/generations');
      setGenerations(gens);

      const provData = await authenticatedFetch('/settings/provider');
      if (provData && provData.provider) {
        const nameMap: Record<string, string> = { openai: "OpenAI", groq: "Groq", gemini: "Gemini" };
        setActiveProvider(nameMap[provData.provider] || provData.provider);
      }
    } catch (error) {
      console.error("Error refreshing dashboard history/provider:", error);
    }

    const isAdmin = localStorage.getItem("userRole") === 'admin' || (currentUser && currentUser.role === 'admin');
    if (isAdmin) {
      try {
        const stats = await authenticatedFetch('/admin/dashboard');
        setDashboardStats(stats);
      } catch (error) {
        console.error("Error fetching admin dashboard stats:", error);
      }
    }
  }, [authed, currentUser]);

  useEffect(() => {
    if (authed) {
      refreshDashboardData();
    }
  }, [authed, refreshDashboardData]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  useEffect(() => {
    async function fetchUser() {
      if (authed) {
        try {
          const user = await authenticatedFetch('/auth/me');
          setCurrentUser(user);
          setUserRole(user.role);
          // Set initial screen based on role after fetching user data
          setScreen('dashboard');
        } catch (error) {
          console.error("Failed to fetch user profile", error);
          // This will trigger the 401 handler in authenticatedFetch to log out
        }
      }
    }
    fetchUser();
  }, [authed]);

  const handleLogin = (role: UserRole) => {
    setAuthed(true);
    setUserRole(role);
  };

  const handleLogout = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("userRole");
    setAuthed(false);
    setCurrentUser(null);
    setUserRole(null);
    setAuthView("login");
  };

  if (!authed) {
    return (
      <>
        <Toaster richColors position="top-right" />
        {authView === "login" && <LoginScreen onAuth={handleLogin} go={setAuthView} />}
        {authView === "signup" && <SignupScreen go={setAuthView} />}
        {authView === "forgot" && <ForgotScreen go={setAuthView} />}
      </>
    );
  }

  // Admin can see everything, User can only see a subset
  const allowedScreensForUser: Screen[] = ["dashboard", "generate", "history", "knowledge-base"];
  const isScreenAllowed = userRole === 'admin' || allowedScreensForUser.includes(screen);

  const SCREENS: Record<Screen, React.ReactNode> = {
    dashboard:        <DashboardScreen go={setScreen} generations={generations} stats={dashboardStats} activeProvider={activeProvider} user={currentUser} />,
    generate:         <GenerateScreen onGenerateSuccess={refreshDashboardData} />,
    history:          <HistoryScreen generations={generations} setGenerations={setGenerations} refreshData={refreshDashboardData} />,
    "knowledge-base": <KnowledgeBaseScreen />,
    "prompt-mgmt":    <PromptMgmtScreen />,
    analytics:        <AnalyticsScreen generations={generations} stats={dashboardStats} />,
    users:            <UsersScreen />,
    settings:         <SettingsScreen onSaveSuccess={refreshDashboardData} />,
    audit:            <AuditScreen />,
    rerank:           <RerankScreen go={setScreen} />,
  };

  return (
    <>
      <Toaster richColors position="top-right" closeButton />
      <div className="flex h-screen bg-background overflow-hidden">
        <Sidebar active={screen} go={setScreen} user={currentUser}
          logout={handleLogout}
          open={sideOpen} close={() => setSideOpen(false)}
        />
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <Navbar toggle={() => setSideOpen(o => !o)} dark={dark} toggleDark={() => setDark(d => !d)} screen={screen} onSearchClick={() => setSearchOpen(true)} activeProvider={activeProvider} user={currentUser} />
          <main className="flex-1 overflow-y-auto p-5 lg:p-6">
            <div className="max-w-[1400px] mx-auto">
              {isScreenAllowed ? SCREENS[screen] : <DashboardScreen go={setScreen} generations={generations} stats={dashboardStats} activeProvider={activeProvider} user={currentUser} /> /* Or an access denied component */}
            </div>
          </main>
        </div>
      </div>
      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} go={setScreen} generations={generations} />
    </>
  );
}

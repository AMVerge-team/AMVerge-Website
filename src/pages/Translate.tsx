import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { FaDiscord } from "react-icons/fa";
import { FiArrowLeft, FiArrowRight, FiCheck, FiChevronLeft, FiChevronRight, FiCopy, FiDownload, FiLogOut, FiSearch, FiSend, FiX } from "react-icons/fi";
import { HiOutlineSparkles } from "react-icons/hi2";
import useSEO from "../hooks/useSEO";
import { Skeleton, SkeletonCard } from "../components/ui/Skeleton";
import "../css/translate.css";

import { getAdminApiBase } from "../utils/apiBase";
import { getLocaleFlag } from "../utils/localeFlags";

const API_BASE = getAdminApiBase();
const TOKEN_KEY = "amverge_translator_token";
const LAST_LOCALE_KEY = "amverge_last_translate_locale";
const RAW_GITHUB_BASE = "https://raw.githubusercontent.com/AMVerge-team/AMVerge/development/frontend/src/i18n/locales";

const FALLBACK_LOCALES: Record<string, string> = {
  "af-ZA": "Afrikaans", "ar-SA": "Arabic", "ca-ES": "Catalan", "cs-CZ": "Czech",
  "da-DK": "Danish", "de-DE": "German", "el-GR": "Greek", "en-US": "English (US)",
  "es-ES": "Spanish", "fi-FI": "Finnish", "fr-FR": "French", "he-IL": "Hebrew",
  "hu-HU": "Hungarian", "it-IT": "Italian", "ja-JP": "Japanese", "ko-KR": "Korean",
  "nl-NL": "Dutch", "no-NO": "Norwegian", "pl-PL": "Polish", "pt-BR": "Portuguese (Brazil)",
  "pt-PT": "Portuguese (Portugal)", "ro-RO": "Romanian", "ru-RU": "Russian", "sr-SP": "Serbian",
  "sv-SE": "Swedish", "tr-TR": "Turkish", "uk-UA": "Ukrainian", "vi-VN": "Vietnamese",
  "zh-CN": "Chinese (Simplified)", "zh-TW": "Chinese (Traditional)",
};

const NATIVE_NAMES: Record<string, string> = {
  "af-ZA": "Afrikaans", "ar-SA": "العربية", "ca-ES": "Català", "cs-CZ": "Čeština",
  "da-DK": "Dansk", "de-DE": "Deutsch", "el-GR": "Ελληνικά", "en-US": "English (US)",
  "es-ES": "Español", "fi-FI": "Suomi", "fr-FR": "Français", "he-IL": "עברית",
  "hu-HU": "Magyar", "it-IT": "Italiano", "ja-JP": "日本語", "ko-KR": "한국어",
  "nl-NL": "Nederlands", "no-NO": "Norsk", "pl-PL": "Polski", "pt-BR": "Português (BR)",
  "pt-PT": "Português (PT)", "ro-RO": "Română", "ru-RU": "Русский", "sr-SP": "Српски",
  "sv-SE": "Svenska", "tr-TR": "Türkçe", "uk-UA": "Українська", "vi-VN": "Tiếng Việt",
  "zh-CN": "简体中文", "zh-TW": "繁體中文",
};

const ACTIVE_APP_LOCALES = new Set(["zh-CN", "fr-FR"]);

const DO_NOT_TRANSLATE_TERMS = [
  "AMVerge", "Scene Scout", "Scenepack", "Scenepacks", "Flow",
  "FFmpeg", "FFprobe", "HEVC", "H.264", "AV1", "NVENC", "AMF", "QSV",
  "CRF", "WebP", "MP4", "MOV", "PCM", "AAC", "Discord", "GitHub",
  "CUDA", "PyTorch", "After Effects", "Premiere Pro", "DaVinci Resolve", "CapCut",
] as const;

const DO_NOT_TRANSLATE_PATTERNS = DO_NOT_TRANSLATE_TERMS.map((term) => ({
  term,
  regex: new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`),
}));

function getKeepAsIsTerms(text: string): string[] {
  if (!text) return [];
  return DO_NOT_TRANSLATE_PATTERNS
    .filter(({ regex }) => regex.test(text))
    .map(({ term }) => term);
}

const IS_MAC = typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
const MOD_LABEL = IS_MAC ? "⌘" : "Ctrl";
const ALT_LABEL = IS_MAC ? "⌥" : "Alt";

const FALLBACK_NAMESPACES = [
  "app", "common", "gettingStarted", "jobs", "library", "menu", "preview",
  "release202", "scout", "settings", "settingsExport", "shell", "storage",
];

const NAMESPACE_LABELS: Record<string, string> = {
  app: "App",
  common: "Common",
  events: "Events",
  gettingStarted: "Getting Started",
  jobs: "Jobs",
  library: "Library",
  menu: "Menu",
  preview: "Preview",
  release202: "Release Notes",
  sceneScout: "Scene Scout",
  scout: "Scene Scout",
  settings: "Settings",
  settingsExport: "Export Settings",
  shell: "Shell",
  storage: "Storage",
  tools: "Tools",
};

function formatCompactCount(n: number): string {
  if (n >= 1000) {
    return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  }
  return String(n);
}

function formatNamespace(ns: string): string {
  if (NAMESPACE_LABELS[ns]) return NAMESPACE_LABELS[ns];
  return ns
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function flattenObj(obj: Record<string, unknown>, prefix = "", out: Record<string, string> = {}): Record<string, string> {
  for (const [k, v] of Object.entries(obj || {})) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      flattenObj(v as Record<string, unknown>, key, out);
    } else {
      out[key] = v == null ? "" : String(v);
    }
  }
  return out;
}

function normalizePlaceholder(raw: string): string {
  if (raw.startsWith("$t(")) return raw.trim();
  return raw.replace(/\s+/g, "");
}

function getPlaceholders(text: string): string[] {
  const s = String(text || "");
  const interp = s.match(/\{\{\s*-?\s*[a-zA-Z0-9_.-]+(?:\s*,[^}]+)?\s*\}\}/g) || [];
  const nested = s.match(/\$t\([^)]+\)/g) || [];
  return Array.from(new Set([...interp, ...nested].map(normalizePlaceholder))).sort();
}

function hasUnclosedBraces(text: string): boolean {
  const s = String(text || "");
  const opens = (s.match(/\{\{/g) || []).length;
  const closes = (s.match(/\}\}/g) || []).length;
  return opens !== closes;
}

interface TranslatorUser {
  discordId: string;
  username: string;
  avatarUrl?: string;
  isAdmin?: boolean;
}

interface LocaleSummary {
  code: string;
  name: string;
  totalKeys: number;
  pendingCount: number;
  approvedCount: number;
  contributorCount: number;
}

interface Suggestion {
  id: number;
  value: string;
  status: "pending" | "approved" | "rejected";
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  updatedAt: string;
  votesCount?: number;
  userVoted?: boolean;
}

interface StringEntry {
  namespace: string;
  key: string;
  en: string;
  current: string;
  placeholders: string[];
  suggestions: Suggestion[];
}

interface TranslatorCredit {
  id: string;
  name: string;
  avatarUrl?: string;
  approvedCount: number;
  locales: string[];
}

interface PersonalStats {
  approvedCount: number;
  pendingCount: number;
  rank: number | null;
}

export default function Translate() {
  const { locale } = useParams<{ locale?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  useSEO({
    title: locale ? `Translate AMVerge (${locale})` : "Translate AMVerge",
    description: "Help translate AMVerge into your language with Discord login and live placeholder validation.",
  });

  const [authConfig, setAuthConfig] = useState<{ enabled: boolean; clientId: string }>({ enabled: false, clientId: "" });
  const [authNotice, setAuthNotice] = useState("");
  const [user, setUser] = useState<TranslatorUser | null>(null);
  const [token, setToken] = useState<string>(() => localStorage.getItem(TOKEN_KEY) || "");

  const [locales, setLocales] = useState<LocaleSummary[]>([]);
  const [loadingLocales, setLoadingLocales] = useState(false);
  const [langSearch, setLangSearch] = useState("");
  const [langFilter, setLangFilter] = useState<"all" | "active" | "pending">("all");
  const [topTranslators, setTopTranslators] = useState<TranslatorCredit[]>([]);
  const [personalStats, setPersonalStats] = useState<PersonalStats | null>(null);
  const [lastLocale, setLastLocale] = useState<string>(() => localStorage.getItem(LAST_LOCALE_KEY) || "");

  const [localeName, setLocaleName] = useState("");
  const [namespaces, setNamespaces] = useState<string[]>([]);
  const [entries, setEntries] = useState<StringEntry[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(false);

  const [nsFilter, setNsFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "missing" | "pending" | "translated">("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState("");
  const [draft, setDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [votingIds, setVotingIds] = useState<Set<number>>(() => new Set());
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<{ text: string; provider: string; model: string } | null>(null);
  const [feedback, setFeedback] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [mobileView, setMobileView] = useState<"list" | "editor">("list");
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2600);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const PAGE_SIZE = 50;

  // Load Discord OAuth config & restore session
  useEffect(() => {
    fetch(`${API_BASE}/api/translations/auth/config`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setAuthConfig(d))
      .catch(() => { });
  }, []);

  useEffect(() => {
    if (!token) {
      setUser(null);
      return;
    }
    fetch(`${API_BASE}/api/translations/auth/session`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user) setUser(d.user);
        else {
          localStorage.removeItem(TOKEN_KEY);
          setToken("");
          setUser(null);
        }
      })
      .catch(() => { });
  }, [token]);

  // Handle Discord OAuth callback (?code=...&state=...)
  useEffect(() => {
    const code = searchParams.get("code");
    if (!code) return;
    const state = searchParams.get("state") || "";
    const expectedState = sessionStorage.getItem("amverge_oauth_state") || "";
    sessionStorage.removeItem("amverge_oauth_state");

    if (!state || !expectedState || state !== expectedState) {
      setSearchParams({}, { replace: true });
      return;
    }

    const redirectUri = `${window.location.origin}/translate`;
    const returnLocale = sessionStorage.getItem("amverge_translate_return") || "";
    sessionStorage.removeItem("amverge_translate_return");

    fetch(`${API_BASE}/api/translations/auth/discord`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, redirectUri }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d?.token && d?.user) {
          localStorage.setItem(TOKEN_KEY, d.token);
          setToken(d.token);
          setUser(d.user);
        }
      })
      .catch(() => { })
      .finally(() => {
        setSearchParams({}, { replace: true });
        if (returnLocale) navigate(`/translate/${returnLocale}`, { replace: true });
      });
  }, [searchParams, setSearchParams, navigate]);

  const loadPersonalStats = (authToken: string) => {
    if (!authToken) {
      setPersonalStats(null);
      return;
    }
    fetch(`${API_BASE}/api/translations/me/stats`, {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        const src = d.stats || d;
        const approvedCount = Number(src.approvedCount ?? src.approved ?? 0);
        const pendingCount = Number(src.pendingCount ?? src.pending ?? 0);
        const rawRank = src.rank;
        const rank = typeof rawRank === "number" && Number.isFinite(rawRank) && rawRank > 0 ? rawRank : null;
        setPersonalStats({ approvedCount, pendingCount, rank });
      })
      .catch(() => { });
  };

  useEffect(() => {
    if (!user || !token) {
      setPersonalStats(null);
      return;
    }
    loadPersonalStats(token);
  }, [user, token]);

  useEffect(() => {
    if (locale) return;
    fetch(`${API_BASE}/api/translations/credits`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const list = Array.isArray(d) ? d : Array.isArray(d?.translators) ? d.translators : Array.isArray(d?.credits) ? d.credits : [];
        const normalized: TranslatorCredit[] = list
          .map((item: Record<string, unknown>, idx: number) => ({
            id: String(item.discordId ?? item.authorId ?? item.id ?? idx),
            name: String(item.username ?? item.authorName ?? item.name ?? "Translator"),
            avatarUrl: typeof (item.avatarUrl ?? item.authorAvatar ?? item.avatar) === "string"
              ? String(item.avatarUrl ?? item.authorAvatar ?? item.avatar)
              : undefined,
            approvedCount: Number(item.approvedCount ?? item.approved ?? item.count ?? 0),
            locales: Array.isArray(item.locales) ? item.locales.map((l) => String(l)) : [],
          }))
          .filter((t: TranslatorCredit) => t.approvedCount > 0)
          .slice(0, 8);
        setTopTranslators(normalized);
      })
      .catch(() => setTopTranslators([]));
  }, [locale]);

  // Load locales overview (requires Discord login)
  useEffect(() => {
    if (locale || !user || !token) return;
    setLoadingLocales(true);
    fetch(`${API_BASE}/api/translations/locales`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.locales) {
          setLocales(d.locales);
        } else {
          setLocales(
            Object.entries(FALLBACK_LOCALES).map(([code, name]) => ({
              code, name, totalKeys: 1413, pendingCount: 0, approvedCount: 0, contributorCount: 0,
            }))
          );
        }
      })
      .catch(() => {
        setLocales(
          Object.entries(FALLBACK_LOCALES).map(([code, name]) => ({
            code, name, totalKeys: 1413, pendingCount: 0, approvedCount: 0, contributorCount: 0,
          }))
        );
      })
      .finally(() => setLoadingLocales(false));
  }, [locale, user, token]);

  // Load selected locale strings (falls back to direct GitHub raw JSONs if Admin API is offline)
  const loadFromGitHubFallback = async (code: string) => {
    if (!Object.prototype.hasOwnProperty.call(FALLBACK_LOCALES, code)) return;
    const built: StringEntry[] = [];
    await Promise.all(
      FALLBACK_NAMESPACES.map(async (ns) => {
        const [enRes, tgtRes] = await Promise.all([
          fetch(`${RAW_GITHUB_BASE}/en/${ns}.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
          fetch(`${RAW_GITHUB_BASE}/${code}/${ns}.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
        ]);
        const enFlat = flattenObj(enRes);
        const tgtFlat = flattenObj(tgtRes);
        for (const [key, enVal] of Object.entries(enFlat)) {
          built.push({
            namespace: ns,
            key,
            en: enVal,
            current: tgtFlat[key] || "",
            placeholders: getPlaceholders(enVal),
            suggestions: [],
          });
        }
      })
    );
    built.sort((a, b) => (a.namespace === b.namespace ? a.key.localeCompare(b.key) : a.namespace.localeCompare(b.namespace)));
    setLocaleName(FALLBACK_LOCALES[code] || code);
    setNamespaces(FALLBACK_NAMESPACES);
    setEntries(built);
    if (built.length > 0) {
      setSelectedId(`${built[0].namespace}::${built[0].key}`);
      setDraft(built[0].current || "");
    }
  };

  const reloadLocale = (code: string) => {
    if (!token) return;
    setLoadingEntries(true);
    fetch(`${API_BASE}/api/translations/locale/${encodeURIComponent(code)}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.entries) {
          setLocaleName(d.name || code);
          setNamespaces(d.namespaces || []);
          setEntries(d.entries);
          if (!selectedId && d.entries.length > 0) {
            const first = d.entries[0];
            setSelectedId(`${first.namespace}::${first.key}`);
            setDraft(first.current || "");
          }
          return;
        }
        return loadFromGitHubFallback(code);
      })
      .catch(() => loadFromGitHubFallback(code))
      .finally(() => setLoadingEntries(false));
  };

  useEffect(() => {
    if (!locale) return;
    localStorage.setItem(LAST_LOCALE_KEY, locale);
    setLastLocale(locale);
  }, [locale]);

  useEffect(() => {
    if (!locale || !user || !token) return;
    setSelectedId("");
    setMobileView("list");
    reloadLocale(locale);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale, user, token]);

  const startDiscordLogin = () => {
    if (!authConfig.enabled || !authConfig.clientId) {
      setAuthNotice("Discord sign-in is temporarily unavailable. Please try again in a few minutes.");
      return;
    }
    setAuthNotice("");
    if (locale) sessionStorage.setItem("amverge_translate_return", locale);
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    const state = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    sessionStorage.setItem("amverge_oauth_state", state);
    const redirectUri = encodeURIComponent(`${window.location.origin}/translate`);
    const url = `https://discord.com/api/oauth2/authorize?client_id=${encodeURIComponent(authConfig.clientId)}&redirect_uri=${redirectUri}&response_type=code&scope=identify&state=${encodeURIComponent(state)}`;
    window.location.href = url;
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken("");
    setUser(null);
  };

  const getEntryStatus = (e: StringEntry): "translated" | "pending" | "missing" => {
    if (e.suggestions.some((s) => s.status === "pending")) return "pending";
    const approved = e.suggestions.find((s) => s.status === "approved");
    const effective = approved ? approved.value : e.current;
    return effective && effective !== e.en ? "translated" : "missing";
  };

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((e) => {
      if (nsFilter !== "all" && e.namespace !== nsFilter) return false;
      if (statusFilter !== "all" && getEntryStatus(e) !== statusFilter) return false;
      if (q && !e.key.toLowerCase().includes(q) && !e.en.toLowerCase().includes(q) && !e.current.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [entries, nsFilter, statusFilter, search]);

  useEffect(() => {
    setPage(1);
  }, [nsFilter, statusFilter, search, locale]);

  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedEntries = useMemo(
    () => filteredEntries.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredEntries, safePage]
  );

  const activeEntry = useMemo(
    () => entries.find((e) => `${e.namespace}::${e.key}` === selectedId) || pagedEntries[0] || null,
    [entries, pagedEntries, selectedId]
  );

  const activeFilteredIdx = useMemo(() => {
    if (!activeEntry) return -1;
    const activeId = `${activeEntry.namespace}::${activeEntry.key}`;
    return filteredEntries.findIndex((x) => `${x.namespace}::${x.key}` === activeId);
  }, [activeEntry, filteredEntries]);

  const localeProgress = useMemo(() => {
    const total = entries.length;
    if (total === 0) return { translated: 0, total: 0, pct: 0 };
    let translated = 0;
    for (const e of entries) {
      if (getEntryStatus(e) === "translated") translated++;
    }
    return { translated, total, pct: Math.round((translated / total) * 100) };
  }, [entries]);

  const keepAsIsTerms = useMemo(
    () => (activeEntry ? getKeepAsIsTerms(activeEntry.en) : []),
    [activeEntry]
  );

  const placeholderCheck = useMemo(() => {
    if (!activeEntry) {
      return {
        required: [] as string[],
        present: new Set<string>(),
        missing: [] as string[],
        extra: [] as string[],
        hasUnclosedBraces: false,
      };
    }
    const required = getPlaceholders(activeEntry.en);
    const draftPhs = getPlaceholders(draft);
    const requiredSet = new Set(required);
    const present = new Set(draftPhs);
    const missing = required.filter((ph) => !present.has(ph));
    const extra = draftPhs.filter((ph) => !requiredSet.has(ph));
    return {
      required,
      present,
      missing,
      extra,
      hasUnclosedBraces: hasUnclosedBraces(draft),
    };
  }, [activeEntry, draft]);

  const hasPlaceholderError =
    draft.trim().length > 0 &&
    (placeholderCheck.missing.length > 0 || placeholderCheck.extra.length > 0 || placeholderCheck.hasUnclosedBraces);

  const selectEntry = (e: StringEntry, focusTextarea = true) => {
    setSelectedId(`${e.namespace}::${e.key}`);
    const approved = e.suggestions.find((s) => s.status === "approved");
    setDraft(approved ? approved.value : e.current || "");
    setAiSuggestion(null);
    setFeedback(null);
    if (focusTextarea) {
      requestAnimationFrame(() => {
        textareaRef.current?.focus();
      });
    }
  };

  const selectEntryAt = (idx: number, focusTextarea = true) => {
    if (idx < 0 || idx >= filteredEntries.length) return;
    const target = filteredEntries[idx];
    const targetPage = Math.floor(idx / PAGE_SIZE) + 1;
    if (targetPage !== safePage) setPage(targetPage);
    selectEntry(target, focusTextarea);
  };

  const insertPlaceholder = (ph: string) => {
    const el = textareaRef.current;
    if (!el) {
      setDraft((d) => `${d}${d && !d.endsWith(" ") ? " " : ""}${ph}`);
      return;
    }
    const start = el.selectionStart ?? draft.length;
    const end = el.selectionEnd ?? draft.length;
    const next = draft.slice(0, start) + ph + draft.slice(end);
    const caret = start + ph.length;
    setDraft(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(caret, caret);
    });
  };

  const resetFilters = () => {
    setSearch("");
    setNsFilter("all");
    setStatusFilter("all");
  };

  const handleAiSuggest = async () => {
    if (!activeEntry || !locale || !token) return;
    setAiLoading(true);
    setFeedback(null);
    try {
      const resp = await fetch(`${API_BASE}/api/translations/ai-suggest`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          locale,
          namespace: activeEntry.namespace,
          key: activeEntry.key,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setFeedback({ type: "error", text: data?.message || "AI suggestion failed." });
      } else if (data?.suggestion) {
        setAiSuggestion({ text: data.suggestion, provider: data.provider || "AI", model: data.model || "" });
      }
    } catch {
      setFeedback({ type: "error", text: "Network error while requesting AI suggestion." });
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (autoAdvance = false) => {
    if (!activeEntry || !locale || !token || hasPlaceholderError) return;
    setSubmitting(true);
    setFeedback(null);
    const currentId = `${activeEntry.namespace}::${activeEntry.key}`;
    const currentIdx = filteredEntries.findIndex((x) => `${x.namespace}::${x.key}` === currentId);
    try {
      const resp = await fetch(`${API_BASE}/api/translations/suggest`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          locale,
          namespace: activeEntry.namespace,
          key: activeEntry.key,
          value: draft,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setFeedback({ type: "error", text: data?.message || "Failed to submit translation." });
      } else {
        const willAdvance = autoAdvance && currentIdx >= 0 && currentIdx < filteredEntries.length - 1;
        const msg = user?.isAdmin ? "Saved and approved." : "Submitted for maintainer review.";
        setFeedback({ type: "success", text: msg });
        showToast(willAdvance ? "Saved! Moving to next string..." : msg);
        reloadLocale(locale);
        loadPersonalStats(token);
        if (willAdvance) {
          selectEntryAt(currentIdx + 1, true);
        }
      }
    } catch {
      setFeedback({ type: "error", text: "Network error while submitting." });
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (!locale || !user) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || e.keyCode === 229) return;

      if (e.key === "Escape" && showShortcuts) {
        e.preventDefault();
        setShowShortcuts(false);
        return;
      }

      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      const inField = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";

      if (!inField && !e.ctrlKey && !e.metaKey && !e.altKey && e.key === "?") {
        e.preventDefault();
        setShowShortcuts((v) => !v);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key === "Enter") {
        e.preventDefault();
        if (activeEntry && draft.trim() && !submitting && !hasPlaceholderError) {
          handleSubmit(true);
        }
        return;
      }

      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const activeId = activeEntry ? `${activeEntry.namespace}::${activeEntry.key}` : "";
        const idx = filteredEntries.findIndex((x) => `${x.namespace}::${x.key}` === activeId);

        if (e.shiftKey && e.key === "ArrowDown") {
          e.preventDefault();
          if (filteredEntries.length === 0) return;
          for (let offset = 1; offset <= filteredEntries.length; offset++) {
            const candidateIdx = (Math.max(idx, -1) + offset) % filteredEntries.length;
            if (getEntryStatus(filteredEntries[candidateIdx]) === "missing") {
              selectEntryAt(candidateIdx, true);
              break;
            }
          }
          return;
        }

        if (!e.shiftKey && e.key === "ArrowDown") {
          e.preventDefault();
          if (idx >= 0 && idx < filteredEntries.length - 1) selectEntryAt(idx + 1, true);
          return;
        }

        if (!e.shiftKey && e.key === "ArrowUp") {
          e.preventDefault();
          if (idx > 0) selectEntryAt(idx - 1, true);
          return;
        }

        if (!e.shiftKey && (e.code === "KeyG" || e.key.toLowerCase() === "g")) {
          e.preventDefault();
          if (!aiLoading) handleAiSuggest();
          return;
        }

        if (!e.shiftKey && (e.code === "KeyA" || e.key.toLowerCase() === "a")) {
          e.preventDefault();
          if (aiSuggestion) {
            setDraft(aiSuggestion.text);
            requestAnimationFrame(() => textareaRef.current?.focus());
          }
          return;
        }

        if (!e.shiftKey && (e.code === "KeyC" || e.key.toLowerCase() === "c")) {
          e.preventDefault();
          if (activeEntry) {
            setDraft(activeEntry.en);
            requestAnimationFrame(() => textareaRef.current?.focus());
          }
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const handleVote = async (sug: Suggestion) => {
    if (!token || !user || votingIds.has(sug.id)) return;
    const prevVoted = Boolean(sug.userVoted);
    const prevCount = Number(sug.votesCount ?? 0);
    const nextVoted = !prevVoted;
    const nextCount = Math.max(0, prevCount + (nextVoted ? 1 : -1));

    const applyVoteState = (voted: boolean, count: number) => {
      setEntries((prev) =>
        prev.map((entry) => {
          if (!entry.suggestions.some((s) => s.id === sug.id)) return entry;
          return {
            ...entry,
            suggestions: entry.suggestions.map((s) =>
              s.id === sug.id ? { ...s, userVoted: voted, votesCount: count } : s
            ),
          };
        })
      );
    };

    setVotingIds((prev) => new Set(prev).add(sug.id));
    applyVoteState(nextVoted, nextCount);

    try {
      const resp = await fetch(`${API_BASE}/api/translations/${sug.id}/vote`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) {
        applyVoteState(prevVoted, prevCount);
        return;
      }
      const data = await resp.json().catch(() => null);
      if (data && typeof data === "object") {
        const serverVoted = typeof data.userVoted === "boolean" ? data.userVoted : nextVoted;
        const serverCount = typeof data.votesCount === "number" ? data.votesCount : nextCount;
        applyVoteState(serverVoted, serverCount);
      }
    } catch {
      applyVoteState(prevVoted, prevCount);
    } finally {
      setVotingIds((prev) => {
        const next = new Set(prev);
        next.delete(sug.id);
        return next;
      });
    }
  };

  const handleReview = async (id: number, status: "approved" | "rejected") => {
    if (!token || !locale) return;
    await fetch(`${API_BASE}/api/translations/${id}/review`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    reloadLocale(locale);
  };

  const handleExport = async () => {
    if (!token || !locale) return;
    const resp = await fetch(`${API_BASE}/api/translations/export`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ locale }),
    });
    if (!resp.ok) return;
    const bundle = await resp.json();
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `amverge-i18n-${locale}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const personalStatsPill = personalStats ? (
    <div className="tr-stats-pill" title="Your translation stats">
      <span><strong>{personalStats.approvedCount}</strong> approved</span>
      <span className="tr-stats-sep">·</span>
      <span><strong>{personalStats.pendingCount}</strong> pending</span>
      {personalStats.rank != null && (
        <>
          <span className="tr-stats-sep">·</span>
          <span>Rank <strong>#{personalStats.rank}</strong></span>
        </>
      )}
    </div>
  ) : null;

  const authControls = (
    <div className="tr-auth-bar">
      {user ? (
        <>
          <div className="tr-user-pill">
            {user.avatarUrl && <img src={user.avatarUrl} alt={user.username} />}
            <span>{user.username}</span>
            {user.isAdmin && <span className="tr-badge-admin">Maintainer</span>}
          </div>
          <button type="button" className="tr-btn-ghost" onClick={logout} title="Sign out">
            <FiLogOut />
          </button>
        </>
      ) : (
        <button type="button" className="tr-discord-btn" onClick={startDiscordLogin}>
          <FaDiscord /> Sign in with Discord
        </button>
      )}
    </div>
  );

  const filteredLocales = useMemo(() => {
    const q = langSearch.trim().toLowerCase();
    return locales.filter((loc) => {
      if (langFilter === "active" && !ACTIVE_APP_LOCALES.has(loc.code)) return false;
      if (langFilter === "pending" && loc.pendingCount === 0) return false;
      if (q) {
        const native = (NATIVE_NAMES[loc.code] || "").toLowerCase();
        if (!loc.name.toLowerCase().includes(q) && !loc.code.toLowerCase().includes(q) && !native.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [locales, langSearch, langFilter]);

  const continueLocale = useMemo(() => {
    if (!lastLocale) return null;
    const match = locales.find((l) => l.code === lastLocale);
    const fallbackName = FALLBACK_LOCALES[lastLocale];
    if (!match && !fallbackName) return null;
    return {
      code: lastLocale,
      label: NATIVE_NAMES[lastLocale] || match?.name || fallbackName || lastLocale,
      flag: getLocaleFlag(lastLocale),
    };
  }, [lastLocale, locales]);

  const topTranslatorsStrip = topTranslators.length > 0 ? (
    <section className="tr-credits-strip" aria-label="Top translators">
      <span className="tr-credits-label">Top Translators</span>
      <div className="tr-credits-list">
        {topTranslators.map((tr, i) => (
          <div key={tr.id} className="tr-credit-item">
            <span className="tr-credit-rank">#{i + 1}</span>
            {tr.avatarUrl && <img src={tr.avatarUrl} alt={tr.name} className="tr-credit-avatar" loading="lazy" />}
            <span className="tr-credit-name">{tr.name}</span>
            {tr.locales.length > 0 && (
              <span className="tr-credit-locales">
                {tr.locales.slice(0, 2).map((loc) => {
                  const flag = getLocaleFlag(loc);
                  return flag ? (
                    <img key={loc} src={flag} alt={loc} title={loc} className="tr-flag tr-flag-xs" loading="lazy" />
                  ) : (
                    <span key={loc} className="tr-credit-locale">{loc.split("-")[0]}</span>
                  );
                })}
              </span>
            )}
            <span className="tr-credit-count" title={`${tr.approvedCount} approved strings`}>
              {formatCompactCount(tr.approvedCount)}
            </span>
          </div>
        ))}
      </div>
    </section>
  ) : null;

  // Avoid flashing the Discord sign-in gate while restoring an existing session or completing OAuth
  if (!user && (token || searchParams.get("code"))) {
    return (
      <div className="page page-translate">
        <div className="tr-ov-header">
          <Skeleton width="240px" height="44px" />
          <div style={{ marginTop: 12 }}>
            <Skeleton width="360px" height="18px" />
          </div>
        </div>
        <div className="tr-locale-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} height="118px" borderRadius="12px" />
          ))}
        </div>
      </div>
    );
  }

  // Require Discord login to access translation pages
  if (!user) {
    return (
      <div className="page page-translate page-translate-gate fade-in-children">
        <section className="tr-gate-card">
          <h1 className="tr-gate-title">
            Translate <span>AMV</span>erge
          </h1>
          <p className="tr-gate-lead">
            Sign in with Discord to help translate AMVerge with live placeholder checks and AI suggestions.
          </p>
          <div className="tr-gate-actions">
            {authControls}
          </div>
          {authNotice && <div className="tr-auth-notice">{authNotice}</div>}
        </section>

        {topTranslatorsStrip && (
          <div className="tr-gate-credits">
            {topTranslatorsStrip}
          </div>
        )}
      </div>
    );
  }

  // Overview: Language Grid
  if (!locale) {
    return (
      <div className="page page-translate page-translate-overview fade-in-children">
        <header className="tr-ov-header">
          <div className="tr-ov-header-top">
            <div className="tr-ov-title-group">
              <h1 className="page-title tr-ov-title">
                Translate <span>AMV</span>erge
              </h1>
              <p className="tr-ov-sub">
                Help localize AMVerge for the community. Pick a language below to start translating.
              </p>
            </div>
            <div className="tr-ov-user-group">
              {personalStatsPill}
              <div className="tr-ov-auth">{authControls}</div>
            </div>
          </div>

          {continueLocale && (
            <div className="tr-ov-quick-row">
              <Link to={`/translate/${continueLocale.code}`} className="tr-continue-btn">
                <span>Continue translating</span>
                {continueLocale.flag && (
                  <img src={continueLocale.flag} alt="" className="tr-flag tr-flag-xs" />
                )}
                <strong>{continueLocale.label}</strong>
                <FiArrowRight />
              </Link>
            </div>
          )}

          {authNotice && <div className="tr-auth-notice">{authNotice}</div>}
        </header>

        {topTranslatorsStrip}

        <div className="tr-lang-controls">
          <div className="tr-lang-search">
            <FiSearch />
            <input
              type="text"
              placeholder="Search languages (e.g. Romanian, 日本語, fr-FR)..."
              value={langSearch}
              onChange={(e) => setLangSearch(e.target.value)}
            />
            {langSearch && (
              <button
                type="button"
                className="tr-filter-clear"
                onClick={() => setLangSearch("")}
                aria-label="Clear language search"
              >
                <FiX />
              </button>
            )}
          </div>
          <div className="tr-lang-pills" role="tablist" aria-label="Filter languages">
            <button
              type="button"
              role="tab"
              aria-selected={langFilter === "all"}
              className={`tr-pill ${langFilter === "all" ? "active" : ""}`}
              onClick={() => setLangFilter("all")}
            >
              All ({locales.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={langFilter === "active"}
              className={`tr-pill ${langFilter === "active" ? "active" : ""}`}
              onClick={() => setLangFilter("active")}
            >
              In App ({ACTIVE_APP_LOCALES.size})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={langFilter === "pending"}
              className={`tr-pill ${langFilter === "pending" ? "active" : ""}`}
              onClick={() => setLangFilter("pending")}
            >
              Has Pending
            </button>
          </div>
        </div>

        {loadingLocales ? (
          <div className="tr-locale-grid">
            {Array.from({ length: 12 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : (
          <div className="tr-locale-grid">
            {filteredLocales.map((loc) => {
              const isLive = ACTIVE_APP_LOCALES.has(loc.code);
              const pct = isLive
                ? 100
                : loc.totalKeys > 0
                  ? Math.min(100, Math.round((loc.approvedCount / loc.totalKeys) * 100))
                  : 0;
              const flag = getLocaleFlag(loc.code);
              return (
                <Link key={loc.code} to={`/translate/${loc.code}`} className="tr-locale-card">
                  <div className="tr-locale-head">
                    <div className="tr-locale-titles">
                      <span className="tr-locale-native">
                        {flag && <img src={flag} alt="" className="tr-flag tr-flag-card" loading="lazy" />}
                        {NATIVE_NAMES[loc.code] || loc.name}
                      </span>
                      <span className="tr-locale-name">{loc.name}</span>
                    </div>
                    <div className="tr-locale-badges">
                      {isLive && <span className="tr-badge-live">In App</span>}
                      <span className="tr-locale-code">{loc.code}</span>
                    </div>
                  </div>
                  <div className="tr-progress-track">
                    <div className="tr-progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="tr-locale-meta">
                    <div className="tr-meta-tags">
                      <span className={`tr-locale-pct ${pct === 100 ? "is-complete" : ""}`}>{pct}%</span>
                      <span>{loc.totalKeys} strings</span>
                      {loc.pendingCount > 0 && <span className="tr-pending-tag">{loc.pendingCount} pending</span>}
                    </div>
                    <FiArrowRight className="tr-locale-arrow" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Editor View
  const localeFlag = getLocaleFlag(locale);

  return (
    <div className="page page-translate page-translate-editor">
      <header className="tr-ed-header">
        <div className="tr-ed-header-inner">
          <div className="tr-ed-header-left">
            <Link to="/translate" className="tr-back-pill">
              <FiArrowLeft />
              <span>Languages</span>
            </Link>
            <div className="tr-ed-locale-id">
              {localeFlag && <img src={localeFlag} alt="" className="tr-flag tr-flag-header" />}
              <h1 className="tr-ed-title">{localeName || locale}</h1>
              <span className="tr-locale-code">{locale}</span>
            </div>
          </div>

          <div className="tr-ed-header-right">
            {!loadingEntries && localeProgress.total > 0 && (
              <div
                className="tr-ed-completion"
                title={`${localeProgress.translated} of ${localeProgress.total} strings translated`}
              >
                <strong>{localeProgress.pct}%</strong>
                <span className="tr-stats-sep">·</span>
                <span>{localeProgress.translated}/{localeProgress.total}</span>
              </div>
            )}
            {personalStatsPill}
            {user?.isAdmin && (
              <button type="button" className="tr-btn-ghost tr-ed-icon-btn" onClick={handleExport} title="Export JSON">
                <FiDownload />
                <span className="tr-hide-sm">Export</span>
              </button>
            )}
            <div className="tr-shortcuts-wrap">
              <button
                type="button"
                className={`tr-btn-ghost tr-shortcuts-btn ${showShortcuts ? "active" : ""}`}
                title="Keyboard shortcuts (?)"
                aria-expanded={showShortcuts}
                onClick={() => setShowShortcuts((v) => !v)}
              >
                ?
              </button>
              {showShortcuts && (
                <div className="tr-shortcuts-popover" role="dialog" aria-label="Keyboard shortcuts">
                  <div className="tr-shortcuts-head">
                    <span>Keyboard Shortcuts</span>
                    <button type="button" className="tr-shortcuts-close" onClick={() => setShowShortcuts(false)} aria-label="Close">
                      <FiX />
                    </button>
                  </div>
                  <div className="tr-shortcuts-list">
                    <div className="tr-shortcut-row">
                      <span>Submit &amp; next</span>
                      <kbd>{MOD_LABEL} + Enter</kbd>
                    </div>
                    <div className="tr-shortcut-row">
                      <span>Next / previous string</span>
                      <kbd>{ALT_LABEL} + ↓ / ↑</kbd>
                    </div>
                    <div className="tr-shortcut-row">
                      <span>Next untranslated</span>
                      <kbd>{ALT_LABEL} + Shift + ↓</kbd>
                    </div>
                    <div className="tr-shortcut-row">
                      <span>Generate AI suggestion</span>
                      <kbd>{ALT_LABEL} + G</kbd>
                    </div>
                    <div className="tr-shortcut-row">
                      <span>Apply AI suggestion</span>
                      <kbd>{ALT_LABEL} + A</kbd>
                    </div>
                    <div className="tr-shortcut-row">
                      <span>Copy English source</span>
                      <kbd>{ALT_LABEL} + C</kbd>
                    </div>
                    <div className="tr-shortcut-row">
                      <span>Toggle this menu</span>
                      <kbd>?</kbd>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="tr-ed-auth">{authControls}</div>
          </div>
        </div>
        <div
          className="tr-ed-progress-bar"
          role="progressbar"
          aria-valuenow={localeProgress.pct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="tr-ed-progress-fill" style={{ width: `${localeProgress.pct}%` }} />
        </div>
      </header>

      <div className="tr-filter-bar">
        <div className="tr-filter-search">
          <FiSearch />
          <input
            type="text"
            placeholder="Search keys or English text..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button type="button" className="tr-filter-clear" onClick={() => setSearch("")} aria-label="Clear search">
              <FiX />
            </button>
          )}
        </div>

        <div className="tr-segmented" role="tablist" aria-label="Filter by status">
          {(
            [
              { id: "all", label: "All" },
              { id: "missing", label: "Missing" },
              { id: "pending", label: "Pending" },
              { id: "translated", label: "Approved" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab.id}
              className={`tr-seg-btn ${statusFilter === tab.id ? "active" : ""}`}
              onClick={() => setStatusFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <select
          className="tr-select tr-filter-select"
          value={nsFilter}
          onChange={(e) => setNsFilter(e.target.value)}
          aria-label="Filter by section"
        >
          <option value="all">All sections</option>
          {namespaces.map((ns) => (
            <option key={ns} value={ns}>{formatNamespace(ns)}</option>
          ))}
        </select>

        <span className="tr-filter-count">
          {filteredEntries.length} / {entries.length}
        </span>
      </div>

      {loadingEntries ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <Skeleton height="48px" />
          <Skeleton height="420px" />
        </div>
      ) : (
        <div className={`tr-workspace tr-mobile-${mobileView}`}>
          <aside className="tr-list-col" aria-label="Translation strings">
            <div className="tr-list">
              {filteredEntries.length === 0 ? (
                <div className="tr-empty-state">
                  {statusFilter === "missing" ? (
                    <>
                      <div className="tr-empty-icon"><FiCheck /></div>
                      <div className="tr-empty-title">All strings in this filter are translated!</div>
                      <p className="tr-empty-sub">Switch filters to review translated or pending strings.</p>
                    </>
                  ) : (
                    <>
                      <div className="tr-empty-title">No matching strings</div>
                      <p className="tr-empty-sub">Try adjusting your search or filter criteria.</p>
                    </>
                  )}
                  <button type="button" className="tr-btn-ghost" onClick={resetFilters}>
                    Reset filters
                  </button>
                </div>
              ) : (
                pagedEntries.map((e) => {
                  const id = `${e.namespace}::${e.key}`;
                  const st = getEntryStatus(e);
                  const isActive = activeEntry && `${activeEntry.namespace}::${activeEntry.key}` === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`tr-list-item ${isActive ? "active" : ""}`}
                      onClick={() => {
                        selectEntry(e);
                        setMobileView("editor");
                      }}
                    >
                      <div className="tr-list-top">
                        <span className={`tr-status-dot ${st}`} />
                        <div className="tr-list-en">{e.en}</div>
                      </div>
                      <div className="tr-list-meta">
                        <span className="tr-ns-badge">{formatNamespace(e.namespace)}</span>
                        <span className="tr-list-key">{e.key}</span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
            {totalPages > 1 && (
              <div className="tr-pagination">
                <button
                  type="button"
                  className="tr-btn-ghost tr-page-btn"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <FiChevronLeft /> Prev
                </button>
                <span className="tr-page-info">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  className="tr-btn-ghost tr-page-btn"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next <FiChevronRight />
                </button>
              </div>
            )}
          </aside>

          {activeEntry ? (
            <section className="tr-editor-pane" aria-label="Translation editor">
              <div className="tr-pane-head">
                <div className="tr-pane-ident">
                  <button
                    type="button"
                    className="tr-btn-ghost tr-mobile-back"
                    onClick={() => setMobileView("list")}
                  >
                    <FiArrowLeft /> Strings
                  </button>
                  <span className={`tr-status-dot ${getEntryStatus(activeEntry)}`} />
                  <span className="tr-ns-badge tr-ns-badge-lg">{formatNamespace(activeEntry.namespace)}</span>
                  <span className="tr-pane-raw-key">{activeEntry.key}</span>
                </div>
                <div className="tr-pane-stepper">
                  <button
                    type="button"
                    className="tr-stepper-btn"
                    title={`Previous string (${ALT_LABEL}+↑)`}
                    aria-label="Previous string"
                    disabled={activeFilteredIdx <= 0}
                    onClick={() => {
                      if (activeFilteredIdx > 0) selectEntryAt(activeFilteredIdx - 1, true);
                    }}
                  >
                    <FiChevronLeft />
                  </button>
                  <span className="tr-stepper-count">
                    {activeFilteredIdx >= 0 ? activeFilteredIdx + 1 : 0} / {filteredEntries.length}
                  </span>
                  <button
                    type="button"
                    className="tr-stepper-btn"
                    title={`Next string (${ALT_LABEL}+↓)`}
                    aria-label="Next string"
                    disabled={activeFilteredIdx < 0 || activeFilteredIdx >= filteredEntries.length - 1}
                    onClick={() => {
                      if (activeFilteredIdx >= 0 && activeFilteredIdx < filteredEntries.length - 1) {
                        selectEntryAt(activeFilteredIdx + 1, true);
                      }
                    }}
                  >
                    <FiChevronRight />
                  </button>
                </div>
              </div>

              <div className="tr-source-block">
                <div className="tr-field-head">
                  <span>English (Source)</span>
                  <button
                    type="button"
                    className="tr-copy-btn"
                    onClick={() => setDraft(activeEntry.en)}
                    disabled={!user}
                    title={`Copy English source (${ALT_LABEL}+C)`}
                  >
                    <FiCopy /> Copy
                  </button>
                </div>
                <div className="tr-source-box">{activeEntry.en}</div>
                {keepAsIsTerms.length > 0 && (
                  <div className="tr-glossary-hint">
                    <span className="tr-glossary-label">Keep as-is:</span>
                    <span className="tr-glossary-terms">{keepAsIsTerms.join(" · ")}</span>
                  </div>
                )}
                {placeholderCheck.required.length > 0 && (
                  <div className="tr-source-chips">
                    <span className="tr-chips-label">Placeholders:</span>
                    <div className="tr-chips">
                      {placeholderCheck.required.map((ph) => {
                        const isPresent = placeholderCheck.present.has(ph);
                        return (
                          <button
                            key={ph}
                            type="button"
                            className={`tr-chip ${isPresent ? "is-present" : "is-missing"}`}
                            title={isPresent ? "Present in draft" : "Missing from draft (click to insert)"}
                            onClick={() => insertPlaceholder(ph)}
                          >
                            {ph}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="tr-composer">
                <div className="tr-composer-head">
                  <span>{localeName || locale} Translation</span>
                  <span
                    className={
                      draft.length > activeEntry.en.length * 1.5 && activeEntry.en.length >= 8
                        ? "tr-char-count tr-char-warn"
                        : "tr-char-count"
                    }
                  >
                    {draft.length} / {activeEntry.en.length}
                  </span>
                </div>
                <textarea
                  ref={textareaRef}
                  className="tr-textarea"
                  placeholder={user ? `Enter ${localeName || locale} translation...` : "Sign in with Discord above to submit a translation."}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  disabled={!user}
                />

                {hasPlaceholderError && (
                  <div className="tr-ph-warning" role="alert">
                    {placeholderCheck.missing.length > 0 && (
                      <div>
                        <strong>Missing placeholders:</strong> {placeholderCheck.missing.join(", ")}
                      </div>
                    )}
                    {placeholderCheck.extra.length > 0 && (
                      <div>
                        <strong>Unknown placeholders:</strong> {placeholderCheck.extra.join(", ")}
                      </div>
                    )}
                    {placeholderCheck.hasUnclosedBraces && (
                      <div>
                        <strong>Unclosed braces:</strong> Check that every <code>{"{{"}</code> has a matching <code>{"}}"}</code>.
                      </div>
                    )}
                  </div>
                )}

                <div className="tr-composer-foot">
                  <div className="tr-composer-foot-left">
                    <button
                      type="button"
                      className="tr-btn-ghost tr-ai-gen-btn"
                      disabled={!user || aiLoading}
                      onClick={handleAiSuggest}
                      title={`Generate AI suggestion (${ALT_LABEL}+G)`}
                    >
                      <HiOutlineSparkles />
                      <span>{aiLoading ? "Generating..." : "Generate AI"}</span>
                    </button>
                    {feedback && (
                      <span className={feedback.type === "error" ? "tr-error" : "tr-success"}>
                        {feedback.text}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    className="tr-btn-accent tr-submit-btn"
                    disabled={!user || !draft.trim() || submitting || hasPlaceholderError}
                    onClick={() => handleSubmit(false)}
                  >
                    <FiSend />
                    <span>{submitting ? "Submitting..." : "Submit Translation"}</span>
                  </button>
                </div>
              </div>

              <div className="tr-shortcut-bar" aria-label="Keyboard shortcuts">
                <span><kbd>{MOD_LABEL}↵</kbd> Submit</span>
                <span className="tr-shortcut-dot">·</span>
                <span><kbd>{ALT_LABEL}G</kbd> AI draft</span>
                {aiSuggestion && (
                  <>
                    <span className="tr-shortcut-dot">·</span>
                    <span><kbd>{ALT_LABEL}A</kbd> Use AI</span>
                  </>
                )}
                <span className="tr-shortcut-dot">·</span>
                <span><kbd>{ALT_LABEL}↑↓</kbd> Navigate</span>
                <button
                  type="button"
                  className="tr-shortcut-more"
                  onClick={() => setShowShortcuts((v) => !v)}
                >
                  <kbd>?</kbd> All
                </button>
              </div>

              {(aiLoading || aiSuggestion) && (
                <div className="tr-ai-section">
                  {aiLoading ? (
                    <div className="tr-ai-card tr-ai-card-loading" aria-busy="true">
                      <div className="tr-ai-shimmer tr-ai-shimmer-line" />
                      <div className="tr-ai-shimmer tr-ai-shimmer-line short" />
                    </div>
                  ) : aiSuggestion ? (
                    <div className="tr-ai-card">
                      <div
                        className="tr-ai-card-text"
                        title="Click to use this suggestion"
                        onClick={() => setDraft(aiSuggestion.text)}
                      >
                        {aiSuggestion.text}
                      </div>
                      <div className="tr-ai-card-foot">
                        <span className="tr-ai-provider">
                          <HiOutlineSparkles />
                          {aiSuggestion.provider}{aiSuggestion.model ? ` · ${aiSuggestion.model}` : ""}
                        </span>
                        <button
                          type="button"
                          className="tr-btn-ghost tr-ai-use-btn"
                          onClick={() => setDraft(aiSuggestion.text)}
                        >
                          <span>Use</span>
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              )}

              {activeEntry.suggestions.length > 0 && (
                <div className="tr-suggestions">
                  <div className="tr-suggestions-head">
                    Existing Suggestions ({activeEntry.suggestions.length})
                  </div>
                  {[...activeEntry.suggestions]
                    .sort((a, b) => Number(b.votesCount ?? 0) - Number(a.votesCount ?? 0))
                    .map((sug) => {
                      const votesCount = Number(sug.votesCount ?? 0);
                      const userVoted = Boolean(sug.userVoted);
                      return (
                        <div key={sug.id} className="tr-sug-card">
                          <div className="tr-sug-value">{sug.value}</div>
                          <div className="tr-sug-meta">
                            <span>
                              {sug.authorName} · <strong className={`tr-sug-status ${sug.status}`}>{sug.status}</strong>
                            </span>
                            <div className="tr-sug-actions">
                              <button
                                type="button"
                                className={`tr-vote-btn ${userVoted ? "active" : ""}`}
                                onClick={() => handleVote(sug)}
                                disabled={!user || votingIds.has(sug.id)}
                                aria-pressed={userVoted}
                                title={userVoted ? "Remove upvote" : "Upvote suggestion"}
                              >
                                <span className="tr-vote-arrow" aria-hidden="true">▲</span>
                                <span>{votesCount}</span>
                              </button>
                              {user?.isAdmin && sug.status === "pending" && (
                                <>
                                  <button type="button" className="tr-btn-ghost" onClick={() => handleReview(sug.id, "approved")} title="Approve">
                                    <FiCheck /> Approve
                                  </button>
                                  <button type="button" className="tr-btn-ghost" onClick={() => handleReview(sug.id, "rejected")} title="Reject">
                                    <FiX /> Reject
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </section>
          ) : (
            <section className="tr-editor-pane tr-empty-pane">
              {filteredEntries.length === 0 ? (
                <div className="tr-empty-state">
                  {statusFilter === "missing" ? (
                    <>
                      <div className="tr-empty-icon"><FiCheck /></div>
                      <div className="tr-empty-title">All strings in this filter are translated!</div>
                      <p className="tr-empty-sub">Switch filters to review translated or pending strings.</p>
                    </>
                  ) : (
                    <>
                      <div className="tr-empty-title">No matching strings</div>
                      <p className="tr-empty-sub">Try adjusting your search or filter criteria.</p>
                    </>
                  )}
                  <button type="button" className="tr-btn-ghost" onClick={resetFilters}>
                    Reset filters
                  </button>
                </div>
              ) : (
                "Select a string on the left to translate."
              )}
            </section>
          )}
        </div>
      )}

      {toast && (
        <div className="tr-toast" role="status" aria-live="polite">
          <FiCheck />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

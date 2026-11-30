import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { FaDiscord } from "react-icons/fa";
import { FiArrowLeft, FiCheck, FiDownload, FiLogOut, FiSend, FiX } from "react-icons/fi";
import useSEO from "../hooks/useSEO";
import { Skeleton, SkeletonCard } from "../components/ui/Skeleton";
import "../css/translate.css";

const API_BASE = (import.meta.env.VITE_ADMIN_API_URL || "http://localhost:3001").replace(/\/$/, "");
const TOKEN_KEY = "amverge_translator_token";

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
}

interface StringEntry {
  namespace: string;
  key: string;
  en: string;
  current: string;
  placeholders: string[];
  suggestions: Suggestion[];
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
  const [user, setUser] = useState<TranslatorUser | null>(null);
  const [token, setToken] = useState<string>(() => localStorage.getItem(TOKEN_KEY) || "");

  const [locales, setLocales] = useState<LocaleSummary[]>([]);
  const [loadingLocales, setLoadingLocales] = useState(false);

  const [localeName, setLocaleName] = useState("");
  const [namespaces, setNamespaces] = useState<string[]>([]);
  const [entries, setEntries] = useState<StringEntry[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(false);

  const [nsFilter, setNsFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "missing" | "pending" | "translated">("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [draft, setDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "error" | "success"; text: string } | null>(null);

  // Load Discord OAuth config & restore session
  useEffect(() => {
    fetch(`${API_BASE}/api/translations/auth/config`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setAuthConfig(d))
      .catch(() => {});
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
      .catch(() => {});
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
      .catch(() => {})
      .finally(() => {
        setSearchParams({}, { replace: true });
        if (returnLocale) navigate(`/translate/${returnLocale}`, { replace: true });
      });
  }, [searchParams, setSearchParams, navigate]);

  // Load locales overview
  useEffect(() => {
    if (locale) return;
    setLoadingLocales(true);
    fetch(`${API_BASE}/api/translations/locales`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.locales) setLocales(d.locales);
      })
      .catch(() => {})
      .finally(() => setLoadingLocales(false));
  }, [locale]);

  // Load selected locale strings
  const reloadLocale = (code: string) => {
    setLoadingEntries(true);
    fetch(`${API_BASE}/api/translations/locale/${encodeURIComponent(code)}`)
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
        }
      })
      .catch(() => {})
      .finally(() => setLoadingEntries(false));
  };

  useEffect(() => {
    if (!locale) return;
    setSelectedId("");
    reloadLocale(locale);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale]);

  const startDiscordLogin = () => {
    if (!authConfig.clientId) return;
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

  const activeEntry = useMemo(
    () => entries.find((e) => `${e.namespace}::${e.key}` === selectedId) || filteredEntries[0] || null,
    [entries, filteredEntries, selectedId]
  );

  const selectEntry = (e: StringEntry) => {
    setSelectedId(`${e.namespace}::${e.key}`);
    const approved = e.suggestions.find((s) => s.status === "approved");
    setDraft(approved ? approved.value : e.current || "");
    setFeedback(null);
  };

  const handleSubmit = async () => {
    if (!activeEntry || !locale || !token) return;
    setSubmitting(true);
    setFeedback(null);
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
        setFeedback({
          type: "success",
          text: user?.isAdmin ? "Saved and approved." : "Submitted for maintainer review.",
        });
        reloadLocale(locale);
      }
    } catch {
      setFeedback({ type: "error", text: "Network error while submitting." });
    } finally {
      setSubmitting(false);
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
        <button
          type="button"
          className="tr-discord-btn"
          onClick={startDiscordLogin}
          disabled={!authConfig.enabled}
        >
          <FaDiscord /> Sign in with Discord to Translate
        </button>
      )}
    </div>
  );

  // Overview: Language Grid
  if (!locale) {
    return (
      <div className="tr-page fade-in-children">
        <div className="tr-hero">
          <div>
            <h1>Translate AMVerge</h1>
            <p>
              Help localize AMVerge into your language. Sign in with Discord to submit
              translations with live placeholder checks and maintainer review.
            </p>
          </div>
          {authControls}
        </div>

        {loadingLocales ? (
          <div className="tr-locale-grid">
            {Array.from({ length: 12 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : (
          <div className="tr-locale-grid">
            {locales.map((loc) => (
              <Link key={loc.code} to={`/translate/${loc.code}`} className="tr-locale-card">
                <div className="tr-locale-head">
                  <span className="tr-locale-name">{loc.name}</span>
                  <span className="tr-locale-code">{loc.code}</span>
                </div>
                <div className="tr-locale-meta">
                  <span>{loc.totalKeys} strings</span>
                  {loc.pendingCount > 0 && <span>{loc.pendingCount} pending</span>}
                  {loc.approvedCount > 0 && <span>{loc.approvedCount} approved</span>}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Editor View
  return (
    <div className="tr-page">
      <div className="tr-editor-topbar">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Link to="/translate" className="tr-btn-ghost" style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 6 }}>
            <FiArrowLeft /> Languages
          </Link>
          <h1 style={{ margin: 0, fontSize: "1.6rem" }}>
            {localeName || locale} <span className="tr-locale-code">({locale})</span>
          </h1>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {user?.isAdmin && (
            <button type="button" className="tr-btn-ghost" onClick={handleExport} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <FiDownload /> Export JSON
            </button>
          )}
          {authControls}
        </div>
      </div>

      <div className="tr-toolbar">
        <input
          type="text"
          className="tr-input"
          placeholder="Search keys or English text..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="tr-select" value={nsFilter} onChange={(e) => setNsFilter(e.target.value)}>
          <option value="all">All namespaces</option>
          {namespaces.map((ns) => (
            <option key={ns} value={ns}>{ns}.json</option>
          ))}
        </select>
        <select className="tr-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}>
          <option value="all">All statuses</option>
          <option value="missing">Untranslated</option>
          <option value="pending">Pending review</option>
          <option value="translated">Translated</option>
        </select>
        <span style={{ fontSize: "0.82rem", color: "#9ca3af" }}>
          {filteredEntries.length} / {entries.length} strings
        </span>
      </div>

      {loadingEntries ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <Skeleton height="48px" />
          <Skeleton height="360px" />
        </div>
      ) : (
        <div className="tr-workspace">
          <div className="tr-list">
            {filteredEntries.slice(0, 300).map((e) => {
              const id = `${e.namespace}::${e.key}`;
              const st = getEntryStatus(e);
              return (
                <button
                  key={id}
                  type="button"
                  className={`tr-list-item ${activeEntry && `${activeEntry.namespace}::${activeEntry.key}` === id ? "active" : ""}`}
                  onClick={() => selectEntry(e)}
                >
                  <div className="tr-list-key">
                    <span className={`tr-status-dot ${st}`} />
                    {e.namespace}.{e.key}
                  </div>
                  <div className="tr-list-en">{e.en}</div>
                </button>
              );
            })}
          </div>

          {activeEntry ? (
            <div className="tr-editor-pane">
              <div>
                <div className="tr-list-key" style={{ marginBottom: 6 }}>
                  {activeEntry.namespace}.json / {activeEntry.key}
                </div>
                <div className="tr-source-box">{activeEntry.en}</div>
              </div>

              {activeEntry.placeholders.length > 0 && (
                <div>
                  <div style={{ fontSize: "0.78rem", color: "#9ca3af", marginBottom: 6 }}>
                    Required placeholders (click to insert):
                  </div>
                  <div className="tr-chips">
                    {activeEntry.placeholders.map((ph) => (
                      <button
                        key={ph}
                        type="button"
                        className="tr-chip"
                        onClick={() => setDraft((d) => `${d}${d && !d.endsWith(" ") ? " " : ""}${ph}`)}
                      >
                        {ph}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <textarea
                  className="tr-textarea"
                  placeholder={user ? `Enter ${localeName || locale} translation...` : "Sign in with Discord above to submit a translation."}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  disabled={!user}
                />
              </div>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                <div>
                  {feedback && (
                    <span className={feedback.type === "error" ? "tr-error" : "tr-success"}>
                      {feedback.text}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  className="tr-btn-accent"
                  disabled={!user || !draft.trim() || submitting}
                  onClick={handleSubmit}
                >
                  <FiSend /> {submitting ? "Submitting..." : "Submit Translation"}
                </button>
              </div>

              {activeEntry.suggestions.length > 0 && (
                <div className="tr-suggestions">
                  <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "#d1d5db" }}>
                    Community Suggestions ({activeEntry.suggestions.length})
                  </div>
                  {activeEntry.suggestions.map((sug) => (
                    <div key={sug.id} className="tr-sug-card">
                      <div style={{ whiteSpace: "pre-wrap", fontSize: "0.9rem" }}>{sug.value}</div>
                      <div className="tr-sug-meta">
                        <span>
                          {sug.authorName} · <strong>{sug.status}</strong>
                        </span>
                        {user?.isAdmin && sug.status === "pending" && (
                          <div style={{ display: "flex", gap: 6 }}>
                            <button type="button" className="tr-btn-ghost" onClick={() => handleReview(sug.id, "approved")} title="Approve">
                              <FiCheck /> Approve
                            </button>
                            <button type="button" className="tr-btn-ghost" onClick={() => handleReview(sug.id, "rejected")} title="Reject">
                              <FiX /> Reject
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="tr-editor-pane" style={{ color: "#9ca3af" }}>
              Select a string on the left to translate.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

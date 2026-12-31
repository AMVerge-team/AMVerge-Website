import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowDown, FiArrowRight, FiCheck, FiCopy } from "react-icons/fi";
import useSEO from "../hooks/useSEO";
import "../css/rewind.css";

interface StatItem {
    id: string;
    value: number;
    label: string;
    sub?: string;
    accent?: boolean;
}

interface EcosystemTrack {
    trackId: string;
    repo: string;
    role: string;
    commits: number;
    color: string;
    icon: string;
}

interface Milestone {
    date: string;
    text: string;
}

interface Chapter {
    id: string;
    num: string;
    timecode: string;
    period: string;
    title: string;
    highlight: string;
    milestones: Milestone[];
    shipped: string[];
}

type RoleFilter = "All" | "Developers" | "Translators";

interface Person {
    handle: string;
    displayName?: string;
    role: string;
    contribution: string;
    category: "dev" | "translator";
    featured?: boolean;
    stat?: string;
    badge?: string;
}

const STATS: StatItem[] = [
    { id: "downloads", value: 66396, label: "Downloads", accent: true },
    { id: "commits", value: 2465, label: "Main Commits", sub: "4,200+ total" },
    { id: "releases", value: 48, label: "Releases" },
    { id: "repos", value: 7, label: "Projects" },
    { id: "translations", value: 4423, label: "Translated Lines" },
];

const ECOSYSTEM_TRACKS: EcosystemTrack[] = [
    {
        trackId: "V1",
        repo: "AMVerge",
        role: "Desktop App",
        commits: 1380,
        color: "#22c55e",
        icon: "/icons/amverge-desktop.png",
    },
    {
        trackId: "V2",
        repo: "AMVerge-CLI",
        role: "Python Engine",
        commits: 451,
        color: "#3b82f6",
        icon: "/icons/amverge-cli.png",
    },
    {
        trackId: "V3",
        repo: "AMVerge-Website",
        role: "Site, Docs, Blog, Translate",
        commits: 253,
        color: "#61dafb",
        icon: "/icons/amverge-website.png",
    },
    {
        trackId: "V4",
        repo: "AMVerge-iOS",
        role: "iOS App",
        commits: 198,
        color: "#f59e0b",
        icon: "/LogoAMVerge.png",
    },
    {
        trackId: "V5",
        repo: "AMVerge-Android",
        role: "Android App",
        commits: 100,
        color: "#3ddc84",
        icon: "/LogoAMVerge.png",
    },
    {
        trackId: "V6",
        repo: "AMVerge-Extension",
        role: "AE / Premiere / Resolve",
        commits: 59,
        color: "#9999ff",
        icon: "/icons/amverge-extension.png",
    },
    {
        trackId: "V7",
        repo: "AMVerge-bot",
        role: "Discord Automation",
        commits: 24,
        color: "#5865f2",
        icon: "/LogoAMVerge.png",
    },
];

const MAX_TRACK_COMMITS = ECOSYSTEM_TRACKS[0].commits;

const CHAPTERS: Chapter[] = [
    {
        id: "chapter-01",
        num: "01",
        timecode: "00:01:00:00",
        period: "Mar – May 2026",
        title: "The First Cut",
        highlight: "v0.1.0 -> v1.0.0",
        milestones: [
            {
                date: "Mar 17",
                text: "v0.1.0 drops as the first public version of AMVerge with automatic scene splitting.",
            },
            {
                date: "Apr 2026",
                text: "AI Scene Detection is added so editors can split episodes without scrubbing frame by frame.",
            },
            {
                date: "May 17",
                text: "v1.0.0 brings custom background media and reliable clip exports.",
            },
        ],
        shipped: ["Scene Detection", "Clip Grid", "Custom Backgrounds", "v1.0.0"],
    },
    {
        id: "chapter-02",
        num: "02",
        timecode: "00:02:00:00",
        period: "Jun - Aug 2026",
        title: "Going Standalone",
        highlight: "4 Major Tools",
        milestones: [
            {
                date: "Jun 28",
                text: "AMVerge-CLI starts as a standalone command-line tool you can run outside the desktop app.",
            },
            {
                date: "Aug 2",
                text: "Depth Maps added to exports so you can generate depth passes straight from your clips.",
            },
            {
                date: "Aug 6",
                text: "Scenepacks launches to organize and group clips by episode or character.",
            },
            {
                date: "Aug 23",
                text: "DaVinci Resolve import lets you send exported clips straight into your timeline.",
            },
        ],
        shipped: ["AMVerge-CLI", "Depth Maps", "Scenepacks", "Resolve Import"],
    },
    {
        id: "chapter-03",
        num: "03",
        timecode: "00:03:00:00",
        period: "Sep - Oct 2026",
        title: "Inside Your Editor",
        highlight: "AE + Premiere + Resolve",
        milestones: [
            {
                date: "Sep 9",
                text: "AMVerge-Extension launches as a panel right inside After Effects and Premiere Pro.",
            },
            {
                date: "Sep 2026",
                text: "Live sync connects the desktop app straight to your After Effects panel and project bin.",
            },
            {
                date: "Oct 2026",
                text: "Scene Scout arrives so you can search your episodes by typing a scene description or dropping a reference image.",
            },
        ],
        shipped: ["AE Extension", "Scene Scout", "Hover Previews", "Live Sync"],
    },
    {
        id: "chapter-04",
        num: "04",
        timecode: "00:04:00:00",
        period: "Nov 2026",
        title: "The V2 Rewrite",
        highlight: "13,348 DLs on v2.0.5",
        milestones: [
            {
                date: "Nov 6",
                text: "AI Upscaling added to exports with GPU encoding support.",
            },
            {
                date: "Nov 15",
                text: "AMVerge v2.0.0 ships with a lighter, faster desktop app powered by AMVerge-CLI.",
            },
            {
                date: "Nov 19",
                text: "v2.0.5 hits 13,348 downloads.",
            },
            {
                date: "Nov 20 - 30",
                text: "Linux builds (AppImage, .deb, .rpm) and the community /translate page go live.",
            },
        ],
        shipped: ["V2 Rewrite", "AI Upscaling", "Linux Builds", "/translate"],
    },
    {
        id: "chapter-05",
        num: "05",
        timecode: "00:05:00:00",
        period: "Dec 2026",
        title: "New Chapter",
        highlight: "v2.5.0 + New Chapter",
        milestones: [
            {
                date: "Dec 18",
                text: "AMVerge-CLI v1.6.0 ships with faster clip cutting and smoother progress updates.",
            },
            {
                date: "Dec 29",
                text: "AMVerge v2.5.0 and Extension v1.3.0 release together.",
            },
            {
                date: "Dec 2026",
                text: "AMVerge moves to self-hosted servers and launches the official /blog.",
            },
            {
                date: "Dec 2026",
                text: "Crptk hands ownership of AMVerge over to Moongetsu heading into 2027.",
            },
        ],
        shipped: ["v2.5.0", "CLI v1.6.0", "Extension v1.3.0", "Self-Hosted /blog"],
    },
];

const PEOPLE: Person[] = [
    {
        handle: "crptk",
        role: "Founder",
        contribution:
            "Started AMVerge, built the desktop app, scene splitting, export tools, and led every release up to v2.5.0.",
        category: "dev",
        featured: true,
        stat: "994 commits",
    },
    {
        handle: "moongetsu",
        role: "Owner & Lead Dev",
        contribution:
            "Built AMVerge-CLI, Scenepacks, Editor Extensions, the V2 website, mobile apps, and the new servers.",
        category: "dev",
        featured: true,
        stat: "1,284 commits",
    },
    {
        handle: "Mark-Shun",
        role: "Scene Scout Lead",
        contribution:
            "Built and maintains Scene Scout search, episode indexing, and background search speed.",
        category: "dev",
        featured: true,
        stat: "125 commits",
    },
    {
        handle: "NetsumaInfo",
        role: "Desktop & CLI",
        contribution: "Custom export profiles settings, clip download UI fixes, and French translation.",
        category: "dev",
        stat: "68 commits",
    },
    {
        handle: "ligatima",
        role: "macOS & CLI",
        contribution: "macOS DMG installer and dark icon, AVI stream-copy export, Mac fallback fixes, and faster tests.",
        category: "dev",
        stat: "46 commits",
    },
    {
        handle: "4firas",
        role: "GPU & Fixes",
        contribution: "GPU export support, AMD/ROCm fixes, safer downloads, and stability fixes across CLI and website.",
        category: "dev",
        stat: "15+ PRs",
    },
    {
        handle: "Zhiruosama",
        displayName: "Zhiruosama (murane)",
        role: "Desktop UI & Reviews",
        contribution: "Smoother clip previews, macOS export panel and timestamp fixes, code reviews, and Chinese translation.",
        category: "dev",
        stat: "5 commits",
    },
    {
        handle: "nuruodo",
        role: "Bug Fixes",
        contribution: "Fixed AI install retries on Windows, install progress bar, and WebP thumbnail timing.",
        category: "dev",
        stat: "3 commits",
    },
    {
        handle: "NikoKrishan-dev",
        displayName: "NikoKrishan-dev (niko)",
        role: "Android",
        contribution: "Helped set up the first version of AMVerge for Android.",
        category: "dev",
    },
    {
        handle: "Vivegass",
        role: "After Effects",
        contribution: "Added sending Scene Scout clips straight to After Effects on Windows.",
        category: "dev",
    },
    {
        handle: "TOSINIRL",
        role: "macOS Builds",
        contribution: "Fixed macOS build checks and packaging.",
        category: "dev",
    },
    {
        handle: "moongetsu",
        role: "Romanian",
        contribution: "Full Romanian translation for the desktop app.",
        category: "translator",
        stat: "1,592 lines",
        badge: "ro-RO",
    },
    {
        handle: "Zhiruosama",
        displayName: "Zhiruosama (murane)",
        role: "Chinese (Simplified)",
        contribution: "Simplified Chinese translation for the desktop app.",
        category: "translator",
        stat: "1,418 lines",
        badge: "zh-CN",
    },
    {
        handle: "NetsumaInfo",
        role: "French",
        contribution: "French translation for the desktop app.",
        category: "translator",
        stat: "1,413 lines",
        badge: "fr-FR",
    },
    {
        handle: "Lyovam",
        role: "Russian",
        contribution: "Russian translation updated for v2.5.0.",
        category: "translator",
        badge: "ru-RU",
    },
];

function formatTimecode(progress: number): string {
    const clamped = Math.max(0, Math.min(1, progress));
    const totalFrames = Math.round(clamped * (6 * 60 * 24 - 1));
    const fps = 24;
    const frames = totalFrames % fps;
    const totalSeconds = Math.floor(totalFrames / fps);
    const seconds = totalSeconds % 60;
    const minutes = Math.floor(totalSeconds / 60) % 60;
    const hours = Math.floor(totalSeconds / 3600);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}:${pad(frames)}`;
}

function CountUpNumber({ value }: { value: number }) {
    const [display, setDisplay] = useState(0);
    const ref = useRef<HTMLSpanElement>(null);
    const startedRef = useRef(false);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;

        const prefersReduced =
            typeof window !== "undefined" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        if (prefersReduced) {
            setDisplay(value);
            startedRef.current = true;
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                if (startedRef.current) return;
                if (entries.some((entry) => entry.isIntersecting)) {
                    startedRef.current = true;
                    const duration = 900;
                    const start = performance.now();
                    const tick = (now: number) => {
                        const t = Math.min(1, (now - start) / duration);
                        const eased = 1 - Math.pow(1 - t, 3);
                        setDisplay(Math.round(value * eased));
                        if (t < 1) {
                            requestAnimationFrame(tick);
                        }
                    };
                    requestAnimationFrame(tick);
                    observer.disconnect();
                }
            },
            { threshold: 0.25 },
        );

        observer.observe(el);
        return () => observer.disconnect();
    }, [value]);

    return <span ref={ref}>{display.toLocaleString("en-US")}</span>;
}

export default function Rewind2026() {
    useSEO({
        title: "2026 Rewind",
        description:
            "66,396 downloads, 2,504 main commits, 48 releases across 8 repos. A look back at everything AMVerge shipped in 2026.",
        url: "https://amverge.app/2026",
    });

    const [scrollProgress, setScrollProgress] = useState(0);
    const [activeChapter, setActiveChapter] = useState(0);
    const [roleFilter, setRoleFilter] = useState<RoleFilter>("All");
    const [copied, setCopied] = useState(false);

    const scrollToChapter = useCallback((index: number) => {
        const clamped = Math.max(0, Math.min(CHAPTERS.length - 1, index));
        const target = document.getElementById(CHAPTERS[clamped].id);
        if (target) {
            const prefersReduced = window.matchMedia(
                "(prefers-reduced-motion: reduce)",
            ).matches;
            target.scrollIntoView({
                behavior: prefersReduced ? "auto" : "smooth",
                block: "start",
            });
        }
    }, []);

    useEffect(() => {
        const onScroll = () => {
            const maxScroll =
                document.documentElement.scrollHeight - window.innerHeight;
            const progress = maxScroll > 0 ? window.scrollY / maxScroll : 0;
            setScrollProgress(Math.max(0, Math.min(1, progress)));

            let current = 0;
            const triggerY = window.innerHeight * 0.35;
            for (let i = 0; i < CHAPTERS.length; i++) {
                const el = document.getElementById(CHAPTERS[i].id);
                if (el && el.getBoundingClientRect().top <= triggerY) {
                    current = i;
                }
            }
            setActiveChapter(current);
        };

        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement | null;
            if (
                target &&
                (target.tagName === "INPUT" ||
                    target.tagName === "TEXTAREA" ||
                    target.isContentEditable)
            ) {
                return;
            }
            if (e.metaKey || e.ctrlKey || e.altKey) return;

            if (e.key === "j" || e.key === "J") {
                e.preventDefault();
                scrollToChapter(activeChapter + 1);
            } else if (e.key === "k" || e.key === "K") {
                e.preventDefault();
                scrollToChapter(activeChapter - 1);
            }
        };

        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [activeChapter, scrollToChapter]);

    const handleCopyLink = async () => {
        try {
            await navigator.clipboard.writeText("https://amverge.app/2026");
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2200);
        } catch {
            setCopied(false);
        }
    };

    const liveTimecode = formatTimecode(scrollProgress);

    return (
        <div className="rewind-page">
            {/* Section 1: Centered AMVerge Hero */}
            <header className="rewind-hero">
                <div className="rewind-container rewind-hero-inner">
                    <div className="rewind-hero-pills">
                        <span className="rewind-eyebrow-pill">
                            <span className="rewind-rec-dot" aria-hidden="true" />
                            2026 REWIND
                        </span>
                        <span
                            className="rewind-timecode-pill"
                            aria-label="Timeline timecode"
                        >
                            {liveTimecode}
                        </span>
                    </div>

                    <h1 className="rewind-title">
                        AMVerge <span>2026</span>
                    </h1>

                    <p className="rewind-subtitle">
                        Ten months, 48 releases, and 66,396 downloads. From our first v0.1.0
                        release to v2.5.0 and our editor extensions. Built by editors, for
                        editors.
                    </p>

                    <div className="rewind-hero-actions">
                        <button
                            type="button"
                            className="rewind-outline-btn"
                            onClick={() => scrollToChapter(0)}
                        >
                            See the Timeline <FiArrowDown aria-hidden="true" />
                        </button>
                        <Link
                            to="/blog/amverge-new-owner-whats-next"
                            className="rewind-outline-btn rewind-outline-btn--muted"
                        >
                            Read the Update <FiArrowRight aria-hidden="true" />
                        </Link>
                    </div>
                </div>
            </header>

            {/* Section 2: 5-Stat Bento Strip */}
            <section
                className="rewind-section"
                aria-labelledby="rewind-numbers-heading"
            >
                <div className="rewind-container">
                    <div className="rewind-section-head">
                        <h2 id="rewind-numbers-heading" className="rewind-section-title">
                            By The Numbers
                        </h2>
                        <span className="rewind-section-tag">2026 STATS</span>
                    </div>

                    <div className="rewind-bento">
                        {STATS.map((stat) => (
                            <div
                                key={stat.id}
                                className={`rewind-bento-cell ${stat.accent ? "rewind-bento-cell--accent" : ""
                                    }`}
                            >
                                <div className="rewind-bento-value">
                                    <CountUpNumber value={stat.value} />
                                </div>
                                <div>
                                    <div className="rewind-bento-label">{stat.label}</div>
                                    {stat.sub && (
                                        <div className="rewind-bento-sub">{stat.sub}</div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Section 3: The 2026 Ecosystem Tracks (NLE Multi-Track Bar Chart) */}
            <section
                className="rewind-section"
                aria-labelledby="rewind-ecosystem-heading"
            >
                <div className="rewind-container">
                    <div className="rewind-section-head">
                        <h2
                            id="rewind-ecosystem-heading"
                            className="rewind-section-title"
                        >
                            Where The Work Went
                        </h2>
                        <span className="rewind-section-tag">
                            7 PROJECTS · 2,465 COMMITS
                        </span>
                    </div>

                    <div
                        className="rewind-tracks-board"
                        role="list"
                        aria-label="Project commit breakdown"
                    >
                        <div className="rewind-tracks-ruler" aria-hidden="true">
                            <span>PROJECT</span>
                            <div className="rewind-tracks-ruler-ticks">
                                <span>0</span>
                                <span>350</span>
                                <span>700</span>
                                <span>1,050</span>
                                <span>1,380</span>
                            </div>
                            <span>COMMITS</span>
                        </div>

                        {ECOSYSTEM_TRACKS.map((track, idx) => {
                            const widthPct = Math.max(
                                4,
                                (track.commits / MAX_TRACK_COMMITS) * 100,
                            );
                            return (
                                <div
                                    key={track.repo}
                                    className="rewind-track-row"
                                    role="listitem"
                                >
                                    <div className="rewind-track-header">
                                        <span
                                            className="rewind-track-amv-badge"
                                            style={{
                                                color: track.color,
                                                borderColor: `${track.color}55`,
                                            }}
                                        >
                                            AMV
                                        </span>
                                        <div className="rewind-track-meta">
                                            <span className="rewind-track-repo">
                                                {track.repo}
                                            </span>
                                            <span className="rewind-track-role">
                                                {track.role}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="rewind-track-lane">
                                        <div
                                            className={`rewind-track-clip ${idx === 0 ? "is-primary" : ""
                                                }`}
                                            style={{
                                                width: `${widthPct.toFixed(1)}%`,
                                                backgroundColor: track.color,
                                            }}
                                        />
                                    </div>

                                    <div className="rewind-track-count">
                                        <span>{track.commits.toLocaleString("en-US")}</span>
                                        <span className="rewind-track-pct">
                                            {Math.max(1, Math.round((track.commits / 2465) * 100))}%
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* Section 4: Chronological NLE Chapters (01–05) */}
            <section
                className="rewind-section"
                aria-labelledby="rewind-timeline-heading"
            >
                <div className="rewind-container">
                    <div className="rewind-section-head">
                        <h2
                            id="rewind-timeline-heading"
                            className="rewind-section-title"
                        >
                            2026 Timeline
                        </h2>
                        <span className="rewind-section-tag">MAR - DEC 2026</span>
                    </div>

                    <div className="rewind-track">
                        {CHAPTERS.map((chapter, idx) => (
                            <article
                                key={chapter.id}
                                id={chapter.id}
                                className={`rewind-chapter ${activeChapter === idx ? "is-active" : ""
                                    }`}
                            >
                                <div className="rewind-chapter-rail">
                                    <span className="rewind-chapter-num">
                                        {chapter.num}
                                    </span>
                                    <span className="rewind-chapter-tc">
                                        {chapter.timecode}
                                    </span>
                                </div>

                                <div className="rewind-chapter-axis" aria-hidden="true">
                                    <span className="rewind-keyframe" />
                                </div>

                                <div className="rewind-chapter-body">
                                    <div className="rewind-chapter-meta">
                                        <span className="rewind-chapter-period">
                                            {chapter.period}
                                        </span>
                                        <span className="rewind-chapter-highlight">
                                            {chapter.highlight}
                                        </span>
                                    </div>

                                    <h3 className="rewind-chapter-title">
                                        {chapter.title}
                                    </h3>

                                    <ul className="rewind-milestones">
                                        {chapter.milestones.map((m, mIdx) => (
                                            <li key={mIdx} className="rewind-milestone">
                                                <span className="rewind-milestone-date">
                                                    {m.date}
                                                </span>
                                                <span className="rewind-milestone-text">
                                                    {m.text}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>

                                    <div className="rewind-shipped-row">
                                        <span className="rewind-shipped-label">
                                            SHIPPED
                                        </span>
                                        {chapter.shipped.map((tag) => (
                                            <span key={tag} className="rewind-shipped-tag">
                                                {tag}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            {/* Section 4.5: Founder Tribute — Thank You, Crptk */}
            <section
                className="rewind-section"
                aria-labelledby="rewind-founder-heading"
            >
                <div className="rewind-container">
                    <div className="rewind-section-head">
                        <h2 id="rewind-founder-heading" className="rewind-section-title">
                            Thank You, Crptk
                        </h2>
                        <span className="rewind-section-tag">FOUNDER · 2025 - 2026</span>
                    </div>

                    <div className="rewind-founder-card">
                        <div className="rewind-founder-left">
                            <a
                                href="https://github.com/crptk"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rewind-founder-avatar-link"
                            >
                                <img
                                    src="https://github.com/crptk.png?size=160"
                                    alt="Crptk (Reece)"
                                    width={88}
                                    height={88}
                                    loading="lazy"
                                    className="rewind-founder-avatar"
                                />
                            </a>
                            <div className="rewind-founder-id">
                                <span className="rewind-founder-name">Crptk (Reece)</span>
                                <span className="rewind-hof-role-pill">Founder</span>
                                <span className="rewind-founder-stats">
                                    994 commits · v0.1.0 to v2.5.0
                                </span>
                            </div>
                        </div>

                        <div className="rewind-founder-right">
                            <p className="rewind-founder-note">
                                None of this would exist without Crptk. What started as a personal
                                tool to fix his own editing workflow became something tens of
                                thousands of editors rely on every day. From the very first v0.1.0
                                build all the way through v2.5.0, he kept AMVerge free, fast, and
                                focused on what editors actually need.
                            </p>
                            <blockquote className="rewind-founder-quote">
                                "My vision for this app has always been to provide updates and
                                changes in a way that I'd enjoy using it myself. This means no AI
                                slop UI, functional code, a reliable architecture, and features I'd
                                actually use."
                            </blockquote>
                            <p className="rewind-founder-signoff">
                                Thank you for starting AMVerge, trusting the team with it, and
                                setting the bar for everything that comes next. Best of luck with
                                your CS career and future projects.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Section 5: 2026 Hall of Fame */}
            <section
                className="rewind-section"
                aria-labelledby="rewind-credits-heading"
            >
                <div className="rewind-container">
                    <div className="rewind-section-head">
                        <div>
                            <span className="rewind-section-tag">HALL OF FAME · 2026</span>
                            <h2 id="rewind-credits-heading" className="rewind-section-title">
                                Hall of Fame
                            </h2>
                        </div>
                        <div
                            className="rewind-filters"
                            role="tablist"
                            aria-label="Filter contributors"
                        >
                            {(["All", "Developers", "Translators"] as RoleFilter[]).map(
                                (filter) => (
                                    <button
                                        key={filter}
                                        type="button"
                                        role="tab"
                                        aria-selected={roleFilter === filter}
                                        className={`rewind-filter-pill ${roleFilter === filter ? "is-active" : ""
                                            }`}
                                        onClick={() => setRoleFilter(filter)}
                                    >
                                        {filter}
                                    </button>
                                ),
                            )}
                        </div>
                    </div>

                    {roleFilter !== "Translators" && (
                        <div className="rewind-hof-featured">
                            {PEOPLE.filter((p) => p.featured).map((person) => (
                                <a
                                    key={`featured-${person.handle}`}
                                    href={`https://github.com/${person.handle}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="rewind-hof-lead-card"
                                >
                                    <div className="rewind-hof-lead-top">
                                        <img
                                            src={`https://github.com/${person.handle}.png?size=128`}
                                            alt={person.handle}
                                            width={52}
                                            height={52}
                                            loading="lazy"
                                            className="rewind-hof-lead-avatar"
                                        />
                                        <div className="rewind-hof-lead-meta">
                                            <span className="rewind-person-handle">
                                                @{person.displayName || person.handle}
                                            </span>
                                            <span className="rewind-hof-role-pill">
                                                {person.role}
                                            </span>
                                        </div>
                                    </div>
                                    <p className="rewind-hof-desc">{person.contribution}</p>
                                    {person.stat && (
                                        <div className="rewind-hof-footer">
                                            <span className="rewind-person-stat">
                                                {person.stat}
                                            </span>
                                        </div>
                                    )}
                                </a>
                            ))}
                        </div>
                    )}

                    {roleFilter !== "Translators" && (
                        <div className="rewind-people-grid">
                            {PEOPLE.filter((p) => p.category === "dev" && !p.featured).map(
                                (person) => (
                                    <a
                                        key={`dev-${person.handle}`}
                                        href={`https://github.com/${person.handle}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="rewind-person-card"
                                    >
                                        <div className="rewind-person-head">
                                            <img
                                                src={`https://github.com/${person.handle}.png?size=96`}
                                                alt={person.handle}
                                                width={44}
                                                height={44}
                                                loading="lazy"
                                                className="rewind-person-avatar"
                                            />
                                            <div className="rewind-person-info">
                                                <span className="rewind-person-handle">
                                                    @{person.displayName || person.handle}
                                                </span>
                                                <span className="rewind-person-role">
                                                    {person.role}
                                                </span>
                                            </div>
                                        </div>
                                        <p className="rewind-hof-desc">{person.contribution}</p>
                                        {person.stat && (
                                            <div className="rewind-hof-footer">
                                                <span className="rewind-person-stat">
                                                    {person.stat}
                                                </span>
                                            </div>
                                        )}
                                    </a>
                                ),
                            )}
                        </div>
                    )}

                    {roleFilter !== "Developers" && (
                        <div className="rewind-translators-block">
                            {roleFilter === "All" && (
                                <div className="rewind-hof-subhead">
                                    <span className="rewind-section-tag">TRANSLATORS · 4 LANGUAGES</span>
                                </div>
                            )}
                            <div className="rewind-translators-grid">
                                {PEOPLE.filter((p) => p.category === "translator").map(
                                    (person) => (
                                        <a
                                            key={`translator-${person.handle}`}
                                            href={`https://github.com/${person.handle}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="rewind-person-card rewind-translator-card"
                                        >
                                            <div className="rewind-person-head">
                                                <img
                                                    src={`https://github.com/${person.handle}.png?size=96`}
                                                    alt={person.handle}
                                                    width={38}
                                                    height={38}
                                                    loading="lazy"
                                                    className="rewind-person-avatar"
                                                />
                                                <div className="rewind-person-info">
                                                    <span className="rewind-person-handle">
                                                        @{person.displayName || person.handle}
                                                    </span>
                                                    <span className="rewind-person-role">
                                                        {person.role}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="rewind-hof-footer">
                                                {person.stat && (
                                                    <span className="rewind-person-stat">
                                                        {person.stat}
                                                    </span>
                                                )}
                                                {person.badge && (
                                                    <span className="rewind-person-badge">
                                                        {person.badge}
                                                    </span>
                                                )}
                                            </div>
                                        </a>
                                    ),
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </section>

            {/* Section 6: 2027 Closing Note */}
            <section className="rewind-section" aria-labelledby="rewind-next-heading">
                <div className="rewind-container">
                    <div className="rewind-closing">
                        <span className="rewind-section-tag">2027</span>
                        <h2 id="rewind-next-heading" className="rewind-closing-title">
                            2027 will be full of surprises.
                        </h2>
                        <p className="rewind-closing-text">
                            Thank you for editing with AMVerge in 2026. We are keeping what comes
                            next quiet until it is ready. Stay tuned on Discord and the blog.
                        </p>

                        <div className="rewind-closing-actions">
                            <button
                                type="button"
                                className="rewind-outline-btn"
                                onClick={handleCopyLink}
                            >
                                {copied ? (
                                    <>
                                        Copied <FiCheck aria-hidden="true" />
                                    </>
                                ) : (
                                    <>
                                        <FiCopy aria-hidden="true" /> Copy Link
                                    </>
                                )}
                            </button>

                            <Link
                                to="/blog/amverge-new-owner-whats-next"
                                className="rewind-outline-btn rewind-outline-btn--muted"
                            >
                                Read Handoff Statement <FiArrowRight aria-hidden="true" />
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* Compact Sticky Bottom NLE Scrub Bar */}
            <aside className="rewind-scrubbar" aria-label="Timeline scrub bar">
                <div className="rewind-scrubbar-progress">
                    <div
                        className="rewind-scrubbar-fill"
                        style={{ width: `${(scrollProgress * 100).toFixed(2)}%` }}
                    />
                </div>
                <div className="rewind-scrubbar-inner">
                    <span className="rewind-scrubbar-tc">{liveTimecode}</span>

                    <div className="rewind-scrubbar-markers">
                        {CHAPTERS.map((chapter, idx) => (
                            <button
                                key={chapter.id}
                                type="button"
                                className={`rewind-marker-btn ${activeChapter === idx ? "is-active" : ""
                                    }`}
                                onClick={() => scrollToChapter(idx)}
                                title={`${chapter.num} · ${chapter.title}`}
                            >
                                {chapter.num}
                            </button>
                        ))}
                    </div>

                    <span className="rewind-scrubbar-hint">
                        <kbd className="rewind-kbd">K</kbd>
                        <kbd className="rewind-kbd">J</kbd>
                        <span>chapters</span>
                    </span>
                </div>
            </aside>
        </div>
    );
}

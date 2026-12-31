import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { FiArrowLeft, FiCheck, FiLink } from "react-icons/fi";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { getAdminApiBase } from "../utils/apiBase";
import useSEO from "../hooks/useSEO";
import { Skeleton } from "../components/ui/Skeleton";
import {
    getAuthor,
    getPostCover,
    getPostDate,
    getPostReadingTime,
    type BlogPostSummary,
} from "./Blog";
import "../css/blog.css";

const API_BASE = getAdminApiBase();

interface BlogPostDetail extends BlogPostSummary {
    content?: string | null;
    body?: string | null;
}

interface TocItem {
    id: string;
    text: string;
    level: 2 | 3;
}

function getYouTubeEmbedUrl(url?: string | null): string | null {
    if (!url) return null;
    try {
        const parsed = new URL(url.trim());
        const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
        let id: string | null = null;

        if (host === "youtu.be") {
            id = parsed.pathname.split("/").filter(Boolean)[0] ?? null;
        } else if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com") {
            const parts = parsed.pathname.split("/").filter(Boolean);
            if (parsed.pathname === "/watch") {
                id = parsed.searchParams.get("v");
            } else if (parts[0] === "embed" || parts[0] === "shorts") {
                id = parts[1] ?? null;
            }
        }

        if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
            return `https://www.youtube-nocookie.com/embed/${id}`;
        }
    } catch {
        // Invalid URL
    }
    return null;
}

function isDirectVideoUrl(url?: string | null): boolean {
    if (!url) return false;
    try {
        const parsed = new URL(url.trim());
        return /\.(mp4|webm|mov)$/i.test(parsed.pathname);
    } catch {
        return false;
    }
}

function slugify(text: string): string {
    return text
        .toLowerCase()
        .replace(/[`*_~[\]()]/g, "")
        .replace(/[^a-z0-9\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-");
}

function extractText(node: ReactNode): string {
    if (typeof node === "string" || typeof node === "number") return String(node);
    if (Array.isArray(node)) return node.map(extractText).join("");
    if (node && typeof node === "object" && "props" in node) {
        const el = node as { props?: { children?: ReactNode } };
        return extractText(el.props?.children);
    }
    return "";
}

function extractToc(markdown: string): TocItem[] {
    const items: TocItem[] = [];
    const seen = new Map<string, number>();
    const lines = markdown.split(/\r?\n/);
    let inFence = false;

    for (const line of lines) {
        if (/^\s*```/.test(line)) {
            inFence = !inFence;
            continue;
        }
        if (inFence) continue;

        const match = /^(#{2,3})\s+(.+?)\s*#*$/.exec(line);
        if (!match) continue;

        const level = match[1].length as 2 | 3;
        const rawText = match[2].replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").trim();
        const base = slugify(rawText) || "section";
        const count = seen.get(base) ?? 0;
        seen.set(base, count + 1);
        const id = count === 0 ? base : `${base}-${count}`;

        items.push({ id, text: rawText, level });
    }
    return items;
}

export default function BlogPost() {
    const { slug } = useParams<{ slug: string }>();
    const [post, setPost] = useState<BlogPostDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);
    const [copied, setCopied] = useState(false);
    const [activeHeading, setActiveHeading] = useState<string>("");

    const cover = getPostCover(post);

    useSEO({
        title: post ? post.title : "Blog",
        description:
            post?.excerpt ||
            "Read the latest updates, devlogs, and announcements from AMVerge.",
        image: cover,
        url: slug ? `https://amverge.app/blog/${slug}` : "https://amverge.app/blog",
    });

    useEffect(() => {
        if (!slug) {
            setLoading(false);
            setNotFound(true);
            return;
        }

        let cancelled = false;
        setLoading(true);
        setNotFound(false);

        fetch(`${API_BASE}/api/blog/${encodeURIComponent(slug)}`)
            .then((res) => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res.json();
            })
            .then((data) => {
                if (cancelled) return;
                const item: BlogPostDetail | null = data?.post ?? data ?? null;
                if (!item || !item.title) {
                    setNotFound(true);
                } else {
                    setPost(item);
                }
                setLoading(false);
            })
            .catch(() => {
                if (!cancelled) {
                    setNotFound(true);
                    setLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [slug]);

    const markdown = useMemo(
        () => (post?.contentMd || post?.content || post?.body || "").trim(),
        [post],
    );

    const toc = useMemo(() => extractToc(markdown), [markdown]);

    useEffect(() => {
        if (loading || toc.length === 0) {
            if (toc.length === 0) setActiveHeading("");
            return;
        }

        const updateActive = () => {
            const elements = toc
                .map((item) => document.getElementById(item.id))
                .filter((el): el is HTMLElement => el !== null);
            if (elements.length === 0) return;

            const atBottom =
                window.innerHeight + window.scrollY >=
                document.documentElement.scrollHeight - 40;
            if (atBottom) {
                setActiveHeading(elements[elements.length - 1].id);
                return;
            }

            let current = elements[0].id;
            for (const el of elements) {
                if (el.getBoundingClientRect().top <= 150) {
                    current = el.id;
                } else {
                    break;
                }
            }
            setActiveHeading(current);
        };

        const raf = requestAnimationFrame(updateActive);
        window.addEventListener("scroll", updateActive, { passive: true });
        window.addEventListener("resize", updateActive, { passive: true });
        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener("scroll", updateActive);
            window.removeEventListener("resize", updateActive);
        };
    }, [toc, loading]);

    const handleCopyLink = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // Clipboard unavailable
        }
    };

    const handleTocClick = (id: string) => {
        const el = document.getElementById(id);
        if (!el) return;
        setActiveHeading(id);
        el.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    if (loading) {
        return (
            <div className="page page-blog-post">
                <div className="blog-post-grid">
                    <aside className="blog-rail">
                        <Link to="/blog" className="blog-back-link">
                            <FiArrowLeft size={14} /> Back to blog
                        </Link>
                        <div style={{ marginTop: 20 }}>
                            <Skeleton width="90px" height="14px" />
                            <div style={{ height: 10 }} />
                            <Skeleton width="72px" height="14px" />
                        </div>
                    </aside>
                    <div className="blog-prose-col">
                        <Skeleton width="20%" height="20px" />
                        <div style={{ height: 14 }} />
                        <Skeleton width="85%" height="44px" />
                        <div style={{ height: 24 }} />
                        <Skeleton width="100%" height="240px" borderRadius="0px" />
                        <div style={{ height: 24 }} />
                        <Skeleton width="100%" height="16px" />
                        <div style={{ height: 10 }} />
                        <Skeleton width="92%" height="16px" />
                        <div style={{ height: 10 }} />
                        <Skeleton width="76%" height="16px" />
                    </div>
                </div>
            </div>
        );
    }

    if (notFound || !post) {
        return (
            <div className="page page-blog-post">
                <div className="blog-post-grid">
                    <aside className="blog-rail">
                        <Link to="/blog" className="blog-back-link">
                            <FiArrowLeft size={14} /> Back to blog
                        </Link>
                    </aside>
                    <div className="blog-prose-col">
                        <div className="blog-empty">
                            <h2>Post not found</h2>
                            <p>This article may have been moved or removed.</p>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    const date = getPostDate(post);
    const readingTime = getPostReadingTime(post);
    const author = getAuthor(post);
    const videoUrl = post.videoUrl || post.video_url || null;
    const youtubeEmbedUrl = getYouTubeEmbedUrl(videoUrl);
    const directVideoUrl = !youtubeEmbedUrl && isDirectVideoUrl(videoUrl) ? videoUrl : null;

    // Track duplicate heading slugs during render to match extractToc()
    const renderSeen = new Map<string, number>();
    const nextHeadingId = (children: ReactNode) => {
        const base = slugify(extractText(children)) || "section";
        const count = renderSeen.get(base) ?? 0;
        renderSeen.set(base, count + 1);
        return count === 0 ? base : `${base}-${count}`;
    };

    return (
        <div className="page page-blog-post">
            <div className="blog-post-grid">
                <aside className="blog-rail">
                    <Link to="/blog" className="blog-back-link">
                        <FiArrowLeft size={14} /> Back to blog
                    </Link>

                    <div className="blog-rail-meta">
                        {date && (
                            <div className="blog-rail-meta-item">
                                <span className="blog-rail-label">Published</span>
                                <time className="blog-mono-date">{date}</time>
                            </div>
                        )}
                        {readingTime && (
                            <div className="blog-rail-meta-item">
                                <span className="blog-rail-label">Reading time</span>
                                <span className="blog-mono-meta">{readingTime}</span>
                            </div>
                        )}
                        <div className="blog-rail-meta-item">
                            <span className="blog-rail-label">Author</span>
                            <div className="blog-author">
                                {author.avatar ? (
                                    <img
                                        src={author.avatar}
                                        alt={author.name}
                                        className="blog-author-avatar"
                                    />
                                ) : (
                                    <span className="blog-author-fallback">
                                        {author.name.charAt(0).toUpperCase()}
                                    </span>
                                )}
                                <span>{author.name}</span>
                            </div>
                        </div>
                    </div>

                    {toc.length > 0 && (
                        <nav className="blog-toc" aria-label="Table of contents">
                            <span className="blog-rail-label">On this page</span>
                            <ul className="blog-toc-list">
                                {toc.map((item) => (
                                    <li
                                        key={item.id}
                                        className={`blog-toc-item ${
                                            item.level === 3 ? "is-sub" : ""
                                        } ${activeHeading === item.id ? "is-active" : ""}`}
                                    >
                                        <button
                                            type="button"
                                            className="blog-toc-link"
                                            onClick={() => handleTocClick(item.id)}
                                        >
                                            {item.text}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </nav>
                    )}

                    <div className="blog-rail-actions">
                        <button
                            type="button"
                            className={`blog-copy-btn ${copied ? "is-copied" : ""}`}
                            onClick={handleCopyLink}
                        >
                            {copied ? <FiCheck size={13} /> : <FiLink size={13} />}
                            {copied ? "Copied" : "Copy link"}
                        </button>
                    </div>
                </aside>

                <article className="blog-prose-col">
                    <header className="blog-article-header">
                        {post.category && (
                            <span className="blog-pill blog-pill-accent">
                                {post.category}
                            </span>
                        )}
                        <h1 className="blog-article-title">{post.title}</h1>
                        {post.excerpt && (
                            <p className="blog-article-excerpt">{post.excerpt}</p>
                        )}
                    </header>

                    {youtubeEmbedUrl ? (
                        <div className="blog-article-video">
                            <iframe
                                src={youtubeEmbedUrl}
                                title={post.title}
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                                loading="lazy"
                            />
                        </div>
                    ) : directVideoUrl ? (
                        <div className="blog-article-video">
                            <video
                                src={directVideoUrl}
                                controls
                                playsInline
                                poster={cover}
                            />
                        </div>
                    ) : cover ? (
                        <div className="blog-article-cover">
                            <img src={cover} alt={post.title} />
                        </div>
                    ) : null}

                    <div className="blog-markdown">
                        <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={{
                                h2: ({ children, ...props }) => (
                                    <h2 id={nextHeadingId(children)} {...props}>
                                        {children}
                                    </h2>
                                ),
                                h3: ({ children, ...props }) => (
                                    <h3 id={nextHeadingId(children)} {...props}>
                                        {children}
                                    </h3>
                                ),
                            }}
                        >
                            {markdown}
                        </ReactMarkdown>
                    </div>
                </article>
            </div>
        </div>
    );
}

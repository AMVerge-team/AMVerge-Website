import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowRight } from "react-icons/fi";
import { getAdminApiBase } from "../utils/apiBase";
import useSEO from "../hooks/useSEO";
import { Skeleton } from "../components/ui/Skeleton";
import "../css/blog.css";

const API_BASE = getAdminApiBase();

const CATEGORIES = ["All", "Announcement", "Statement", "Release", "Devlog"] as const;
type CategoryFilter = (typeof CATEGORIES)[number];

export interface BlogPostSummary {
    id?: string | number;
    slug: string;
    title: string;
    excerpt?: string | null;
    contentMd?: string | null;
    category?: string | null;
    coverUrl?: string | null;
    cover_url?: string | null;
    cover_image?: string | null;
    cover_image_url?: string | null;
    videoUrl?: string | null;
    video_url?: string | null;
    publishedAt?: string | null;
    published_at?: string | null;
    createdAt?: string | null;
    created_at?: string | null;
    readingTime?: number | string | null;
    reading_time?: number | string | null;
    authorName?: string | null;
    author_name?: string | null;
    authorAvatar?: string | null;
    author_avatar?: string | null;
    author?: {
        name?: string | null;
        avatar?: string | null;
    } | null;
}

export function getPostCover(post?: BlogPostSummary | null): string | undefined {
    if (!post) return undefined;
    return (
        post.coverUrl ||
        post.cover_url ||
        post.cover_image ||
        post.cover_image_url ||
        undefined
    );
}

export function getPostDate(post?: BlogPostSummary | null): string | null {
    if (!post) return null;
    return formatIsoDate(
        post.publishedAt || post.published_at || post.createdAt || post.created_at,
    );
}

export function getPostReadingTime(
    post?: (BlogPostSummary & { content?: string | null; body?: string | null }) | null,
): string | null {
    if (!post) return null;
    const explicit = formatReadingTime(post.readingTime ?? post.reading_time);
    if (explicit) return explicit;
    const raw = post.contentMd || post.content || post.body || post.excerpt || "";
    const words = raw.trim().split(/\s+/).filter(Boolean).length;
    if (words === 0) return null;
    return `${Math.max(1, Math.ceil(words / 220))} min read`;
}

export function formatIsoDate(iso?: string | null): string | null {
    if (!iso) return null;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
}

export function formatReadingTime(rt?: number | string | null): string | null {
    if (rt === null || rt === undefined || rt === "") return null;
    if (typeof rt === "number") return `${rt} min read`;
    return rt.includes("min") ? rt : `${rt} min read`;
}

export function getAuthor(_post: BlogPostSummary) {
    return { name: "AMVerge Team", avatar: "/LogoAMVerge.png" };
}

export default function Blog() {
    const [posts, setPosts] = useState<BlogPostSummary[] | null>(null);
    const [error, setError] = useState(false);
    const [activeCategory, setActiveCategory] = useState<CategoryFilter>("All");

    useSEO({
        title: "Blog",
        description:
            "News, release notes, devlogs, and official statements from the AMVerge team.",
        url: "https://amverge.app/blog",
    });

    useEffect(() => {
        let cancelled = false;
        fetch(`${API_BASE}/api/blog`)
            .then((res) => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res.json();
            })
            .then((data) => {
                if (cancelled) return;
                const list: BlogPostSummary[] = Array.isArray(data)
                    ? data
                    : Array.isArray(data?.posts)
                      ? data.posts
                      : [];
                setPosts(list);
            })
            .catch(() => {
                if (!cancelled) setError(true);
            });

        return () => {
            cancelled = true;
        };
    }, []);

    const filteredPosts = useMemo(() => {
        if (!posts) return [];
        if (activeCategory === "All") return posts;
        const target = activeCategory.toLowerCase();
        return posts.filter(
            (p) => (p.category || "").trim().toLowerCase() === target,
        );
    }, [posts, activeCategory]);

    const latestPost = filteredPosts[0] ?? null;
    const timelinePosts = filteredPosts.slice(1);

    return (
        <div className="page page-blog">
            <header className="blog-masthead">
                <div className="blog-masthead-top">
                    <h1 className="blog-masthead-title">Blog</h1>
                    <p className="blog-masthead-sub">
                        Announcements, releases, devlogs, and statements from the AMVerge team.
                    </p>
                </div>

                <div
                    className="blog-filters"
                    role="tablist"
                    aria-label="Filter posts by category"
                >
                    {CATEGORIES.map((category) => (
                        <button
                            key={category}
                            type="button"
                            role="tab"
                            aria-selected={activeCategory === category}
                            className={`blog-filter-pill ${
                                activeCategory === category ? "is-active" : ""
                            }`}
                            onClick={() => setActiveCategory(category)}
                        >
                            {category}
                        </button>
                    ))}
                </div>
            </header>

            {error && (
                <div className="blog-empty">
                    <h2>Could not load posts</h2>
                    <p>Please try again in a moment.</p>
                </div>
            )}

            {!error && posts === null && (
                <div className="blog-skeleton-wrap" aria-busy="true">
                    <div className="blog-spotlight-skeleton">
                        <Skeleton width="32%" height="18px" />
                        <Skeleton width="78%" height="36px" />
                        <Skeleton width="100%" height="16px" />
                        <Skeleton width="64%" height="16px" />
                    </div>
                    <div className="blog-timeline">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <div key={i} className="blog-timeline-row">
                                <Skeleton width="88px" height="16px" />
                                <div className="blog-timeline-content">
                                    <Skeleton width="20%" height="16px" />
                                    <Skeleton width="70%" height="22px" />
                                    <Skeleton width="90%" height="14px" />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {!error && posts !== null && filteredPosts.length === 0 && (
                <div className="blog-empty">
                    <h2>No posts yet</h2>
                    <p>
                        {activeCategory === "All"
                            ? "Check back soon for updates from the AMVerge team."
                            : `No ${activeCategory.toLowerCase()} posts have been published yet.`}
                    </p>
                </div>
            )}

            {!error && latestPost && (() => {
                const cover = getPostCover(latestPost);
                const date = getPostDate(latestPost);
                const readingTime = getPostReadingTime(latestPost);
                const author = getAuthor(latestPost);

                return (
                    <section className="blog-spotlight-section" aria-label="Latest post">
                        <Link
                            to={`/blog/${latestPost.slug}`}
                            className={`blog-spotlight ${cover ? "has-cover" : ""}`}
                        >
                            {cover && (
                                <div className="blog-spotlight-cover">
                                    <img src={cover} alt={latestPost.title} />
                                </div>
                            )}

                            <div className="blog-spotlight-body">
                                <div className="blog-meta-row">
                                    <span className="blog-pill blog-pill-latest">LATEST</span>
                                    {latestPost.category && (
                                        <span className="blog-pill">
                                            {latestPost.category}
                                        </span>
                                    )}
                                    {date && (
                                        <time className="blog-mono-date">{date}</time>
                                    )}
                                    {readingTime && (
                                        <>
                                            <span className="blog-meta-sep">/</span>
                                            <span className="blog-mono-meta">
                                                {readingTime}
                                            </span>
                                        </>
                                    )}
                                </div>

                                <h2 className="blog-spotlight-title">
                                    {latestPost.title}
                                </h2>

                                {latestPost.excerpt && (
                                    <p className="blog-spotlight-excerpt">
                                        {latestPost.excerpt}
                                    </p>
                                )}

                                <div className="blog-spotlight-footer">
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
                                    <span className="blog-read-link">
                                        Read <FiArrowRight size={14} />
                                    </span>
                                </div>
                            </div>
                        </Link>
                    </section>
                );
            })()}

            {!error && timelinePosts.length > 0 && (
                <section className="blog-timeline" aria-label="All posts">
                    {timelinePosts.map((post) => {
                        const date = getPostDate(post);
                        const readingTime = getPostReadingTime(post);

                        return (
                            <Link
                                key={post.slug}
                                to={`/blog/${post.slug}`}
                                className="blog-timeline-row"
                            >
                                <time className="blog-timeline-date">
                                    {date || "—"}
                                </time>

                                <div className="blog-timeline-content">
                                    <div className="blog-timeline-head">
                                        {post.category && (
                                            <span className="blog-pill">
                                                {post.category}
                                            </span>
                                        )}
                                        <h3 className="blog-timeline-title">
                                            {post.title}
                                        </h3>
                                    </div>

                                    {post.excerpt && (
                                        <p className="blog-timeline-excerpt">
                                            {post.excerpt}
                                        </p>
                                    )}

                                    {readingTime && (
                                        <span className="blog-timeline-meta">
                                            {readingTime}
                                        </span>
                                    )}
                                </div>
                            </Link>
                        );
                    })}
                </section>
            )}
        </div>
    );
}

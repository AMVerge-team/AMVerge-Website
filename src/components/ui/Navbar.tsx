import { useState, useEffect, useRef } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { FiChevronDown, FiMenu, FiX } from "react-icons/fi";
import DownloadDropdown from "./DownloadDropdown";

interface NavItemLink {
    type: "link";
    to: string;
    label: string;
    end?: boolean;
}

interface NavItemGroup {
    type: "group";
    id: string;
    label: string;
    items: { to: string; label: string }[];
}

type NavItem = NavItemLink | NavItemGroup;

const NAV_ITEMS: NavItem[] = [
    { type: "link", to: "/", label: "Home", end: true },
    { type: "link", to: "/features", label: "Features" },
    {
        type: "group",
        id: "ecosystem",
        label: "Ecosystem",
        items: [
            { to: "/cli", label: "CLI" },
            { to: "/extension", label: "AE Extension" },
        ],
    },
    {
        type: "group",
        id: "resources",
        label: "Resources",
        items: [
            { to: "/docs", label: "Docs" },
            { to: "/faq", label: "FAQ" },
            { to: "/changelog", label: "Changelog" },
            { to: "/blog", label: "Blog" },
            { to: "/2026", label: "2026 Rewind" },
        ],
    },
    { type: "link", to: "/translate", label: "Translate" },
];

export default function Navbar() {
    const location = useLocation();
    const onHome = location.pathname === "/";

    const [scrolled, setScrolled] = useState(false);
    const [hue, setHue] = useState(() => {
        try {
            const cached = localStorage.getItem("accent-hue");
            const parsed = cached !== null && cached.trim() !== "" ? Number(cached) : 120;
            return Number.isFinite(parsed) ? Math.min(360, Math.max(0, parsed)) : 120;
        } catch {
            return 120;
        }
    });
    const [menuOpen, setMenuOpen] = useState(false);
    const [openDropdown, setOpenDropdown] = useState<string | null>(null);
    const navRef = useRef<HTMLElement>(null);

    useEffect(() => {
        if (!onHome) {
            setScrolled(true);
            return;
        }
        const onScroll = () => setScrolled(window.scrollY > 50);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, [onHome]);

    useEffect(() => {
        document.documentElement.style.setProperty(
            "--accent",
            `hsl(${hue}, 100%, 50%)`,
        );
        localStorage.setItem("accent-hue", String(hue));
    }, [hue]);

    // Close menus on route change
    useEffect(() => {
        setMenuOpen(false);
        setOpenDropdown(null);
    }, [location.pathname]);

    // Close desktop dropdown on outside click or Escape
    useEffect(() => {
        const onPointerDown = (e: MouseEvent) => {
            if (navRef.current && !navRef.current.contains(e.target as Node)) {
                setOpenDropdown(null);
            }
        };
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setOpenDropdown(null);
                setMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", onPointerDown);
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("mousedown", onPointerDown);
            document.removeEventListener("keydown", onKeyDown);
        };
    }, []);

    const accentColor = `hsl(${hue}, 100%, 50%)`;

    const isGroupActive = (group: NavItemGroup) =>
        group.items.some(
            (item) =>
                location.pathname === item.to ||
                location.pathname.startsWith(`${item.to}/`),
        );

    const slider = (
        <div className="color-slider-wrapper">
            <input
                type="range"
                min="0"
                max="360"
                value={hue}
                onChange={(e) => setHue(Number(e.target.value))}
                className="color-slider"
                style={{ accentColor }}
                aria-label="Accent color"
            />
        </div>
    );

    return (
        <nav
            ref={navRef}
            className={`site-nav ${scrolled || menuOpen ? "nav-scrolled" : ""}`}
        >
            <div className="nav-content">
                <div className="nav-brand">
                    <NavLink to="/" end className="nav-logo">
                        <span>AMV</span>erge
                    </NavLink>
                </div>

                <div className="nav-links">
                    {NAV_ITEMS.map((item) => {
                        if (item.type === "link") {
                            return (
                                <NavLink
                                    key={item.to}
                                    to={item.to}
                                    end={item.end}
                                    className={({ isActive }) =>
                                        isActive ? "nav-page nav-active" : "nav-page"
                                    }
                                >
                                    {item.label}
                                </NavLink>
                            );
                        }

                        const isOpen = openDropdown === item.id;
                        const active = isGroupActive(item);

                        return (
                            <div
                                key={item.id}
                                className={`nav-dropdown ${isOpen ? "is-open" : ""}`}
                                onMouseEnter={() => setOpenDropdown(item.id)}
                                onMouseLeave={() => setOpenDropdown(null)}
                            >
                                <button
                                    type="button"
                                    className={`nav-page nav-dropdown-trigger ${
                                        active ? "nav-active" : ""
                                    }`}
                                    aria-haspopup="menu"
                                    aria-expanded={isOpen}
                                    onClick={() =>
                                        setOpenDropdown((prev) =>
                                            prev === item.id ? null : item.id,
                                        )
                                    }
                                >
                                    {item.label}
                                    <FiChevronDown
                                        size={14}
                                        className="nav-dropdown-caret"
                                    />
                                </button>

                                {isOpen && (
                                    <div className="nav-dropdown-menu" role="menu">
                                        {item.items.map((sub) => (
                                            <NavLink
                                                key={sub.to}
                                                to={sub.to}
                                                role="menuitem"
                                                className={({ isActive }) =>
                                                    `nav-dropdown-item ${
                                                        isActive ? "nav-active" : ""
                                                    }`
                                                }
                                                onClick={() => setOpenDropdown(null)}
                                            >
                                                {sub.label}
                                            </NavLink>
                                        ))}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                <div className="nav-right">
                    <div className="nav-actions">
                        {slider}
                        <DownloadDropdown buttonClassName="nav-download" align="right" />
                    </div>
                    <button
                        className="nav-toggle"
                        onClick={() => setMenuOpen((v) => !v)}
                        aria-label="Toggle menu"
                        aria-expanded={menuOpen}
                    >
                        {menuOpen ? <FiX /> : <FiMenu />}
                    </button>
                </div>
            </div>

            {menuOpen && (
                <div className="nav-mobile">
                    <div className="nav-mobile-links">
                        {NAV_ITEMS.map((item) => {
                            if (item.type === "link") {
                                return (
                                    <NavLink
                                        key={item.to}
                                        to={item.to}
                                        end={item.end}
                                        className={({ isActive }) =>
                                            isActive ? "nav-page nav-active" : "nav-page"
                                        }
                                    >
                                        {item.label}
                                    </NavLink>
                                );
                            }

                            const isOpen = openDropdown === item.id;
                            const active = isGroupActive(item);

                            return (
                                <div key={item.id} className="nav-mobile-group">
                                    <button
                                        type="button"
                                        className={`nav-page nav-mobile-group-trigger ${
                                            active ? "nav-active" : ""
                                        } ${isOpen ? "is-open" : ""}`}
                                        aria-expanded={isOpen}
                                        onClick={() =>
                                            setOpenDropdown((prev) =>
                                                prev === item.id ? null : item.id,
                                            )
                                        }
                                    >
                                        {item.label}
                                        <FiChevronDown
                                            size={16}
                                            className="nav-dropdown-caret"
                                        />
                                    </button>
                                    {isOpen && (
                                        <div className="nav-mobile-sublinks">
                                            {item.items.map((sub) => (
                                                <NavLink
                                                    key={sub.to}
                                                    to={sub.to}
                                                    className={({ isActive }) =>
                                                        `nav-mobile-sublink ${
                                                            isActive ? "nav-active" : ""
                                                        }`
                                                    }
                                                >
                                                    {sub.label}
                                                </NavLink>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                    <div className="nav-mobile-actions">
                        {slider}
                        <DownloadDropdown
                            buttonClassName="nav-download"
                            align="center"
                            onDownloaded={() => setMenuOpen(false)}
                        />
                    </div>
                </div>
            )}
        </nav>
    );
}

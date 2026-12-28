import { FaDiscord } from "react-icons/fa";
import {
  FiFolder,
  FiLayers,
  FiScissors,
  FiSearch,
  FiSliders,
  FiZap,
} from "react-icons/fi";
import PlatformCards from "../components/mobile/PlatformCards";
import {
  DISCORD_INVITE_URL,
  SHARED_MOBILE_FEATURES,
} from "../data/mobileApps";
import useSEO from "../hooks/useSEO";
import "../css/mobile.css";

const FEATURE_ICONS: Record<string, typeof FiScissors> = {
  "scene-detection": FiScissors,
  "ai-upscaling": FiZap,
  "depth-map": FiLayers,
  "scene-scout": FiSearch,
  library: FiFolder,
  navigation: FiSliders,
};

export default function Mobile() {
  useSEO({
    title: "Mobile",
    description:
      "AMVerge Mobile for Android and iOS: local on-device scene detection, 2x anime upscaling, Depth Anything V2 maps, and Scene Scout.",
    url: "https://amverge.app/mobile",
  });

  return (
    <div className="page page-mobile">
      <header className="page-header">
        <span className="mobile-status-badge">Coming soon</span>
        <h1 className="page-title">
          AMVerge <span>Mobile</span>
        </h1>
        <p className="page-sub">
          Native Android and iOS apps built for the AMV community. Run scene
          detection, 2x AI upscaling, depth maps, and semantic scene search
          locally on your phone or tablet.
        </p>
      </header>

      <section className="mobile-section-block" aria-label="Mobile platforms">
        <h2 className="mobile-section-heading">
          Built Natively for <span>Android &amp; iOS</span>
        </h2>
        <p className="mobile-section-desc">
          Both apps are in active pre-release development with local-first
          storage and hardware-accelerated on-device inference.
        </p>
        <PlatformCards />
      </section>

      <section className="mobile-section-block" aria-label="Shared features">
        <h2 className="mobile-section-heading">
          On-Device <span>Capabilities</span>
        </h2>
        <p className="mobile-section-desc">
          Core AMVerge tools running directly on your device without cloud
          queues or uploads.
        </p>

        <div className="feature-grid">
          {SHARED_MOBILE_FEATURES.map((feature) => {
            const Icon = FEATURE_ICONS[feature.id] ?? FiZap;
            return (
              <article key={feature.id} className="feature-card">
                <div className="feature-icon" aria-hidden="true">
                  <Icon />
                </div>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
                <div className="mobile-feature-tags">
                  {feature.tags.map((tag) => (
                    <span key={tag} className="mobile-feature-tag">
                      {tag}
                    </span>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="mobile-beta-card" aria-label="Beta updates">
        <h2>Follow Mobile Development</h2>
        <p>
          AMVerge Android and AMVerge iOS are not yet published on Google Play
          or the App Store. Join the AMVerge Discord community for development
          progress and beta announcements.
        </p>
        <a
          href={DISCORD_INVITE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mobile-outline-btn"
        >
          <FaDiscord aria-hidden="true" />
          <span>Join AMVerge Discord</span>
        </a>
      </section>
    </div>
  );
}

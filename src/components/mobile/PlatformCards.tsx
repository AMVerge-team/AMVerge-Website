import { FaAndroid, FaApple } from "react-icons/fa";
import { MOBILE_PLATFORMS } from "../../data/mobileApps";

interface PlatformCardsProps {
  maxHighlights?: number;
  showStack?: boolean;
}

export default function PlatformCards({
  maxHighlights,
  showStack = true,
}: PlatformCardsProps) {
  return (
    <div className="mobile-platform-grid">
      {MOBILE_PLATFORMS.map((platform) => {
        const highlights = maxHighlights
          ? platform.highlights.slice(0, maxHighlights)
          : platform.highlights;

        return (
          <article key={platform.id} className="mobile-platform-card">
            <div>
              <div className="mobile-platform-top">
                <div className="mobile-platform-title-wrap">
                  <span className="mobile-platform-icon" aria-hidden="true">
                    {platform.id === "android" ? <FaAndroid /> : <FaApple />}
                  </span>
                  <h3 className="mobile-platform-name">{platform.name}</h3>
                </div>
                <span className="mobile-status-badge">{platform.status}</span>
              </div>

              <p className="mobile-platform-summary">{platform.summary}</p>

              <div className="mobile-platform-meta">
                <span className="mobile-meta-tag">{platform.minOs}</span>
                <span className="mobile-meta-tag">{platform.runtime}</span>
                {showStack && (
                  <span className="mobile-meta-tag">{platform.stack}</span>
                )}
              </div>
            </div>

            <ul className="mobile-platform-list">
              {highlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        );
      })}
    </div>
  );
}

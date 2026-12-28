import { FaDiscord } from "react-icons/fa";
import { FiArrowRight } from "react-icons/fi";
import { Link } from "react-router-dom";
import { DISCORD_INVITE_URL } from "../../data/mobileApps";
import { useFadeIn } from "../../hooks/useFadeIn";
import PlatformCards from "../mobile/PlatformCards";
import "../../css/mobile.css";

export default function MobileShowcase() {
  const ref = useFadeIn<HTMLElement>();

  return (
    <section className="mobile-showcase-section fade-in" ref={ref}>
      <div className="section-head">
        <h2>
          AMVerge on <span>Mobile</span>
        </h2>
        <p className="mobile-showcase-sub">
          Native Android and iOS companion apps built for editors on the go.
          Scene detection, 2x anime upscaling, depth maps, and Scene Scout run
          locally on-device.
        </p>
      </div>

      <PlatformCards maxHighlights={2} showStack={false} />

      <div className="mobile-showcase-actions">
        <Link to="/mobile" className="mobile-outline-btn">
          <span>Explore Mobile Apps</span>
          <FiArrowRight aria-hidden="true" />
        </Link>
        <a
          href={DISCORD_INVITE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mobile-outline-btn"
        >
          <FaDiscord aria-hidden="true" />
          <span>Follow Beta Updates</span>
        </a>
      </div>
    </section>
  );
}

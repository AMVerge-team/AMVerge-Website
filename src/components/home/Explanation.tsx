import { useEffect, useRef, useState } from "react";
import { FaArrowRight } from "react-icons/fa";
import { useFadeIn } from "../../hooks/useFadeIn";

function LazyLoopVideo({ src }: { src: string }) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [shouldLoad, setShouldLoad] = useState(
        () => typeof IntersectionObserver === "undefined",
    );

    useEffect(() => {
        const video = videoRef.current;
        if (!video || typeof IntersectionObserver === "undefined") return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setShouldLoad(true);
                    if (video.getAttribute("src") === src) {
                        video.play().catch(() => {});
                    }
                } else if (!video.paused) {
                    video.pause();
                }
            },
            { rootMargin: "200px 0px" },
        );
        observer.observe(video);
        return () => observer.disconnect();
    }, [src]);

    useEffect(() => {
        const video = videoRef.current;
        if (!shouldLoad || !video) return;
        video.play().catch(() => {});
    }, [shouldLoad]);

    return (
        <video
            ref={videoRef}
            muted
            loop
            playsInline
            preload="none"
            src={shouldLoad ? src : undefined}
        />
    );
}

export default function Explanation() {
    const ref = useFadeIn<HTMLDivElement>();

    return (
        <div id="explanation" className="explanation-section fade-in" ref={ref}>
            <div className="explanation-pane explanation-old">
                <span className="explanation-label">Traditional Editors</span>
                <h2>Hours</h2>
                <div className="explanation-video">
                    <LazyLoopVideo src="/clips/AE Manual Clips Splitting.mp4" />
                </div>
                <p>
                    Scrubbing through a timeline frame by frame, praying you didn't miss a good scene.
                </p>
            </div>

            <div className="explanation-divider">
                <FaArrowRight aria-hidden="true" />
            </div>

            <div className="explanation-pane explanation-new">
                <span className="explanation-label">With <span>AMV</span>erge</span>
                <h2>Minutes</h2>
                <div className="explanation-video">
                    <LazyLoopVideo src="/clips/AMVerge Scene Splitting.mp4" />
                </div>
                <p>
                    Every scene in a visual grid, letting you browse an entire episode in
                    seconds.
                </p>
            </div>
        </div>
    )
}

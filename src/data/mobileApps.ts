export const DISCORD_INVITE_URL = "https://discord.com/invite/bmXjTgsAaN";

export interface MobileFeatureItem {
  id: string;
  title: string;
  description: string;
  tags: string[];
}

export interface MobilePlatformSpec {
  id: "android" | "ios";
  name: string;
  status: string;
  minOs: string;
  stack: string;
  runtime: string;
  summary: string;
  highlights: string[];
}

export const SHARED_MOBILE_FEATURES: MobileFeatureItem[] = [
  {
    id: "scene-detection",
    title: "Scene Detection",
    description:
      "Fast keyframe detection with open-GOP filtering and fixed-GOP auto-detection, plus TransNetV2 on-device neural shot-cut detection matching AMVerge Desktop.",
    tags: ["Keyframe", "TransNetV2", "On-Device"],
  },
  {
    id: "ai-upscaling",
    title: "2x AI Upscaling",
    description:
      "Three anime-focused 2x upscaling models running locally on your device with an original vs. 2x preview toggle.",
    tags: ["Fallin Soft", "Fallin Strong", "ShuffleCUGAN"],
  },
  {
    id: "depth-map",
    title: "Depth Map",
    description:
      "On-device Depth Anything V2 Small depth estimation with six colormaps (Grayscale, Inferno, Plasma, Viridis, Magma, Turbo), invert depth toggle, and temporal smoothing to reduce video flicker.",
    tags: ["Depth Anything V2", "6 Colormaps", "Temporal Smoothing"],
  },
  {
    id: "scene-scout",
    title: "Scene Scout",
    description:
      "Local semantic search across your indexed scenes using natural language queries powered by MobileCLIP2-S2 on Android and SigLIP 2 on iOS, without uploading footage to any server.",
    tags: ["MobileCLIP2-S2", "SigLIP 2", "Local Index"],
  },
  {
    id: "library",
    title: "Library and Organization",
    description:
      "Organize Episodes and Series with collapsible folders, build custom Scenepacks, and browse Community Events.",
    tags: ["Episodes", "Scenepacks", "Events"],
  },
  {
    id: "navigation",
    title: "Navigation and Customization",
    description:
      "Five core tabs (Episodes, Scenepacks, Events, Scene Scout, Settings), global Command Palette search, custom accent themes, custom font import (.ttf/.otf), and adaptive tablet/landscape side rails.",
    tags: ["Command Palette", "Custom Fonts", "Tablet Rail"],
  },
];

export const MOBILE_PLATFORMS: MobilePlatformSpec[] = [
  {
    id: "android",
    name: "AMVerge Android",
    status: "In development",
    minOs: "Android 8.0+ (API 26+)",
    stack: "Kotlin + Jetpack Compose",
    runtime: "ONNX Runtime",
    summary:
      "Native Android companion app running TransNetV2, 2x upscalers, Depth Anything V2, and MobileCLIP2-S2 locally on-device.",
    highlights: [
      "Local ML inference via ONNX Runtime (TransNetV2, 2x upscalers, Depth Anything V2, MobileCLIP2-S2)",
      "Background import and export jobs powered by WorkManager with progress notifications",
      "Adaptive phone, landscape, and tablet navigation rail layouts",
    ],
  },
  {
    id: "ios",
    name: "AMVerge iOS",
    status: "In development",
    minOs: "iOS 17.0+ (iPhone and iPad)",
    stack: "Swift 6 + SwiftUI",
    runtime: "CoreML",
    summary:
      "Universal native iPhone and iPad app with iOS 26 Liquid Glass styling, iOS 17-18 fallbacks, and local CoreML inference.",
    highlights: [
      "Local ML inference via CoreML (TransNetV2, 2x upscalers, Depth Anything V2, SigLIP 2)",
      "Dynamic Island and Lock Screen Live Activities plus Home/Lock Screen Event Countdown widgets",
      "Picture-in-Picture playback and Cmd+K Command Palette shortcut on iPad",
    ],
  },
];

<div align="center">

# 🤖 NudgeNode

### *Your on-device AI health companion — watching your habits so you don't have to.*

**Edge-AI · Privacy-First · 100% Offline · Kotlin Multiplatform**

[![Platform](https://img.shields.io/badge/Platform-Android%20%7C%20iOS-brightgreen?style=flat-square)](https://kotlinlang.org/docs/multiplatform.html)
[![KMP](https://img.shields.io/badge/KMP-Kotlin%20Multiplatform-7F52FF?style=flat-square&logo=kotlin)](https://kotlinlang.org/docs/multiplatform.html)
[![Compose](https://img.shields.io/badge/UI-Jetpack%20Compose%202026-4285F4?style=flat-square&logo=jetpackcompose)](https://developer.android.com/compose)
[![MediaPipe](https://img.shields.io/badge/CV-MediaPipe%20%7C%20Apple%20Vision-FF6D00?style=flat-square)](https://ai.google.dev/edge/mediapipe)
[![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)](LICENSE)

</div>

---

## 🌟 What Is NudgeNode?

Most of us spend hours every day in front of a screen — and our bodies quietly pay the price. A forward head tilt here, a nail-biting habit there, hours of hunching without realizing it. By the time we notice the tension in our neck or the ache in our shoulders, the damage is already done.

**NudgeNode is a private, intelligent posture and habit guardian that lives entirely on your phone.** It uses your device's front camera to silently track your posture and unconscious gestures throughout the day — and gives you a gentle, well-timed nudge before bad habits turn into chronic health problems.

No cloud. No subscriptions. No one watching your camera feed but you. Just a smart, helpful companion running quietly on your device, learning your patterns, and helping you build better habits — one nudge at a time.

> *Think of it like a fitness tracker for your posture and daily habits — except it uses computer vision instead of a wristband, and it never leaves your device.*

---

## 🧠 The Health Case: Why Preemptive Matters

### The Silent Cost of the Sedentary Setup

Modern work culture has created a perfect storm for musculoskeletal and behavioral health problems. Research consistently shows that prolonged sitting — even with occasional breaks — contributes to a range of compounding health issues:

- **Forward Head Posture (FHP)** — For every inch the head moves forward from its neutral position over the spine, it adds approximately 10 lbs of effective load on the cervical vertebrae. An 8-hour desk worker can subject their neck to the equivalent of a 40–60 lb load throughout the day.
- **Upper Crossed Syndrome** — Chronic computer use tightens the pectorals and upper trapezius while weakening deep neck flexors and lower trapezius, creating a self-reinforcing postural collapse pattern.
- **Repetitive Strain Accumulation** — Small, unconscious micro-movements (chin resting on hand, shoulder elevation during typing) performed thousands of times a day accumulate into tendon inflammation and nerve compression over months.
- **Cognitive Fatigue Loop** — Poor posture reduces diaphragmatic breathing efficiency, cutting oxygen delivery to the brain, which in turn increases cognitive load — ironically making focus-intensive work harder precisely when posture degrades most.

### Stress, Unconscious Habits, and the Hidden Harm Loop

Beyond posture, many of the most damaging habits are **stress-driven and entirely unconscious**. The user never decides to bite their nails — it happens automatically, often as a self-soothing response to cognitive overload.

Common stress-linked habits that accumulate harm silently:

| Habit | Stress Trigger | Long-term Risk |
|---|---|---|
| Nail biting / cuticle picking | Deadline pressure, boredom | Dental enamel damage, skin infections, jaw strain |
| Face touching / eye rubbing | Fatigue, anxiety | Pathogen transfer, corneal micro-abrasion |
| Jaw clenching / teeth grinding | Background stress, concentration | TMJ disorder, tooth fracture, headaches |
| Shoulder elevation during typing | Task urgency, discomfort | Chronic trapezius tension, cervicogenic headaches |
| Forward head drift | Screen proximity, fatigue | Cervical disc compression, occipital neuralgia |
| Prolonged static posture | Deep focus / flow state | Reduced spinal disc nutrition, hip flexor shortening |

### Why *Preemptive* Is the Key Word

**Reactive systems fail because they alert too late.** By the time you have held bad posture for 60 seconds, the neuromuscular fatigue pattern is already set in. The alert trains the reaction, but not the prediction.

The most effective behavioral interventions in habit research operate on a **cue-routine-reward** loop. NudgeNode is designed to interrupt the loop at the **cue stage** — before the full bad habit materializes — using on-device pattern recognition to identify the physical micro-states that precede each bad habit (e.g., chin beginning to drift forward, hand approaching face).

Research in behavioral health supports this preemptive model:

- **Temporal pattern awareness** — Users who receive feedback at the *onset* of a movement pattern correct it 3–4x faster than those alerted after the behavior is established.
- **Alert fatigue reduction** — Systems that warn too frequently or too late are ignored within 2–3 weeks. A 60-second threshold with preemptive early warnings dramatically reduces alert saturation while maintaining behavioral impact.
- **Active learning feedback** — Asking users to confirm or reject a detection immediately after the event (while the physical memory is fresh) creates higher-quality behavioral self-awareness than passive logging.

NudgeNode combines all three principles: **threshold-based reactive alerts, preemptive AI prediction, and Human-in-the-Loop confirmation** — making it a complete health behavior loop, not just an alarm clock.

---

## ✨ Key Features

### 👁️ Real-Time On-Device Habit Detection
Your phone's front camera analyzes your posture and gestures continuously — but smartly. Frame analysis is throttled to **2 frames per second** (not the full 30fps) to keep your phone cool and your battery healthy. A **60-second continuous threshold** prevents alert fatigue: you will only get a nudge if you have genuinely held a bad position, not if you glanced down for a moment.

### 📳 Smart BLE Companion Handoff
Set up NudgeNode on the same app installed on two devices. The **monitoring phone** (on your desk, camera pointing at you) becomes an invisible GATT Peripheral. Your **personal phone** in your pocket connects as a GATT Central and receives a silent haptic + notification when a habit fires — so your desk setup stays quiet and your coworkers stay undisturbed.

### 🧬 Privacy-First Event Burst Logging
NudgeNode never records or stores video. Instead, when a habit triggers, it captures a **20-second burst of pure geometry** — the mathematical coordinates of your body landmarks and sensor readings, nothing more. You can review these as an animated stick-figure wireframe, confirm or reject the detection, and export your validated dataset via your phone's native Share Sheet.

### 📊 Battery-Style Analytics Dashboard
Your habit history is presented like Android's battery consumption screen — broken down by habit type, time of day, and session. See exactly which habits are your top offenders, how long you spent in each state, and get contextual ergonomic tips sourced entirely from the app's local knowledge base.

### 🔮 Preemptive AI Nudge Layer
As you use the app and validate events, NudgeNode builds a personal dataset. An on-device TFLite model (bundled with the app and updated via app releases) learns your personal fatigue signatures — the micro-movements and patterns that *precede* your worst habits — and issues a gentle early warning before the full threshold fires.

---

## 🏗️ Technical Architecture

### Platform and Framework

| Layer | Technology |
|---|---|
| **Language** | Kotlin 2.x (K2 compiler) |
| **Multiplatform** | Kotlin Multiplatform (KMP) |
| **UI** | Jetpack Compose 2026, Material 3, edge-to-edge |
| **Architecture** | Clean Architecture + strict MVI (`UiState` / `UiEvent` / `UiEffect`) |
| **State Management** | Atomic `_state.update { }` ViewModel pattern |
| **DI** | Hilt (Android) |

### AI and Computer Vision

| Component | Android | iOS |
|---|---|---|
| **Pose / Hand Landmarks** | MediaPipe Tasks (Vision / Pose) | Apple Vision Framework |
| **Predictive Inference** | LiteRT / TensorFlow Lite (`.tflite`) | CoreML |
| **Hardware Bridge** | KMP `expect/actual` → native OS SDK | KMP `expect/actual` → native OS SDK |
| **Inference Rate** | Max 2 Hz (software-throttled via `System.currentTimeMillis()`) | Max 2 Hz |
| **Frame Strategy** | `ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST` (CameraX) | AVFoundation sample buffer |

### Memory and Data Pipeline

```
Camera (30fps) ──► Software Throttle (2fps) ──► MediaPipe / Vision
                                                        │
                                              ┌─────────▼──────────┐
                                              │  Circular Buffer   │
                                              │  (ArrayDeque[20])  │  ← 10s pre-trigger (RAM only)
                                              │  Static. Fixed.    │
                                              └─────────┬──────────┘
                                                        │ Trigger (60s threshold)
                                              ┌─────────▼──────────┐
                                              │  SpatialBurstEvent │
                                              │  Pre[20] + Post[20]│  ← 20s window → Room DB
                                              │  + IMUSnapshot[]   │
                                              └─────────┬──────────┘
                                                        │
                                              ┌─────────▼──────────┐
                                              │   HITL Validation  │
                                              │  confirmed         │
                                              │  rejected          │  → false_positive (never purged)
                                              │  to_be_confirmed   │
                                              └─────────┬──────────┘
                                                        │
                                              ┌─────────▼──────────┐
                                              │   ZIP Export       │
                                              │  .jsonl + .sqlite  │  → Native Share Sheet
                                              └────────────────────┘
```

### BLE Architecture

```
┌──────────────────────────┐        BLE GATT        ┌──────────────────────────┐
│   Monitoring Device      │ ◄─────────────────────► │   Companion Device       │
│   (GATT Server /         │   "Posture Service"      │   (GATT Client /         │
│    Peripheral)           │   Notification Char.     │    Central)              │
│                          │                          │                          │
│  ● Camera + MediaPipe    │  ── Alert Payload ──►   │  ● Heads-up notification │
│  ● State Machine         │   (habit code byte)      │  ● Double-pulse haptic   │
│  ● Suppresses local alert│                          │  ● Habit label display   │
└──────────────────────────┘                          └──────────────────────────┘
         Same NudgeNode APK — Role selected at session start
```

### Data Schema

```kotlin
// Core event record
data class SpatialBurstEvent(
    val eventId: UUID,
    val sessionId: UUID,
    val triggerTimestamp: Long,
    val targetLabel: String,              // e.g. "nail-biting", "forward-head-posture"
    val validationState: ValidationState, // to_be_confirmed | confirmed | rejected
    val sequenceData: List<CoordinateFrame>, // 40 frames @ 2Hz = 20s window
    val imuData: List<IMUSnapshot>
)

data class IMUSnapshot(
    val timestamp: Long,
    val accelerometerX: Float,   // m/s²
    val accelerometerY: Float,   // m/s²
    val accelerometerZ: Float,   // m/s²
    val ambientLightLux: Float
)

enum class ValidationState { TO_BE_CONFIRMED, CONFIRMED, REJECTED }
```

### Local Persistence

| Store | Technology | Purpose |
|---|---|---|
| **Event Database** | Room (KMP-enabled) / SQLDelight | `SpatialBurstEvent`, `TrackingSession`, `HabitProfile` |
| **Contextual Tips** | Bundled `assets/ergonomic_tips.json` | Dashboard advice (zero network) |
| **Predictive Model** | Bundled `.tflite` / CoreML | On-device preemptive inference |
| **Export Archive** | ZIP (`.jsonl` + `.sqlite`) via Share Sheet | Offline data transfer |

### Project Constitution

NudgeNode is governed by **6 non-negotiable architectural principles** (Constitution v1.1.0):

1. **Strict Local Execution & Privacy Isolation** — Zero bytes off-device. No REST, no cloud SDKs, no telemetry.
2. **Bounded Resource Utilization** — Max 2 Hz inference, fixed-size static memory (size-20 Circular Buffer).
3. **Platform Abstraction via Native Delegation** — `expect/actual` bridging to MediaPipe/LiteRT (Android) and Vision/CoreML (iOS).
4. **Offline Inter-Device Handoff** — BLE GATT only. No Wi-Fi, no LAN sockets, no cloud messaging.
5. **Event-Driven, Actionable Data Logs & IMU Enrichment** — Trigger-based 20-second burst capture with mandatory IMU co-logging.
6. **Human-in-the-Loop (HITL) Validation & Active Learning Pipeline** — Explicit `validation_state` per event; rejected false-positives retained permanently as negative constraints.

---

## 🔄 How It Works — End to End

```
1. SESSION START
   └─► User selects habits to track (Forward Head, Nail Biting, Slouching…)
   └─► 3-second visual countdown calibrates neutral baseline posture
   └─► Screen enters Dim Ambient Mode (OLED-black, low brightness)

2. CONTINUOUS MONITORING (2 Hz)
   └─► Front camera feeds frames → MediaPipe / Vision Framework
   └─► Landmark coordinates → State Machine evaluates posture delta from baseline
   └─► Last 10 seconds live in Circular Buffer (RAM only, never written to disk)

3. THRESHOLD BREACH (60 continuous seconds)
   └─► IF BLE companion connected → suppress local alert, send BLE payload (< 500ms)
        └─► Companion phone: double-pulse haptic + heads-up banner with habit label
   └─► IF no companion → local audio chime + haptic pulse + visual border flash

4. BURST CAPTURE
   └─► Pre-trigger buffer (20 frames) flushed to Room DB
   └─► 10 seconds of post-trigger data recorded (20 more frames)
   └─► IMUSnapshot co-logged per frame (accel x/y/z + ambient lux)
   └─► Event saved as validation_state = TO_BE_CONFIRMED

5. HITL VALIDATION
   └─► User sees animated 2D skeleton wireframe + 20s playback scrubber
   └─► Confirms (true positive) or Rejects (false positive — never deleted)

6. EXPORT AND ACTIVE LEARNING
   └─► User exports ZIP via native Share Sheet (JSONL + SQLite)
   └─► Developer ingests data → trains updated TFLite model offline
   └─► Updated model bundled in next app release → preemptive nudges improve

7. ANALYTICS (ongoing)
   └─► Dashboard shows time-in-state, top offenders, hourly/daily trends
   └─► Contextual tips from local assets/ergonomic_tips.json
   └─► Preemptive AI layer issues early nudges as model matures
```

---

## 🛠️ Development Workflow

This project uses **Spec-Driven Development (SDD)** via [Spec-Kit](https://github.com/spec-kit/spec-kit) with a strict workflow enforced through agent skills:

```
/speckit-constitution → /speckit-specify → /speckit-clarify → /speckit-plan
      → /speckit-tasks → /speckit-implement → /speckit-converge
```

All specifications live under `.specify/` and are versioned alongside the code.

```
.specify/
├── memory/
│   └── constitution.md       ← 6 governing principles (v1.1.0)
├── templates/                ← Spec, plan, task templates
└── feature.json              ← Active feature pointer

specs/
└── 001-posture-habit-tracker/
    ├── spec.md               ← FR-001 through FR-016, 5 User Stories, 6 Success Criteria
    └── checklists/
        └── requirements.md   ← 16/16 passing ✅

.agents/skills/               ← Agent skill suite (speckit-*, compose-kotlin-*)
```

---

## 📦 Project Structure

```
NudgeNode/
├── app/
│   ├── src/main/
│   │   ├── AndroidManifest.xml
│   │   ├── assets/
│   │   │   ├── ergonomic_tips.json         ← Bundled local contextual health advice
│   │   │   ├── habit_profiles.json         ← Default habit configurations
│   │   │   └── models/
│   │   │       └── posture_predictor.tflite← On-device TFLite predictive model
│   │   └── kotlin/com/nudgenode/app/
│   │       ├── NudgeNodeApp.kt             ← @HiltAndroidApp entry point
│   │       ├── MainActivity.kt             ← Edge-to-edge Compose entry point
│   │       ├── core/
│   │       │   ├── ui/                     ← Material 3 Theme & OLED colors
│   │       │   └── util/                   ← CircularBuffer(20), OneEuroFilter
│   │       ├── domain/                     ← Pure Kotlin domain models & UseCases
│   │       ├── data/
│   │       │   ├── db/                     ← Room DB, Entities, DAOs, TypeConverters
│   │       │   ├── repository/             ← Repository implementations
│   │       │   └── preferences/            ← Jetpack DataStore (role & alert settings)
│   │       ├── di/                         ← Hilt modules (DatabaseModule, RepositoryModule)
│   │       ├── camera/                     ← CameraX + 2 Hz software-throttled PoseAnalyzer
│   │       ├── detection/                  ← HabitDetectionEngine, Classifiers, PredictiveEngine
│   │       ├── alert/                      ← LocalAlertManager (Audio + Haptic + Visual Flash)
│   │       ├── ble/                        ← GATT Server/Client & BleCompanionForegroundService
│   │       ├── sensor/                     ← IMUSensorManager (accel + lux co-logging)
│   │       ├── export/                     ← ZipExporter (JSONL dataset to Share Sheet)
│   │       └── ui/
│   │           ├── AppNavHost.kt           ← App navigation bar & destinations
│   │           ├── onboarding/             ← HabitGalleryScreen (toggles & sensitivity)
│   │           ├── monitor/                ← MonitorScreen (MVI + Dim Ambient Mode)
│   │           ├── companion/              ← CompanionScreen (silent BLE notification receiver)
│   │           ├── review/                 ← ValidationReviewScreen (Canvas skeleton player)
│   │           ├── analytics/              ← AnalyticsDashboardScreen (time-in-state charts)
│   │           └── settings/               ← SettingsScreen (modality toggles & role switch)
│   └── src/test/kotlin/                    ← Unit test suite (Turbine, Engine, UseCases)
├── specs/                                  ← Spec-Kit specifications & design artifacts
└── .specify/                               ← Project constitution & quality templates
```

---

## 🔐 Privacy Guarantee

| Data Type | What Happens To It |
|---|---|
| Raw camera frames | **Never stored. Never transmitted. Discarded immediately after landmark extraction.** |
| Spatial coordinates | Stored locally in RAM (Circular Buffer) then optionally in local DB on trigger only |
| IMU sensor readings | Co-logged with events, stored locally only |
| Exported files | Leave device only via the OS-native Share Sheet — no SDK, no API key, no server |
| Predictive model | Bundled at compile time, never downloaded OTA |
| Analytics data | Queried from local DB only, never synced |

**NudgeNode has zero network permissions for core functionality.** There is no backend, no account, no analytics service.

---

## 🚀 Getting Started

```bash
git clone https://github.com/neobenjax/nudgenode.git
cd nudgenode
./gradlew :app:installDebug
```

---

## 🗺️ Roadmap & Milestones

| Milestone / Phase | Focus | Status |
|---|---|---|
| **Phase 1: Spec & Architecture** | Constitution v1.1.0, specifications (FR-001–FR-019), clarification, tech plan | ✅ Completed |
| **Phase 2: Core Tracking Engine (MVP)** | CameraX front-camera + MediaPipe + 2 Hz software gate + 60s state machine + Circular Buffer(20) | ✅ Completed |
| **Phase 3: BLE Handoff & Dual Role** | Single-APK role switching (Monitor/Companion) + GATT Server/Client + background service | ✅ Completed |
| **Phase 4: HITL Validation UI** | 2D skeleton stick-figure wireframe player on Canvas + 20s scrubber + Confirm/Reject (preserves false positives) | ✅ Completed |
| **Phase 5: Analytics Dashboard** | Time-in-state breakdown + Top Offender widget + local ergonomic tips (`assets/ergonomic_tips.json`) | ✅ Completed |
| **Phase 6: Preemptive AI Layer** | On-device TFLite predictive engine + cold-start gate (reactive fallback until 30 confirmed events) | ✅ Completed |
| **Phase 7: Export Pipeline** | JSONL + SQLite packaging into ZIP via native OS Share Sheet (`ShareCompat.IntentBuilder`) | ✅ Completed |
| **Phase 8: Habit Gallery Onboarding** | Visual onboarding screen with habit cards, toggles, and sensitivity sliders | ✅ Completed |
| **Future: iOS KMP Expansion** | Apple Vision Framework + CoreBluetooth + CoreML bindings | 🔲 Planned |

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.

---

<div align="center">

**Built with ❤️ using Kotlin Multiplatform, Jetpack Compose, and MediaPipe.**

*Your data stays on your device. Always.*

</div>

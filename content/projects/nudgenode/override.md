---
reason: The README mixes the app with health statistics and research claims that the repo does not source, and it lists iOS and Kotlin Multiplatform while the code today is Android only.
basedOn: "cefa450bf5636d205a87d857d6a24962ad36ec78"
---

## What it is

nudgenode is an Android app written in Kotlin with Jetpack Compose. It uses the phone's front camera and Google ML Kit pose detection to watch for three habits: forward head, slouching, and hand to face. Everything runs on the phone.

## What the code does today

- Frames are analysed about twice a second instead of at full camera speed, and a habit only counts after it has been held for 60 seconds.
- No video is saved. When a habit triggers, the app keeps the body landmark coordinates from the seconds before it. You can replay them as a stick figure, then confirm or reject the detection.
- Two phones can work together: the one on the desk watches and sends the alert over Bluetooth Low Energy to the phone in your pocket.
- A dashboard shows the time spent in each habit, with ergonomic tips from a file bundled in the app.
- Recorded events can be exported as a ZIP through the Android share sheet.
- An early warning turns on after 30 confirmed events. Today it compares the head position across the last 20 frames. A TensorFlow Lite model file is bundled in the app, but it is not wired into that check yet.

## Where it stands

Early stage. It is Android only for now, and iOS is listed as planned in the README. The work follows a written spec, and unit tests cover the detection engine, the sensitivity settings and the review step.

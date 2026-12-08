---
reason: The root README is written for agents and contributors (milestone status and the contract each change must keep), not as an introduction to the project.
basedOn: "b9370f837447aa3f4046b08add576a36ce40c6e8"
---

## What it is

eval-tools-for-agents is a small monorepo of checks for AI coding agents. The main tool is `pixel-perfect-gate` (the `pixel-gate` command), version 0.1.0. It opens a page in a pinned Chromium (Playwright 1.65.1) and prints one JSON report, so an agent can read the result and keep fixing the page until every gate passes.

## The three gates

- **Gate 1, layout and runtime:** horizontal overflow, clipped text, overlapping elements, broken images, console errors and failed requests.
- **Gate 2, visual diff:** compares a screenshot with a committed reference image using `pixelmatch`, or, in wireframe mode, compares where the page landmarks sit.
- **Gate 3, interaction:** a static audit for links and controls without an accessible name, dead links and form fields without a label, plus scripted scenarios (go to, click, fill, wait).

## How it is used

- Every run writes exactly one JSON report, and each finding has a stable id that the agent can branch on.
- It is installed once per machine. It never adds itself to the target project's `package.json`, and everything it writes stays in `.visual-eval/`.
- In GitHub Actions it can also write a short job summary.
- This site runs it in CI on every pull request, and the home page has to match its reference images for the check to pass.

The repo also has `apps/dashboard`, a viewer that groups the telemetry from gate runs by model, harness and iteration, next to a Linear delivery board.

## How it is built

Test-first, from a written spec. Each milestone (M1, M2, M2b and M3) has acceptance tests that have to pass on both Ubuntu and Windows in CI, and Ubuntu is the blocking platform for pixel comparisons.

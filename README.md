# Podsync

A browser-based monthly roster planner for a multi-brand operations team. The sample workspace contains 35 employees, five pods, 20 brands and 30 processes. January 2027 opens with a generated, validated draft.

## Run locally

## Prompt assistant

Copy `.env.example` to `.env` in the project root and set `GROQ_API_KEY` to your Groq API key. Optionally change `GROQ_MODEL` from the default `openai/gpt-oss-20b` to another Groq model supporting strict structured outputs. Restart Podsync after changing the file. Open **Assistant** to send a prompt. Prompts and employee/process names are sent to Groq. Usage is subject to your Groq plan and limits.

Select the desired roster month first. Supported prompts can assign leave or comp-off, allocate an eligible employee to a process, regenerate the selected month, open conflicts, or publish a valid roster. Each proposed action requires confirmation. Unsupported or ambiguous requests may need clarification. Regeneration replaces manual edits.

The microphone button uses browser speech recognition when available. Microphone permission may be required, and the browser's speech service may process audio remotely. Typed input works in other browsers.

The Vite development server, the local production server and the Vercel API route support the assistant. For Vercel, set `GROQ_API_KEY` in the project's environment variables and redeploy. A static-only host will need an equivalent server endpoint.

## Local setup

Install Node.js 20.19+ or 22.12+. From this directory run

```sh
npm install
npm start
```

Open `http://127.0.0.1:5173`. Set `PORT` before starting the server to use a different port.

```sh
npm test
npm run typecheck
npm run build
```

The build produces static files in `dist/`. For a public submission, import the repository into Vercel and use the included `vercel.json`, or serve the contents of `dist/` from a static hosting provider.

## Demonstration

1. Open Overview and inspect the January coverage heatmap.
2. Open Monthly roster. Switch among company, pod, brand, process and employee views. Select a day to edit its status and process allocations.
3. Open Leave simulator and preview the preselected single-owner absence. Previewing leaves the current draft unchanged.
4. Apply the leave to the draft, then open Conflicts. Review and assign an eligible backup where one is available.
5. Return to the roster to publish if validation passes or export the current roster as CSV.
6. Use Team & rules to edit employees, pods, brands, processes, assignments, holidays and absences. Changes are validated against the existing draft. Generate a new roster when a new schedule is needed.

Reset demo in Team & rules restores the original local sample after confirmation.

## Architecture

- `engine.js` contains pure calendar, generation, validation and recommendation functions.
- `seed.js` contains fictional sample data and assignment relationships.
- `app.js` renders the interface and handles edits, scenarios and browser-local persistence.
- `src/` mounts the workspace with Framer Motion and provides the launch splash and dashboard entrance.
- The splash plays once per browser tab session and is skipped when reduced motion is preferred. Dashboard animations apply to cards, with no per-cell heatmap animation.
- `reference.css` contains the supplied reference design styles. `styles.css` adapts its macOS window, colour palette and components to Podsync, including responsive and reduced-motion styles.
- Vite serves the development app. `build.js` produces the static deployment, and `npm run serve` serves that build locally.
- `engine.test.js` and `app.test.js` run with Node's built-in test runner.

An assignment represents eligibility. A daily allocation records an actual employee-to-process commitment. Each allocation consumes one daily capacity unit and contributes one person to that process's coverage. The generator prioritises processes with fewer eligible employees, prefers primary staff, and tries bounded weekly-off moves when coverage is short. The independent validator checks eligibility, duplicate allocations, capacity, closed processes, weekly-off quotas and required coverage. Publishing requires zero blocking issues.

## Assumptions and limitations

- Scheduling is day-level. Capacity units represent compatible pieces of work within a day. The model does not represent clock-time shifts or prove that time intervals do not overlap.
- Each employee receives one weekly off per Monday–Sunday week. A partial month retains the selected off date for its boundary week, including dates outside the month. Adjacent published rosters are not reconciled.
- A process can operate every day, daily except holidays, or except Sundays and holidays. Weekday and date overrides change minimum staffing on open days. Date overrides take precedence.
- Leave and comp-off dates are treated as approved. Comp-off credit accrual and cross-month consecutive-day limits are outside this version.
- The heuristic can leave gaps even if a more complex solution exists. Gaps remain visible and prevent publication.
- The workspace saves to browser local storage. Data is specific to that browser and device. A shared database, multi-user editing, approval history and server-side scheduling would be needed for a production rollout.
- Generating again replaces the selected month's draft after confirmation. Manual edits are not retained during regeneration.

## Tell us how you think

1. **Model:** Pods contain employees and brands. Processes belong to brands. Assignments connect eligible employees to processes, while dated allocations record actual staffing.
2. **Generation and validation:** A deterministic heuristic expands calendar demand, places weekly offs, allocates eligible capacity and attempts bounded repairs. An independent validator recomputes coverage and checks constraints.
3. **Single and multiple staff:** Both use the same rules. Single-owner brands have less internal flexibility and may need an eligible backup.
4. **Sole owner unavailable:** The affected allocations are removed in a leave preview. The system reports exact process and date shortfalls and suggests eligible employees with spare capacity.
5. **Conflicting requirements:** The draft retains visible issues and cannot be published until blocking issues are resolved. The heuristic does not claim to prove infeasibility.
6. **Human control:** The engine generates and validates. The manager reviews leave impact, chooses coverage fixes and publishes the draft.
7. **Double the scale:** Move shared data to a database, index eligibility and date queries, run scheduling in a background job and evaluate a constraint solver for difficult cases.
8. **One more week:** Add cross-month validation and shift intervals, then shared persistence and a reviewable change history.

## Submission checklist

Deploy the app with the sample data, verify the public URL, publish the source repository, and add your accessible LinkedIn URL and a short approach note to the submission email. Confirm the incomplete CC address in the assessment before sending.

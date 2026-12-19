# Podsync

Podsync is a browser-based monthly roster planner for a multi-brand operations team. It generates a draft, checks staffing coverage and scheduling rules, and lets a manager review changes before publishing.

**Live app** [podsyncx.vercel.app](https://podsyncx.vercel.app)  
**Source** [github.com/swwwayam/podsync](https://github.com/swwwayam/podsync)

## What’s included

- Fictional sample data with 35 employees, 5 pods, 20 brands and 30 processes.
- Editable employees, pod leads, brands, processes, assignments, holidays and approved absences.
- Process calendars for every day, every day except holidays, and every day except Sundays and holidays. Minimum staffing can vary by weekday or date.
- Monthly generation with weekly offs, leave, comp-offs, employee eligibility and daily capacity.
- Company, pod, brand, process and employee views, plus a coverage heatmap.
- Manual day edits, conflict validation, leave previews, backup recommendations and CSV export.
- A conversational Groq assistant for supported roster actions, with review before applying changes and optional browser voice input.

## Try the demo

1. Open the live app. The dashboard starts with a generated January 2027 draft.
2. Select **Roster Grid** and switch between Company, Pod, Brand, Process and Employee. Select a day or coverage cell to inspect it.
3. Open **Leave Simulator** and preview the suggested absence. Apply it to the draft to see how the affected coverage changes.
4. Open **Conflicts** to review gaps and assign an eligible backup where one is available. Resolve blocking issues before publishing.
5. Use **Master Data** to change a process rule, assignment or absence. The existing draft is revalidated.
6. Use **Export CSV** in Roster Grid to download the selected month. **Reset demo** in Master Data restores the sample data after confirmation.

The round assistant button opens Podsync Assistant. Try “Show the current conflicts” or “Assign leave to Ananya Rao on 12 January 2027.” The assistant proposes changes for review. Voice input and spoken replies depend on browser support.

## Run locally

Use Node.js 20.19+ or 22.12+.

```sh
npm install
npm start
```

Open `http://127.0.0.1:5173`. Set `PORT` to use another port.

### Optional Groq assistant

Copy `.env.example` to `.env` in the project root and supply your Groq key:

```env
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-20b
```

Restart the development server after changing the file. The roster engine works without Groq. Assistant requests send the prompt and workspace employee and process names to Groq for interpretation. Browser speech recognition may also use a remote speech service.

### Checks and production build

```sh
npm test
npm run typecheck
npm run build
npm run serve
```

The build writes to `dist/`. The local production server serves that build and the assistant endpoint. Vercel uses the included `vercel.json` and the `api/assistant.js` function. Configure `GROQ_API_KEY` in the Vercel project and redeploy to enable the assistant there.

## Approach

I separated each brand’s daily needs from individual employee schedules, so a brand can still stay covered when its main person is off. A rule-based engine builds the roster using available staff, and a separate checker verifies coverage and rules before anything gets published. Managers can review and edit the draft anytime, use the assistant to handle requests, and rely on the same checker to validate every change.

### Architecture

| Area | Responsibility |
| --- | --- |
| `seed.js` | Fictional employees, pods, brands, processes, assignments, holidays and absences |
| `engine.js` | Calendar rules, generation, validation, leave simulation and backup recommendations |
| `app.js` | Workspace views, editing, publication, CSV export and browser-local persistence |
| `assistant-actions.js` | Previews and validates supported assistant changes before confirmation |
| `api/assistant.js` | Converts conversational requests into structured Groq proposals |
| `src/` | React workspace, Framer Motion transitions and assistant interface |

## Tell us how you think

### 1. How did you model the relationships?

Pods group employees and brands and reference a pod lead. Each process belongs to a brand. An assignment links an eligible employee to a process as primary or backup. A dated allocation records who actually covers that process on a given day.

### 2. How is a roster generated and validated?

The generator expands each process calendar into daily demand and places one weekly off per Monday–Sunday week, starting with each employee’s preferred day. It fills demand using eligible staff with spare daily capacity and tries a bounded set of off-day moves to reduce gaps. The independent validator checks eligibility, duplicate allocations, capacity, closed processes, weekly offs and minimum coverage. Blocking issues prevent publication.

### 3. How do single-resource and multi-resource brands differ?

The sample gives 16 of 20 brands one dedicated primary employee across their processes. The other four demonstrate separate process owners and shared processes. All use the same eligibility and capacity rules. Backup assignments provide additional coverage when primary staff are unavailable.

### 4. What happens when a sole owner is unavailable?

The leave preview removes that employee’s allocations on the selected date and recalculates coverage. The manager can see affected processes and dates, then review eligible backups with spare capacity. Applying the leave keeps any remaining gaps visible.

### 5. How are conflicting requirements or insufficient staffing handled?

The draft retains the reported gaps and blocks publication while validation issues remain. The generator is a heuristic and may miss a feasible solution. The manager can adjust assignments, off days or requirements and validate again.

### 6. What is automated and what remains under human control?

Generation, validation, leave impact and backup suggestions are automated to make repeated checks consistent. Managers review changes, choose fixes and publish. Assistant actions also require confirmation.

### 7. What would change if the team and brand count doubled?

I would move workspace data to a shared database, index employee eligibility and dated allocations, and run generation as a background job. I would measure the heuristic on larger datasets before deciding whether to introduce a constraint solver.

### 8. What would you improve with another week?

to be honest, a week is not neede for this projec i completed this in few hours still coming to the point I would first add cross-month validation and explicit shift intervals to detect time overlaps. Shared persistence and a reviewable change history would then make the workflow more useful for multiple managers.

## Assumptions and limitations

- Scheduling is day-level. Capacity units represent compatible work within a day. Clock-time shift overlaps are not modelled.
- Individual availability is represented through weekly offs, approved leave and comp-offs. Separate recurring availability windows are not modelled.
- Holidays affect processes according to their operating calendars. An every-day process can still require coverage on a holiday.
- A boundary week may retain its off date outside the selected month. Adjacent months are not reconciled.
- Leave and comp-offs are treated as approved. Comp-off accrual and formal approval workflows are outside this version.
- Data is saved in the current browser’s local storage. Devices and users do not share a database. Login and multi-user editing are outside this version.
- Regenerating a month replaces its manual edits after confirmation.

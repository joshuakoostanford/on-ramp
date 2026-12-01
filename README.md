# On-Ramp

A local workshop workspace for Next Generation Founders. A student can build a working prototype. A campus lead can give the next host the workshop plan, contacts and responsibilities. Neither needs an On-Ramp account.

## Run it

Use Node 24 and npm. Install dependencies while online.

```sh
npm ci
npm run dev
```

For the classroom, build once:

```sh
npm run check
npm run preview
```

Open the local URL printed by Vite. **Enter Student Studio** opens your workspace. **Guided demo** uses a separate copy of the same studios with Maya’s sample project. NightShift is the prototype she builds, not a second NGF service.

Vercel uses `npm run build:public`. This edition keeps the workshop records but omits the classroom photographs and their prints.

**No terminal at the venue:** take the entire `dist` folder, unzip it and open its `index.html` in Chrome. Never move just the HTML. This copy needs no server, network, sign-in, API key or installed fonts. On an HTTPS site or localhost, the production app also caches its essential files after the first successful online visit. The film, if included, travels with the downloaded folder rather than the web cache.

**Before presenting:** run the downloaded copy with Wi-Fi off on the presentation laptop. Check that the last chapter and the projector output are legible. Reduced Motion uses still artwork in place of the animated transfer. A missing or unsupported video offers direct entry to the live demo.

## Where things live

| Environment | What you can do |
| --- | --- |
| Student Studio | Choose a problem, plan a route for your equipment and available time, generate and export a working site, collect feedback, keep a portfolio, volunteer as a mentor. |
| Campus Studio | Compose a workshop, run a local room, inspect a cohort, transfer the program to a successor, adapt a kit for another campus. |
| Mission Control | Read campus records, rank potential sites, allocate a finite pool, draft a partnership proposal, search workshop notes. |
| Impact Observatory | Inspect where a sample cohort falls away, read the denominators, challenge the theory of change, change mentor capacity. |
| Financial Lab | Change the year-one budget, withdraw a projected sponsor, compare responses without counting credits as cash. |
| Continuity Simulator | Compare two seeded three-year histories. Add an intervention and inspect the campuses still operating after graduation. |

See [the presentation cues](docs/PRESENTING.md), [the model notes](docs/MODELS.md) and [the original requirements](docs/SPEC.md).

## Storage and exports

- Work is stored by this browser, not sent to a campus or to NGF. Use one tab per workspace. A local file, a hosted site and different browser profiles need not share data.
- **Local notebook** in a studio footer can export JSON or reset this copy to the sample. A reset requires confirmation. Avoid private browsing for work you intend to keep.
- Press **Exit demo** to return to Student Studio. Reloading a rehearsal tab pauses it. Closing the tab ends that session; demo edits do not replace the ordinary workspace.
- The generator produces standalone HTML with its own styles, type and interactions. Prototype form and join actions work inside the exported page; they do not create accounts or sync between visitors.
- Starting another project keeps your previous brief, versions and feedback under **Student Studio → Route → Saved routes**. Switching back does not rewind the campus or its calendar.
- Workshop kits, handover records and project briefs are portable documents, not links to a backend. Print or save a PDF from the browser.

## Checks

`npm run check` runs strict TypeScript, unit tests and a production build. After building, `npm run check:offline` tests file launch and a service-worker reload without networking. `npm run check:demo` exercises all eight chapters and workspace restoration. `npm run check:workspace` takes a new student from onboarding through a working export, a mentor offer and project recovery. Set `CHROME_BIN` if Chrome is not installed in its usual location.

Open-source licenses and asset notices are included in `dist/NOTICES.txt`. Source lives in `src/`; all runtime visual assets are local. Optional links to original records open external sites.

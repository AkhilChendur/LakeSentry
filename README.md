# Lake Sentry website

**Live site:** https://lakesentry.in (hosted on Vercel, updates automatically when you push to `main`).

A four-page website for **Lake Sentry**, a Hyderabad project that removes and prevents floating trash in urban lakes.

There's nothing to install. Double-click `index.html` to open it in a browser. You need an internet connection, because Tailwind CSS and the Google Fonts load from their CDNs.

## Uploading to GitHub (and Vercel)

**Every file sits in one folder, with no subfolders.** Drag all the files straight into the top level of your GitHub repo (**Add file → Upload files**) and commit. Files with the same name get replaced.

Vercel is connected to the repo, so it redeploys automatically after each commit. `index.html` must be at the top level of the repo, not inside a folder.

## Pages

| File | Page | What's on it |
|---|---|---|
| `index.html` | Home | An interactive lake: ripples follow your cursor, trash floats, fish swim away from you, lily pads and reeds sway, and a mini Lake Sentry robot collects trash. Plus the Prevent/Remove/Connect plan, count-up statistics and the awareness funnel |
| `about.html` | About | A short page: the three parts of the project, the problem, an interactive V1 diagram, what's next, who it's for, the SDGs. Impact targets, risks, feasibility and sources are in collapsed “More details” boxes |
| `app.html` | Lake Explorer App | Four tools in tabs: **Lake stories** (share posts and photos), **Initiatives** (submit a clean-up effort), the **Lake map** with lake pages, and the **V1 simulator** |
| `me.html` | About me | A short page about Akhil Chendur (photo and story), separate from the project's About page |
| `dive.html` + `experience.js` | Lake Dive (public tab, prototype) | Scroll down through a simulated polluted lake: a calm surface at dusk, trash piling up, a dive under the surface where your cursor is an underwater light, and Lake Sentry clearing the water at the end. Has a Prototype badge with a full disclaimer. Can be switched off in `features.js` |
| `lab-3d.html` + `dive.js` + `dive-page.js` + `dive.css` + `three.min.js` | 3D lake lab (admin only) | The scroll-through 3D explorer with sourced facts, hotspots and gauges. Only opens for logged-in admins (link on the Admin dashboard). `three.min.js` is three.js r149 (MIT licence), bundled |
| `features.js` | Feature switches | `lakeDive: true/false` turns Lake Dive on or off for the public (menu links, home teaser, page). Admins can still open it, and can preview the off state in their own browser from Admin → Settings |
| `experience.html` | Old link | Redirects to `dive.html` |
| `contact.js` | Contact me form | Saves messages from the About me page so they appear in Admin → Messages. To receive them from every visitor's device, paste a form-endpoint URL (e.g. Formspree) into `CONTACT_ENDPOINT` in `store.js` |
| `admin.html` | Admin panel | For the Lake Sentry team. Review, approve, reject, unpublish or delete initiatives and lake stories. Open it with the 🔒 **Admin** button in the top-left of any page |
| `get-involved.html` | Get involved | “Answer the survey” button (opens the Google Form), animated survey results (headline and detailed), feedback themes, six actions and partner information |

## Files

| File | What it does |
|---|---|
| `tailwind-config.js` | Colour palette and fonts. Edit here to re-theme the whole site |
| `site.css` | Focus rings, skip link and all lake animations (waves, bubbles, ripples, shimmer) |
| `site.js` | Mobile menu, scroll progress bar, reveal-on-scroll, count-up numbers, waves, bubbles and click ripples |
| `lake-hero.js` | The home page lake animation |
| `about.js` | The interactive V1 diagram |
| `lakes-data.js` | **All lake information.** Edit this to add lakes, research, field notes and photos |
| `lake-map.js`, `bot-sim.js`, `initiatives.js`, `posts.js` | The four App-page tools |
| `tabs.js` | The tool tabs on the App page and admin panel |
| `store.js`, `cards.js` | Where submissions are saved, and how they're drawn (shared by the App page and admin panel) |
| `admin-auth.js`, `admin.js` | The admin login (including the password) and the admin panel |
| `v1-prototype.png`, `the-rollers.png`, `team-photo.jpg` | Photos of the V1 prototype, “The Rollers” and the team |
| `404.html` | The page visitors see if a link is broken |
| `logo-blue.png`, `logo-light.png`, `favicon.png`, `apple-touch-icon.png`, `og-image.png` | The logo, browser-tab icon and share preview |
| `placeholder.svg` | The image placeholder |

## Lake reports (Lake Explorer → Lake map)

Click a lake on the map, or in the list, to open its full report: where things stand, recovery figures with sources, ongoing / upcoming / past initiatives, key findings and timeline, field notes, photos, visitor stories, and a list of sources. Every lake has a shareable link, such as `app.html?lake=hussain-sagar#map`.

- **Edit the facts in `lakes-data.js`.** The top of that file explains every field. Add a figure to a lake's `stats` and cite a source from `LAKE_SENTRY_SOURCES`; the source shows next to the figure and in the report's source list. Only add numbers you can cite.
- **Initiatives and stories are automatic.** Anything approved in the Admin panel appears in the right lake's report. An initiative with no date counts as *ongoing*, a future date as *upcoming* and a past date as *past*.
- Lakes with no `lat`/`lon` (Kotha Cheruvu and Barla Kunta for now) are listed next to the map but not drawn on it. Add their coordinates in `lakes-data.js` to put them on the map.
- Map positions are approximate. The map is schematic, not to scale.

## Logo and colours

The logo is in `logo-blue.png` (shown in light mode) and `logo-light.png` (the same logo in a light tint, shown in dark mode). Both have transparent backgrounds. `favicon.png` and `apple-touch-icon.png` are the splash icon, and `og-image.png` is the picture shown when the site is shared. To change the logo, replace those files (keep the names).

The colours are built from the logo's blue, `#00279C`. In light mode it is the main accent, and in dark mode a lighter tint of it. All colours are at the top of `site.css`.

To change how big the mini Lake Sentry robot is on the home-page lake, edit `BOT_SCALE` near the top of `lake-hero.js` (1 is the original small size; it is now about 2.4, much bigger than any trash piece). The basket holds `BOT_CAPACITY` (2) pieces; it keeps cruising the lake non-stop, tipping pieces into onboard storage so it never has to return anywhere. Floating weed patches and extra reeds are drawn around the lake. The header logo size is the `h-10 ... sm:h-14` classes on the logo images in each page.

## Official maps (Bhuvan)

The map in the Lake Explorer is a simplified drawing, so the site points to the government's official maps for exact lake boundaries and water-spread area: [Bhuvan](https://bhuvan.nrsc.gov.in) (ISRO's National Remote Sensing Centre) and [India WRIS](https://indiawris.gov.in). The links appear under the map, in every lake report, and in the sources. They are listed in `lakes-data.js` (`LAKE_SENTRY_SOURCES` and `LAKE_SENTRY_MAP_SOURCES`).

## Light / dark mode

The ☀/🌙 button in the header switches themes, and the site remembers each visitor's choice. Colours for both themes live at the top of `site.css`: change a colour there and it updates everywhere.

## Hidden for now: survey results and research

The survey results (Get Involved page), the research section (About page) and the survey statistics on the Home page are **hidden, not deleted**, while waiting for the new survey. Search the `.html` files for `HIDDEN FOR NOW`: deleting the word `hidden` on the line below each comment shows that part again.

## Admin login

Click the 🔒 **Admin** button in the top-left corner of any page.

- **Default password:** `LakeSentry@2026`. Change it: log in, open **Settings**, type a new password, then paste the line it gives you into `admin-auth.js` in place of the `PASSWORD_HASH` line.
- Submissions only appear on the public site after you approve them.
- **Important:** without a server, the password check happens in the visitor's browser. It keeps casual visitors out of the review screens, but it isn't real security. Also, each browser keeps its own submissions, so the admin panel only shows the submissions made in the browser it's opened in. Connecting an online database and login service (such as Firebase or Supabase) fixes both.

## Adding your own photos

Every spot waiting for a photo uses `placeholder.svg`, with an `<!-- IMAGE PLACEHOLDER -->` comment above it. To add a photo:

1. Upload your photo next to the other files (for example `field-visit-1.jpg`).
2. Change `src="placeholder.svg"` to `src="field-visit-1.jpg"`.
3. Rewrite the `alt="..."` text to describe what the photo shows.

Lake photos are set in `lakes-data.js` through each lake's `photo` and `photoAlt` fields.

## Changing the survey link

The survey opens a Google Form. To use a different form, search the `.html` files for `docs.google.com/forms` and replace every link.

## Things still to fill in

Search the files for `TODO`:

- Instagram and LinkedIn links (the footer on every page)
- a partner contact email (`get-involved.html`)
- field notes and research for each lake (`lakes-data.js`)

## Accessibility (WCAG 2.1 AA)

- Every text colour has at least 4.5:1 contrast on its background, and most are 10:1 or better.
- A thick yellow focus ring appears on everything you can Tab to, and there's a "Skip to main content" link.
- Everything works with a keyboard, including the lake map (Tab + Enter), the V1 diagram and the simulator (arrow keys).
- Every image has alt text. Decorative animations are hidden from screen readers.
- The home animation has a Pause button. When a device asks for reduced motion, the lake moves more calmly and the other decorative animations stop.
- The pages were checked with the axe accessibility checker, which found no WCAG 2.1 A/AA violations.

## Note on the demo data

The initiative network and Lake stories save submissions (including photos) in the visitor's own browser (`localStorage`), so they work without a server. That means each visitor only sees their own posts. Photos are shrunk to at most 1000 px before saving. To let everyone see everyone's posts, the site needs a small online database. In `posts.js`, only the `load()` and `save()` functions would change.


## Home-page robot and lake

- The robot detects trash inside its front conveyor box (not just by distance), slows down for a clean scoop, and backs off to re-line-up if a piece is beside or behind it. It gives up on a piece after 16 s and tries another, so it can't circle forever.
- Two pieces ride on the conveyor at a time; they are tipped into onboard storage so it keeps cruising without a return point.
- The counter shows pieces and kg (typical weights per item type, `WEIGHT_KG` in `lake-hero.js`).
- A sandy lake bank covered in rubbish cuts the bottom-right corner (`bankSize()`, sand texture in `sandPattern()`). It is solid and never moves; the robot and trash keep clear of it.
- Lily pads, weed patches and reeds stay still (they're rooted plants, not floating with the ripples).
- Pictures retry automatically (site.js) if a load fails; lazy-loading was removed.

## Switching Lake Dive on or off

Open `features.js` and change `lakeDive: true` to `lakeDive: false` (or back), then commit. Vercel updates the site in about a minute. Admin → Settings shows the current state and the exact line. A true one-click switch in the admin panel needs an online database (e.g. Supabase or Firebase), because a static site can't save a setting for every visitor from the browser.

## Adding real lake photos

Put each photo in this folder (e.g. `durgam-cheruvu-2026-10.jpg`), then in `lakes-data.js` set that lake's `photo` and `photoAlt`, or add it to `gallery` with a caption that names the lake and the date it was taken. Real photos must always be labelled; the Lake Dive scene itself stays a labelled simulation.

## Lake map (water bodies)

The Lake Explorer → Lake map tab draws every water body from the Hyderabad water-bodies KML (`Hyd_tanks.kml`: 849 outlines in four classes: Reservoir/Tanks, Lakes/Ponds, River/Stream/Drain, Canal).

- `water-bodies.js` is generated from the KML (outlines simplified to about 2.5 m and stored compactly, ~160 KB). Don't edit it by hand: to update it, convert a new KML the same way (ask Claude).
- `lake-map.js` draws the map (drag, scroll or pinch to zoom, +/− buttons, keyboard arrows), shows the size of any water body you tap, and matches each lake in `lakes-data.js` to the outline that contains its `lat`/`lon`. Matched lakes get a "mapped water area" figure in their report; unmatched ones show as "approx." pins.
- Areas are worked out from the outlines and are approximate. Osman Sagar and Himayat Sagar are not in this dataset.
- To match more lakes, correct their `lat`/`lon` in `lakes-data.js` so the point sits inside the lake.

## Lake Explorer layout (app.html)

- **Sections:** Overview, Stories, Initiatives, Lake map, Simulator. On computers they're a side menu; on phones and tablets a bar fixed to the bottom of the screen (`.ex-nav` in `site.css`, tab logic in `tabs.js`).
- **Overview** (`app-page.js`): three action cards, the latest stories, the next initiatives and a mini map drawn from `water-bodies.js`.
- **Stories** (`posts.js`): lake filter, sort (newest / most helpful), the most helpful story featured once there are 3 or more, photo cards with "Read more".
- **Initiatives** (`initiatives.js`): a "Next up" card, Upcoming / Ongoing / Past filters, a timeline grouped by month, "Add to calendar" (.ics) for dated events. No date = ongoing.
- **Forms** (`wizard.js`): "Share a lake story" and "Submit an initiative" open as 3-step pop-ups (full screen on phones).
- **Direct links:** `app.html#share-story` and `app.html#submit-initiative` open the forms; `#stories`, `#initiatives`, `#map`, `#simulator` open a section.

## Logo files

The site uses `logo-blue.png` (light mode) and `logo-light.png` (dark mode). Colours: logo blue `#00279C`, light blue `#B5C7FF`, site background `#040713`.

# SF_Muni_Tracker
A wall-mounted Raspberry Pi touchscreen that shows live SF Muni arrivals for my most-used stops, plans trips from my calendar, and tells me exactly when I need to leave.

> **In active development.** See [Status](#status) for progress.

![Hosyond 7" DSI touchscreen, unboxed](docs/images/unboxing.jpg)
*Day one: the Hosyond 7" display before assembly. A photo of the mounted board is coming soon.*

## Why I built this

Checking transit times on my phone is clunky and slow, and those extra minutes can make me miss the train I'm trying to catch. I wanted a hands-free, HUD-style display by the door that tracks my most frequent stops, warns me about delays, and counts down how much time I have before I need to leave.

## Status

- [x] Project plan and architecture ([PLAN.md](PLAN.md))
- [x] Hardware acquired (Hosyond 7" DSI display, Raspberry Pi, 64GB microSD)
- [ ] Hardware bring-up (Pi boots on the DSI screen, touch works)
- [ ] 511.org API spike
- [ ] Backend core (cached arrivals, rate-limit budget)
- [ ] Board UI
- [ ] Trip create/edit/delete
- [ ] Scheduler + push alerts
- [ ] Calendar view + phone calendar feed
- [ ] Kiosk deploy over Tailscale
- [ ] Polish (night dimming, service alerts, stale data states)

### Later
- Service alerts and delay warnings
- Night dimming, screen sleep
- Additional display-only screens around the house
- BART support, and support for more agencies


## Features

### Planned for v1
- **Live arrivals** for 3 pinned Muni stops
- **Calendar-driven trips:** reads upcoming events from one or more iCloud calendars (read-only); any event with an address, or a tag like `#sfsu`, or emoji, becomes a trip
- **Trip templates:** link a tag to a saved destination and preferences for recurring trips
- **Smart routing:** finds the fastest transit route from home that arrives on time using Google Routes API, then tracks live arrivals at the the route's first stop via 511
- **Live re-planning:** re-checks the route as departure approaches and updates the "leave in X" countdown when conditions change
- "-X" indicating minutes late via transit under current conditions (Max 30 minutes), silent drop after that
- **Shared push notifications** (via ntfy) to both household phones: heads-up, plan changed, and "leave now" with an Apple Maps link for the rest of the trip
- **Rate-limit aware polling** that stays under 511.org's 60 requests/hour limit
- **Runs unattended:** boots straight into the app and recovers from Wi-Fi drops
- **Easy to make your own:** home address, calendars, and API keys are all configurable

### Later
- Service alerts and delay warnings
- Night dimming and screen sleep
- Additional display-only screens around the house
- BART and other Bay Area agencies

## Hardware

| Part | Notes |
|---|---|
| Raspberry Pi (model TBD) | Runs the backend and the kiosk browser |
| [Hosyond 7" DSI touchscreen] | 800x480, capacitive touch, connects over the DSI ribbon cable |
| 64GB microSD | Raspberry Pi OS Bookworm (64-bit) |
| Power supply | 27W USB-C, included with Pi |
| Case / wall mount | 3D print? |

The board is wall-mounted in landscape. It has no keyboard, so setup and maintenance happen over SSH.

## How it works

1. **Calendar sync:** every 10 minutes, the board reads upcoming events from iCloud Calendar, via calDAV.
2. **Planning:** for each event with an address or tag, it asks Google for the fastest transit route from home that arrives on time.
3. **Live tracking:** it polls 511.org for real-time arrivals at the route's first stop, alongside 3 pinned stops.
4. **Alerts:** it counts down to when you need to leave and pushes notifications to your phone, ending with an Apple Maps link for the rest of the trip.

For the full architecture, data model, and polling budget, see [PLAN.md](PLAN.md).

## Tech stack
 
| Layer | Tools |
|---|---|
| Backend | Node.js, Express, TypeScript |
| Database | SQLite (`better-sqlite3`) |
| Frontend | React, Vite, TypeScript |
| Live updates | Server-Sent Events |
| Calendar | iCloud CalDAV (`tsdav`, `node-ical`) |
| APIs | 511.org (live arrivals + GTFS), Google Routes API (transit routing) |
| Notifications | ntfy.sh |
| Deployment | Raspberry Pi OS, Chromium kiosk mode, systemd, Tailscale |


## How I used AI to build this project

I used AI as a planning partner and coding guide, not as an autopilot. The design decisions are mine; the AI helped me research options, pressure-test ideas, and write things down clearly.

### Planning and design (Claude)
- Drafted the project plan ([PLAN.md](PLAN.md)) collaboratively: architecture, data model, API rate-limit budget, and milestones.
- Used it to research API constraints before committing to a design. For example, it surfaced that Apple's directions API doesn't return transit routes to third-party apps, which is why routing uses Google and Apple Maps is only used for the phone hand-off link.
- Redirected the design when the AI's first version didn't fit how I actually live. The original plan had the board *generate* a calendar; I flipped it so the board *reads* my calendar, plans routes automatically, and supports tags and emoji for recurring trips.
- Made the product calls myself, like showing "-X" minutes late and capping it at 30 with no follow-up alert, to avoid notification spam on trips I skip.
- Questioned decisions I hadn't explicitly made (like how the Pi authenticates to iCloud) and chose between the tradeoffs.

### Writing code
- I use claude to explain concepts and planning, then I write the code out myself

### Documentation
- Wrote this README section by section with Claude, editing for accuracy against the plan.

## Setup

🚧 Setup instructions will be added as the project is built. You'll need:
- A Raspberry Pi with a DSI touchscreen
- A [511.org API token](https://511.org/open-data/token) (free)
- A Google Cloud project with the Routes API enabled (requires billing; light personal use should stay within the free monthly cap)
- An iCloud account and an [app-specific password](https://support.apple.com/en-us/102654) (create a dedicated one for the board so you can revoke it on its own)
- The [ntfy](https://ntfy.sh) app on your phone

## Data and license

Transit data provided by [511.org](https://511.org). Routing by the Google Routes API.

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
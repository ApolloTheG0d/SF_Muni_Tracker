# SF_Muni_Tracker: Design Plan
 
A wall-mounted transit board that reads my calendar, plans the fastest transit route from home to each event, tracks live Muni arrivals at the first stop, and tells me exactly when to leave.
 
This document covers the design decisions and tradeoffs behind the project. Setup instructions will live in the README as the project is built.
 
---
 
## Goals
 
**v1**
- Show live arrivals for 3 pinned stops at a glance.
- Turn upcoming calendar events into trips automatically, with no manual trip entry.
- Find the fastest transit route that gets me there on time, and keep the "leave in X" countdown accurate as conditions change.
- Hand off to my phone at "leave now" with a map link for the rest of the trip.
- Run unattended on a wall, with no keyboard.
- Be easy for someone else to point at their own home and calendars.
**Not in v1**
- Writing to calendars. The board only reads.
- Routing from anywhere other than home. The board lives at home, so trips start there.
- Driving, biking, or rideshare.
- User accounts.
- Access from the public internet.
---
 
## Hardware
 
- **Raspberry Pi 5** with the official 27W power supply
- **Hosyond 7" DSI touchscreen** (800x480, capacitive touch)
- **64GB microSD**
- Wall-mounted in landscape by the front door; case or mount still to be decided
The touchscreen is for viewing and quick taps (skip a trip, dismiss an alert). Anything that needs typing, like editing settings, happens from a phone browser.
 
---
 
## Architecture
 
```
┌──────────────────── Raspberry Pi ─────────────────────┐
│                                                        │
│   Touchscreen UI  ◄──── live updates ────  Backend     │
│   (kiosk browser)                            │         │
│                                    local database      │
│                                              │         │
│          Calendar sync → Planner → Poller → Alerts     │
└───────────────┬───────────────┬──────────────┬─────────┘
                ▼               ▼              ▼
          iCloud Calendar   Google Routes    511.org         Push notifications
          (read-only)       (transit route)  (live arrivals) (with map link)
```
 
Each stage hands off to the next:
 
1. **Calendar sync** reads upcoming events from the calendars I choose.
2. **Planner** decides which events need a trip and finds the best route for each one.
3. **Poller** fetches live arrivals for the pinned stops plus the first stop of the next trip.
4. **Alerts** work out when I need to leave and notify the screen and both of our phones.
Everything runs on the Pi. There's no cloud server, which keeps the project free to run and keeps calendar data at home.
 
---
 
## Key design decisions
 
### Trips come from the calendar
The first version of this plan had trips entered on the touchscreen and pushed out to a phone calendar. I flipped it: I already plan my day in my calendar, so the board should read from it. Typing trips on a 7" screen with no keyboard would have been the least-used part of the project.
 
### Which events become trips
An event becomes a trip if it has an **address**, or if its title contains a **tag**: a hashtag like `#sfsu` or an emoji like 🎓.
 
Tags link to **trip templates**: saved destinations with personal preferences, like how early I want to arrive. Recurring events, like class, don't need an address typed into every occurrence.
 
Events are skipped if they're all-day, within walking distance of home, or tagged `#notransit`. If address-based detection gets noisy (for example, work events with client addresses), a tag-only mode turns it off.
 
### Reading Apple Calendar
I use Apple Calendar, and I wanted the board to read several private calendars. I considered three approaches:
 
| Option | Tradeoff |
|---|---|
| **Direct calendar access with an app-specific password** (chosen) | Reads any private calendar. The password has broader iCloud access than the board needs, so it gets a dedicated password that can be revoked on its own, and the Pi is never exposed to the internet |
| Public calendar link | No credentials, but anyone with the link can read the calendar, and it works one calendar at a time |
| Phone automation pushes events to the board | Narrowest access, but adds a dependency on the phone and more moving parts |
 
### Routing: Google, with an Apple Maps hand-off
Apple Maps would have been the natural fit, but Apple's directions API doesn't return transit routes to third-party apps. Routing uses the Google Routes API instead. Apple Maps still handles the last step: the "leave now" notification opens the full route in Apple Maps on my phone.
 
### Live arrivals and the rate limit
511.org provides live Muni predictions, but allows only **60 requests per hour**. That limit shapes the whole polling design:
 
| Situation | Polling | Requests/hour |
|---|---|---|
| No trip coming up | 3 pinned stops, every 4 min each | 45 |
| Trip soon, first stop is pinned | Trip stop every 2 min, others every 6 min | 50 |
| Trip soon, first stop isn't pinned | Trip stop every 2 min, pinned stops every 8 min | ~53 |
| Overnight | Off | 0 |
 
The stop I'm about to use gets checked most often, the others slow down to make room, and the total stays under 55 to leave headroom for restarts. If usage gets close to the limit anyway, all intervals stretch out automatically.
 
One wrinkle: Google identifies stops by name and location, while 511 uses its own stop codes. The board matches them using 511's published stop list, picking the nearest stop that serves the same line.
 
### Re-planning as departure approaches
A route planned the night before is only a guess. The board re-plans an hour before departure, then more often in the last 30 minutes, and right away if live data shows my bus running late. If the leave time shifts by a few minutes after I've been warned, I get a "plan changed" alert.
 
### Running late
If no route can get me there on time, the countdown switches to **"-X"**, showing how many minutes late I'd arrive. Past 30 minutes late, the trip quietly drops off and the board moves to the next one. **No notification is sent for being late.** A "you'll miss this" alert would fire every time I skip a trip or get there another way, and it would quickly become noise.
 
### Notifications
Alerts go to the screen and to both household phones through a shared push channel: a heads-up before it's time to leave, a "plan changed" alert if things shift, and "leave now" with the Apple Maps link.
 
### Remote access
The board is reachable only over a private network (Tailscale), from our own devices. Nothing is exposed to the public internet. In v1, being on that private network is the login, with no separate accounts.
 
### Configurable for anyone
Home address, calendars, API keys, and preferences all live in config or the Settings screen. Nothing personal is built into the code, so anyone can run their own board.
 
---
 
## Screen layout (800x480)
 
```
┌──────────────────────────────────────────────────────────────┐
│ 6:42 PM  Fri Nov 27                    ● live   updated 0:38 │
├────────────────────┬────────────────────┬────────────────────┤
│ HOME → DOWNTOWN    │ HOME → SFSU        │ BALBOA PARK BART   │
│  K  Embarcadero    │  M  SF State       │  29 Baker Beach    │
│     3  11  19 min  │     6  14  27 min  │     2   9  21 min  │
│  J  Embarcadero    │                    │  43 Masonic        │
│     8  22     min  │                    │     5  18     min  │
├────────────────────┴────────────────────┴────────────────────┤
│ NEXT  Class (SFSU) 7:30 · M from Balboa Park 7:05  LEAVE IN 9│
│ walk 5 min · arrive 7:24 · live              [ Skip today ]  │
├──────────────────────────────────────────────────────────────┤
│   Board   │   Upcoming   │   Templates   │   Settings        │
└──────────────────────────────────────────────────────────────┘
```
 
- Three stop cards, plus a next-trip panel that turns amber at the heads-up and red at "leave now."
- Large type, readable from across the room.
- The board shows the trip's first stop even when it isn't one of the pinned stops.
- **Upcoming** lists the next day's trips, including why any event was skipped.
---
 
## Reliability
 
The board has to keep working without anyone touching it:
- If live data goes stale, the board shows the last known arrivals, grayed out and labeled.
- If the calendar or routing service is unreachable, it keeps the last good plan and falls back to scheduled times.
- It restarts itself after a crash or power loss and boots straight into the board.
---
 
## Milestones
 
1. Hardware bring-up
2. API experiments: live arrivals, calendar events, transit routing
3. Backend core and polling budget
4. Board UI
5. Calendar sync and event filtering
6. Route planning and re-planning
7. Alerts and phone hand-off
8. Trip templates and settings
9. Deploy to the wall
10. Polish: night dimming, service alerts, stale-data states
---
 
## Open questions
 
- Which 3 stops to pin, and which lines to show at each
- Case and wall mount
- How close to home an event can be before it counts as walking distance
- Whether to start with address detection or tag-only mode
- Active hours for polling
 

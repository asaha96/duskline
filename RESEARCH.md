# Duskline · Upgrade design notes

**Give the player a new trick early. Let later picks change where, when and how often it works.** A player who learns to swing through a group should get a spectacular payoff. A player who lands steady shots should still be able to beat the final boss.

These are design recommendations and proposed tests. The examples below illustrate the math and do not specify the live item pool.

## What to borrow

| Developer finding | Application to Duskline |
| --- | --- |
| [Hopoo Games on Risk of Rain 2](https://steamcommunity.com/games/632360/announcements/detail/1720845946887212685) assigned its rapid attack a 0.4 trigger coefficient compared with the usual 1.0 to narrow the gap in on-hit effects. | Base bonus damage on a share of the original hit. For fixed effects such as healing, limit the rate per player so fast attacks cannot collect the full reward for every hit. |
| The [Risk of Rain 2 team](https://store.steampowered.com/oldnews/?appgroupname=Risk+of+Rain+2&appids=632360&enddate=1793516400&feed=steam_community_announcements) fixed a potential infinite loop between two items in the Hallowed Concepts update. | Let one shot arc through a crowd. Give the arc a finite target count and prevent it from spawning another copy of itself. Apply the same rule to explosions caused by kills. |
| [Overwatch Stadium](https://overwatch.blizzard.com/en-us/news/24188046/) granted transformative hero powers on designated rounds alongside purchasable stat items. [Hades](https://www.supergiantgames.com/blog/brace-for-the-big-bad-update/) paired powers from different gods through Duo Boons. | Offer a guaranteed change to how an ability works. Make combinations legible in the choice text. For example, a dash could charge the next hit, and a lightning upgrade could spread that charge to nearby enemies. |
| [Dead Cells update 30](https://deadcells.com/patchnotes/30) replaced double-stat scaling on legendary weapons with single-stat scaling and special effects such as a second explosion. | Let duplicates expand coverage, add a repeat, or improve reliability. Preview the next stack and remove maxed options from the draft. |
| [Valve’s Deadlock patch](https://forums.playdeadlock.com/threads/09-29-2026.166726/) reduced additional forward momentum from successive airborne melee attacks. | Preserve the speed a player earned. Taper extra acceleration on repeated hops and give damage from speed its own limit so traversal can stay fast. |

## Worked example

Two heroes each deal 100 direct damage per second. One hits twice for 50 and the other hits ten times for 10. A flat 10 damage per hit gives them 20 and 100 extra damage per second respectively. An arc worth 30% of each hit gives both 30 per second per additional target. At three targets the arc adds up to 90 damage per second across the crowd. If there is only one boss, a smaller single echo can keep the pick useful without letting all three arcs hit the boss.

## Endgame checks

Blizzard [compared three builds of the same hero](https://overwatch.blizzard.com/en-us/news/24197406/%E3%83%87%E3%82%A3%E3%83%AC%E3%82%AF%E3%82%BF%E3%83%BC%E3%81%AE%E8%A6%96%E7%82%B9%EF%BC%9A%E3%82%B9%E3%82%BF%E3%82%B8%E3%82%A2%E3%83%A0%E3%81%AE%E7%B5%B1%E8%A8%88%E3%81%BE%E3%81%A8%E3%82%81/) and found win rates from 48% to 55%. They tuned a cooldown interaction. Use that approach when diagnosing outliers here.

1. Give all six heroes the same number of picks. Compare a basic damage build, a movement build and a build centered on triggered effects against both a crowd and an isolated boss.
2. Record clear time, damage taken, healing, and the number of boss attacks players must dodge. Flag any build that skips every major attack or wins both encounters by a wide margin.
3. Repeat with four players, including four copies of the same hero. Check whether overlapping stuns deny every boss action and whether attack warnings remain visible through friendly effects.
4. Tune the specific interaction first. Retest with players of different skill levels before drawing conclusions about difficulty from a simulation.

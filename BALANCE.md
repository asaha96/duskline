# Duskline v5 · Endgame tuning

## The 25-level campaign

Solo guardians start at 2,550 HP and reach 15,900 HP. Each additional player adds 95% of the solo health. Base imp, eye and brute health increased from 56, 78 and 160 to 63, 87 and 179. The five districts have different layouts and increasingly dense attack patterns. The first two guardians have one 1.55-second shield break. The final three encounters have two breaks.

Powers appear every five levels starting after level two. Stack limits, phase breaks and limits on chained hits let the squad build for large bursts while preserving opportunities to dodge and reposition.

## Reproducing the comparison

Run `npm run balance`. Each preset takes 19 regular relics and five powers. Marksman emphasizes primary damage and echoes, Acrobat uses movement and landing effects, and Circuit invests in chains and skill damage. Four-player tests use four copies of the same hero and build.

Scripted players aim for center mass, chain jumps and cast often. The benchmark keeps each hero at or above 1 HP to measure sustained damage and suppresses summons. The brutes start in a tight cluster. The time column rounds to tenths. A value of 0.0 means a clear in the opening ticks. Damage and healing refer to the solo guardian test.

```text
Hero / loadout    | Boss sec | Damage in | Healing | Salvos | 12 brutes sec | 4P boss sec
Rook marksman            8.0       64.0       64.0        3.0        0.5        7.5
Rook acrobat             9.0       36.7       25.5        5.0        0.4        8.8
Rook circuit             8.4       45.9       45.9        4.0        0.2        8.4
Vale marksman            8.9       83.6       55.2        5.0        1.7        7.9
Vale acrobat            10.9       93.2       45.1        6.0        1.7       10.9
Vale circuit             9.4      116.4      116.4        4.0        0.6        9.4
Brick marksman           8.3        0.0        0.0        3.0        2.0        7.7
Brick acrobat           11.4        0.0        0.0        7.0        1.3       11.3
Brick circuit            8.2        0.0        0.0        5.0        0.7        8.4
Vex marksman             9.2       31.2       31.2        4.0        0.6        9.1
Vex acrobat             10.4       18.4       18.4        6.0        0.4        9.6
Vex circuit              9.7       45.9       45.9        5.0        0.0        9.5
Kite marksman            7.5       23.0        5.4        3.0        1.3        7.3
Kite acrobat            15.5       18.4       18.4       10.0        1.7       14.4
Kite circuit             9.6        0.0        0.0        5.0        0.4        9.6
Ash marksman             7.7       64.0       64.0        4.0        1.4        7.5
Ash acrobat              9.1       24.9       24.9        4.0        0.6        9.0
Ash circuit              8.4        0.0        0.0        4.0        0.0        8.4
```

Solo times ranged from 7.5 to 15.5 seconds. Kite had the largest spread. A human playtest should focus on how reliably Kite can convert movement to damage, how clearly the area warnings read in co-op and how often players can hit weak points.

## Full campaign check

A separate test used four WebSocket clients controlling Rook, Vale, Kite and Ash. The team cleared 25 levels in 281 simulation seconds with normal damage, randomized drafts and enemy spawns. Each client picked 24 rewards. A fifth client was refused. All four ran on one computer. Human win rates and performance across different home networks remain unmeasured.

See [the research notes](RESEARCH.md) for the design sources.

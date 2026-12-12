# Duskline v6 · Endgame tuning

## The 25-level campaign

Solo guardians start at 2,080 HP and reach 9,050 HP. Each additional player adds 95% of the solo health. Base imp, eye and brute health increased from 56, 78 and 160 to 63, 87 and 179. The five districts have different layouts and increasingly dense attack patterns. Each guardian has three phases and two shield breaks. Breaks last until the squad touches the gold seals.

The train stops for a draft eight times. Powers appear after 4, 13 and 22. Stack limits, phase breaks and limits on chained hits let the squad build for large bursts while preserving opportunities to dodge and reposition.

## Reproducing the comparison

Run `npm run balance`. Each preset takes five regular relics and three powers. Marksman emphasizes primary damage and echoes, Acrobat uses movement and landing effects, and Circuit invests in chains and skill damage. Four-player tests use four copies of the same hero and build.

Scripted players aim for center mass, chain jumps and cast often. The benchmark keeps each hero at or above 1 HP to measure sustained damage and suppresses summons. The brutes start in a tight cluster. The time column rounds to tenths. A value of 0.0 means a clear in the opening ticks. Damage and healing refer to the solo guardian test.

```text
Hero / loadout    | Boss sec | Damage in | Healing | Salvos | 12 brutes sec | 4P boss sec
Rook marksman           15.1        0.0        0.0        5.0        2.6       11.7
Rook acrobat            14.0      103.3        5.9        5.0        1.7       12.5
Rook circuit            18.0      149.2       11.1        5.0        0.9       15.1
Vale marksman           18.9      111.5       61.8        7.0        5.6       15.2
Vale acrobat            17.1      108.2       51.6        5.0        4.2       14.5
Vale circuit            19.8      146.0       52.5        7.0        4.2       16.6
Brick marksman          16.5       23.0        7.7        5.0        4.4       13.9
Brick acrobat           17.2       31.2        5.4        5.0        3.4       12.6
Brick circuit           18.4       59.0       10.6        5.0        3.2       18.4
Vex marksman            19.8      218.1       27.5        7.0        1.3       15.3
Vex acrobat             16.5       62.3       33.9        5.0        1.2       15.3
Vex circuit             19.5       31.2       31.2        7.0        0.5       16.5
Kite marksman           21.1       41.0        1.3        6.0        5.5       15.7
Kite acrobat            17.0       64.0        6.1        7.0        4.2       15.4
Kite circuit            18.3       23.0        7.9        7.0        3.6       18.2
Ash marksman            16.2       54.1        7.1        5.0        3.3       12.5
Ash acrobat             15.1       34.4        6.1        5.0        2.5       13.0
Ash circuit             16.9       90.2       10.1        5.0        2.3       13.9
```

Solo times ranged from 14.0 to 21.1 seconds across 18 builds. A human playtest should focus on how reliably Kite can convert movement to damage, how clearly the area warnings read in co-op and how often players can hit weak points.

## Full campaign check

A separate test used four WebSocket clients controlling Rook, Vale, Kite and Ash. The team cleared 25 levels in 228.8 simulation seconds with normal damage, randomized drafts and enemy spawns. Each client picked eight rewards. A fifth client was refused. All four ran on one computer. Human win rates and performance across different home networks remain unmeasured.

See [the research notes](RESEARCH.md) for the design sources.

# Duskline · Endgame tuning

## What changed

In the first isolated boss test, the six heroes across three builds took **4.3 to 12.0 seconds**. Brick could skip most of the fight while Vale had trouble keeping up. The current test takes **12.1 to 17.1 seconds**. Each build faces at least six attack volleys. That narrows the fastest-to-slowest ratio from roughly 2.8 to 1.4. The encounter is longer overall because the boss also gained health and two phase breaks.

- Brick lost a little close-range burst and Vale gained primary and lightning damage. Ash's repeated hits and secondary echoes were trimmed.
- Bosses relocate and signal a short area attack at health thresholds. Overflow damage stops at the threshold. A cyan ring signals a 1.55-second shield. The last boss breaks at two-thirds and one-third health.
- After waves 2, 5 and 8 the draft offers powers. Each hero has an exclusive power, offered until taken. The other five drafts offer stackable items. Completed pairs grant one new effect regardless of duplicate count.
- Chain effects use the original hit as their damage basis. Extra hits cannot create more copies. Copper Coil echoes against an isolated enemy. The speed bonus has a ceiling, and Fang uses an 18 HP replenishing healing budget.
- The first boss has 2,150 health and the last has 8,500 in solo play. Each additional player adds 95% of the solo boss health. Extra enemies and their durability scale separately.

## Reading the comparison

Run `npm run balance` to reproduce the following table. Every row uses five regular picks and three powers. Marksman stacks primary damage, fire rate and echoes. Acrobat stacks landing bursts and movement bonuses. Circuit invests in chain hits and skill damage. Each four-player run uses four copies of the same hero and build.

The script uses precise aim, constant hopping and frequent skill inputs. It stops health at 1 HP to measure damage output even when a player would have fallen. The boss is isolated and cannot summon adds. Damage and healing columns show solo totals, with damage capped by available health on each hit. These are controlled timing comparisons, not survival rates or predictions of how quickly people will win.

```text
Hero / loadout    | Boss sec | Damage in | Healing | Salvos | 12 brutes sec | 4P boss sec
Rook marksman           12.8      129.2        8.4        6.0        0.5       12.5
Rook acrobat            12.9      177.8        5.6        6.0        0.4       11.2
Rook circuit            14.9      103.4       10.1        7.0        0.2       14.9
Vale marksman           14.5       60.8       17.6        8.0        3.5       13.9
Vale acrobat            14.1      145.9       79.3        7.0        3.0       14.0
Vale circuit            17.1       38.0       38.0        9.0        0.9       16.9
Brick marksman          12.9       60.8        4.3        7.0        3.1       12.8
Brick acrobat           14.1        0.0        0.0        8.0        3.2       14.9
Brick circuit           15.1       38.0        3.9        7.0        0.8       15.7
Vex marksman            15.9       80.6        8.2        9.0        0.6       15.0
Vex acrobat             14.0       42.6       12.1        7.0        0.6       14.0
Vex circuit             15.6      202.2       26.0        8.0        0.0       15.5
Kite marksman           13.3       21.3        2.0        6.0        2.3       13.0
Kite acrobat            15.4       21.3        2.8        7.0        3.6       15.0
Kite circuit            16.2       42.6        8.5        8.0        0.4       16.2
Ash marksman            14.5       63.8        7.8        8.0        2.5       12.2
Ash acrobat             12.1       21.3        5.0        6.0        1.4       11.5
Ash circuit             13.5       38.0        6.2        7.0        0.4       13.2
```

## Remaining differences

Vex and Rook can delete a tightly packed crowd almost instantly. Vale and Kite take longer against that pack and have more aerial mobility. The crowd benchmark deliberately places twelve brutes inside a small radius. A displayed 0.0 means the pack died in the first few simulation ticks. Live waves include staggered spawns from different directions.

Next playtesting priority is the solo boss fight with imperfect aim, especially for Kite and Vex. Test how easily a new player can spot danger rings during four simultaneous ultimates. No human win-rate data has been collected.

See [the research notes](RESEARCH.md) for the developer sources behind the design.

## Live network check

A separate four-client test used Rook, Vale, Kite and Ash with normal damage, revives, randomized drafts and full enemy spawns. The team finished wave nine in 122.2 simulation seconds. Each client took eight rewards. A fifth client was refused before the run started. All clients ran on one computer, so this check did not measure Wi-Fi latency.

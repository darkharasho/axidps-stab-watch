# Stab Watch

An [axidps](https://github.com/darkharasho/axidps) plugin that shows who in your own subgroup
has stability and aegis right now.

## What it does

- **Stab Watch** lists your subgroup. Each member gets a mark for stability and a dot for aegis,
  lit while they have it. The group's header counts how many are covered ("3/5 stab · 1/5 aegis").
  Members who aren't near you are dimmed and not counted.

It shows what the game's party view shows, in one place: whether a boon is on, not how long it
has left. It never shows other subgroups and never warns or alerts you.

### Settings

The window starts set to **Only in WvW** (its page in the hub, axidps 1.2.4 or later); switch
that off to see it everywhere.

## Why it needs `combat`

The plugin reads when stability and aegis are applied to, stripped from or run out on your
subgroup. axidps only sends those to plugins that ask for `combat`, shown to you as "Reads combat
events involving your squad (hits, heals, boons, casts)". It never includes positions.

`squad` (basic) tells the plugin which subgroup you and your squad mates are in. The plugin has
no network access and stores nothing.

## License

MIT

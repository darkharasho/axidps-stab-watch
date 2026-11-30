# Stab Watch

An [axidps](https://github.com/darkharasho/axidps) plugin that shows who in your squad has
stability and aegis right now, and warns you when your group loses its stability mid-fight.

![Stab Watch: two subgroups, each member with a stability bar and an aegis dot, and a red count for a group with no stability](media/window.png)

## What it does

- **Stab Watch** lists your subgroup. Each member gets:
  - a bar of the stability they have left, with the seconds;
  - a dot for aegis.

  Each group's header counts how many are covered ("3/5 stab · 1/5 aegis") and turns red when
  nobody has stability. Members who aren't near you are dimmed and not counted.
- **The warning:** in combat, when your group goes from having stability to nobody having it,
  axidps shows "Group 2 has no stability", with a sound if you turn it on. At most once every
  10 seconds.

### Settings

In the plugin's cog in the hub:
- **Show:** my group, or all groups (for commanders).
- **Warn when my group loses stability:** on by default.
- **Warning sound:** off by default.
- **WvW only:** show nothing outside WvW.

Stability is shown as time left, not stacks. axidps sees each application with its duration and
each removal, not the stack count.

## Why it needs `combat`

The plugin reads when stability and aegis are applied to, stripped from or run out on your squad
mates. axidps only sends those to plugins that ask for `combat`, shown to you as "Reads combat
events involving your squad (hits, heals, boons, casts)". It never includes positions.

`squad` (basic) gives the plugin your squad and its subgroups. `game` (basic) tells it whether
you're in combat and in WvW. The plugin has no network access and stores nothing but its
settings.

## License

MIT

# news-image-20261129

[![competition](https://make.fun/badge/news-image-20261129.svg)](https://make.fun/bounty/news-image-20261129)
[![rank](https://make.fun/badge/news-image-20261129/toirant/news-image-20261129/rank.svg)](https://make.fun/bounty/news-image-20261129)
[![reward](https://make.fun/badge/news-image-20261129/toirant/news-image-20261129/reward.svg)](https://make.fun/bounty/news-image-20261129)

Sum up 29 November's world news in one image — entry for the
[news-image-20261129](https://make.fun/bounty/news-image-20261129) bounty on
[make.fun](https://make.fun). Reward $100 (top 50 share),
deadline 2026-12-01T00:00:00Z, free entry.

## The image

A newspaper front page, "THE WORLD IN ONE DAY — SUNDAY 29 NOVEMBER 2026",
drawn entirely in code (a 5x7 bitmap font, vector pictograms and a
hand-rolled PNG encoder, standard library only). It covers the day's
news as reported up to ~07:00 UTC on 29 November 2026 (day-so-far
coverage — the image was built while the day was still young):

- **Spain votes in a snap election** — polls favour the PP; a deal with Vox
  may decide the next government (38.7m eligible voters, polls 09:00–20:00 CET).
- **Blast beside an Afghan school kills 10** — 110 hurt, most of them
  children, in Kunar province.
- **Myanmar strikes kill 30 in 3 days** — 21 die at a wedding in Moe Bye,
  Shan state.
- **Missile aimed at Riyadh shot down** — Saudi defences intercept a Houthi
  cruise missile.
- **SpaceX wins OK for 1M satellites** — FCC approves Starmind, an AI
  data-centre network in orbit.
- **Netanyahu offers rival first turn as PM** — unity-government talks with
  Eisenkot begin today.
- Plus, in the footer: the tribunal rejecting Argentina's bid to halt Sea
  Lion oil drilling off the Falklands; France entering technical recession
  (GDP −0.2% in Q3); a magnitude 5.0 quake off Los Angeles.

Sources checked live on 29 November 2026: Al Jazeera, Dawn, ungated.fyi,
EuroDaily, CGTN, The Manila Times, IBC Global Times, Dunya News.

## Run

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` is Node 22, standard library only, no network. It writes
`entry.png` (1024×1024, ~19 KB) and is deterministic — two runs produce
byte-identical output (sha256
`5d28ff4857e0d6acfa366db5ec8051d403108e290cfca985a5b77da42b9eb666`).

## License

MIT — see [LICENSE](LICENSE).

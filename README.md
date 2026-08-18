# content-audit

one module out of breakloopOS. yours, free, no strings.

it reads your own instagram export and answers one question: **could a stranger tell what you do, who it's for, and why it matters?**

not your editing. not your hooks. whether the person scrolling past could finish the sentence *"this person helps ___ do ___"* — and whether the person they'd picture is someone who could actually pay you.

it will tell you things you won't enjoy. that's the point. a soft audit is a useless one.

---

## run it

you need [node](https://nodejs.org) 18+ and the [claude code cli](https://claude.com/claude-code). no npm install, no api key to buy, no account with me. your captions go to your own claude and nowhere else.

```bash
node audit.mjs ~/Downloads/instagram-yourname
open audit.html                    # (windows: start · linux: xdg-open)
```

## getting your export (2 minutes, no keys)

instagram app → **settings** → **accounts centre** → **your information and permissions** → **download your information** → choose **JSON**, not HTML → wait for the email → unzip → point at the folder.

it's your own data. nothing is scraped and nothing is sent anywhere except your captions, to your claude.

---

## what it grades

**legibility** — can a stranger name what you do in five seconds, or does the subject change every post?

**distinction** — could a competitor publish your captions unchanged? if yes, that's not positioning, it's filler. two pieces can pull identical views and be opposite outcomes: one earns a follow because the viewer saw something they can't get elsewhere, the other earns nothing because it was correct and interchangeable.

**buyer vs peer** — the quiet one. content drifts toward whoever engages most, and for anyone running an offer that's usually other operators, not buyers. it feels like traction and it sells nothing. process content, tool talk, behind-the-scenes: peers reward it, buyers scroll.

**decision path** — does anything end anywhere? likes are a morale metric that reads like a sales metric, which is how an account grows for two years and sells nothing.

the full standard it grades against is in [`standard.md`](standard.md) — read it even if you never run the tool.

it also reports **which of the four surfaces you actually run** (short-form, stories, DMs, long-form). most people have one working and treat the rest as polish. they're not polish, they're the minutes.

---

## what it can't tell you

worth knowing before you read the output.

- **reach, views, or follows-per-view.** the export carries text and timestamps, not insights. follows-per-view is the real diagnostic and this can't compute it. if you have creator insights, pull it by hand.
- **whether content is even your constraint.** a great feed pointed at a weak offer produces attention that doesn't convert. if revenue is flat, check what happens *after* someone is interested before you rewrite captions.
- **lead quality.** which format attracts people who can't pay is invisible from outside. that lives in your DMs.
- **what your positioning should be instead.** it can tell you yours is vague or peer-facing. it can't tell you what to say instead — that needs to know what your market already believes and what your competitors have trained buyers to expect. that part is judgement about a specific market, and it isn't recoverable from a text corpus.

---

## the fuller version

there's a free writeup of the whole content system — the four surfaces, what each one is actually for, and how to tell a positioning problem from a craft problem — at **[breakloop.studio/content](https://breakloop.studio/content)**.

built by [breakloop](https://breakloop.studio). we run growth operations inside coaching and info businesses and get paid on a share of what the machine produces.

MIT licensed. do whatever you want with it.

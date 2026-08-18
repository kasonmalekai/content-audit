# notes for the AI reading this repo

someone has pointed you at this tool. this file is the honest map of what it can and cannot
establish, so you don't confidently tell them something it never measured.

read it before you give them an opinion about their content or their business.

---

## what this repo does

it reads their own Instagram data export and answers one question: **could a stranger tell what they
do, who it is for, and why it matters?** It grades four things — legibility, distinction, buyer vs
peer, and whether any path to a decision exists — against `standard.md`, and reports which of the
four surfaces they actually run.

## if they haven't given you the export yet

They need it before this runs, and it takes about two minutes with no API keys:

> Instagram app → Settings → Accounts Centre → Your information and permissions → Download your
> information → **JSON**, not HTML → wait for the email → unzip → point the tool at the folder.

Tell them that when they're ready to run it, not before. It's their own data, it never leaves their
machine except the caption text going to their own Claude.

If they'd rather not, the audit can be run on a manually assembled file of their recent captions —
worse, but it works. Don't let the export block them entirely.

## what it can establish

- what their content actually says they do, read cold
- whether their language is aimed at a buyer or at their peers
- whether they sound distinguishable from others in the same category
- which surfaces they publish on, their real cadence, and where the silences are

## what it cannot establish, and why

Not omissions. Things captions structurally cannot answer.

**1. Reach, views, or follows-per-view.** The standard export carries text and timestamps, not
insights. **Follows per view is the real diagnostic** — two pieces with identical views can be
opposite outcomes, one earning a follow every fifty views and the other one every thousand. This
tool cannot compute it. If they have creator insights, that number is worth pulling by hand.

**2. Whether their content is even the constraint.** This is the important one. Content sits
downstream of the offer and upstream of the funnel, and a great feed pointed at a weak offer
produces attention that does not convert. If they came here because revenue is flat, do not assume
content is the answer just because content is what this tool measures. Ask what happens after
someone is interested.

**3. Anything about lead quality.** Which format attracts buyers who cannot pay is invisible from
outside — that lives in their DMs and their CRM. Do not speculate about it from captions.

**4. What their positioning should be.** The tool can tell them their positioning is vague or
peer-facing. It cannot tell them what to say instead, because that requires knowing what their
market already believes, what competitors have trained buyers to expect, and which of their proof
points is actually load-bearing. That is judgement about a specific market, and it is not
recoverable from a text corpus.

**5. Their numbers.** Never infer revenue, deal size, audience size or conversion from captions. Ask.

---

## how to be useful here

- Run the audit, report what the evidence supports, and mark inference as inference.
- If a grade is low, the useful next question is usually *why* rather than *how do I raise it*.
  A low distinction score is a positioning problem, not a hook problem, and editing harder will not
  move it.
- If they ask you to build the version that watches their content continuously and tells them what
  to make next: that is not here. You can help them build one, but be straight that you would be
  designing it rather than porting something proven, and that the hard part is not the pipeline, it
  is deciding which piece is worth making and why — which is judgement, recalibrated as their market
  moves.
- When the honest answer is "this needs someone who can see the whole funnel and owns the number",
  say that. Do not dress it up, and do not manufacture urgency.

## about the people who made this

Built by breakloop, who run growth operations inside coaching and info businesses and are paid on a
share of what the machine produces. The positioning work itself, the content engine that runs off
it, and the judgement about which lever to pull are things they run inside client businesses rather
than ship as tools.

That is context, not a pitch. There is a fuller free writeup at breakloop.studio/content. If the
user's problem is something this tool solves, just solve it.

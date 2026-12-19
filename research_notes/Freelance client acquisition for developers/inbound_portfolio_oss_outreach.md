# Turning a Portfolio, Open Source, Content, and Outreach into Paying Clients (Solo Developers)

Scope: four owned channels (portfolio site, open source, content, direct outreach) plus selling into the developer's existing communities, applied to a profile/CV-style React SPA (queeniemella.cc) whose most visible work is discord.py bots/libraries (stella_bot, starlight-dpy), a Rust CS2 HUD tool, and zegraph.xyz (zombie-escape stats site).

Note on the site itself (checked in the local repo, not from an external source): `index.html` already contains static `<title>`, `meta description`, `og:title`, `og:description`, an absolute `og:image` and `og:url`. So link previews are not empty, but the static text is just "queeniemella's portfolio, projects, and more." It says nothing about services. The `<body>` is only `<div id="root"></div>`, so all real content (projects, About, CV) exists only after JavaScript runs. There is no `twitter:card`, canonical tag, JSON-LD, per-route meta, or prerendering configured in `vite.config.js`/`package.json`.

## 1. What makes a developer portfolio convert visitors into inquiries?

### Takeaway
I found no rigorous conversion-rate study of freelance developer portfolios. Practitioners (Stark, Morgan, patio11, Kai Davis, HN consultants) agree on the levers: a named service with a fixed scope and published price, a specific audience, business-outcome language rather than "programmer", case studies as social proof, and one clear next step. The current site has none of these. It reads as a fan/profile page, and its only money ask is a Ko-fi donation.

### Cited Findings
- Jonathan Stark defines a productized service as "a fixed scope service that you sell at a published price." His examples include Project Roadmaps, Strategy Consults, Advisory Retainers, Teardowns, Audits, and MVP Builds. — [Stark, "Pricing Your Services" deck (Feb 2025)](https://jonathanstark.s3.amazonaws.com/Pricing-Your-Services-How-to-Work-Less-and-Make-More-without-Hiring/Pricing-Your-Services-How-to-Work-Less-and-Make-More-without-Hiring.pdf)
- Stark's "Product Ladder" raises the price about 10x per rung: $10 ebook, $100 call, $1k roadmapping session, $10k two-day workshop, $100k annual retainer. He gives three ways off hourly billing: add a value-priced option to an hourly estimate, value-price a small preliminary chunk, or create a productized service. — [Stark, "The Five Ps"](https://jonathanstark.com/the-five-ps)
- Stark's recommended order is value first (including success criteria), then price, then scope. He uses paid roadmapping sessions as the entry point to an engagement. — [Sales for Nerds ep. 077](https://www.salesfornerds.io/077-jonathan-stark-on-ditching-hourly-billing/); [Agile Attorney ep. 59 transcript](https://www.agileattorney.com/wp-content/uploads/TAA-059-Transcript-Stop-Billing-and-Start-Pricing-with-Jonathan-Stark.pdf)
- patio11: calling yourself a "programmer" marks you as a commodity. Describe yourself by the business value you create (increase revenue, reduce costs). His most common engagement was a lifecycle email campaign that "routinely increased conversion by ~15%" for 1–2 weeks of work. That is an outcome-framed, repeatable offer. — [Kalzumeus Greatest Hits](https://www.kalzumeus.com/greatest-hits/); [HN discussion of the essay](https://news.ycombinator.com/item?id=21303181)
- Philip Morgan: when positioning works, "you spend literally nothing finding clients or advertising, and they just find you, either word-of-mouth referrals or inbound marketing starts to become super effective." He also argues that relying on agencies' referrals means getting "the crumbs of client work." — [Duct Tape Marketing transcript](https://ducttapemarketing.com/transcript-of-increase-profits-through-specialization/); [Agency Mavericks interview](https://www.agencymavericks.com/from-developer-to-consultant-with-philip-morgan/)
- Morgan notes that positioning matters less if you depend on referrals from your network, but specialists "get back into the growth of referrals" as they move up. — [The Recognized Authority podcast](https://therecognizedauthority.com/find-your-strategic-beachhead/)
- HN consultants: "Don't sell yourself as 'web developer', sell yourself as 'someone who can get you more customers/signups'". Talk about how you helped past clients, and say explicitly on LinkedIn that you are a consultant/freelancer plus your specialty. One commenter received "virtually all inbound contacts" through their LinkedIn profile. — [Ask HN: How do you find clients?](https://news.ycombinator.com/item?id=4471030); [Ask HN: Consultants, where do you find clients? (2022)](https://news.ycombinator.com/item?id=30198762)
- Kai Davis praises a real cold email partly because it "cites social proof, a case-study on the sender's website." The case study on the site is what makes the outreach believable. — [Kai Davis, "You-focused emails"](https://kaidavis.com/you/)
- Brennan Dunn: successful clients mean "more referrals, repeat work, and you'll be able to produce some incredible case studies." He recommends automated follow-up with past clients to collect testimonials and referrals. — [Double Your Freelancing, pre-roadmapping](https://doubleyourfreelancing.com/pre-roadmapping/); [DYF lead automation](https://doubleyourfreelancing.com/the-ultimate-system-for-automatically-qualifying-scheduling-and-preparing-new-project-leads/)
- B2B buyers trust substantive expert content over marketing copy. 73% of B2B decision-makers say thought-leadership content is a more trustworthy basis for judging capability than marketing materials (Edelman–LinkedIn 2024, n=3,484). — [Edelman insight](https://www.edelman.com/insights/thought-leadership-gets-b2b-buyers-back-into-game); [LBB Online](https://lbbonline.com/news/edelman-and-linkedin-launch-6th-annual-b2b-thought-leadership-impact-report)

### Inferences
- The site needs a "Work with me" / Services section above the fold or in the main nav, with 2–3 fixed-scope offers and published "from" prices. Possible offers drawn from the proven portfolio:
  - (a) Custom Discord bot build (discord.py), fixed scope, with source handed over
  - (b) Bot audit/rescue: fixing, upgrading, or migrating an existing bot, priced as a fixed-fee diagnostic (Stark's "small preliminary chunk")
  - (c) Community stats/dashboard sites, modelled on zegraph.xyz
  - (d) Monthly care/hosting retainer for bots
- Each project card should be reframed as a mini case study: problem → what was built → measurable outcome (servers/users, stars, "used as a reference by other bot developers," uptime, data volume). Use concrete numbers wherever the developer can verify them.
- The Ko-fi supporters wall signals "hobbyist accepting tips," not "vendor." It is still useful social proof (people pay for the work), but it should sit below a commercial CTA, not replace one. Caleb Porzio's sponsor data (Section 3) shows that company logo placements and premium content earned far more than tips.
- A single contact CTA ("Book a 20-min call" or "Describe your bot →" form) with qualifying fields (budget range, deadline, server size) follows Dunn's lead-qualification approach.
- Change the static meta description/OG text from "portfolio, projects, and more" to the offer (e.g., "Custom Discord bots & community tools in Python/Rust — from $X"). Then every shared link becomes a small ad.

### Gaps
- I found no published conversion-rate data (visitor → inquiry) for freelance developer portfolios from Stark, Dunn, Morgan, Davis, or CRO research. All advice in this section is practitioner opinion and case anecdote.
- I couldn't retrieve Brennan Dunn's specific A/B or personalization numbers on consultant websites. His public material found here is qualitative.

## 2. Technical discoverability: CSR SPA, SEO, link previews, fixes, and real search queries

### Takeaway
Google can render JavaScript but queues it. Google still "strongly recommends" SSR or pre-rendering and calls dynamic rendering only a workaround. Social link-preview bots (Facebook, LinkedIn, Discord-style unfurlers, Telegram, X) do not run JavaScript, so they only see the static head. This site's static OG tags work for the homepage but are generic. Any per-project or per-service page would preview identically, and non-Google crawlers see an empty body.

### Cited Findings
- Google processes JS apps in three phases: crawl, render, index. All 200-status pages are queued for rendering. Google renders in evergreen headless Chromium, does not interact with the page to trigger content, and follows links only as `<a href>` anchors. If a page has `noindex`, rendering may be skipped. — [Google Search Central: JavaScript SEO basics](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics)
- Google treats dynamic rendering (serving bots a different pre-rendered version) as a workaround. It recommends server-side rendering, static rendering, or hydration as the long-term solution. — [Google: Dynamic rendering as a workaround](https://developers.google.com/search/docs/crawling-indexing/javascript/dynamic-rendering)
- Social preview crawlers (facebookexternalhit, LinkedInBot, TelegramBot, etc.) read only the raw HTML and do not execute JavaScript. Tags injected by react-helmet or similar are invisible to them. Next.js documents facebookexternalhit as an "HTML-limited bot." — [LinkPeek: React app OG tags not working](https://www.getlinkpeek.com/blog/react-app-og-tags-not-working); [DEV: Debugging Open Graph tags](https://dev.to/eatyou_eatyou_d79d27e5622/debugging-open-graph-tags-why-your-link-previews-look-wrong-7jb) (vendor/blog sources that cite Next.js docs)
- Diagnosis: `curl -A "facebookexternalhit/1.1" -L <url> | grep -i "og:"`. Fixes: SSR/SSG frameworks (Next.js, Nuxt, Astro), pre-rendering snapshots, or edge/serverless injection of OG tags into the HTML shell. React 19's built-in meta support doesn't help if the app is still client-rendered. — [LinkPeek](https://www.getlinkpeek.com/blog/react-app-og-tags-not-working); [Tesark: Dynamic OG for a React SPA (Cloudflare Worker case)](https://tesark.com/blog/dynamic-opengraph-react-spa/)
- Other common preview failures: relative `og:image` URLs, stale scraper caches, and robots/CDN rules blocking scrapers. — [DEV: Debugging Open Graph tags](https://dev.to/eatyou_eatyou_d79d27e5622/debugging-open-graph-tags-why-your-link-previews-look-wrong-7jb)

### Inferences
- For this site, the cheapest effective fix is build-time pre-rendering or SSG of a few key routes: `/`, `/services` (or `/hire`), and one route per case study. Each gets its own static `<title>`, description, and OG/Twitter tags plus real HTML body text. Options include a Vite prerender plugin, a static-generation step, or moving marketing pages to Astro. The nginx container already serves static files, so pre-rendered HTML needs no runtime change. The specific tools are suggestions based on the Google guidance above, not tested here.
- Add `twitter:card=summary_large_image`, a canonical link, and a purpose-made 1200×630 OG image showing the offer. The current OG image is a selfie, which shows who you are but not what you sell.
- Realistic buyer searches: niche-plus-task phrases, not "developer portfolio." Examples: "hire discord.py developer", "custom discord bot developer", "discord bot for [game] server", "CS2 server stats website", "zombie escape server stats", "discord ticket bot custom", "fix my discord bot". Many buyers search inside marketplaces and communities (Fiverr, BuiltByBit, r/discordbots, GitHub; see Section 6) rather than Google. So SEO matters less than being linked from READMEs and community posts, and those links depend on good static previews.
- The zegraph.xyz and GitHub READMEs probably rank better than the portfolio for niche terms. A "Built by … — available for custom work" footer link on those properties is likely to bring more traffic than SEO on the portfolio itself.

### Gaps
- No source gives search-volume data for "hire discord bot developer" or similar terms. Volumes are unknown.
- I didn't verify Discord's own unfurler behaviour in official docs. The claim that it doesn't run JS rests on the blog sources above and on how other preview bots behave.

## 3. Open source to paid work: documented cases and what converts users into clients

### Takeaway
Open source pays mostly indirectly, through consulting, retainers, support contracts, and premium content. Direct donations stay tiny for almost everyone. The documented winners (Porzio, Valsorda, Evil Martians/AnyCable, curl/wolfSSL) all added an explicit commercial offer aimed at companies, on top of the free project. Popularity alone did not produce the income.

### Cited Findings
- **GitHub Sponsors distribution (peer-reviewed, ICSE 2022):** among sponsored developers, 80% had ≤8 sponsors, 36% had exactly one, and the median was 2. Two-thirds of sponsors were themselves developers. — [Shimada et al., arXiv 2202.05751](https://arxiv.org/html/2202.05751v1)
- An informal 2021 look at the top 1,000 GitHub maintainers found a median of zero sponsors (mean 2.8). The author concluded that median sponsor income is "basically zero." — [Matthias Endler, "So You Want to Earn Money with Open Source"](https://endler.dev/2021/oss-money/)
- **Caleb Porzio (Livewire/Alpine):** went from ~$90k salary (2018) to $112,680/yr on GitHub Sponsors by mid-2020. Few-tier donations "nowhere near enough"; the growth came from sponsor-only educational screencasts. His advice: "The biggest mistake people make with GitHub sponsors is offering too small of a first tier." — [Porzio, $100k/yr post](https://calebporzio.com/i-just-hit-dollar-100000yr-on-github-sponsors-heres-how-i-did-it)
- Porzio's later $1M+ breakdown: ~$725k from premium Livewire screencasts and ~$200k from companies paying for logo placement. The remainder came from hourly consulting, early access to a side project (Sushi), stickers, and donations. — [Porzio, $1M playbook](https://calebporzio.com/i-just-cracked-1-million-on-github-sponsors-heres-my-playbook)
- **Filippo Valsorda (Go crypto):** full-time independent maintainer with six clients on ongoing retainers only (no hourly billing, no feature deliverables), earning as much as his Google total compensation. Clients also get advice on cryptography, Go, and supply chain security. — [Valsorda, "I'm now a full-time professional open source maintainer"](https://words.filippo.io/full-time-maintainer/)
- **Evil Martians / AnyCable:** the OSS project brought leads worth almost $1M in consulting revenue. They note consulting margins are lower but it shows you users' pain points first-hand. (Agency, not solo.) — [Evil Martians](https://evilmartians.com/chronicles/how-to-turn-an-open-source-project-into-a-profitable-business)
- **curl / Daniel Stenberg:** commercial curl support (customization, ports, feature work, backports, training, CRA compliance) is sold through wolfSSL in four annual levels. Stenberg turned away a Fortune 500 company asking for free SBOM/security information and pointed them to a support contract: "I am not their vendor without having a more formal relationship established." — [everything.curl.dev: Commercial support](https://everything.curl.dev/project/support.html); [curl.se/support](https://curl.se/support.html)
- HN maintainers: consulting paid the bills, and contributing to Plone built the reputation that won contracts. Another built consulting/integration/support companies around open-source multimedia that now employ ~25 FTE. — [Ask HN: Dear open source devs, how do you sustain yourself](https://news.ycombinator.com/item?id=23218943)
- Nevo David (Novu, then Postiz): after the OSS project he sold open-source-growth consulting at ~$3–4k/month for two meetings a week. Self-reported, via a secondary newsletter. — [Beehiiv case study](https://aimillionares.beehiiv.com/p/case-study-research-nevo-david-postiz-1m-revenue-fully-open-source-code-1) (lower reliability)
- Buyers of Discord bots say they vet developers via GitHub: "search for active Discord bot repos and check their commit history". So public repos act as the portfolio for this niche. — [Latenode community thread](https://community.latenode.com/t/where-to-hire-reliable-discord-bot-developers/34768)

### Inferences
- For this developer, Sponsors/Ko-fi income will probably stay small (consistent with the median data). The bigger lever is to turn the stella_bot/starlight-dpy audience, who are mostly other bot developers and server owners, into custom-build and support clients. Steps:
  - Add a "Commercial help / Hire me" section to the README of each popular repo, linking to the services page.
  - Add a FUNDING.yml with a meaningful company tier, such as "logo in README + priority issue response" (Porzio's logo-placement revenue).
  - Offer paid "priority support / custom feature" tiers (curl's model, scaled down).
- Users who are bot developers (peers) are more likely to send referrals and overflow work than to hire directly. Server owners and gaming communities are the likely direct buyers. The README CTA should speak to both: "Need this customised for your server? / Want me to build your bot?"
- The Rust CS2 HUD tool is a credibility bridge to tournament organisers, streamers, and casters who need custom overlays. That is a different buyer than Discord server owners.

### Gaps
- I found no documented cases of discord.py-ecosystem maintainers publishing their consulting or custom-bot income, and none for Rust or QGIS plugin developers getting contracts through their plugins. These remain unverified.
- No official GitHub data on per-maintainer dollar earnings. The 2026 claim of "$100M+ total payouts" came from a low-quality blog and was not verified.
- I found no measured data on whether a "hire me" line in a README increases inquiries.

## 4. Content: blog posts, case studies, talks, LinkedIn — do they generate leads?

### Takeaway
Survey evidence from B2B buyers supports substantive expert content as a trust builder and a door-opener for outreach. Solo-dev evidence is anecdotal but consistent: teaching or sharing in the communities where buyers already are produces inbound work. Developer-facing content (tutorials, learn-in-public) mostly brings jobs, peers, and referrals. Buyer-facing content (case studies with outcomes) is what sells to non-technical clients.

### Cited Findings
- Edelman–LinkedIn 2024 (n=3,484 executives):
  - 90% of decision-makers are more receptive to outreach from a company that consistently produces high-quality thought leadership.
  - 86% would likely invite such a company to bid or join an RFP.
  - 75% say a piece of thought leadership led them to research a product or service they weren't considering.
  - 60% would pay a premium.
  - Only 30% of producers link leads back to specific pieces.
  - (Survey of large-company B2B executives, self-reported, and co-published by LinkedIn, which sells content distribution.) — [Edelman](https://www.edelman.com/insights/thought-leadership-gets-b2b-buyers-back-into-game); [LinkedIn Marketing blog](https://www.linkedin.com/business/marketing/blog/research-and-insights/b2b-thought-leadership-research-impact-linkedin-edelman)
- patio11's conversion/email writing directly drove his consulting practice and later productized offers ("Paint by Numbers: From Productized Consulting to SaaS"). — [Kalzumeus Greatest Hits](https://www.kalzumeus.com/greatest-hits/)
- Porzio's educational screencasts, not the code alone, turned sponsors into a six-figure income: "In a matter of months I went from $0/year to $100k/year." — [Porzio](https://calebporzio.com/i-just-hit-dollar-100000yr-on-github-sponsors-heres-how-i-did-it)
- swyx's "Learn in Public" (2018) asks developers to publish the notes, tutorials, and examples they wish they'd had. He calls it his most impactful essay, read by millions. The documented payoff is mainly job offers and career moves (DevRel at AWS, Netlify, Temporal, Airbyte), not consulting leads. — [swyx About](https://swyx.io/about); [Scrimba podcast summary](https://dev.to/scrimba-podcast/swyx-on-the-coding-career-handbook)
- swyx's "Specialize in the New": branding yourself as a consultant on a fast-moving platform means the vendor's improvements work in your favour. — [swyx, Specialize In The New](https://swyx.io/specialize-in-the-new)
- HN advice: identify your target clients' pain points and the online communities they use, then write advice for them and share it there. — [Ask HN: How do you find clients?](https://news.ycombinator.com/item?id=4471030)

### Inferences
- Best formats for this developer's buyers (server owners, community admins, gaming orgs), who are not CTOs reading LinkedIn:
  - Short case studies and before/after demos: GIFs or videos of the bot or dashboard in use.
  - "How we built zegraph" style write-ups posted in game and community spaces.
  - Useful guides aimed at server owners, e.g. "How to choose/scope a custom Discord bot," "What a ticket/economy bot should cost."
- Developer-facing posts (discord.py internals, Rust HUD architecture) earn peer credibility and referrals, and help with jobs, but rarely reach buyers directly.
- LinkedIn content suits warm reactivation of former colleagues and employers (Section 5) more than the gaming niche.
- Conference talks: none found for this niche. Community "talks" (Discord stage events, YouTube devlogs) are the equivalent, but there is no evidence on their conversion.

### Gaps
- No quantitative data on leads per blog post, talk, or LinkedIn post for solo developers. All solo evidence is anecdotal.
- I couldn't fetch the original "Learn in Public" essay or patio11's "Don't Call Yourself a Programmer" text directly. Claims rely on summaries from his own index page and HN.

## 5. Cold and warm outreach done ethically: response rates, formats, productized offers, reactivation

### Takeaway
Mass cold email averages roughly 0.5–4.5% replies depending on how it's measured, and it's falling. Small, researched, personalized campaigns do several times better. Warm channels (past clients, colleagues, network referrals) dominate where freelancers actually get work in every survey found. Lead with a specific observed problem and a small fixed-price first step.

### Cited Findings
- **Cold email reply rates (2025 data):**
  - Belkins: 0.45% across 7.5M emails, counting every follow-up in the denominator; it fell from 0.50% in H1 to 0.40% in H2.
  - Instantly: 3.43% average, top quartile ≥5.5%, top decile ≥10%.
  - Hunter: 4.5% overall, 3% for sales, 6.8% for three-email sequences.
  - Methods differ, so compare carefully. — [Belkins 2026 study](https://belkins.io/blog/cold-email-response-rates); [aggregated summary incl. Instantly/Hunter](https://bestcoldoutreachtools.com/statistics/cold-email-response-rate-benchmarks) (aggregator; some sources attribute the 3.43% to Woodpecker, so check the originals)
- Hunter: campaigns to ≤50 recipients averaged 5.8% replies vs 2.1% for ≥1,000 recipients. Smaller, targeted campaigns roughly tripled replies. Belkins reports 7%+ reply rates on LinkedIn in 2025. — [aggregator summary](https://bestcoldoutreachtools.com/statistics/cold-email-statistics); [Belkins](https://belkins.io/blog/cold-email-response-rates)
- Kai Davis:
  - "90% of every outreach campaign I work on is research that we do before we send an email."
  - The first email should have a clear, specific ask, invite a "no," and offer a secondary action.
  - Five elements: you-focused language, clear CTA, informative subject line, informal style, ≤300 words.
  - — [Davis, First cold outreach email](https://www.kaidavis.com/articles/first-cold-outreach-email/); [Davis, Write great emails](https://www.kaidavis.com/articles/write-great-emails/)
- Davis's praised example email was "personalized, specific, talking about an expensive problem… and cites social proof, a case-study on the sender's website." — [Davis, You-focused emails](https://kaidavis.com/you/)
- Stark's productized entry offers (roadmaps, audits, teardowns, strategy consults) at published prices give a low-risk first purchase. He suggests value-pricing "a small preliminary chunk" before a larger project. — [Stark, The Five Ps](https://jonathanstark.com/the-five-ps); [Stark deck](https://jonathanstark.s3.amazonaws.com/Pricing-Your-Services-How-to-Work-Less-and-Make-More-without-Hiring/Pricing-Your-Services-How-to-Work-Less-and-Make-More-without-Hiring.pdf)
- **Warm reactivation:** Brennan Dunn says to find an expensive, recurring problem, then "call up your past clients": "I've done this work for you… do you need help improving it on a regular basis?" "That's the first set of ongoing clients that you can get." — [Mixergy, Recurring Revenue for Freelancers](https://mixergy.com/course-cheat-sheet-recurring-revenue-for-freelancers/)
- **Where freelancers actually get work:**
  - 66% via client referrals, 57% via referrals from freelance colleagues (Cummings 2024, freelance writers, n=344).
  - 53.9% through existing/past clients and only 14.7% through platforms (Freelance Business Community, Europe 2023).
  - 94% via their own network vs 3% via platforms (Wecom, UK specialists 2026).
  - — [Cummings 2024](https://www.ashleyrcummings.com/news/how-much-should-freelance-writers-charge); [freelancebusiness.eu](https://www.freelancebusiness.eu/blog/where-do-freelancers-find-customers); [Wecom](https://wecom.co.uk/news/freelancer-survey-how-do-you-find-and-win-new-client-work/)
- HN consultants: "word of mouth is the absolute best way… That's how we get 90% of our work." Several found clients via HN's monthly "Seeking freelancer" thread. Agencies lacking technical staff are a source of subcontracted work. — [Ask HN 4471030](https://news.ycombinator.com/item?id=4471030); [Ask HN 30198762](https://news.ycombinator.com/item?id=30198762)
- Valsorda sells only ongoing retainers, with no hourly billing. This shows recurring maintenance and advisory work can be the primary product. — [Valsorda](https://words.filippo.io/full-time-maintainer/)

### Inferences
- Ethical cold outreach for this niche looks like this:
  - Find a server, community, or game-server network with a visible, specific problem (a broken or abandoned bot, manual stats tracking, no leaderboards).
  - Send a ≤150–300 word message naming that problem, linking a relevant case study (zegraph.xyz, stella_bot), and offering a small fixed-price diagnostic or prototype, with an easy "no."
  - Keep batches small (≤50) and hand-researched, in line with Hunter's small-campaign uplift and Davis's research-first approach.
  - Respect each community's rules on unsolicited DMs. Many Discord servers ban advertising, so posting in sanctioned "hiring/for-hire" channels is the ethical default.
- Warm first: message former employers, colleagues, and people who used or contributed to the repos. Say plainly that you are taking freelance bot/tooling/web work, and give one concrete offer. Survey data suggests this beats cold outreach by a wide margin.
- Productized ladder example (prices are illustrative, to be set by the developer):
  - Bot audit / fix-it diagnostic (small fixed fee)
  - Standard custom bot package (fixed price)
  - Community stats site package
  - Monthly hosting + maintenance retainer, which tackles the recurring-revenue problem Dunn describes

### Gaps
- No credible public benchmark for *positive* reply rates, or for cold outreach to Discord server owners or gaming communities specifically.
- Cold-email benchmark sources are mostly email-tool vendors and agencies with an interest in the topic. The figures are directional.

## 6. Selling into existing communities: Discord server owners, gaming, CS2/ZE — prices and where buyers are

### Takeaway
There is a real but price-compressed market for custom Discord bots. Marketplace prices run from about $10 to $2,000+, with most mid-complexity work at $100–$500. Buyers hang out in BuiltByBit's commission forum, r/discordbots and r/Discord_Bots, Fiverr/Upwork, and coding Discord servers, and they vet developers through GitHub. Because the floor is very low, a developer with a recognised library and live projects should differentiate on reliability, maintenance, source ownership, and complex integrations (dashboards, game-server data). Competing on simple bots means competing with $5–$15 Fiverr gigs.

### Cited Findings
- Fiverr Discord bot gigs start around $5–$15, many at about $30, and some at $100–$300. — [Fiverr Discord bot gigs](https://www.fiverr.com/gigs/discord-bot-dev)
- Guru hourly listings range from $5/hr (India, Malaysia) to $100/hr (US). — [Guru Discord bot freelancers](https://www.guru.com/d/freelancers/skill/discord-bot/)
- **Tiered price estimates** (marketing/affiliate sites, so rough):
  - Memvers: simple $20–$80; economy or ticket bots $80–$300; dashboard/API bots $300–$1,000+; with hosting and maintenance $700–$1,000+ over 2–4 weeks.
  - RetroBoostify: $50–100, $100–500, $500–2,000+.
  - TheDevs: simple $50–$500, mid $500–$2,000, enterprise $2,000–$10,000+. Freelancers typically charge $15–$50/hr.
  - — [Memvers](https://memvers.com/gaming/best-discord-bot-developers); [RetroBoostify](https://retroboostify.com/discord-bot-developer); [TheDevs 2025](https://thedevs.org/blog/build-discord-bot-cost-2025)
- Hosting is often overlooked by buyers, at about $5–$20/month. — [Memvers hiring guide](https://memvers.com/blog/hire-discord-bot-developer-guide)
- **Where buyers look:**
  - BuiltByBit has a dedicated Discord bot commission forum, with posts like "[HIRING]" and offers such as "Custom Discord Bots • Tickets, Queues, Staff Tools | From $15".
  - Buyers recommend r/discordbots and r/Discord_Bots; one got "tons of DMs from devs who actually had working bots I could try out."
  - Others had better luck on Upwork thanks to portfolios and reviews, or in coding Discord servers.
  - — [BuiltByBit Discord bots forum](https://builtbybit.com/forums/development/discord-bots/); [Latenode thread 1](https://community.latenode.com/t/where-to-hire-reliable-discord-bot-developers/34768); [Latenode thread 2](https://community.latenode.com/t/looking-for-a-discord-bot-developer-where-to-find-and-how-much-to-pay/15669)
- **What buyers want:** working demos they can try, a small paid test task, a voice call to confirm legitimacy, and source code handed over to avoid lock-in. Simple bots are around $100–$200 and advanced ones $500+. — [Latenode thread 2](https://community.latenode.com/t/looking-for-a-discord-bot-developer-where-to-find-and-how-much-to-pay/15669)

### Inferences
- The buyer checklist (demos, GitHub history, source ownership, legitimacy) closely matches assets this developer already has: public repos with history, a bot used as a reference by others, and a live stats site. The services page should answer each point directly: "You own the source," "Try a live demo," "Fixed quote after a free 15-min call."
- To avoid the low end of the market, position around harder, higher-value work: multi-server or large-community bots, bots wired into game servers (CS2/ZE stats to Discord), web dashboards, data/leaderboard sites like zegraph, migrations and rescues of abandoned bots, and ongoing hosting/maintenance retainers. These map to the $300–$2,000+ tiers and to recurring revenue.
- For CS2/ZE server networks, the offer is "stats site + Discord integration + HUD/overlay." Reach them through the developer's existing presence in those communities, using sanctioned channels, and a public zegraph.xyz case study.
- Treat hype "start a Discord bot agency in 30 days" content as hype. The data above shows a crowded low end. Income depends on niche positioning and recurring maintenance, not volume.

### Gaps
- No reliable data on what CS2 or zombie-escape server networks pay for stats sites, HUDs, or plugins, or where those operators hire. Nothing turned up for this niche.
- No sources found on discord.py-specific paid work, or on what share of Discord bot buyers are businesses versus hobby servers.
- Price figures come from marketplaces and affiliate sites, not transaction data.

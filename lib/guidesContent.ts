// Guide content for /guides. Keyword maps and outlines from SERP research,
// 2026-11-10 (see groutix-guides-research-2026-11-10.md). Visible copy
// follows the house rule: no hyphens or dashes in prose, compound words
// written with spaces.

export type GuideBlock =
  | { type: "p"; text: string }
  | { type: "h3"; text: string }
  | { type: "list"; items: Array<{ lead: string; text: string }> }
  | { type: "table"; head: [string, string]; rows: Array<[string, string]> }
  | { type: "callout"; title: string; text: string }
  | { type: "image"; src: string; alt: string; caption: string };

export interface GuideSection {
  id: string;
  heading: string;
  blocks: GuideBlock[];
}

export interface Guide {
  slug: string;
  /** ISO dates. Change `updated` only when the content really changes. */
  published: string;
  updated: string;
  metaTitle: string;
  metaDescription: string;
  h1: string;
  intro: string;
  quickAnswer: string;
  heroImage: string;
  heroAlt: string;
  cardText: string;
  serviceHref: string;
  serviceLabel: string;
  ctaHeading: string;
  ctaText: string;
  sections: GuideSection[];
  faqs: Array<{ question: string; answer: string }>;
}

export const GUIDES: Guide[] = [
  {
    slug: "shower-still-leaking-after-regrouting",
    published: "2026-12-01",
    updated: "2026-12-01",
    metaTitle: "Shower Still Leaking After Regrouting? Causes, Tests and Fixes",
    metaDescription:
      "Shower still leaking after regrouting? The six causes, simple tests that separate grout from waterproofing from plumbing, and what to do next in Melbourne.",
    h1: "Shower Still Leaking After Regrouting? Causes, Tests and What To Do Next",
    intro:
      "It is one of the most frustrating jobs in a Melbourne bathroom. The shower looked brand new after the regrout, the grout lines were clean and bright, and a few weeks later the damp patch is back, the skirting is swelling again, or water is showing up in the [room below](/guides/shower-leaking-into-ceiling-below). You are not alone, and it does not automatically mean the shower needs to be ripped out. It means the real cause was never found. This guide walks through why a shower keeps leaking after regrouting, the tests that separate a surface problem from a waterproofing or plumbing problem, and the order to fix things in so you only pay once.",
    quickAnswer:
      "Regrouting only fixes the surface: the grout lines and the silicone joints. A shower keeps leaking after a regrout when the cause sits deeper, in the waterproofing membrane under the tiles, the waste outlet, a pipe inside the wall, or in silicone and movement joints that were never properly replaced. The right next step is not another regrout or a full rebuild. It is a short sequence of tests that shows which layer is letting the water through.",
    heroImage: "/corner-shower-regrouting-worn-grout.webp",
    heroAlt:
      "Leaking shower in Melbourne, a corner shower with worn and cracked grout that lets water escape behind the tiles",
    cardText:
      "The regrout looked perfect and the leak came back. Causes, the test sequence that finds the real one, and what to do next.",
    serviceHref: "/leaking-shower-repair",
    serviceLabel: "Leaking Shower Repairs",
    ctaHeading: "Think it might be the grout or silicone after all?",
    ctaText:
      "Send us photos of the shower and the damp area. We will tell you honestly which layer we think is leaking and what the right repair is, before you spend anything.",
    sections: [
      {
        id: "can-regrouting-fix",
        heading: "Can Regrouting Fix a Leaking Shower?",
        blocks: [
          {
            type: "p",
            text: "Yes, when the leak is a surface leak and the layers underneath are sound. If the grout has cracked and perished and the silicone has failed, but the waterproofing membrane and the tile bed are in good condition, a [properly scoped regrout](/shower-regrouting) with full silicone replacement is a legitimate and lasting repair, done without removing tiles. Plenty of Melbourne showers are fixed exactly this way.",
          },
          {
            type: "p",
            text: "No, when the water is getting through somewhere else. Regrouting cannot repair a failed membrane, a leaking waste connection or a pipe inside the wall, and anyone who tells you a regrout will fix every leak, or that it never fixes any leak, is selling you something. The honest answer depends on which layer has failed in your shower, and that can be tested.",
          },
          {
            type: "p",
            text: "One more thing to check before anything else: if the regrout was recent, call the company back first. Check what the job actually covered and what warranty came with it. Groutix work carries a 10 year warranty on eligible jobs, and Australian Consumer Law gives you guarantees on services as well. A leak that returns within weeks of a regrout is a conversation with the original company, not a new quote.",
          },
        ],
      },
      {
        id: "causes",
        heading: "Why Does a Shower Keep Leaking After Regrouting?",
        blocks: [
          { type: "h3", text: "The old grout was skimmed, not removed" },
          {
            type: "p",
            text: "New grout spread thinly over old failed grout looks tidy for a few weeks and then lets water through in exactly the places the old grout had already failed. Old grout has to be raked out to a proper depth so the new grout has body and a sound surface to bond to. A cosmetic skim is the most common reason a budget regrout keeps leaking.",
          },
          { type: "h3", text: "The silicone and movement joints were skipped" },
          {
            type: "p",
            text: "This is also why so many showers still leak after resealing alone, or after a regrout that left the seals untouched. The internal corners and the wall to floor junction are movement joints. Buildings move with heat, cold and use, and rigid grout in those joints cracks. They belong to flexible silicone. If perished silicone stayed in the corners, if new silicone went over old silicone, or if grout was packed into joints that should have been siliconed, water keeps entering at exactly the points that move.",
          },
          { type: "h3", text: "Only part of the shower was done" },
          {
            type: "p",
            text: "Sometimes only the walls were regrouted and the floor and base were not, or the other way around. Water only needs one path. A shower is a system: wall grout, floor grout, silicone, the waste and the screen all have to hold at once.",
          },
          { type: "h3", text: "The waste, grate or puddle flange is leaking" },
          {
            type: "p",
            text: "Under the grate, the floor waste connects into a puddle flange and the drain. If that connection is poor or has shifted, water escapes below the floor every time the shower drains, no matter how perfect the surface looks. The clue is a leak that tracks with how much water goes down the drain rather than how much water hits the walls.",
          },
          { type: "h3", text: "Tiles, the base or the falls have failed" },
          {
            type: "p",
            text: "A hairline crack through a tile or a cracked and flexing shower base lets water straight through the surface. Drummy, loose tiles mean the adhesive underneath has let go, often because water has been getting in for a long time. Poor falls that leave water ponding in a corner keep the joints under water pressure they were never meant to hold, and a shower screen with blocked frame drainage or silicone on the wrong side can leak steadily while the tiling is blamed.",
          },
          { type: "h3", text: "A pipe, mixer or shower fitting is leaking inside the wall" },
          {
            type: "p",
            text: "Tap bodies, mixer cartridges, the shower riser and supply pipes can leak slowly inside the wall cavity for months. This is a plumbing leak, not a tiling problem, and it needs a licensed plumber. The strongest clues are damp that spreads even when the shower is not used, and a water meter that keeps moving with every tap in the house turned off.",
          },
        ],
      },
      {
        id: "causes-images",
        heading: "What Failed Seals Look Like",
        blocks: [
          {
            type: "p",
            text: "Perished silicone and cracked grout are easy to spot once you know where to look: the corners, the wall to floor junction and around the shower base. This is the base of a shower part way through a proper repair, with the old failed silicone cut out and the joint cleaned ready for fresh wet area silicone.",
          },
          {
            type: "image",
            src: "/shower-regrouting-silicone-removal-in-progress.webp",
            alt: "Old failed silicone cut out of a shower base joint in Melbourne, the joint cleaned ready for fresh wet area silicone",
            caption: "The old failed silicone cut out and the joint cleaned, ready for fresh silicone.",
          },
        ],
      },
      {
        id: "membrane-signs",
        heading: "Signs Your Waterproofing Membrane Has Failed",
        blocks: [
          {
            type: "p",
            text: "Under every tiled shower built to Australian Standard AS 3740 there is a waterproofing membrane, the last line of defence under the tiles. In many older Melbourne bathrooms, especially in period homes renovated before membrane practice became consistent, that layer is thin, damaged or missing in places. When it fails, water passes into the screed bed, the floor and the walls, and no surface repair will stop it.",
          },
          {
            type: "list",
            items: [
              { lead: "Damp outside the bathroom.", text: "Moisture on the walls beside or behind the shower at floor level, or on the ceiling below." },
              { lead: "Swollen timber.", text: "Skirting boards, architraves and door jambs swelling or going soft, common in Melbourne weatherboard and brick veneer homes where the bathroom sits over timber framing." },
              { lead: "Drummy and lifting tiles.", text: "Tiles that sound hollow when tapped, have started to lift, or grout that keeps cracking in the same place." },
              { lead: "Efflorescence.", text: "White salt deposits appearing on grout lines, left behind by water travelling through the tile bed and evaporating." },
              { lead: "Smell and mould that return.", text: "A musty smell that never clears and mould that comes back within days of cleaning. In bad cases even mushrooms or ants appear around the shower, drawn by damp timber." },
            ],
          },
          {
            type: "p",
            text: "One sign alone is a clue. Several together are a strong indication. When the membrane has failed, the lasting fix is to strip the shower, repair the substrate and re waterproof to AS 3740 before retiling. In Victoria that waterproofing work must be done by a licensed practitioner. It costs more than a regrout, and being talked into a second regrout first costs you twice.",
          },
        ],
      },
      {
        id: "tests",
        heading: "How to Test Whether It Is Grout, Waterproofing or Plumbing",
        blocks: [
          {
            type: "p",
            text: "Run these in order. Each one rules a layer in or out, and together they take the guesswork out of the quote that follows. Photograph the damp area before and after each test.",
          },
          {
            type: "list",
            items: [
              {
                lead: "The rest test.",
                text: "Stop using the shower for a day or two and watch the damp patch. If it keeps spreading with no use at all, suspect plumbing and start there. If it settles, the leak is tied to shower use.",
              },
              {
                lead: "The water meter test.",
                text: "With every tap and appliance off, note the meter, wait an hour without using water, and check it again. A meter that moved means a pressurised pipe is leaking somewhere.",
              },
              {
                lead: "The tap test.",
                text: "Tap the shower tiles with your knuckles or a coin. Solid tiles ring dull and firm. Drummy tiles sound hollow, which points to debonded tiles and water underneath.",
              },
              {
                lead: "The drain run test.",
                text: "Pour buckets of water straight into the open waste so almost nothing touches the walls or floor surface. If the leak appears below, the waste, flange or drain connection is the path.",
              },
              {
                lead: "The zone spray test.",
                text: "Wet one area at a time with a handheld shower or a watering can: the screen and corners first, then one wall, then the base, while someone watches the damp area. The zone that brings the damp back is the zone that is leaking.",
              },
              {
                lead: "The base flood test.",
                text: "Plug the waste, add a few centimetres of water to the base, mark the level, and watch it and the rooms around and below for an hour or two. A falling level or fresh damp points below the surface. Stop straight away if water appears anywhere it should not.",
              },
            ],
          },
          {
            type: "callout",
            title: "A note on Melbourne winters",
            text: "Not every damp patch near a bathroom is a shower leak. Cold Melbourne winters bring condensation on cold walls and windows that can mimic a leak. The timing tests above separate the two: condensation follows cold mornings and steam, a shower leak follows shower use.",
          },
        ],
      },
      {
        id: "tests-image",
        heading: "A Shower That Tests Clean",
        blocks: [
          {
            type: "image",
            src: "/leaking-shower-repaired-after.webp",
            alt: "Leaking shower repair in Melbourne, a repaired shower with fresh grout and silicone and no water escaping",
            caption: "The end point of a proper diagnosis: a shower sealed at every layer that matters.",
          },
        ],
      },
      {
        id: "avoid",
        heading: "What Not To Do Next",
        blocks: [
          {
            type: "list",
            items: [
              { lead: "Do not regrout a second time on hope.", text: "If the first regrout did not hold, repeating it without a diagnosis buys the same result." },
              { lead: "Do not silicone over old silicone.", text: "It does not bond, it peels, and it traps moisture behind the joint." },
              { lead: "Do not seal over a wet shower.", text: "Grout, silicone and clear sealers all need a dry substrate. Work done over a waterlogged screed seals the water in." },
              { lead: "Do not jump straight to a rebuild either.", text: "If the tests show a surface failure on a sound membrane, a rebuild spends far more than the problem needs when a proper regrout would solve it." },
              { lead: "Do not ignore it.", text: "Kept damp, timber floors and framing rot and attract termites, and the repair quietly grows from a surface job into structural work." },
            ],
          },
        ],
      },
      {
        id: "next-steps",
        heading: "Regrouting Did Not Fix the Leak: What To Do Next in Melbourne",
        blocks: [
          {
            type: "p",
            text: "Work up the repair ladder, and stop at the first rung that matches your diagnosis:",
          },
          {
            type: "table",
            head: ["Diagnosis", "The repair that matches it"],
            rows: [
              ["Failed grout or silicone, membrane sound", "A correctly scoped regrout plus full silicone replacement, no tile removal"],
              ["Cracked or drummy tiles in one area", "Tile repair and localised regrout by a tiling specialist"],
              ["Leaking waste or puddle flange", "Waste and flange repair, then resealing of the base"],
              ["Pipe, mixer or riser leak", "Repair by a licensed plumber, then make good the wall"],
              ["Failed membrane or waterlogged screed", "Strip out, substrate repair, licensed re waterproofing to AS 3740, retile"],
              ["Failed base or structure", "Shower rebuild with a builder involved"],
            ],
          },
          {
            type: "p",
            text: "Groutix starts every leaking shower with the cause, not the quote. If the tests point to grout or silicone on a sound membrane, we regrout properly, with the old grout raked out to depth, waterproof epoxy grout in the lines and fresh silicone in every movement joint, and the eligible work carries a 10 year warranty. If the cause is the membrane, the waste or the plumbing, we tell you plainly which trade you need and why. Send us photos of the shower and the damp area and we will tell you honestly which rung of the ladder you are on.",
          },
        ],
      },
    ],
    faqs: [
      {
        question: "Can regrouting fix a leaking shower?",
        answer:
          "Yes, when the leak is coming through failed grout or silicone and the waterproofing membrane and tile bed underneath are sound. A properly scoped regrout with full silicone replacement seals the surface without removing tiles. It cannot fix a failed membrane, a leaking waste or a pipe leak, which is why diagnosis comes first. Our [leaking shower repair service](/leaking-shower-repair) starts with exactly that diagnosis.",
      },
      {
        question: "Why is my shower still leaking after regrouting?",
        answer:
          "Usually because the cause was never in the grout. The common reasons are old grout skimmed rather than removed, silicone and movement joints skipped, only part of the shower done, a leaking waste or puddle flange, a pipe leaking inside the wall, or a failed waterproofing membrane. The test sequence in this guide separates them.",
      },
      {
        question: "Why does my shower still leak after being resealed?",
        answer:
          "Resealing replaces the silicone only. If the grout has also failed, if the new silicone went over old silicone or a wet joint, or if the leak is at the waste, the membrane or a pipe, fresh silicone changes nothing. Grout and silicone also do different jobs: grout fills rigid joints, silicone seals the joints that move.",
      },
      {
        question: "How do I know if my shower waterproofing membrane has failed?",
        answer:
          "Look for damp on walls outside the bathroom at floor level, swollen skirting boards and architraves, drummy or lifting tiles, white salt deposits called efflorescence on the grout, and a musty smell that never clears. Several signs together are a strong indication, and a proper inspection confirms it before anyone talks about stripping the shower out.",
      },
      {
        question: "Will epoxy grout stop my shower leaking?",
        answer:
          "[Epoxy grout](/epoxy-grout) is waterproof, stain resistant and far more durable than cement grout, so where grout failure is the cause it is the strongest fix. It still only seals the grout lines. It cannot repair a failed membrane, a leaking waste or a pipe, and it is not a substitute for silicone in the movement joints.",
      },
      {
        question: "Do I need a plumber, a tiler, a waterproofer or a regrouting specialist?",
        answer:
          "Follow the diagnosis. Surface grout and silicone failures go to a regrouting specialist. Cracked and drummy tiles go to a tiler. Pipes, mixers and drains under pressure go to a licensed plumber. A failed membrane goes to a licensed waterproofer, and structural or base failures can involve a builder. A good specialist will tell you when the job belongs to someone else.",
      },
      {
        question: "Can a leaking shower be repaired without removing tiles?",
        answer:
          "Often, yes. Where the membrane and substrate are sound, regrouting, silicone replacement, localised tile repairs and waste repairs are all done from the surface. Tile removal and re waterproofing are only needed when the membrane or the structure underneath has failed, which the tests will show.",
      },
    ],
  },
  {
    slug: "shower-leaking-into-ceiling-below",
    published: "2026-12-01",
    updated: "2026-12-01",
    metaTitle: "Shower Leaking Through the Ceiling? What To Do First",
    metaDescription:
      "Shower leaking through the ceiling? Make it safe, find the real source, and repair the grout, silicone or waterproofing that is letting the water through.",
    h1: "Shower Leaking Through the Ceiling? What To Do First",
    intro:
      "A brown stain spreading across the ceiling, paint starting to bubble, or worst of all water dripping through a light fitting after someone showers upstairs. A shower leaking into the room below is worrying, but the order of what you do matters more than speed, and almost nobody explains the whole picture in one place: the first steps and the likely causes. This guide does both.",
    quickAnswer:
      "Stop using the shower and keep water away from lights and power points. The stain shows where the water arrived, not where it entered, so find the source before anyone opens the ceiling or repaints it. The cause is usually failed grout or silicone, and once the source is fixed and the ceiling cavity has dried out, the ceiling below can be made good for the last time.",
    heroImage: "/shower-regrouting-tiled-interior.webp",
    heroAlt:
      "Shower regrouting in Melbourne, a freshly regrouted tiled shower with waterproof epoxy grout",
    cardText:
      "Water leaking through the ceiling from a shower. First steps, the likely causes, and the repair path in order.",
    serviceHref: "/leaking-shower-repair",
    serviceLabel: "Leaking Shower Repairs",
    ctaHeading: "Water coming through your ceiling right now?",
    ctaText:
      "Send us photos of the shower and the ceiling below it. We will tell you honestly what the likely source is and which trade you need first.",
    sections: [
      {
        id: "make-safe",
        heading: "Water Coming Through the Ceiling Below? Do These Things First",
        blocks: [
          {
            type: "list",
            items: [
              {
                lead: "Stop using that shower.",
                text: "Every shower adds water to the ceiling cavity. Use another bathroom, or keep use to an absolute minimum, until the source is found.",
              },
              {
                lead: "Treat water near power with respect.",
                text: "If water is coming through a light fitting, a power point or a ceiling fan, do not touch the switches. Turn that circuit off at the switchboard if you can do it safely, and call an electrician before the fitting is used again.",
              },
              {
                lead: "Catch and protect.",
                text: "A bucket under the drip, towels at the edges of the stain, and furniture and rugs moved out from under the area. If the ceiling is bulging with pooled water, keep everyone out from under it and do not puncture it yourself. Waterlogged plaster is heavy, and a professional can release pooled water safely.",
              },
              {
                lead: "Record everything.",
                text: "Photos and short videos of the stain, the drip and the shower above, with dates. This record matters for landlords, owners corporations and insurers alike, and it helps whoever diagnoses the leak.",
              },
            ],
          },
        ],
      },
      {
        id: "source",
        heading: "Why Water Is Leaking Through the Ceiling From Your Shower",
        blocks: [
          {
            type: "p",
            text: "Under a bathroom floor, water travels along joists, pipes and the ceiling lining, and it can appear a room away from where it entered. That is why the stain marks the destination, not the source, and why opening or repainting the ceiling before the source is fixed just hides the evidence and guarantees the stain returns.",
          },
          {
            type: "p",
            text: "The source is almost always one of five things: failed grout, failed silicone in the movement joints, a leaking waste outlet or drain connection, a failed waterproofing membrane under the tiles, or a pipe and fitting leak inside the wall or floor. Each has a different repair and a different trade.",
          },
          {
            type: "p",
            text: "Timing narrows it down fast. A leak that only appears while the shower drains points to the waste and the surface seals. A leak that keeps growing while the shower sits unused points to a pressurised pipe. Our [guide to a shower still leaking after regrouting](/guides/shower-still-leaking-after-regrouting) sets out the full test sequence, from the rest test and the drain run test to the base flood test.",
          },
        ],
      },
      {
        id: "source-image",
        heading: "Where the Water Gets In",
        blocks: [
          {
            type: "image",
            src: "/leaking-shower-failed-grout-before.webp",
            alt: "Leaking shower in Melbourne, failed and cracked grout in a shower base letting water through to the floor below",
            caption: "Failed grout in a shower base, one of the five ways water reaches the ceiling below.",
          },
        ],
      },
      {
        id: "insurance",
        heading: "Does Home Insurance Cover a Leaking Shower and the Ceiling Damage?",
        blocks: [
          {
            type: "p",
            text: "Usually not in the way people hope, and it is better to know now. Australian home policies treat a sudden event, like a burst pipe, very differently from a slow leak. Most policies specifically exclude damage caused by water leaking from a shower recess or base, and they exclude gradual damage that built up over time, as well as the cost of repairing the item that leaked. A shower that has been seeping through failed grout for months is the classic excluded case.",
          },
          {
            type: "p",
            text: "What can be covered is sudden resulting damage from an insured event, and every policy words it differently. Notify your insurer early anyway, keep the photos, the diagnosis and the invoices together, and ask what they need before work starts. In a unit, also tell the owners corporation manager, because the building policy may respond to common property damage even when your own policy does not respond to the leak.",
          },
        ],
      },
      {
        id: "repair-path",
        heading: "The Repair Path, in Order",
        blocks: [
          {
            type: "list",
            items: [
              {
                lead: "Diagnose.",
                text: "Simple water tests and an inspection identify which of the five sources you have, before money is spent on the wrong repair.",
              },
              {
                lead: "Fix the cause.",
                text: "Grout and silicone, waste, membrane or plumbing, each by the right trade, with a written quote you approve first.",
              },
              {
                lead: "Dry out.",
                text: "The ceiling cavity and the floor need to dry fully. This takes days to weeks depending how long the leak ran, and how long the ceiling takes to dry is the thing that sets your real timeline.",
              },
              {
                lead: "Make good.",
                text: "Only now the plaster and paint, so the finished ceiling stays finished.",
              },
            ],
          },
          {
            type: "image",
            src: "/dark-grey-shower-floor-regrouting.webp",
            alt: "Shower regrouting in Melbourne, a finished tiled shower floor with fresh waterproof grout and clean silicone joints",
            caption: "A finished repair: fresh grout, fresh silicone, and a ceiling below that stays dry.",
          },
          {
            type: "p",
            text: "Groutix handles the diagnosis, grout and silicone side of this path every week across Melbourne, and we will tell you plainly when the cause is plumbing or membrane and a different trade or a bigger job is the honest answer. Start with our [leaking shower repair service](/leaking-shower-repair), or send photos of the shower and the ceiling below it and we will tell you what we think the source is.",
          },
        ],
      },
    ],
    faqs: [
      {
        question: "Can I still use my shower if water is coming through the ceiling below?",
        answer:
          "Best not to. Every use pushes more water into the ceiling cavity, the plaster weakens and the repair grows. If it is your only shower, keep use as short as possible, keep an eye on the ceiling, and get the diagnosis booked quickly. If the ceiling is bulging or water is near a light fitting, stop altogether until it is looked at.",
      },
      {
        question: "Why is water leaking through the ceiling from my upstairs shower?",
        answer:
          "Because water escaping the shower upstairs travels through the floor and along the ceiling lining until it finds a weak point, often some distance from the shower itself. The usual sources are failed grout, failed silicone, a leaking waste connection, a failed waterproofing membrane or a pipe leaking inside the wall. Timing helps: leaks that only appear while the shower drains point to the waste and surface seals, while damp that grows with the shower unused points to plumbing.",
      },
      {
        question: "Does home insurance cover a leaking shower and the ceiling damage?",
        answer:
          "For a slow shower leak, usually not. Most Australian policies exclude water leaking from a shower recess or base and exclude gradual damage, as well as the repair of the item that leaked. Sudden events like a burst pipe are treated differently. Check your policy wording, notify the insurer early, and keep photos and invoices either way.",
      },
      {
        question: "How long will the ceiling take to dry after the leak is fixed?",
        answer:
          "It depends how long the leak ran and how much water the ceiling and floor absorbed. A short leak can dry in days. A long running one can take weeks, especially inside a closed ceiling cavity. Plaster should not be closed up or painted until the timber and lining are properly dry, because sealing damp in is how mould starts. Drying time is the part of the job that sets your real timeline.",
      },
    ],
  },
  {
    slug: "shower-sealing-resealing-or-regrouting",
    published: "2026-12-23",
    updated: "2026-12-23",
    metaTitle: "Shower Sealing, Resealing or Regrouting? How To Choose",
    metaDescription:
      "Shower sealing can mean three different jobs. See what grout sealer, new silicone and regrouting each fix, and how to tell which one your shower needs.",
    h1: "Shower Sealing, Resealing or Regrouting: Which One Do You Need?",
    intro:
      "Ask three people about shower sealing and you may get three different jobs. One means a clear sealer brushed onto the grout. One means new silicone in the corners. One means cutting out the grout and starting again. They cost different amounts and fix different problems, so it pays to know which one you are being quoted for.",
    quickAnswer:
      "If the silicone is split, peeling or black but the grout is still hard and complete, the shower needs resealing. If the grout is cracked, soft or missing, it needs regrouting, with new silicone at the same time. A clear grout sealer helps sound cement grout resist stains and moisture. It does not repair cracked grout and it does not stop a leak.",
    heroImage: "/leaking-shower-mouldy-corner-peeling-sealant.webp",
    heroAlt: "Shower corner with split, peeling sealant and black mould along the edge of the base",
    cardText:
      "Three jobs get called shower sealing. What each one fixes, a two minute check you can do yourself, and when none of them is enough.",
    serviceHref: "/silicone-recaulking",
    serviceLabel: "Silicone Replacement and Resealing",
    ctaHeading: "Not sure which one your shower needs?",
    ctaText:
      "Send us close photos of the corners, the floor junction and the grout lines. We will tell you whether it looks like a reseal, a regrout or something else.",
    sections: [
      {
        id: "three-jobs",
        heading: "What Does Shower Sealing Mean?",
        blocks: [
          {
            type: "p",
            text: "The term covers three jobs. When you compare quotes, ask which one is included, because a low price for sealing may only cover one of them.",
          },
          {
            type: "table",
            head: ["The job", "What it does"],
            rows: [
              ["Grout sealer", "A clear liquid applied to sound cement grout. It slows down how quickly the grout takes in water and stains."],
              ["Resealing", "The old silicone is cut out of the corners, the floor junction and the screen base, and a fresh bead goes in."],
              ["Regrouting", "The failed grout is removed from the tile joints and replaced. The silicone is normally renewed as part of the same job."],
            ],
          },
        ],
      },
      {
        id: "check",
        heading: "How To Tell Which One You Need",
        blocks: [
          {
            type: "p",
            text: "Dry the shower, turn on a bright light and check these four things. It takes about two minutes.",
          },
          {
            type: "list",
            items: [
              { lead: "Press the grout with a fingernail.", text: "Sound grout is hard. If it crumbles, powders or has gaps, sealing over it will not help and it needs regrouting." },
              { lead: "Follow the silicone around the base.", text: "Look for splits, lifted edges and black spots that do not clean off. If the grout beside it is still hard, a reseal may be all you need." },
              { lead: "Tap a few tiles.", text: "A hollow sound can mean the tile has come away underneath. That should be checked before any grout or silicone work." },
              { lead: "Look outside the shower.", text: "Check the wall behind it, the skirting and the ceiling below. Damp in any of these places means you need the cause found first." },
            ],
          },
          {
            type: "table",
            head: ["What you see", "What usually suits it"],
            rows: [
              ["Hard, complete cement grout that stains easily", "Clean it, let it dry, then apply a grout sealer"],
              ["Split, peeling or black silicone beside hard grout", "Resealing"],
              ["Cracked, soft or missing grout", "Regrouting with new silicone"],
              ["Damp walls, or a stain on the ceiling below", "Find the source of the leak before choosing a repair"],
            ],
          },
        ],
      },
      {
        id: "grout-sealer",
        heading: "Will a Grout Sealer Stop a Shower Leaking?",
        blocks: [
          {
            type: "p",
            text: "No. A sealer makes sound cement grout less absorbent. It cannot fill a crack, hold a loose joint together or replace silicone that has pulled away. It also does nothing for the waterproofing layer under the tiles.",
          },
          {
            type: "p",
            text: "A sealer is worth using when the grout is cement based and in good condition. New grout has to cure first. [Selleys says at least 72 hours is typical](https://directory.selleys.com.au/tiling/tile-grout/selleys-white-for-life-grout-sealer-125ml-guide/), and some cement grouts need up to 28 days, so follow the instructions on the product you use.",
          },
          {
            type: "p",
            text: "[Epoxy grout](/epoxy-grout) is different. It is made from resin and does not soak up water the way cement grout does, so it does not normally need a sealer.",
          },
        ],
      },
      {
        id: "resealing",
        heading: "When Resealing Is Enough",
        blocks: [
          {
            type: "p",
            text: "Silicone goes wherever two surfaces meet and can move: the internal corners, the line where the wall meets the floor or base, and around the screen. It wears out before good grout does, so a shower can need new silicone while the grout is still fine.",
          },
          {
            type: "p",
            text: "The old bead has to come out completely. New silicone does not bond well to old silicone, so a fresh bead over the top soon peels. After a [silicone replacement](/silicone-recaulking), our silicone needs 24 hours to cure before the shower is used.",
          },
          {
            type: "image",
            src: "/leaking-shower-base-resealed-after.webp",
            alt: "White shower base with fresh silicone where the tiled walls meet the base",
            caption: "A shower base after resealing, with fresh silicone where the walls meet the base.",
          },
        ],
      },
      {
        id: "regrouting",
        heading: "When You Need Regrouting Instead",
        blocks: [
          {
            type: "p",
            text: "Once grout has cracked or turned soft, water has a path through it. New silicone at the edges leaves that path open. [Shower regrouting](/shower-regrouting) removes the failed grout and rebuilds the joints, and the silicone is replaced while the shower is dry and open. Sound tiles stay where they are.",
          },
          {
            type: "p",
            text: "If only a small part of the grout looks bad, check the rest before you agree to a patch. Grout in the same shower is usually the same age and has had the same use.",
          },
        ],
      },
      {
        id: "not-enough",
        heading: "When Neither Job Will Fix It",
        blocks: [
          {
            type: "p",
            text: "Resealing and regrouting repair the surface. They cannot repair a failed waterproofing membrane, a leaking drain connection or a pipe in the wall. If water still appears after the surface has been repaired, read our guide on [a shower that still leaks after regrouting](/guides/shower-still-leaking-after-regrouting). If there is damp now, start with [leaking shower repair](/leaking-shower-repair) so the cause is found first.",
          },
          {
            type: "callout",
            title: "Before you accept a quote",
            text: "Ask three questions. Will the old silicone be removed completely? Is any grout being replaced, and where? What does the warranty cover, and for how long?",
          },
        ],
      },
    ],
    faqs: [
      {
        question: "Is shower sealing the same as waterproofing?",
        answer:
          "No. Waterproofing is a membrane that sits under the tiles. Sealing works on the surface, on the grout or the silicone joints. A sealed surface sends less water to the membrane, but it does not replace one.",
      },
      {
        question: "Can I reseal a shower without regrouting it?",
        answer:
          "Yes, if the grout is hard, complete and free of cracks. If the grout is failing as well, do both jobs together. Otherwise water can still get in through the tile joints.",
      },
      {
        question: "Can I put grout sealer over cracked grout?",
        answer:
          "It will not repair it. A sealer soaks into sound grout and cannot bridge a crack or fill a gap. Replace the cracked grout first.",
      },
      {
        question: "Does epoxy grout need to be sealed?",
        answer:
          "Not normally. Epoxy grout is made from resin, so it does not absorb water like cement grout. The silicone in the corners and around the base still wears and will need replacing over time.",
      },
      {
        question: "What does shower resealing cost?",
        answer:
          "It depends on how many joints need new silicone, how hard the old silicone is to remove and whether the grout needs work too. Send photos and we can quote for your shower.",
      },
    ],
  },
];

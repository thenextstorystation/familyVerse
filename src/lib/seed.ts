import type {
  AvatarSpec,
  Db,
  FieldPrivacy,
  Member,
  Relationship,
  Role,
} from "./types";

const familyPrivacy: FieldPrivacy = { phone: "family", address: "family", job: "family" };

let seq = 0;
const rid = (p: string) => `${p}_${(++seq).toString(36)}`;

function member(
  id: string,
  fullName: string,
  gender: "male" | "female",
  birthDate: string,
  avatar: AvatarSpec,
  extra: Partial<Member> = {},
): Member {
  return {
    id,
    fullName,
    gender,
    birthDate,
    role: "member" as Role,
    status: "active",
    privacy: { ...familyPrivacy },
    avatar,
    characterStatus: "ready",
    regenerationsUsed: 0,
    regenerationCap: 3,
    joinedAt: "2026-05-01T09:00:00.000Z",
    hometown: "Kochi, Kerala",
    ...extra,
  };
}

const members: Member[] = [
  // ── Generation 1 · the ancestors ────────────────────────────────
  member("raman", "Raman Kaimal", "male", "1928-03-14", { skin: 2, hairStyle: 5, hairColor: 5, elder: true, facialHair: true, variant: 0 }, {
    deathDate: "2001-11-02",
    bio: "Patriarch of the Kaimal tharavad. Schoolmaster at Tripunithura for 34 years; planted the mango tree everyone still fights over.",
    hometown: "Tripunithura, Kerala",
  }),
  member("devaki", "Devaki Amma", "female", "1934-08-19", { skin: 1, hairStyle: 6, hairColor: 5, elder: true, variant: 0 }, {
    deathDate: "2015-04-27",
    bio: "Kept the tharavad kitchen running for six decades. Her ada pradhaman recipe is the family's most guarded treasure.",
    hometown: "Tripunithura, Kerala",
  }),

  // ── Generation 2 ────────────────────────────────────────────────
  member("madhavan", "Madhavan Kaimal", "male", "1954-01-22", { skin: 2, hairStyle: 5, hairColor: 5, elder: true, glasses: true, facialHair: true, variant: 0 }, {
    nickname: "Madhavettan",
    jobTitle: "Retired bank manager",
    company: "Federal Bank",
    bloodGroup: "B+",
    anniversary: "1978-08-21",
    bio: "Eldest son. Balances the family books to the last paisa — now the honorary auditor of every family fund.",
  }),
  member("sarada", "Sarada Kaimal", "female", "1958-10-05", { skin: 1, hairStyle: 6, hairColor: 5, elder: true, variant: 0 }, {
    nickname: "Saradamma",
    role: "viewer",
    anniversary: "1978-08-21",
    bloodGroup: "O+",
    bio: "Madhavan's wife. Prefers the big-text view and voice calls; joins every event with two tiffin carriers of snacks.",
  }),
  member("bhaskaran", "Bhaskaran Kaimal", "male", "1957-06-30", { skin: 3, hairStyle: 5, hairColor: 5, elder: true, facialHair: true, variant: 0 }, {
    deathDate: "2020-09-12",
    bio: "Ran the family spice shop at Broadway. Famous for winning every Onam card game with the same three tricks.",
  }),
  member("leela", "Leela Kaimal", "female", "1960-12-11", { skin: 2, hairStyle: 6, hairColor: 5, elder: true, glasses: true, variant: 0 }, {
    nickname: "Leelamma",
    bloodGroup: "A+",
    bio: "Bhaskaran's wife. Grows forty pots of jasmine on one balcony and knows every family birthday by heart.",
  }),
  member("santha", "Santha Nair", "female", "1962-02-08", { skin: 1, hairStyle: 3, hairColor: 5, elder: true, variant: 0 }, {
    nickname: "Santhechi",
    jobTitle: "Retired headmistress",
    anniversary: "1984-05-30",
    bloodGroup: "AB+",
    bio: "The youngest of the first three. Still corrects everyone's grammar in the family group.",
  }),
  member("krishnan", "Krishnan Nair", "male", "1958-07-07", { skin: 3, hairStyle: 5, hairColor: 5, elder: true, glasses: true, variant: 0 }, {
    nickname: "Krishnettan",
    jobTitle: "Retired KSEB engineer",
    anniversary: "1984-05-30",
    bloodGroup: "B-",
    bio: "Santha's husband. Fixes every fan, mixer and pump in the tharavad — warranty void if anyone else touches it.",
  }),

  // ── Generation 3 ────────────────────────────────────────────────
  member("anil", "Anil Kaimal", "male", "1980-04-16", { skin: 2, hairStyle: 0, hairColor: 0, facialHair: true, variant: 0 }, {
    nickname: "Anichettan",
    role: "admin",
    jobTitle: "Product manager",
    company: "Infosys, Kochi",
    phone: "+91 98470 12345",
    email: "anil@familyverse.demo",
    bloodGroup: "B+",
    anniversary: "2008-07-11",
    bio: "Family coordinator and chief WhatsApp-forwarder. Built FamilyVerse so nobody can say they \"didn't see the message\".",
  }),
  member("deepa", "Deepa Anil", "female", "1984-09-23", { skin: 1, hairStyle: 2, hairColor: 0, variant: 0 }, {
    jobTitle: "Pediatrician",
    company: "Aster Medcity",
    phone: "+91 98471 22334",
    bloodGroup: "O-",
    anniversary: "2008-07-11",
    privacy: { phone: "admins", address: "family", job: "family" },
    bio: "Anil's wife. The family's on-call doctor — payment accepted only in banana chips.",
  }),
  member("anjali", "Anjali Menon", "female", "1983-11-02", { skin: 2, hairStyle: 1, hairColor: 0, variant: 0 }, {
    nickname: "Anju",
    role: "admin",
    jobTitle: "Architect",
    company: "Studio Ambalam",
    email: "anjali@familyverse.demo",
    bloodGroup: "A+",
    anniversary: "2011-01-26",
    bio: "Co-admin. Designed the new tharavad veranda; now redesigning the family tree, one node at a time.",
  }),
  member("vivek", "Vivek Menon", "male", "1981-05-27", { skin: 3, hairStyle: 0, hairColor: 0, glasses: true, variant: 0 }, {
    jobTitle: "Marine engineer",
    company: "Maersk",
    anniversary: "2011-01-26",
    bloodGroup: "O+",
    bio: "Anjali's husband. At sea six months a year — RSVPs 'maybe' and then always shows up with chocolates.",
  }),
  member("suresh", "Suresh Kaimal", "male", "1985-08-14", { skin: 3, hairStyle: 4, hairColor: 0, facialHair: true, variant: 0 }, {
    jobTitle: "Restaurateur",
    company: "Kaimal's Kitchen, Panampilly",
    bloodGroup: "B+",
    anniversary: "2014-12-18",
    bio: "Bhaskaran's son. Took the spice-shop genes and opened a restaurant. Automatically heads every food committee.",
  }),
  member("priya", "Priya Suresh", "female", "1988-03-03", { skin: 1, hairStyle: 2, hairColor: 1, variant: 0 }, {
    jobTitle: "Chartered accountant",
    anniversary: "2014-12-18",
    bloodGroup: "A-",
    bio: "Suresh's wife. Reconciles the family fund faster than the bank app loads.",
  }),
  member("divya", "Divya Kaimal", "female", "1990-06-21", { skin: 2, hairStyle: 3, hairColor: 0, variant: 0 }, {
    jobTitle: "UX designer",
    company: "Zoho, Chennai",
    hometown: "Chennai (Kochi at heart)",
    bloodGroup: "B+",
    bio: "Bhaskaran's daughter. Keeps threatening to redesign this very app. Engaged to Nikhil — wedding poll coming soon.",
  }),
  member("rahul", "Rahul Nair", "male", "1988-01-30", { skin: 2, hairStyle: 0, hairColor: 0, variant: 0 }, {
    jobTitle: "Software engineer",
    company: "Bengaluru startup #4",
    anniversary: "2016-11-06",
    bloodGroup: "AB+",
    bio: "Santha's elder son. Joins the tree canvas from Bengaluru; pings everyone about carpool spreadsheets.",
  }),
  member("meera", "Meera Rahul", "female", "1990-10-17", { skin: 1, hairStyle: 1, hairColor: 2, variant: 0 }, {
    jobTitle: "Classical dancer & teacher",
    anniversary: "2016-11-06",
    bloodGroup: "O+",
    bio: "Rahul's wife. Choreographs the kids' Onam performance every year — rehearsals are mandatory, fun is guaranteed.",
  }),
  member("arun", "Arun Nair", "male", "1992-12-09", { skin: 3, hairStyle: 4, hairColor: 0, variant: 0 }, {
    nickname: "Appu",
    jobTitle: "Wildlife photographer",
    bloodGroup: "B+",
    privacy: { phone: "hidden", address: "admins", job: "family" },
    bio: "Santha's younger son. Half the family gallery is his photos; the other half is him refusing to be in photos.",
  }),

  // ── Generation 4 · the kids ─────────────────────────────────────
  member("aarav", "Aarav Kaimal", "male", "2010-02-25", { skin: 2, hairStyle: 0, hairColor: 0, child: true, variant: 0 }, {
    role: "viewer",
    bio: "Anil & Deepa's son. Chess club champion; negotiating hard for a dog.",
  }),
  member("ishani", "Ishani Kaimal", "female", "2013-07-09", { skin: 1, hairStyle: 2, hairColor: 0, child: true, variant: 0 }, {
    role: "viewer",
    bio: "Anil & Deepa's daughter. Turning thirteen this week and has already circulated a gift wishlist.",
  }),
  member("dhruv", "Dhruv Menon", "male", "2012-09-15", { skin: 3, hairStyle: 4, hairColor: 0, child: true, variant: 0 }, {
    role: "viewer",
    bio: "Anjali & Vivek's son. Can name every ship his father has sailed on, in order.",
  }),
  member("nila", "Nila Kaimal", "female", "2016-04-04", { skin: 2, hairStyle: 1, hairColor: 0, child: true, variant: 0 }, {
    role: "viewer",
    bio: "Suresh & Priya's daughter. Head taster at Kaimal's Kitchen, self-appointed.",
  }),
  member("vihaan", "Vihaan Kaimal", "male", "2019-11-28", { skin: 1, hairStyle: 0, hairColor: 0, child: true, variant: 0 }, {
    role: "viewer",
    bio: "Suresh & Priya's son. Currently a dinosaur. Roars at the tree canvas.",
  }),
  member("amaya", "Amaya Nair", "female", "2018-06-12", { skin: 2, hairStyle: 3, hairColor: 0, child: true, variant: 0 }, {
    role: "viewer",
    bio: "Rahul & Meera's daughter. Already dances better than everyone at every wedding.",
  }),

  // ── Pending approval ────────────────────────────────────────────
  member("nikhil", "Nikhil Varma", "male", "1989-09-01", { skin: 2, hairStyle: 0, hairColor: 0, glasses: true, variant: 0 }, {
    status: "pending",
    jobTitle: "Data scientist",
    email: "nikhil@familyverse.demo",
    bio: "Divya's fiancé. Signed up with her invite link — waiting for the admins to wave him in.",
    joinedAt: "2026-07-05T14:20:00.000Z",
  }),
];

const parent = (from: string, to: string): Relationship => ({ id: rid("rel"), from, to, type: "parent" });
const spouse = (from: string, to: string): Relationship => ({ id: rid("rel"), from, to, type: "spouse" });

const relationships: Relationship[] = [
  spouse("raman", "devaki"),
  parent("raman", "madhavan"), parent("devaki", "madhavan"),
  parent("raman", "bhaskaran"), parent("devaki", "bhaskaran"),
  parent("raman", "santha"), parent("devaki", "santha"),
  spouse("madhavan", "sarada"),
  spouse("bhaskaran", "leela"),
  spouse("santha", "krishnan"),
  parent("madhavan", "anil"), parent("sarada", "anil"),
  parent("madhavan", "anjali"), parent("sarada", "anjali"),
  parent("bhaskaran", "suresh"), parent("leela", "suresh"),
  parent("bhaskaran", "divya"), parent("leela", "divya"),
  parent("santha", "rahul"), parent("krishnan", "rahul"),
  parent("santha", "arun"), parent("krishnan", "arun"),
  spouse("anil", "deepa"),
  spouse("anjali", "vivek"),
  spouse("suresh", "priya"),
  spouse("rahul", "meera"),
  parent("anil", "aarav"), parent("deepa", "aarav"),
  parent("anil", "ishani"), parent("deepa", "ishani"),
  { id: rid("rel"), from: "anjali", to: "dhruv", type: "adopted" },
  { id: rid("rel"), from: "vivek", to: "dhruv", type: "adopted" },
  parent("suresh", "nila"), parent("priya", "nila"),
  parent("suresh", "vihaan"), parent("priya", "vihaan"),
  parent("rahul", "amaya"), parent("meera", "amaya"),
];

export function buildSeed(): Db {
  return {
    members,
    relationships,
    relRequests: [],
    albums: [
      {
        id: "alb_munnar",
        title: "Munnar Cousins Trip",
        description: "Three days, four rolls of mist, one pair of contested trekking sandals.",
        hue: 150,
        createdBy: "arun",
        createdAt: "2026-07-04T19:00:00.000Z",
      },
      {
        id: "alb_tharavad",
        title: "Tharavad Days",
        description: "The old house through the seasons — verandas, jackfruit and afternoon naps.",
        hue: 32,
        createdBy: "anil",
        createdAt: "2026-06-10T10:00:00.000Z",
      },
      {
        id: "alb_onam",
        title: "Onam 2026",
        description: "The big one. Photos land here on Thiruvonam — Appu is on camera duty.",
        eventId: "onam2026",
        hue: 45,
        createdBy: "anil",
        createdAt: "2026-07-06T08:40:00.000Z",
      },
    ],
    photos: [
      { id: "ph_m1", albumId: "alb_munnar", file: "seed:hills:1", caption: "Top Station, before the mist ate the view", uploadedBy: "arun", createdAt: "2026-07-04T19:05:00.000Z", tagged: ["rahul", "divya", "anjali"] },
      { id: "ph_m2", albumId: "alb_munnar", file: "seed:tea:2", caption: "Tea gardens forever", uploadedBy: "arun", createdAt: "2026-07-04T19:06:00.000Z", tagged: ["divya"] },
      { id: "ph_m3", albumId: "alb_munnar", file: "seed:campfire:3", caption: "Rahul defending the sandals, exhibit A", uploadedBy: "divya", createdAt: "2026-07-04T20:00:00.000Z", tagged: ["rahul", "arun"] },
      { id: "ph_t1", albumId: "alb_tharavad", file: "seed:house:4", caption: "The veranda after the first monsoon rain", uploadedBy: "anil", createdAt: "2026-06-10T10:05:00.000Z", tagged: ["madhavan", "sarada"] },
      { id: "ph_t2", albumId: "alb_tharavad", file: "seed:mango:5", caption: "Raman Muthashan's mango tree, still outproducing everyone", uploadedBy: "suresh", createdAt: "2026-06-12T16:00:00.000Z", tagged: [] },
    ],
    invites: [
      { id: rid("inv"), code: "ONAM2026", createdBy: "anil", createdAt: "2026-07-01T09:00:00.000Z", usedBy: "nikhil" },
    ],
    pages: [
      {
        id: "kochi",
        name: "Kochi Branch",
        description: "Everyone within one ferry ride of the tharavad. Chai meetups, beach evenings, last-minute plans.",
        members: ["anil", "deepa", "anjali", "suresh", "priya", "madhavan", "sarada", "leela", "aarav", "ishani", "nila", "vihaan"],
        hue: 174,
      },
      {
        id: "cousins",
        name: "Cousins Club",
        description: "Gen-3 only. What happens in Cousins Club stays in Cousins Club (until someone tells Leelamma).",
        members: ["anil", "anjali", "suresh", "divya", "rahul", "arun"],
        hue: 12,
      },
      {
        id: "kitchen",
        name: "Tharavad Kitchen",
        description: "Recipes, sadya planning and the eternal payasam debate. Devaki Amma's recipe book, digitised.",
        members: ["suresh", "leela", "sarada", "deepa", "meera", "santha"],
        hue: 38,
      },
    ],
    posts: [
      {
        id: "post_onam",
        author: "anil",
        text: "Onam 2026 planning is ON! 🌸 The get-together workspace is live — check your activity assignments, vote in the venue poll before July 20, and Onam fund contributions are now being recorded. Let's make this the biggest sadya since 2019.",
        createdAt: "2026-07-06T08:30:00.000Z",
        reactions: { like: ["suresh", "rahul", "leela"], love: ["sarada", "meera", "anjali", "deepa"], laugh: [] },
        comments: [
          { id: rid("c"), author: "suresh", text: "Food committee reporting for duty. 26 dishes minimum or it doesn't count.", createdAt: "2026-07-06T09:05:00.000Z" },
          { id: rid("c"), author: "leela", text: "I will bring jasmine for the pookkalam. And unsolicited advice.", createdAt: "2026-07-06T10:12:00.000Z" },
        ],
      },
      {
        id: "post_ishani",
        author: "deepa",
        pageId: "kochi",
        text: "Reminder: Ishani turns THIRTEEN on Thursday 🎂 Small party at home, 6pm. She says gifts are optional but has also laminated a wishlist, so read into that what you will.",
        createdAt: "2026-07-05T17:45:00.000Z",
        reactions: { like: ["anjali"], love: ["sarada", "leela", "meera"], laugh: ["rahul", "arun", "suresh"] },
        comments: [
          { id: rid("c"), author: "ishani", text: "the wishlist is SORTED BY PRIORITY for your convenience", createdAt: "2026-07-05T18:02:00.000Z" },
        ],
      },
      {
        id: "post_arun",
        author: "arun",
        pageId: "cousins",
        text: "Photo dump from the Munnar trip is up. Yes Rahul, I edited out your sandals-with-socks. You're welcome.",
        createdAt: "2026-07-04T20:10:00.000Z",
        reactions: { like: ["divya"], love: ["meera"], laugh: ["anil", "anjali", "suresh", "rahul"] },
        comments: [
          { id: rid("c"), author: "rahul", text: "they were TREKKING sandals", createdAt: "2026-07-04T20:31:00.000Z" },
          { id: rid("c"), author: "divya", text: "the mountains were beautiful and so was the denial", createdAt: "2026-07-04T21:00:00.000Z" },
        ],
      },
      {
        id: "post_kitchen",
        author: "suresh",
        pageId: "kitchen",
        text: "Tested Devaki Ammoomma's ada pradhaman recipe at the restaurant today. Got 90% there — the missing 10% is definitely her secret jaggery ratio. Leelamma, we need the notebook. 🍮",
        createdAt: "2026-07-03T15:20:00.000Z",
        reactions: { like: ["deepa", "meera"], love: ["sarada", "santha", "leela"], laugh: [] },
        comments: [
          { id: rid("c"), author: "leela", text: "The notebook stays with me. Come home Sunday, bring the grandchildren, and watch closely.", createdAt: "2026-07-03T16:44:00.000Z" },
        ],
      },
      {
        id: "post_vivek",
        author: "vivek",
        text: "Docking at Kochi on August 25 — three days before Onam! First get-together I'm not RSVP-ing 'maybe' to in four years. 🚢",
        createdAt: "2026-07-02T11:00:00.000Z",
        reactions: { like: ["anil", "rahul"], love: ["anjali", "santha", "sarada"], laugh: ["arun"] },
        comments: [
          { id: rid("c"), author: "anjali", text: "Dhruv has already planned your entire shore leave. Hour by hour.", createdAt: "2026-07-02T11:32:00.000Z" },
        ],
      },
    ],
    events: [
      {
        id: "onam2026",
        title: "Onam Get-Together 2026",
        description: "The whole Kaimal family under one roof for Thiruvonam. Pookkalam at dawn, sadya at noon, games all afternoon. Venue being decided in the poll — cast your vote!",
        start: "2026-08-28T07:30:00.000Z",
        location: "Venue: winning option of the poll",
        mapUrl: "https://maps.google.com/?q=Tripunithura",
        hue: 38,
        isGetTogether: true,
        fundId: "onamfund",
        createdBy: "anil",
        rsvps: {
          anil: { answer: "yes", headcount: 4 },
          anjali: { answer: "yes", headcount: 3 },
          suresh: { answer: "yes", headcount: 4 },
          madhavan: { answer: "yes", headcount: 2 },
          leela: { answer: "yes", headcount: 1 },
          santha: { answer: "yes", headcount: 2 },
          rahul: { answer: "maybe", headcount: 3 },
          divya: { answer: "yes", headcount: 2 },
          arun: { answer: "maybe", headcount: 1 },
          vivek: { answer: "yes", headcount: 0 },
        },
        schedule: [
          { time: "07:30", title: "Pookkalam", detail: "Flower carpet — kids lead, Leelamma supervises" },
          { time: "10:00", title: "Onakalikal round one", detail: "Uriyadi practice + musical chairs" },
          { time: "12:30", title: "Sadya", detail: "26 dishes on banana leaf. No skipping the pradhaman." },
          { time: "15:00", title: "Talent hour", detail: "Kids' dance (Meera's troupe), Madhavettan's speech (timed)" },
          { time: "16:30", title: "Family photo + tug of war", detail: "Gen 2 vs Gen 3. Gen 4 referees." },
        ],
        activities: [
          {
            id: "act_food",
            title: "Food & Sadya committee",
            description: "Plan the 26-dish sadya, coordinate cooking teams and the banana-leaf logistics.",
            timeSlot: "From 05:30",
            needed: 4,
            assignees: [
              { memberId: "suresh", status: "accepted" },
              { memberId: "leela", status: "accepted" },
              { memberId: "deepa", status: "invited" },
              { memberId: "meera", status: "accepted" },
            ],
            tasks: [
              { id: rid("t"), label: "Finalise 26-dish menu", done: true },
              { id: rid("t"), label: "Order banana leaves (60)", done: true },
              { id: rid("t"), label: "Book cooking help for morning", done: false },
              { id: rid("t"), label: "Payasam ingredients (await poll)", done: false },
            ],
          },
          {
            id: "act_games",
            title: "Games & Onakalikal",
            description: "Uriyadi, musical chairs, tug of war rope, prizes for the kids.",
            timeSlot: "10:00 – 16:30",
            needed: 3,
            assignees: [
              { memberId: "rahul", status: "accepted" },
              { memberId: "aarav", status: "accepted" },
              { memberId: "arun", status: "declined", reason: "On a photo assignment till the 27th — will run the camera instead" },
            ],
            tasks: [
              { id: rid("t"), label: "Buy uriyadi pot + rope", done: false },
              { id: rid("t"), label: "Wrap 12 kids' prizes", done: false },
            ],
          },
          {
            id: "act_transport",
            title: "Transport & pickups",
            description: "Pick up the grandparents, coordinate the Bengaluru arrivals and parking.",
            timeSlot: "06:00 – 09:30",
            needed: 2,
            assignees: [
              { memberId: "anil", status: "accepted" },
              { memberId: "krishnan", status: "accepted" },
            ],
            tasks: [
              { id: rid("t"), label: "Confirm Sarada + Madhavan pickup", done: true },
              { id: rid("t"), label: "Carpool sheet for Bengaluru batch", done: false },
            ],
          },
          {
            id: "act_photo",
            title: "Photography & memories",
            description: "Candid coverage all day, the formal family-tree photo at 16:30.",
            timeSlot: "All day",
            needed: 1,
            assignees: [{ memberId: "arun", status: "accepted" }],
            tasks: [
              { id: rid("t"), label: "Charge batteries, clear cards", done: false },
              { id: rid("t"), label: "Tripod for group photo", done: false },
            ],
          },
          {
            id: "act_decor",
            title: "Decor & Pookkalam",
            description: "Flower orders, the pookkalam design, entrance toranam.",
            timeSlot: "From 06:30",
            needed: 3,
            assignees: [
              { memberId: "anjali", status: "accepted" },
              { memberId: "leela", status: "accepted" },
              { memberId: "ishani", status: "invited" },
            ],
            tasks: [
              { id: rid("t"), label: "Pookkalam design sketch", done: true },
              { id: rid("t"), label: "Order 8kg mixed flowers", done: false },
            ],
          },
        ],
      },
      {
        id: "ishani13",
        title: "Ishani's 13th Birthday",
        description: "Cake, candles and an officially teenaged Ishani. Home party — cousins mandatory, wishlist optional (it is not optional).",
        start: "2026-07-09T18:00:00.000Z",
        location: "Anil & Deepa's home, Panampilly Nagar",
        mapUrl: "https://maps.google.com/?q=Panampilly+Nagar+Kochi",
        hue: 330,
        isGetTogether: false,
        createdBy: "deepa",
        rsvps: {
          anjali: { answer: "yes", headcount: 3 },
          suresh: { answer: "yes", headcount: 4 },
          leela: { answer: "yes", headcount: 1 },
          madhavan: { answer: "yes", headcount: 2 },
          rahul: { answer: "no", headcount: 0 },
          meera: { answer: "no", headcount: 0 },
          arun: { answer: "maybe", headcount: 1 },
        },
        schedule: [
          { time: "18:00", title: "Cake + the loudest birthday song in Panampilly" },
          { time: "18:30", title: "Games picked by the birthday girl" },
          { time: "20:00", title: "Dinner — Suresh is bringing biryani" },
        ],
        activities: [],
      },
    ],
    polls: [
      {
        id: "poll_venue",
        question: "Onam 2026 — where do we celebrate?",
        options: [
          { id: "opt_tharavad", label: "The tharavad house, Tripunithura (classic)" },
          { id: "opt_hall", label: "Community hall, Tripunithura (rain-proof)" },
          { id: "opt_resort", label: "Day-out resort at Cherai (beach + pool)" },
        ],
        multi: false,
        deadline: "2026-07-20T18:30:00.000Z",
        votes: {
          anil: ["opt_tharavad"],
          suresh: ["opt_tharavad"],
          leela: ["opt_tharavad"],
          sarada: ["opt_tharavad"],
          anjali: ["opt_hall"],
          rahul: ["opt_resort"],
          arun: ["opt_resort"],
          divya: ["opt_resort"],
        },
        createdBy: "anil",
      },
      {
        id: "poll_payasam",
        question: "Sadya dessert — which payasam makes the cut? (pick up to two)",
        options: [
          { id: "opt_palada", label: "Palada pradhaman" },
          { id: "opt_parippu", label: "Parippu payasam" },
          { id: "opt_semiya", label: "Semiya payasam" },
          { id: "opt_ada", label: "Ada pradhaman (Devaki Amma's)" },
        ],
        multi: true,
        deadline: "2026-07-15T18:30:00.000Z",
        votes: {
          suresh: ["opt_ada", "opt_palada"],
          leela: ["opt_ada"],
          sarada: ["opt_ada", "opt_parippu"],
          deepa: ["opt_palada", "opt_semiya"],
          anjali: ["opt_palada"],
          meera: ["opt_ada", "opt_palada"],
          rahul: ["opt_semiya"],
        },
        createdBy: "suresh",
      },
    ],
    funds: [
      {
        id: "generalfund",
        name: "General Family Fund",
        purpose: "Tharavad upkeep, emergencies and anything the family votes to support.",
        openingBalance: 25000,
      },
      {
        id: "onamfund",
        name: "Onam Get-Together 2026",
        purpose: "Everything for Thiruvonam — sadya, venue, decor, games and prizes.",
        openingBalance: 0,
      },
    ],
    txns: [
      { id: rid("txn"), fundId: "onamfund", kind: "contribution", memberId: "anil", amount: 5000, date: "2026-07-01", mode: "UPI", note: "Opening contribution", recordedBy: "anil" },
      { id: rid("txn"), fundId: "onamfund", kind: "contribution", memberId: "madhavan", amount: 5000, date: "2026-07-01", mode: "bank", recordedBy: "anil" },
      { id: rid("txn"), fundId: "onamfund", kind: "contribution", memberId: "suresh", amount: 4000, date: "2026-07-02", mode: "UPI", recordedBy: "anil" },
      { id: rid("txn"), fundId: "onamfund", kind: "contribution", memberId: "anjali", amount: 4000, date: "2026-07-03", mode: "UPI", recordedBy: "anjali" },
      { id: rid("txn"), fundId: "onamfund", kind: "contribution", memberId: "rahul", amount: 3000, date: "2026-07-04", mode: "UPI", recordedBy: "anil" },
      { id: rid("txn"), fundId: "onamfund", kind: "contribution", memberId: "santha", amount: 2000, date: "2026-07-05", mode: "cash", note: "Handed over at Sunday visit", recordedBy: "anjali" },
      { id: "txn_hall_wrong", fundId: "onamfund", kind: "expense", payee: "Tripunithura community hall", amount: 5000, date: "2026-07-05", category: "Venue", note: "Hall advance (booked before poll — oops)", recordedBy: "anil" },
      { id: rid("txn"), fundId: "onamfund", kind: "reversal", payee: "Tripunithura community hall", amount: 5000, date: "2026-07-06", category: "Venue", note: "Reversal of hall advance — refunded; venue awaits poll result", recordedBy: "anil", reversesTxnId: "txn_hall_wrong" },
      { id: rid("txn"), fundId: "onamfund", kind: "expense", payee: "Broadway wholesale", amount: 1800, date: "2026-07-06", category: "Decor", note: "Toranam + craft supplies", recordedBy: "anjali" },
      { id: rid("txn"), fundId: "generalfund", kind: "contribution", memberId: "vivek", amount: 10000, date: "2026-06-15", mode: "bank", note: "Quarterly contribution", recordedBy: "anil" },
      { id: rid("txn"), fundId: "generalfund", kind: "expense", payee: "Varghese & Sons", amount: 7500, date: "2026-06-20", category: "Tharavad repairs", note: "Monsoon roof patching", recordedBy: "anil" },
    ],
    audit: [
      { id: rid("a"), at: "2026-07-05T10:00:00.000Z", actor: "anil", action: "txn.record", detail: "Recorded hall advance ₹5,000 (Onam fund)" },
      { id: rid("a"), at: "2026-07-06T09:00:00.000Z", actor: "anil", action: "txn.reverse", detail: "Reversed hall advance ₹5,000 — refunded pending venue poll" },
      { id: rid("a"), at: "2026-07-06T09:01:00.000Z", actor: "anjali", action: "txn.record", detail: "Recorded decor expense ₹1,800 (Onam fund)" },
    ],
    notifications: [
      { id: rid("n"), memberId: "anil", text: "Nikhil Varma signed up with Divya's invite — approval needed", href: "/admin", createdAt: "2026-07-05T14:20:00.000Z", read: false },
      { id: rid("n"), memberId: "anil", text: "Venue poll closes July 20 — 8 of 17 adults have voted", href: "/polls", createdAt: "2026-07-06T08:00:00.000Z", read: false },
      { id: rid("n"), memberId: "anjali", text: "Nikhil Varma is waiting for approval", href: "/admin", createdAt: "2026-07-05T14:20:00.000Z", read: false },
      { id: rid("n"), memberId: "deepa", text: "You've been invited to the Food & Sadya committee — accept or decline", href: "/events/onam2026", createdAt: "2026-07-06T08:35:00.000Z", read: false },
      { id: rid("n"), memberId: "ishani", text: "You've been invited to Decor & Pookkalam 🌸", href: "/events/onam2026", createdAt: "2026-07-06T08:36:00.000Z", read: false },
    ],
  };
}

const en = {
  meta: {
    title: "Military Psychology, Leadership and Mission Command Training",
    description:
      "Professional psychological training for military personnel and leaders: operational resilience, military leadership and Mission Command.",
  },
  brand: {
    name: "Military Psychology Training",
    tagline: "Resilience · Leadership · Mission Command",
  },
  nav: {
    programs: "Programs",
    principles: "Principles",
    approach: "Approach",
    formats: "Formats",
    contact: "Contact",
    cta: "Request a program",
    language: "Language",
    skip: "Skip to content",
  },
  hero: {
    eyebrow: "Psychological training for the profession of arms",
    title: "Prepared minds. Trusted leaders. Decisive action.",
    subtitle:
      "Evidence-based programs that build psychological readiness, strengthen military leadership and put the philosophy of Mission Command into practice, from the individual soldier to the command team.",
    primary: "Request a program",
    secondary: "Explore the programs",
    briefingLabel: "Training focus",
    pillars: [
      { code: "01", title: "Military Psychology", text: "Readiness, stress resilience, recovery" },
      { code: "02", title: "Military Leadership", text: "Trust, cohesion, leading by example" },
      { code: "03", title: "Mission Command", text: "Intent, initiative, shared understanding" },
    ],
  },
  programs: {
    eyebrow: "Programs",
    title: "Three training tracks, one integrated outcome",
    subtitle:
      "Each track stands on its own and reinforces the others: resilient individuals make cohesive teams, and cohesive teams make Mission Command possible.",
    items: [
      {
        code: "01",
        title: "Military Psychology",
        lead: "Psychological readiness and operational resilience",
        text: "Practical tools for performing under pressure, managing combat and operational stress, and recovering effectively after demanding missions.",
        points: [
          "Combat and operational stress control",
          "Decision-making under pressure and uncertainty",
          "Arousal regulation and performance psychology",
          "Recovery, sleep and post-mission reintegration",
          "Peer support and early recognition of stress reactions",
        ],
      },
      {
        code: "02",
        title: "Military Leadership",
        lead: "Leading people in demanding and dangerous conditions",
        text: "Leadership development grounded in military values and behavioural science, focused on the leader's influence on morale, cohesion and unit effectiveness.",
        points: [
          "Leading by example and building credibility",
          "Unit cohesion, morale and mutual trust",
          "Ethical leadership and moral courage",
          "Leading in crisis and under information overload",
          "Coaching, feedback and the After Action Review",
        ],
      },
      {
        code: "03",
        title: "Mission Command",
        lead: "Decentralised execution built on intent and trust",
        text: "The philosophy and practice of command that empowers subordinates to act decisively within the commander's intent when the situation changes.",
        points: [
          "Formulating and communicating clear commander's intent",
          "Writing mission orders: what and why, not how",
          "Developing disciplined initiative at every level",
          "Building shared understanding across the team",
          "Prudent risk acceptance and decision authority",
        ],
      },
    ],
  },
  principles: {
    eyebrow: "Doctrine",
    title: "The principles of Mission Command",
    subtitle:
      "Our Mission Command track is built around the seven principles recognised in modern allied doctrine, translated into observable behaviours that can be trained and assessed.",
    items: [
      {
        title: "Competence",
        text: "Tactical and technical proficiency that earns the confidence of leaders and subordinates.",
      },
      {
        title: "Mutual trust",
        text: "Shared confidence between commanders, subordinates and partners, built through shared experience.",
      },
      {
        title: "Shared understanding",
        text: "A common picture of the situation, the mission and the problem to be solved.",
      },
      {
        title: "Commander's intent",
        text: "A clear, concise expression of the purpose and the desired end state.",
      },
      {
        title: "Mission orders",
        text: "Directives that state what to achieve and why, leaving the how to subordinates.",
      },
      {
        title: "Disciplined initiative",
        text: "Action in the absence of orders, or when orders no longer fit, within the intent.",
      },
      {
        title: "Risk acceptance",
        text: "Deliberate, informed acceptance of prudent risk to seize and retain the initiative.",
      },
    ],
  },
  approach: {
    eyebrow: "Approach",
    title: "From assessment to lasting behaviour change",
    steps: [
      {
        title: "Assess",
        text: "Needs analysis with the command team: mission profile, unit context and training objectives.",
      },
      {
        title: "Train",
        text: "Interactive, scenario-based sessions that link psychological science to real operational situations.",
      },
      {
        title: "Exercise",
        text: "Tabletop and field-oriented exercises where skills are applied under realistic pressure.",
      },
      {
        title: "Review and sustain",
        text: "After Action Reviews, measurable outcomes and a plan for sustaining the skills in the unit.",
      },
    ],
  },
  formats: {
    eyebrow: "Formats",
    title: "Delivered where it fits your unit",
    items: [
      {
        title: "Workshops",
        text: "One- to three-day intensive programs for units, staffs and leader cohorts.",
      },
      {
        title: "Command and staff exercises",
        text: "Scenario-driven tabletop exercises focused on intent, orders and decision-making.",
      },
      {
        title: "Leader coaching",
        text: "Individual and small-team coaching for commanders and key leaders.",
      },
      {
        title: "Train the trainer",
        text: "Preparing in-house instructors to deliver and sustain the programs.",
      },
    ],
    audienceTitle: "Who it is for",
    audience: [
      "Officers and non-commissioned officers",
      "Commanders and staff teams",
      "Military academy cadets and instructors",
      "Security, defence and emergency services",
      "Leaders working in high-stakes environments",
    ],
  },
  contact: {
    eyebrow: "Contact",
    title: "Build a program for your unit",
    text: "Tell us about your team, its mission and your objectives. We will propose a training program tailored to your context.",
    name: "Full name",
    organization: "Organization / unit",
    email: "Email",
    message: "Objectives and context",
    submit: "Send request",
    note: "Online requests will be enabled soon.",
  },
  footer: {
    rights: "All rights reserved.",
  },
};

export default en;
export type Dictionary = typeof en;

// Site menu, organised like giga.global: sections that open to show their pages.
export const MENU = [
  {
    label: "What We Do",
    items: [
      { label: "How We Work", to: "/how-we-work", heading: true },
      { label: "Measure", to: "/how-we-work#measure" },
      { label: "Group", to: "/how-we-work#group" },
      { label: "Allocate", to: "/how-we-work#allocate" },
      { label: "Our Solutions", to: "/solutions", heading: true },
      { label: "Where It Is Worst", to: "/map", heading: true },
    ],
  },
  {
    label: "Explore the Data",
    items: [
      { label: "Leak Map", to: "/map" },
      { label: "Country Profiles", to: "/country/NER" },
      { label: "Kit Planner", to: "/planner" },
    ],
  },
  {
    label: "Who We Are",
    items: [
      { label: "Our Story", to: "/our-story" },
      { label: "Our Data", to: "/our-data" },
    ],
  },
  {
    label: "Get Involved",
    items: [
      { label: "Governments", to: "/governments" },
      { label: "NGOs and Donors", to: "/partners" },
    ],
  },
  {
    label: "Resources",
    items: [
      { label: "Data Stories", to: "/stories" },
      { label: "Method", to: "/method" },
      { label: "FAQ", to: "/faq" },
    ],
  },
  { label: "Contact Us", to: "/contact" },
];

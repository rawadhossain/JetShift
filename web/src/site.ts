// Names and links in one place, so they can change without touching the pages.
export const SITE = {
  name: "JetShift",
  url: "https://jetshift.vercel.app", // shortcut: placeholder until the site has a real address; used for Open Graph links
  repo: "https://github.com/rawadhossain/jetshift",
  note: "https://github.com/rawadhossain/jetshift/blob/main/docs/NOTE.md",
  dataset: "https://opendata.cern.ch/record/80030",
  doi: "https://doi.org/10.7483/OPENDATA.ATLAS.SOAY.LABE",
  author: "Rawad Hossain",
  github: "https://github.com/rawadhossain",
  linkedin: "https://www.linkedin.com/in/rawadhossain",
  description:
    "An independent study of jet taggers on ATLAS Open Data: does a tagger's sensitivity to imperfect simulation depend only on its accuracy, or also on how it got there?",
};

// The repository file behind a path, for the For researchers page.
export const repoFile = (path: string) => `${SITE.repo}/blob/main/${path}`;

// Glossary entries. The first sentence of each is also the tooltip text. Numbers come from results.json.
import { R } from "@/lib/data";

const { setup, facts } = R;

export type Entry = { id: string; theme: string; term: string; text: string };

export const THEMES = [
  { id: "collider", name: "The collider" },
  { id: "particles", name: "Particles" },
  { id: "detector", name: "The detector" },
  { id: "simulation", name: "Simulation" },
  { id: "machine-learning", name: "Machine learning" },
  { id: "statistics", name: "Statistics" },
];

export const GLOSSARY: Entry[] = [
  {
    id: "accuracy-only",
    theme: "statistics",
    term: "The idea that robustness depends only on accuracy",
    text: "The starting idea this study tested: two taggers with the same accuracy should have the same uncertainty, however they reached it. If true, fragility would be the price of accuracy itself.",
  },
  {
    id: "atlas",
    theme: "detector",
    term: "ATLAS",
    text: `One of the two large general-purpose detectors at the Large Hadron Collider. It is ${facts.atlas_length_m.d} metres long, ${facts.atlas_diameter_m.d} metres across and weighs about ${facts.atlas_tonnes.d} tonnes. It surrounds the point where protons collide and records the particles that fly out, layer by layer.`,
  },
  {
    id: "background",
    theme: "machine-learning",
    term: "Background",
    text: "The jets a tagger should reject. Here those are jets started by ordinary light quarks and gluons, which are far more common than top-quark jets.",
  },
  {
    id: "r50",
    theme: "machine-learning",
    term: "Background rejection (R50)",
    text: "How good a tagger is at turning away background jets while keeping half of the real top-quark jets. An R50 of 100 means one background jet in 100 is wrongly kept. Higher is better. It is like a mail filter that lets half of your real mail through: R50 says how much junk it stops for each junk message that slips by.",
  },
  {
    id: "boosted",
    theme: "particles",
    term: "Boosted",
    text: "Moving very fast, carrying far more energy than the particle's own mass. A boosted top quark's decay products are squeezed into a narrow cone, so the detector sees them as one jet.",
  },
  {
    id: "bootstrap",
    theme: "statistics",
    term: "Bootstrap",
    text: `A way to estimate how much a result would wobble with different data. You redraw the data at random many times (here ${setup.replicas.d}), recompute the result each time, and see how much it spreads. It is like reshuffling a deck and dealing again to see how often you get a good hand.`,
  },
  {
    id: "bottom-quark",
    theme: "particles",
    term: "Bottom quark",
    text: `One of the six kinds of quark, about four and a half times as heavy as a proton (about ${facts.b_mass_gev.d} GeV). A top quark almost always decays into one. In a top-quark jet it supplies one of the three energetic cores.`,
  },
  {
    id: "calorimeter",
    theme: "detector",
    term: "Calorimeter",
    text: "The part of the detector that measures energy. Particles crash into dense material and leave their energy in many small cells, and each cell records how much it received.",
  },
  {
    id: "constituents",
    theme: "particles",
    term: "Constituents",
    text: `The individual particles (or particle-like objects) that make up a jet. The network in this study sees up to ${setup.max_constituents.d} of them per jet, ordered from most to least energetic. If a jet is a handful of sand, the constituents are the grains.`,
  },
  {
    id: "detector-uncertainty",
    theme: "detector",
    term: "Detector uncertainty",
    text: "How much a tagger's performance changes when the simulated detector is changed a little, for example if the energy scale is slightly off. It covers the calorimeter and the tracker.",
  },
  {
    id: "distribution-shift",
    theme: "simulation",
    term: "Distribution shift",
    text: "When the data a model meets in use differ from the data it learned from. A tagger trained on simulation faces this with real collisions, because the simulation is not perfect. Like a driver who learned on dry roads and then meets rain.",
  },
  {
    id: "gev",
    theme: "collider",
    term: "GeV",
    text: "A unit of energy used in particle physics, short for giga-electronvolt. A proton's mass corresponds to just under one GeV. The jets in this study carry hundreds to thousands of GeV.",
  },
  {
    id: "hadronisation",
    theme: "particles",
    term: "Hadronisation",
    text: "The step in which quarks and gluons, which cannot exist alone, bind into the particles we actually detect. Simulation programs describe it with different models, and the differences are one source of modelling uncertainty. Like two recipes that turn the same ingredients into slightly different loaves.",
  },
  {
    id: "herwig",
    theme: "simulation",
    term: "Herwig",
    text: "A widely used simulation program for particle collisions. It and Pythia describe the parton shower and hadronisation in different ways (Herwig uses a “cluster” model for hadronisation). Comparing them is one way to measure modelling uncertainty.",
  },
  {
    id: "jet",
    theme: "particles",
    term: "Jet",
    text: "A narrow spray of particles produced when a quark or gluon is knocked out in a collision. The detector sees it as a cluster of energy and tracks pointing roughly the same way. The jets in this study are wide ones, large enough to hold all the pieces of a fast top quark.",
  },
  {
    id: "lhc",
    theme: "collider",
    term: "Large Hadron Collider (LHC)",
    text: `The world's largest and most powerful particle accelerator, a ${facts.lhc_km.d}-kilometre ring near Geneva run by CERN. It speeds up protons in two beams and makes them collide head on. Detectors such as ATLAS sit where the beams cross.`,
  },
  {
    id: "modelling-uncertainty",
    theme: "simulation",
    term: "Modelling uncertainty",
    text: "How much a tagger's performance changes when the program that simulates the particle spray is swapped for another. In this study it has three parts: the signal (top-quark jets simulated two ways), the background parton shower and the background hadronisation. It asks: would the tagger work as well if nature behaved like the other simulation?",
  },
  {
    id: "monte-carlo",
    theme: "simulation",
    term: "Monte Carlo generator",
    text: "A program that simulates collisions by drawing random numbers according to the laws of physics. Run it many times and it produces a realistic collection of events. The name comes from the casino, because chance is built in.",
  },
  {
    id: "neural-network",
    theme: "machine-learning",
    term: "Neural network",
    text: `A computer model that learns a task from examples instead of following hand-written rules. It adjusts many internal numbers (about ${setup.params_about.d} in ours) until its answers on the examples are as good as it can make them. Like a student who learns to recognise birds by looking at thousands of labelled photos.`,
  },
  {
    id: "noise-floor",
    theme: "statistics",
    term: "Noise floor",
    text: "The apparent uncertainty you get from random sampling alone, with nothing actually changed. We measured it by splitting one set of jets into two random halves and treating one as a “change”. Like weighing the same bag twice on a jittery scale: any difference is the scale, not the bag.",
  },
  {
    id: "open-data",
    theme: "simulation",
    term: "Open data",
    text: `Data that anyone can download and use. ATLAS published the dataset used here on the CERN Open Data portal in ${setup.atlas_year.d}, with the simulation changes included, under a licence that places no restrictions on reuse. ATLAS and CERN do not endorse work made with it.`,
  },
  {
    id: "overfitting",
    theme: "machine-learning",
    term: "Overfitting and early stopping",
    text: `Overfitting is when a network memorises its training examples instead of learning the general pattern. Early stopping guards against it: training stops once performance on a separate set of examples stops improving (here, after ${setup.patience.d} rounds without improvement).`,
  },
  {
    id: "paired",
    theme: "statistics",
    term: "Paired comparison",
    text: "Comparing each item with its own twin instead of comparing two separate crowds. Here, many changed-detector jets are re-processed copies of original jets, so each can be matched to its original. Like testing a new shoe on one foot and the old one on the other foot of the same person.",
  },
  {
    id: "collision",
    theme: "collider",
    term: "Particle collision",
    text: "Two particles hitting each other at very high energy. At the LHC, the energy of a proton collision can turn into new, heavier particles that fly out and decay. Physicists study what comes out to learn what happened at the moment of impact.",
  },
  {
    id: "pfn",
    theme: "machine-learning",
    term: "Particle flow network",
    text: "The kind of neural network used throughout this study. It looks at each particle in a jet on its own, adds up what it learned from all of them, and makes its decision from that sum. Because it adds, the order of the particles does not matter, like counting the coins in a jar.",
  },
  {
    id: "parton-shower",
    theme: "particles",
    term: "Parton shower",
    text: "The cascade in which a quark or gluon from a collision gives off more quarks and gluons as it flies away, each of which can do the same. Simulation programs describe this cascade with different approximations. Like a firework that splits into smaller sparks, which split again.",
  },
  {
    id: "pre-registration",
    theme: "statistics",
    term: "Pre-registration",
    text: "Writing down, before seeing the results, exactly what you will test and what result will count. It stops you from choosing the test that happens to give a nice answer. Like sealing your prediction in an envelope before the match starts.",
  },
  {
    id: "pythia",
    theme: "simulation",
    term: "Pythia",
    text: "A widely used simulation program for particle collisions. It describes hadronisation with a “string” model, in which quarks are linked by stretching strings of energy that snap into new particles. In this study, top-quark jets simulated with Pythia are compared with ones simulated with Herwig.",
  },
  {
    id: "quark-gluon",
    theme: "particles",
    term: "Quark and gluon",
    text: "Quarks are the small particles that make up protons and neutrons. Gluons are what holds quarks together. Neither can exist alone for long, so when one is knocked loose in a collision it turns into a jet of ordinary particles.",
  },
  {
    id: "random-seed",
    theme: "machine-learning",
    term: "Random seed",
    text: "The number that sets the random choices in a training run, such as the network's starting values and the order it sees the examples. Different seeds give slightly different trained networks from the same data. Repeating a training with different seeds shows how much the result moves by chance.",
  },
  {
    id: "signal",
    theme: "machine-learning",
    term: "Signal",
    text: "The jets a tagger should keep. Here those are jets from top quarks. The opposite of background.",
  },
  {
    id: "signal-efficiency",
    theme: "machine-learning",
    term: "Signal efficiency",
    text: "The share of real top-quark jets that the tagger keeps. All accuracy numbers on this site are measured at 50% signal efficiency: the tagger is set to keep half of the real top jets.",
  },
  {
    id: "simulation",
    theme: "simulation",
    term: "Simulation",
    text: "A computer recreation of collisions and of how the detector responds to them. Taggers learn from simulation because there every jet comes with its true label. Real collisions do not.",
  },
  {
    id: "standard-deviation",
    theme: "statistics",
    term: "Standard deviation",
    text: "A measure of how spread out a set of numbers is. If repeat measurements usually land within two units of their average, the standard deviation is about two. The “±” numbers on this site are standard deviations.",
  },
  {
    id: "significance",
    theme: "statistics",
    term: "Statistical significance",
    text: "Whether a difference is large enough, compared with its error, that chance is an unlikely explanation. “Not detected” means the difference was too small to tell apart from noise. It does not mean the difference is zero.",
  },
  {
    id: "systematic-uncertainty",
    theme: "statistics",
    term: "Systematic uncertainty",
    text: "Uncertainty that comes from what we might have wrong about the experiment or the simulation, not from having too few events. Here it is measured as how much a tagger's accuracy moves when the simulation is changed. Smaller means more robust. Like a recipe that still works if your oven runs a little hot.",
  },
  {
    id: "top-quark",
    theme: "particles",
    term: "Top quark",
    text: `The heaviest elementary particle known, with a mass of about ${facts.top_mass_gev.d} GeV. It lives for so short a time that it decays before it can bind with other quarks. It almost always decays into a W boson and a bottom quark. When the decay goes fully into quarks, as in the jets studied here (about two thirds of top decays), a fast top quark makes a jet with three energetic cores. Source: Particle Data Group, Review of Particle Physics (${facts.pdg_year.d}).`,
  },
  {
    id: "top-tagger",
    theme: "machine-learning",
    term: "Top tagger",
    text: "A program, usually a neural network, that decides whether a jet came from a top quark. It acts as a sorting machine for jets. Its quality is measured by how much background it rejects and how robust it is to changes in the simulation.",
  },
  {
    id: "tracker",
    theme: "detector",
    term: "Tracker",
    text: "The innermost part of the detector, which records the paths of charged particles. A magnetic field bends those paths, and the amount of bending tells each particle's momentum: the straighter the path, the larger the momentum. Like judging a skater's momentum from how wide their turns are.",
  },
  {
    id: "training-data",
    theme: "machine-learning",
    term: "Training data",
    text: "The examples a neural network learns from. Here those are simulated jets, each labelled top or not top, and each carrying a weight that says how much it counts. The tests are always done on separate jets the network never saw.",
  },
  {
    id: "transverse-momentum",
    theme: "collider",
    term: "Transverse momentum",
    text: `How much momentum a particle or jet carries sideways, away from the beam line. It is the standard measure of how energetic a jet is. Jets in this study range from ${setup.pt_lo.d} to ${setup.pt_hi.d} GeV.`,
  },
  {
    id: "ufo",
    theme: "detector",
    term: "Unified Flow Objects (UFO)",
    text: "The building blocks ATLAS uses for jets in this dataset. Each one combines what the tracker and the calorimeter saw, using whichever is more precise for that kind of particle. To the network, they are the jet's particles.",
  },
  {
    id: "w-boson",
    theme: "particles",
    term: "W boson",
    text: "A heavy particle that carries the weak force, one of the four basic forces of nature. It lives very briefly and often decays into a pair of quarks. When a top quark decays fully into quarks, as in the jets studied here, the W boson supplies two of the jet's three energetic cores.",
  },
];

export const ENTRY = Object.fromEntries(GLOSSARY.map((e) => [e.id, e]));
export const firstSentence = (text: string) => text.match(/^.*?[.?!](\s|$)/)?.[0].trim() ?? text;

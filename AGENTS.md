# Agent rules

- Read docs/SPEC.md and docs/DECISIONS.md before any work.
- Never run git commit, push, or anything that changes git history. Rawad does all git.
- Keep code small and plain, with short comments that read like a person wrote them. Report line counts for new or changed files. Ask before adding anything over ~200 lines or any new dependency.
- Testing stays light. Mandatory checks: the RQ1 reproduction numbers, and that the uncertainty code matches the official ATLAS procedure on a fixed set of saved predictions.
- Never train on systematic-variation sets.
- Apply the training weight to every jet's loss contribution.
- Do not copy code from the COMETA tutorial notebook.
- Do not write new markdown files unless asked. Put findings in your report, and propose edits to SPEC/DECISIONS rather than making them.
- Never claim "first", hardware validity or physics-analysis-grade uncertainties.
- Large data lives outside the repo (path in an env var). Do not commit data, checkpoints or predictions.
- End every task with a short report: what changed, line counts, commands run, numbers produced, open questions.
- Use any available skill when it fits the step (for example the humanizer skill on prose
you write, or a documentation or build skill when one applies). Say which skill you used
in your report. Do not install new skills or plugins without asking.
- Keep testing light, but never ship code you have not run.
- The work must be correct and careful. It must also look like one person wrote it by hand.

- Write the least code that does the job well. Quality is not line count. A reviewer
  should be able to read a change in one sitting.
- Before adding a file, function or option, check whether existing code already does it.
  Extend what is there instead of writing a parallel version.
- No speculative generality, no unused parameters, no code kept "just in case",
  no helper that has one caller and a long name.
- Prefer a short loop to a clever abstraction. Prefer one file to three.
- Comments are rare and sound like a person: say why a thing is done, or what
  surprised you. No comment that repeats the code, no section banners, no
  "Step 1 / Step 2" narration, no docstring on every function.

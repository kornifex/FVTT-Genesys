## Where things are

Edit the sources: `dist/system.json` and `dist/lang/*.json` are built from `yaml/`.

- Manifest: `yaml/system.yml`. Translations: `yaml/lang/en.yml` (the reference), `fr.yml`, `es.yml`.
- Sheets and prompts: Vue components in `src/vue/`. Chat cards and other Handlebars templates: `public/templates/`. Styles: `src/scss/`, the Palette in `src/scss/vars/colors.scss`.
- Agent docs: `docs/agents/`; the UI conventions are in its `code-style.md`. Domain terms, with their French names: `GLOSSARY.md`. Decisions: `docs/adr/`.
- e2e scenarios: `e2e/scenarios/<domain>.ts`, a large one's parts in `e2e/scenarios/<domain>/`; the harness: `e2e/README.md`.

## Agent skills

### Issue tracker

Issues live in GitHub Issues on kornifex/FVTT-Genesys; use the `gh` CLI with `-R kornifex/FVTT-Genesys`. Before creating, triaging or answering an issue, read `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`), as GitHub labels. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Code style

Before writing code, a commit or a pull request, read `docs/agents/code-style.md`.

### Releases

Before a release step (the welcome message, `e2e:all` on the release PR, the release notes) or a change to the version, the changelog or the release workflow, read `docs/agents/releasing.md`.

# TRMNL plugins

Community source for TRMNL plugins maintained by Charles Bine. Bug reports,
layout improvements, and pull requests are welcome.

[Support and feature requests](https://github.com/charlesbine/trmnl-plugins/issues)
· [Contribution guide](CONTRIBUTING.md)

| Plugin | Recipe | Source status | License |
| --- | --- | --- | --- |
| [Better Battery](better-battery/) | [Install](https://trmnl.com/recipes/217763) | Maintained revision of the published plugin | CC-BY-4.0 |
| [LLM Benchmark Leaders](llm-benchmark-leaders/) | [Install](https://trmnl.com/recipes/101445) | Published leaderboard with portability fixes | CC-BY-4.0 |
| [OpenRouter Drops](openrouter-drops/) | Not yet published as a recipe | New model listings, filtering and cost comparisons | MIT |
| [OpenRouter Spend](openrouter-spend/) | Not yet published as a recipe | API key budgets and optional model, key, and token history | MIT |
| [Weather Window](weather-window/) | Not yet published as a recipe | Illustrated scenes with local weather and configurable window frames | MIT |
| [AI Prompt Frame](prompt-frame/) | Not yet published as a recipe | Scheduled prompts rendered as briefs, charts, tables, and image cards | MIT |
| [Space Terminal](space-terminal/) | Not yet published as a recipe | Seven procedurally generated screens from a fictional spaceport | MIT |

Each folder is a normal `trmnlp` project with `src/`, `.trmnlp.yml`, tests,
and its own README. Account-specific plugin IDs and credentials are omitted.
Source exports were retrieved on November 6, 2026. The maintained revisions
here can be ahead of the hosted recipes; each module documents that boundary.

## Screenshots

Screenshots show the maintained source. Better Battery uses a sample 85%
charge; model data was captured from public feeds on November 6, 2026.
Each module README also shows an alternate theme or setting.

### Better Battery

![Better Battery — X full screen](better-battery/images/full.png)

### LLM Benchmark Leaders

![LLM Benchmark Leaders — OG full screen](llm-benchmark-leaders/images/full.png)

### OpenRouter Drops

![OpenRouter Drops — X full screen](openrouter-drops/images/full.png)

### OpenRouter Spend

![OpenRouter Spend — Models preset on X with demo data](openrouter-spend/images/full.png)

### AI Prompt Frame

![AI Prompt Frame — OG full screen with sample chart data](prompt-frame/images/full.png)

## Development

Install [Docker](https://docs.docker.com/get-docker/) and optionally
[just](https://github.com/casey/just). The runtime, renderer, linter and browser
test engine come from the official `trmnl/trmnlp` image.
The `just` commands and CI read the same image digest from
[`.github/trmnlp/Dockerfile`](.github/trmnlp/Dockerfile). Dependabot checks
TRMNL's `latest` tag daily at 06:23 UTC and opens a pull request when the digest
changes. The plugin suites run on the proposed image before merge.
Set `TRMNLP_IMAGE` to try another release locally.

From the repository root:

```sh
just lint openrouter-drops
just test openrouter-drops
just build openrouter-drops
just serve openrouter-drops
```

The same commands work for the other module names in the table. Preview is at
http://localhost:4567. Builds appear in the module's ignored `_build/` folder.
Tests mock remote feeds and write a screenshot report to its ignored `report/`
folder. No TRMNL account or API key is required for linting or mocked tests.

Every module runs the official `a publishable recipe` examples in the pinned
TRMNLP image. To run just those examples, use `just publishability openrouter-drops`
(requires `jq`) and open `openrouter-drops/_build/publishability/index.html`.
CI also measures rendered content on TRMNL X in Firefox. Each recipe checks
its visible rankings, measures text sizes, or compares
artwork and chart bounds with the available panel. Use populated fixtures for
these checks so an empty state cannot pass for a populated screen. Open the
screenshot report when reviewing spacing, legibility, and composition.
For before-and-after examples, see the [TRMNL X layout comparisons](docs/images/trmnl-x-review.png)
and [compact dashboard comparisons](docs/images/trmnl-x-mashups.png).
See the [TRMNLP testing guide](https://github.com/usetrmnl/trmnlp/blob/main/docs/testing.md#publishable-recipe).

For a private plugin you own that is unsubmitted or unlisted, choose
**Publish plugin → Ask trmy**. TRMNL reviews the hosted version and emails
you a link to its screenshot findings. See
[TRMNL’s review instructions](https://help.trmnl.com/en/articles/17698472-get-a-trmy-review-before-you-submit-a-recipe).

Without `just`, run the official CLI directly:

```sh
image=$(awk '/^FROM / { print $2 }' .github/trmnlp/Dockerfile)
cd openrouter-drops
docker run --rm -v "$PWD:/plugin" "$image" lint
docker run --rm -v "$PWD:/plugin" "$image" test --report report
docker run --rm -v "$PWD:/plugin" "$image" build --png
```

## Contributions and releases

See [CONTRIBUTING.md](CONTRIBUTING.md) for tests, screenshots and pull requests.
CI discovers modules from `*/src/settings.yml` and requires a passing official
recipe example in each browser report. It runs without account credentials.
Merging a pull request does not change a hosted recipe; releases are imported
and verified separately by the maintainer.

For a new personal installation, upload a module's files as a private plugin
or authenticate with `trmnlp` and push your own copy. See TRMNL's
[local development guide](https://github.com/usetrmnl/trmnlp).

## Licenses and data

Repository tooling, OpenRouter Drops, OpenRouter Spend, and AI Prompt Frame use
the [MIT license](LICENSE).
Better Battery and LLM Benchmark Leaders retain their published CC-BY-4.0
license, provided in each module folder. Preserve author and license notices
when contributing or redistributing those modules.

API data, model names, benchmark results and third-party services remain the
property of their respective owners. Test fixtures retain only public factual
metadata; OpenRouter descriptions are original sample text written for tests.

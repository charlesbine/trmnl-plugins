set shell := ["bash", "-eu", "-o", "pipefail", "-c"]
image := env_var_or_default("TRMNLP_IMAGE", trim_start_match(trim(read(justfile_directory() / ".github/trmnlp/Dockerfile")), "FROM "))

default:
    @just --list

lint module:
    docker run --rm -v "{{justfile_directory()}}/{{module}}:/plugin" "{{image}}" lint

test module:
    docker run --rm -v "{{justfile_directory()}}/{{module}}:/plugin" "{{image}}" test --report report
    docker run --rm -v "{{justfile_directory()}}/{{module}}:/plugin" --entrypoint sh "{{image}}" -c 'if ls tests/*_test.js >/dev/null 2>&1; then node --test tests/*_test.js; fi'

# Run just the official recipe examples and save their screenshot report.
publishability module:
    docker run --rm -v "{{justfile_directory()}}/{{module}}:/plugin" "{{image}}" test tests/plugin_spec.rb --example 'a publishable recipe' --report _build/publishability
    jq -e 'any(.examples[]; .status == "passed")' "{{justfile_directory()}}/{{module}}/_build/publishability/report.json" > /dev/null

build module:
    docker run --rm -v "{{justfile_directory()}}/{{module}}:/plugin" "{{image}}" build --png

serve module port="4567":
    docker run --rm -p "127.0.0.1:{{port}}:{{port}}" -v "{{justfile_directory()}}/{{module}}:/plugin" "{{image}}" serve --bind 0.0.0.0 --port "{{port}}"

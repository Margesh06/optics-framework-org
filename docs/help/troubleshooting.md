---
title: Troubleshooting
summary: Fix the most common problems with installing, configuring and running Optics.
---

Problems are grouped by when they happen and named by the message Optics prints, so you can search this page for the words on your screen. Start with `optics doctor <project>`, which finds many of these for you. For messages with a code such as `E0201`, see [Error codes](/docs/reference/errors).

## Installing

### `optics: command not found` {#command-not-found}

Your shell can't find the `optics` command. The installer adds it to your PATH, but only new terminals pick that up.

Open a new terminal. If it still fails, add `~/.optics/bin` to your PATH, as the installer printed. With pip, activate the virtual environment you installed into.

### Optics needs Python 3.12 or newer {#python-version}

Optics runs on Python 3.12 and later. pip on an older Python reports that no matching version of `optics-framework` exists.

Check with `python3 --version`, then install a current Python from [python.org](https://www.python.org/downloads/) or use the installer, which sets up its own environment. See [Install Optics](/docs/get-started/install).

### "Cannot start": Optics could not load one of its dependencies {#cannot-load-dependencies}

Every command stops with a red panel because a package Optics needs is missing or broken. This usually follows a partial upgrade or a package installed into the wrong environment.

Run the reinstall command shown in the panel, for example `pip install --force-reinstall optics-framework`. It matches the way you installed Optics.

### `optics setup` refuses to install {#setup-refuses}

`optics setup` and `optics quickstart` won't install engines into environments that another tool manages: Conda, pipx, `uv tool`, and project environments run by uv, Poetry, PDM or Pipenv. They also refuse a system Python marked as externally managed.

Run the command the message suggests, such as `pipx inject optics-framework …` or `poetry add …`. Or install Optics into a plain virtual environment, where `optics setup` works. See [Where installs are refused](/docs/reference/engines#where-installs-are-refused).

### EasyOCR fails under Conda {#easyocr-conda}

EasyOCR and Optics need different major versions of NumPy under Conda, so they can't share a Conda environment.

Use the installer or a standard `venv` instead of Conda.

### "The Optics MCP server needs the mcp extra" {#mcp-not-installed}

`optics mcp` stops with this panel when the `mcp` extra is not installed. The `all` bundle leaves the MCP server out.

```shell
$ optics setup --install mcp
```

The install scripts include it. See [MCP server](/docs/reference/mcp#install).

### "Operation not permitted" for a project or venv in Documents on macOS {#macos-operation-not-permitted}

macOS protects the Documents, Desktop and Downloads folders. Each app must get access to them. When the app that runs your shell does not have access, Python cannot read `pyvenv.cfg` and stops with `PermissionError: [Errno 1] Operation not permitted`. Access can stop while the terminal runs.

Make a new virtual environment outside these folders, for example in your home folder, and install Optics in it again. Do not move the old one: a virtual environment does not work at a different path. The installer puts Optics in `~/.optics`, outside these folders. Or give the app that runs your shell access in **System Settings > Privacy & Security > Files & Folders**, then open a new shell.

## Setting up a project

### "Cannot start: E0104": No driver enabled in …/config.yaml {#no-driver-enabled}

No entry under `driver_sources` has `enabled: true`, and the test cases use a keyword that needs a driver. Optics also prints this when it could not read `config.yaml` at all, for example because of a YAML syntax error, and fell back to defaults. A value of the wrong type stops the run with `Cannot start: E0501` instead, and the message names the setting, such as `ai_self_heal: Input should be a valid boolean`. A suite that uses only [flow control keywords](/docs/reference/keywords/flow) needs no driver.

- Run `optics doctor <project>`. Its `config: file` row shows whether the file parses.
- Set `enabled: true` on one driver, or run `optics configure <project>` to write a working config.
- Check indentation: each engine is a list item, as in `- appium:` followed by its settings indented below.

### "Cannot start: E0501": Missing required files in …: test_cases, modules {#missing-required-files}

Optics finds files by their header row, not their names, and found no test cases file or no modules file.

Check the first line of each file: `test_case,test_step` for test cases and `module_name,module_step,param_1,…` for modules. Case does not matter. A spreadsheet app can add an invisible character to the first cell when it saves as "CSV UTF-8", so save as plain CSV. See [How Optics finds your files](/docs/reference/files#how-optics-finds-your-files).

### "Cannot start: E0102": No Appium server reachable at … {#no-appium-server}

Before a run, `optics execute` checks that the Appium server answers at the `url` in `config.yaml`. Nothing is listening there. The report `junit_output.xml` shows each test case as `ERROR` with the same message.

Start the server in another terminal with `appium`, then run again. For a desktop app, check that the Appium service of the Host runs: see [Check that Appium runs](/docs/platforms/desktop#check-that-appium-runs). If the server runs on another port or machine, fix `url` under `driver_sources`. On Android, the same panel appears when `adb` isn't installed or no device is connected; check with `adb devices`.

### "Cannot start: E0102": No Selenium/WebDriver server reachable at … {#selenium-not-reachable}

No Selenium server answers at the `url` in `config.yaml`. The report `junit_output.xml` shows each test case as `ERROR` with the same message.

Start one, for example with Docker: `docker run -d -p 4444:4444 selenium/standalone-chrome`. Check that `url` in `config.yaml` points to it, usually `http://localhost:4444/wd/hub`.

### "Selenium capabilities not found in config" {#selenium-capabilities}

The Selenium driver needs a `browserName` under `capabilities`. `optics configure` writes `capabilities: {}` for Selenium, which can't start, and `optics doctor` doesn't catch it.

Add `browserName: chrome` or `browserName: firefox` under `capabilities`. Those are the only two browsers the Selenium driver supports. See [config.yaml examples](/docs/reference/config#examples-by-platform).

### `E0104` Appium capabilities not found or unsupported platform {#appium-capabilities}

The Appium driver needs non-empty `capabilities` with a `platformName` of `Android`, `iOS`, `TizenTV`, `LGTV`, `Mac`, `Linux` or `Windows`. A desktop session also needs `app` or `appName`. See [Write config.yaml](/docs/platforms/desktop#write-config-yaml).

Fill in the capabilities for your platform. Run `optics configure <project>` to answer a few questions instead of writing them by hand. See [Error codes](/docs/reference/errors#e01-driver-and-session).

### YAML test cases load nothing {#yaml-test-cases}

A YAML file with `test_cases:` at the top is recognized as a test cases file but loads no tests. The run then stops with "Cannot start: E0702" and the text "No test cases to run". Section names in YAML suites are exact.

Use `Test Cases:`, `Modules:` and `Elements:`, with that capitalization and spacing. See [Section names are exact](/docs/create/yaml#section-names-are-exact).

### My config.yaml changes have no effect {#config-ignored}

Optics ignores keys it doesn't know, so a typo such as `driver_source` is skipped without a warning. If your project folder holds more than one YAML file with `driver_sources` and `elements_sources`, `optics execute` uses the last one it finds, which may not be the one you edited.

Check the spelling against [config.yaml](/docs/reference/config#top-level-keys). Keep one config file per project; to switch targets, copy a different file into place. See [Run the same suite on different devices](/docs/create/organise#run-the-same-suite-on-different-devices).

## Finding elements

### "${name} is not defined in the project's elements" {#element-not-found-name}

A step uses `${name}`, and no elements file defines `name`. The step fails with `E0201` before Optics looks at the screen.

- Add a row for `name` to `test_data/elements.csv`, and check the spelling and case.
- If an `Invoke API` `extract` creates the value, check that an earlier call ran and passed. A call that fails leaves its `extract` names undefined. `optics dry_run` needs no row for an `extract` name. See [Dry runs](/docs/advanced/variables#dry-runs).
- If every name fails, check that the elements file starts with `Element_Name,Element_ID` and that you saved it as plain CSV.

### "… is not on the screen" {#e0201}

Optics looked for the element every way it could and didn't find it on the current screen. The reason names the element and each value that Optics looked for, such as `login_button is not on the screen. Looked for '//button[@id='login']' and 'Sign in'. [E0201]`.

- Check the value against the screen. In `optics live`, try it with `assert_presence` and see whether it's found.
- If the reason ends with `it is not valid XPath 1.0`, correct the XPath. Each `[` and `(` needs its `]` and `)`, and each quote needs its closing quote.
- If the element appears late, put `Assert Presence` before the step. Actions don't wait.
- For text drawn inside images, enable a [text detection engine](/docs/elements/text-and-images#turn-on-ocr) and a screenshot source.
- Add fallback values, so a second way can take over when the first breaks.
- Open `execution_output/failed_steps_elements.json`. It lists the elements that were on screen when the step failed.

See [`E0201` and `X0201`](/docs/reference/errors#e02-elements).

### "OCR is off, so text that shows only in images was not searched" {#ocr-not-tried}

The step did not find the element in the UI tree. Optics did not read the screenshot, because no OCR engine is enabled.

If the text is in the UI tree, fix the value. If the text is drawn inside an image, [turn on OCR](/docs/elements/text-and-images#turn-on-ocr).

### A text value is treated as an XPath or CSS selector {#text-looks-like-locator}

Optics decides what a value is from how it looks. Text that starts with `(` or `/`, or contains `[` and `]`, is read as an XPath or CSS selector: `(optional)`, `Price [USD]`, `.com`.

Put `text=` in front to force text, for example `text=(optional)`. See [Choose the kind of value](/docs/elements/define#choose-the-kind-of-value).

### `id:` values fail {#id-locators}

Optics turns `id:login` into one XPath that matches the id on each platform: `@id` on the web and on a desktop, `@resource-id` on Android with or without the `<package>:id/` part, and `@name` on iOS. If the step fails with `E0201`, no element on the screen has that id.

Check the id in the page source or in Appium Inspector. A value with nothing after `id:` fails with `E0205`. See [Choose the kind of value](/docs/elements/define#choose-the-kind-of-value).

### Assert Presence with several elements fails {#assert-presence-commas}

Assert Presence, Assert Visibility and Validate Screen separate elements with `|`, not commas. In a CSV, a comma starts a new cell, so the second element becomes the timeout and the step fails with `invalid literal for int() with base 10`.

Write `Assert Presence,Welcome|Picked for you,20`. See [Check several elements at once](/docs/reference/keywords/verification#check-several-elements-at-once).

### Images aren't found {#images-not-found}

Image values refer to a picture by file name, and Optics searches the whole project folder for it.

- Use the file name only (`cart_icon.png`), not a path.
- Keep the picture inside the project folder, and give every picture a unique file name. Two files with the same name in different folders replace each other.
- Use `.png`, `.jpg`, `.jpeg` or `.bmp`. Other formats aren't treated as images.
- Enable `templatematch` under `image_detection` and a screenshot source under `elements_sources`.

- Cut the template again on the same device and at the same resolution as the test run.

See [Capture a good template](/docs/elements/text-and-images#capture-a-good-template).

### OCR is slow on the first run {#ocr-slow}

EasyOCR downloads its models the first time it runs, and loads them at the start of every run. The first run can take minutes on a slow connection.

Let the first run finish once; later runs reuse the download. To make OCR faster in general, list UI tree sources before screenshot sources and use an [area of interest](/docs/elements/area-of-interest). See [Speed things up](/docs/elements/text-and-images#speed-things-up).

### The wrong match is tapped {#wrong-match}

The same text or picture appears more than once on screen, and Optics took the first match.

Add `index=1` to pick the second match, counting from 0, or narrow the search with an [area of interest](/docs/elements/area-of-interest). See [Pick one of several matches](/docs/elements/define#pick-one-of-several-matches).

## Running tests

### "'X' is not a keyword. Did you mean …" {#keyword-not-found}

A module step names a keyword that doesn't exist, usually because of a typo. Optics suggests the closest real name.

Fix the spelling. Case and spaces don't matter, so `Press Element` and `press element` both work. Run `optics list` to see every keyword.

### A module that calls another module reports "is not a keyword" {#nested-module}

A module step that names another module is read as a keyword name.

Call the other module with `Execute Module`: `Checkout,Execute Module,Sign In`. See [Execute Module](/docs/reference/keywords/flow#execute-module).

### "Cannot start: E0702": include matches no test case {#invalid-selection}

A name in `--include`, `--exclude` or the `include` and `exclude` lists of `config.yaml` matches no test case. Optics also stops when no test case is left to run. The exit code is `3`, and Optics writes no report.

Read the suggestion and the list of available test cases in the panel. Matching ignores case and uses `*` and `?` as wildcards. See [Pick test cases](/docs/reference/cli#pick-test-cases).

### The run stopped, and the report shows ERROR and NOT_RUN {#run-stopped}

Someone pressed [[Ctrl]]+[[C]] (exit code `130`), or the CI system sent SIGTERM (exit code `143`). Optics stops at once and still writes `junit_output.xml`. The test case in progress is `ERROR`. The test cases that did not start, and Suite Teardown, are `NOT_RUN`.

Run the suite again. A CI job that you cancel on purpose gives the same result. See [What each outcome writes](/docs/run/results#what-each-outcome-writes).

### A test stops and waits {#test-waits}

Check whether the app waits for input or is still loading. Put `Assert Presence` on an element of the next screen before the next action.

### Test cases end as ERROR with `E0106` {#session-lost}

The driver session ended during the run. The Appium or Selenium server stopped, or it dropped the session. The test case in progress and each later test case is `ERROR` in the report. Optics does not reconnect.

Find out why the server stopped, start it again, and run the suite. See [`E0106`](/docs/reference/errors#e01-driver-and-session).

### Enter Text or Press Element acts before the page loads {#actions-dont-wait}

Action keywords act on the screen as it is at that moment. They don't wait for a page or screen to finish loading, so they fail or act on the wrong screen.

Put `Assert Presence` before the action, which waits up to 30 seconds by default: `Search,Assert Presence,${search_bar},15`. Use `Detect And Press` for pop-ups that may or may not appear. See [Action keywords don't wait](/docs/reference/keywords/#action-keywords-dont-wait).

### Condition fails with `E0403` {#condition-numbers}

A value that reads as a number compares with a number as a number, so `${count} > 5` works. The step fails with `E0403` when the value is not a number, such as `abc > 5`, or when you put `${name}` in quotes. Write `${status} == 'ready'`, not `'${status}' == 'ready'`. See [Compare numbers](/docs/reference/keywords/flow#compare-numbers).

### "invalid literal for int() with base 10" {#invalid-literal-int}

A parameter that must be a whole number got something else. Two causes are common: a timeout or count with a decimal point, such as `2.5`, and an empty cell. Empty cells are dropped, so the values after them shift left into the wrong parameter.

Use whole numbers. To skip a parameter, name the next one instead of leaving a gap: `Press Element,${sign_in},index=1`.

### A test runs as setup or teardown {#per-test-setup}

A test case with "setup" or "teardown" in its name, such as *Setup wizard works*, runs before or after every other test case.

Remove those words from the name. See [Setup and teardown](/docs/reference/files#setup-and-teardown).

### Every step takes about 10 seconds on Appium {#appium-slow-steps}

Appium waits for the app to be idle before each step. An app with animations or a video is never idle, so each wait runs to its limit. Optics sets this limit to 1 second.

To remove the wait, set it to 0 in the Appium capabilities:

```yaml title="config.yaml"
capabilities:
  appium:settings:
    waitForIdleTimeout: 0
```

See [Appium capabilities](/docs/reference/config#appium-capabilities).

### A test step runs nothing {#step-runs-nothing}

A test case step that names a keyword instead of a module passes without doing anything.

List modules in `test_cases.csv`, and put keywords inside modules in `modules.csv`.

### Validate Screen never fails {#validate-screen}

Validate Screen returns false when it finds nothing, but it does not fail the step.

To fail on a missing element, use Assert Presence. To fail on wrong text, use `Assert Text,<element>,<expected text>`. See [Keywords that never fail a step](/docs/reference/keywords/#keywords-that-never-fail-a-step).

### Screenshots are missing from a custom output folder {#output-folder-missing}

When you set `execution_output_path` yourself, Optics doesn't create the folder. Results and logs create it, but screenshots fail to save without a warning.

Create the folder before the run. See [config.yaml](/docs/reference/config#top-level-keys).

### "cannot take these params" {#cannot-take-these-params}

A step does not give its keyword the parameters that it takes. `optics dry_run` and `optics execute` fail the step with E0403:

```terminal
╭────────────────────────────────── Failures ──────────────────────────────────╮
│ Shopper can sign in › Sign In › Press Element                                │
│ Press Element cannot take these params: missing a required argument:         │
│ 'element'                                                                    │
│ Run 'optics list Press Element' to see its params.                           │
╰──────────────────────────────────────────────────────────────────────────────╯
```

Run the command in the hint. It prints the parameters in column order: `param_1` is the first column after `module_step`. Then fix the row:

- `missing a required argument`: add the value in its column.
- `too many positional arguments`: remove the extra cells.
- `multiple values for argument`: a value in a column and the same parameter as `name=value` collide. Keep one of them.

### "The elements file has Element_Name but no Element_ID column" {#no-element-id}

The header of an elements file must be `Element_Name,Element_ID`. A header such as `Element_Name,Element_Locator` stops the run before a session starts, with a `Cannot start: E0503` panel that names the file. Rename the column to `Element_ID`. More values go in `Element_ID_2`, `Element_ID_3` and so on. See [Elements](/docs/reference/files#elements).

### `optics dry_run` fails without a device {#dry-run-needs-engines}

A dry run doesn't tap or type, but it still starts the engines in `config.yaml`. Every enabled engine must be installed, a driver must be enabled, and its settings must be valid.

Install the engines with `optics setup --install <name>`, and run `optics doctor <project>` to find what's missing. You don't need a device or a running Appium server for a dry run.

## optics live

### "optics live supports exactly one enabled driver" {#live-one-driver}

`optics live` drives one target at a time, and your `config.yaml` enables more than one driver.

Set `enabled: false` on every driver except the one you want.

### "optics live needs a config.yaml with an enabled driver and elements source" {#live-needs-config}

`optics live` found no config file in the folder. Without a folder argument, it uses the current folder.

Run it from your project folder, or pass the folder: `optics live my-project`. Live has no built-in defaults.

### "No enabled source in config.yaml's elements_sources" {#live-no-element-source}

Live needs at least one element source enabled.

Enable the sources for your driver, such as `appium_find_element`, `appium_page_source` and `appium_screenshot`.

### Every step fails with "run `launch_app` first" {#live-launch-app}

The app didn't open when the session started, so no keyword can run (`E0101`).

Check the server and device with `optics doctor <project>`, then type `launch_app` and read its error.

### `[E0901]` Named element is not defined in this project {#live-e0901}

You typed `${name}`, and no elements file in the project defines it.

Add the name to `test_data/elements.csv`, or type the value directly. Run `/elements` to see the names live found.

### "Unknown keyword: … Keywords use snake_case" {#live-unknown-keyword}

Live didn't recognize the first words you typed as a keyword.

Check the spelling and the suggestion in the message. Press [[Tab]] to complete names, or [[Ctrl]]+[[K]] to browse them.

### `/save` prints "Usage: /save <test_case> <module_name>" {#live-save-usage}

`/save` takes exactly two names, and names can't contain spaces.

Use underscores: `/save Checkout Sign_In`. Rename them in the CSV files afterwards if you like.

### Find the session log {#live-log}

Live writes a full log to `logs/optics_live_<time>.log` in the project folder, and prints its path when you quit. Attach it when you [report a problem](/docs/help/#ask-a-question-or-report-a-bug).

## AI features

### "No LLM engine is enabled" {#no-llm-engine}

You pressed [[Ctrl]]+[[N]] in `optics live`, and `config.yaml` has no enabled `llm_models` entry.

Add one, then restart `optics live`:

```yaml title="config.yaml"
llm_models:
  - gemini:
      enabled: true
```

Use `openai` or `anthropic` for those providers. See [Describe a test in plain English](/docs/create/describe#before-you-begin).

### `E0601`: the LLM engine requires an optional dependency {#llm-not-installed}

An engine is enabled under `llm_models`, but its extra isn't installed. The message names the engine.

Install it by that name, for example `optics setup --install openai`.

### `E0601`: the LLM engine needs a model or a key {#llm-not-configured}

The `openai` and `anthropic` engines have no default model, so set `capabilities.model`. The `openai` engine also stops when it finds no key and no `url`: set `capabilities.api_key`, `OPENAI_API_KEY`, or the variable you named in `api_key_env`. See [llm_models](/docs/reference/config#llm-models).

### `E0801` or authentication errors from the model {#llm-auth}

The model provider rejected the request, usually because the key is missing, wrong or out of quota, or the model name is wrong.

Set your engine's key in `capabilities.api_key`, or in the terminal you run Optics from (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, or the variable in `api_key_env`). Then check your quota with the provider. See [Environment variables](/docs/reference/cli#environment-variables).

### AI self-heal does nothing {#self-heal-inactive}

Self-heal needs `ai_self_heal: true`, an enabled `llm_models` entry, the AI engine, a key, and a screenshot source. If any is missing, Optics logs "AI self-heal enabled but no usable LLM" or skips self-heal without a message.

Check each item in [Turn it on](/docs/elements/self-heal#turn-it-on). Self-heal only helps steps that find and act on an element; Assert Presence and other checks never self-heal.

### A plain-English instruction stops before it's done {#ai-run-stops}

Each instruction stops after 15 steps, after 3 failed steps in a row, or after 3 taps, swipes or scrolls in a row that are not checked ("Repeated gesture/coordinate actions did not reach the goal"). It also stops when 4 actions in a row do not change the screen ("No progress: the screen did not change after repeated actions.").

Break the goal into smaller instructions, and use the words shown on screen. See [Write goals the model can finish](/docs/create/describe#write-goals-the-model-can-finish).

## Desktop apps

### A desktop session fails with E0104: "needs its app when it starts" {#desktop-no-app}

The capabilities name no app. Without one, the driver would attach to the app in front, which can be your terminal. Set `app` to start the app, or `appName` to attach to an app that runs. See [Write config.yaml](/docs/platforms/desktop#write-config-yaml).

### Keys or clicks fail with "did not come to the front" {#desktop-not-frontmost}

The driver tried to bring your app to the front, but a different window stays in front, for example a system alert. The driver sends no keys or clicks, because they can go to that window. Close that window, then run the step again.

### Nothing works on macOS after the setup script {#desktop-mac-permissions}

Appium needs the Accessibility and Screen & System Audio Recording permissions. The setup script names the app or Node.js that gets them, and opens the panes of the missing permissions. Give the permissions to that app or Node.js, not to your terminal. Then restart Appium with `launchctl kickstart -k gui/$(id -u)/appium-xa11y`. To see the missing permissions, run `curl -s http://127.0.0.1:4723/xa11y/status`. See [Give the permissions](/docs/platforms/desktop#give-the-permissions-macos-only).

### The setup script stops with "port 4723 is in use" {#desktop-port-in-use}

A different process holds the Appium port, for example an Appium that you started yourself. The setup script, `host.sh run` and `host.ps1` stop before they start Appium, and the message names that process. Stop that process, or run the setup script again with `--port <port>`, or `-Port <port>` on Windows. Then use that port in `url` in `config.yaml`.

### A desktop session fails with "cannot start a session with platformName" {#desktop-wrong-host}

The `platformName` in `config.yaml` is not the OS of the Host. A Host starts sessions only for its own OS, and Optics shows `E0102` with the OS of the Host in the message. Set `platformName` to that OS. If you use a tunnel, make sure that `url` goes to the Host, not to a local Appium. `curl -s <url>/xa11y/status` gives the `platformName` of the Host. See [Use a Host on a different computer](/docs/platforms/desktop#use-a-host-on-a-different-computer).

### Go Back fails with E0105 on a desktop {#desktop-go-back}

Go Back and Get App Version work only on phones. On a desktop, press the app's key combination with Press Keycode, for example `Press Keycode,cmd+[`. See [Keywords that differ on a desktop](/docs/platforms/desktop#keywords-that-differ-on-a-desktop).

## Web and Playwright

### The Playwright browser isn't installed {#playwright-browser-missing}

`optics doctor` shows ⚠️ on the `playwright browser` row, or Playwright fails to launch Chromium.

Run `optics setup --install playwright` again. It downloads the Chromium build Playwright needs.

## CI

### Every step passes, but the run fails with `on-screen-error-detection` {#ci-on-screen-error}

When your project has an [error definitions file](/docs/run/error-detection), Optics checks the final screen for known error messages in `optics execute`. A match adds a failing test case named `on-screen-error-detection` to `junit_output.xml` and to the summary in the terminal. The exit code is `1`.

Open `execution_output/detected_errors_<session>.json` to see which message matched. Fix the app, or the definition if it matched by mistake.

### `optics doctor --check` passes even with a broken config {#doctor-check-no-folder}

Without a folder, doctor checks your machine but not any `config.yaml`, so `--check` can't fail on config problems.

Always pass the project: `optics doctor ./my-project --check`.

### The preflight fails in CI {#ci-preflight}

Your CI starts the Appium or Selenium server in a way the preflight check can't reach, or starts it after Optics.

Wait for the server before running Optics. If you know that it is reachable, set `OPTICS_SKIP_PREFLIGHT=1` to skip the check. When the check fails, the report shows each test case as `ERROR` with code `E0102`.

### `junit_output.xml` is cut short {#junit-truncated}

On long runs, Optics may stop before every result is written.

Set `OPTICS_EVENT_DRAIN_TIMEOUT_S` to a higher value, such as `10`. See [Environment variables](/docs/reference/cli#environment-variables).

### CI logs are full of progress output {#ci-logs}

The live result tree redraws itself, which clutters CI logs. Optics shows the tree only on a terminal. When the output is not a terminal, as in most CI systems, Optics prints one line per step and sends logs to stderr.

If your CI runs Optics in a terminal, add `--output plain`: `optics execute my-project --output plain`. Do not add `--no-use-printer`: it shows no progress at all. Set `file_log: true` to keep full logs as build artifacts. See [Choose the output](/docs/reference/cli#choose-the-output).

### `--runner pytest` fails {#runner-pytest}

The pytest runner needs the `pytest-cov` package, which Optics doesn't install.

Use the default runner by leaving out `--runner`. To run tests under pytest, generate pytest code with [`optics generate`](/docs/advanced/generate) instead.

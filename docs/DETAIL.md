# Prompt Enhancer

Adds one **Enhance** button to the message composer toolbar. Clicking it opens a **Prompt workbench** that rewrites your current draft with the session's selected model and suggests existing skills and plugins — from your local skills, installed or official plugin bundles, and the configured plugin market — or drafts a ready-to-send request to create a new skill or plugin when nothing fits. The rewrite is written back into the composer; **nothing is sent and nothing is installed automatically**.

![The Enhance button and Prompt workbench above the composer](preview.svg)

## Where it appears

| Location | What it does |
| --- | --- |
| Message composer toolbar, immediately to the left of the submit action | Click **Enhance** to open the workbench. While the model works, the button becomes **Cancel** with a pulsing star. |

The workbench opens as a floating panel above (or below) the composer, 440 px wide and clamped inside the viewport. It is a non-modal dialog: clicking outside closes it when idle, `Escape` closes it, and during a request `Escape` cancels the request. It contains two numbered sections: **01 Rewritten prompt** and **02 Worth a look**.

## How it works

1. Type a prompt in the composer. The button stays focusable; when the draft cannot be enhanced, clicking it opens the workbench with a short explanation instead of sending anything.
2. Click **Enhance**. Your draft stays in the input box while one request runs. The host rewrites the draft and, in parallel, gathers a compact catalog of available skills, installed/official plugin bundles, and plugin-market entries. It then makes one more model call to pick up to three relevant recommendations (existing items, or new-item proposals if nothing fits).
3. When the rewrite arrives, it replaces the draft text as a single undoable edit if the draft is unchanged. **Nothing is sent.** The panel shows the rewritten prompt, its write-back status, and **Write to input** if it could not be applied automatically. **Undo** restores the original draft unless you have changed the draft again.
4. Review the recommendations:
   - **Skill** — **Insert call** writes `/<skill-name>` at the start of the draft (or says the draft already starts with it). Model-only skills explain that they cannot be called directly from the input box.
   - **Installed / official plugin** — **Open plugin** navigates to that package on the Plugins page. Disabled bundles are labelled as installed but off.
   - **Market plugin not installed** — **Install steps** expands a short guide: open Plugins from the sidebar, switch to Discover and search the package name, click Install, or run `dsh plugin add <name>` in a terminal; it also offers **Copy name** and **Open Plugins**.
   - **New skill / new plugin proposal** — **Write creation request** places a complete request into the composer. It asks the DSH agent to load the official `dsh-doc` guidance, follow current-profile skill/plugin conventions, install the item, and verify it. You still decide when to send it.

The request uses the model, provider, and reasoning effort currently selected for the session. The plugin does not change the model selection. Progress, results, and errors are announced through a live status region, and focus returns to the composer after apply/undo or to the trigger when the panel closes.

## Recommendation catalog

The catalog is assembled on the host as best effort; a missing or unreachable service never blocks the rewrite.

- **Skills** — from the host `skills` service for the session's working directory and scope: name, localized description, optional "when to use", and user-invocable flag (up to 50).
- **Plugins** — installed and official optional bundles from `pluginManager.listBundles` (up to 60). Only bundles with a usable name and no load error are included; this plugin itself is excluded.
- **Market** — from each configured `pluginMarket` index: up to two indexes, two pages of 100 entries each, then a cheap lexical match against the draft (up to 60 entries sent to the model). The market request has a 5-second timeout. Market entries already present as bundles are de-duplicated. The UI shows whether the market was online; if it was unreachable, recommendations come only from local skills and installed/official plugins and a note says so.

The model returns a JSON object naming up to three items. The host validates it against the catalog: skills and plugins must match an exact catalog name; invented names, duplicates, invalid shapes, and extras beyond three are dropped. At most two creation proposals are accepted, and their `createPrompt` is normalized to at most 600 characters (a built-in template is used if the model omits it). If the second model call fails or is incomplete, the rewrite is still returned with `recommendationsUnavailable = true`, and the panel says suggestions are unavailable.

## What it skips

- **Drafts containing @ reference chips** — replacing the whole draft as plain text would remove the chips, so the control is marked unavailable and explains why.
- **Drafts with quoted content** — lines starting with `>` are stored as rich quote blocks rather than plain text, so they are skipped too.
- **Slash commands** — drafts starting with `/` are not prompts, and a composer that is still adjudicating a command is unavailable.
- **An empty draft**, a draft over 12,000 characters, a session without a model, or a composer that is still submitting or sending.

If you edit the draft, its revision or the composer state changes while the request is running, the rewrite is not applied; the panel keeps showing it and offers **Write to input**, which still checks for a safe unchanged composer state before replacing the draft. Skill-call insertion and creation-request writing use the same safe replacement and are blocked while the composer is busy. If you close the panel while a request is running, the request is cancelled and nothing is written back.

## Privacy and failures

The draft and a compact catalog (skill/plugin names and descriptions) are sent to the model provider configured for the selected model, under that provider's terms and privacy policy. The requests are not recorded as session turns and are not added to your conversation history, and the plugin does not store the draft anywhere else. Nothing is installed, enabled, or executed by the plugin. If the rewrite model request fails, times out, or is incomplete, the draft is left untouched, the panel shows an error with **Retry**, and the status text explains why.

## Notes

- Only **zh** and **en** translations are bundled; other UI languages fall back to English.
- The feature needs a live session with a model selected. There is no plugin-specific setting.
- The plugin requires the host `webServer`, `connection`, `llm`, and `agents` services. Skills, working-directory, plugin-manager, plugin-market, and client plugin navigation are optional: the feature degrades gracefully without them.
- A creation proposal is only text shown in the composer; it does not itself create or install a skill or plugin. Market install steps are guidance, not an automatic install flow.

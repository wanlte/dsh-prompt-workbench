/**
 * dsh-prompt-workbench — client (web) half.
 *
 * Adds an "Enhance" control to the conversation composer toolbar. Clicking it
 * opens a prompt workbench that rewrites the current draft with the session's
 * selected model and suggests existing skills/plugins from the host catalog (or
 * proposes creating a new one). The rewrite is written back to the composer;
 * nothing is sent or installed automatically.
 */
window.__ModuleLoader__.load({
  id: 'dsh-prompt-workbench',
  factory: (require) => {
    const React = require('react')
    let ReactDOM = null
    try {
      ReactDOM = require('react-dom')
    } catch {
      ReactDOM = null
    }
    const createPortal = ReactDOM && typeof ReactDOM.createPortal === 'function' ? ReactDOM.createPortal : null
    const useIsoLayoutEffect = React.useLayoutEffect || React.useEffect
    const h = React.createElement
    const { useEffect, useRef, useState } = React

    const NS = 'promptEnhancer'
    const ROUTE = 'prompt-enhancer/enhance'
    const MAX_DRAFT_CHARS = 12000
    const PANEL_WIDTH = 440
    const PANEL_GAP = 10
    let componentSeq = 0

    const zh = {
      enhance: '增强',
      enhanceAria: '一键增强提示词',
      enhancing: '正在改写提示词，并检索可用的技能与插件…',
      loadingNote: '正在查看本机技能、已安装插件与插件市场…',
      cancel: '取消',
      cancelAria: '取消增强',
      cancelHint: '取消本次增强',
      hint: '用当前模型改写提示词，并推荐可用的技能与插件；只写回输入框，不会发送',
      close: '关闭',
      closeAria: '关闭提示词工作台',
      panelTitle: '提示词工作台',
      panelKicker: 'PROMPT STUDIO',
      settings: '设置',
      settingsAria: '增强设置',
      settingsTitle: '增强设置',
      settingsHint: '只影响之后的增强，保存在本机浏览器',
      guidanceLabel: '改写指导',
      guidancePlaceholder: '例如：输出为分步执行清单；保留专业术语；语气更正式',
      guidanceCount: '{count}/600',
      formatLabel: '规范格式',
      formatAuto: '默认 · 保持原文结构',
      formatSteps: '分步清单',
      formatSections: '结构化分节',
      formatConcise: '精炼要点',
      recommendLabel: '查询并推荐技能与插件',
      recommendHint: '关闭后只改写草稿，不检索技能、插件或市场',
      startEnhance: '开始增强',
      recSkipped: '已在设置中关闭技能与插件查询。',
      resultLabel: '改写稿',
      statusApplied: '已写回输入框 · 未发送',
      statusNotApplied: '尚未写回输入框',
      applyDraft: '写入输入框',
      appliedNotice: '已写回输入框，尚未发送',
      retry: '重试',
      recHeading: '顺手工具',
      recSources: '已检索 {skills} 个技能 · {plugins} 个插件',
      recMarketOnline: ' · 插件市场在线',
      recNoMarket: ' · 未启用市场',
      recFailed: '技能与插件推荐暂时不可用，改写结果不受影响。',
      marketFailed: '插件市场暂时不可用，推荐只来自本机技能与已安装插件。',
      recEmpty: '没有找到足够贴合的现成技能或插件，可以直接使用改写后的提示词。',
      badgeSkill: '技能',
      badgePlugin: '插件',
      badgeCreateSkill: '新建技能',
      badgeCreatePlugin: '新建插件',
      badgeInstalled: '已安装',
      badgeInstalledOff: '已安装 · 未启用',
      badgeOfficial: '官方可选',
      badgeMarket: '市场 · 未安装',
      badgeModelOnly: '仅模型调用',
      actionInsertSkill: '插入调用',
      actionOpenPlugin: '打开插件',
      actionShowGuide: '安装方法',
      actionHideGuide: '收起方法',
      actionCreate: '写入创建请求',
      guideStepOpen: '在左侧打开「插件」页。',
      guideStepDiscover: '切到「发现」标签，搜索这个包名：',
      guideStepInstall: '打开条目，点击「安装」。',
      guideStepCli: '或在终端运行',
      guideStepEnable: '安装完成后按提示启用；若提示需要重启，请重启 DSH。',
      guideCopy: '复制包名',
      guideCopied: '已复制包名：{name}',
      guideCopyFailed: '复制失败，请手动选择包名：{name}',
      guideOpenPage: '打开插件页',
      guidePluginPageUnavailable: '请从左侧栏打开「插件」页。',
      pluginOpened: '已定位到插件：{name}',
      pluginPageOpened: '已打开插件页',
      skillApplied: '已插入技能调用 /{name}，尚未发送',
      skillAlready: '输入框已包含 /{name} 调用',
      skillNotInvocable: '这个技能不能从输入框直接调用，可让模型自动使用它。',
      createApplied: '创建请求已写入输入框，尚未发送',
      undo: '撤回原稿',
      undone: '已恢复增强前的原稿',
      undoUnavailable: '当前无法撤回，请稍后再试',
      undoExpired: '输入框已清空，撤回记录已失效',
      cancelled: '已取消增强',
      empty: '先输入内容，再点击增强',
      inlineRefs: '含 @ 引用标签的草稿暂不支持增强',
      quotes: '含引用内容（> 开头的行）的草稿暂不支持增强',
      command: '斜杠命令不支持增强',
      commandBusy: '斜杠命令处理中，暂时无法增强',
      locked: '消息提交中，暂时无法增强',
      noSession: '当前会话尚未就绪，请稍后再试',
      draftChanged: '草稿已改动，本次改写未写回',
      tooLong: '提示词太长，暂时无法增强',
      noModel: '当前会话还没有选择模型',
      modelFailed: '模型调用失败，请稍后重试',
      incomplete: '模型回复不完整，未写入草稿',
      emptyResult: '模型没有返回内容',
      network: '无法连接本地增强服务',
      failed: '增强失败，请稍后重试',
    }

    const en = {
      enhance: 'Enhance',
      enhanceAria: 'Enhance prompt',
      enhancing: 'Rewriting the prompt and searching skills and plugins…',
      loadingNote: 'Checking local skills, installed plugins and the plugin market…',
      cancel: 'Cancel',
      cancelAria: 'Cancel enhancement',
      cancelHint: 'Cancel this enhancement',
      hint: 'Rewrite the prompt with the current model and suggest useful skills or plugins; only writes to the draft, never sends',
      close: 'Close',
      closeAria: 'Close prompt workbench',
      panelTitle: 'Prompt workbench',
      panelKicker: 'PROMPT STUDIO',
      settings: 'Settings',
      settingsAria: 'Enhancement settings',
      settingsTitle: 'Enhancement settings',
      settingsHint: 'Applies to future enhancements and is saved in this browser',
      guidanceLabel: 'Rewrite guidance',
      guidancePlaceholder: 'e.g. Output a step-by-step checklist; keep technical terms; use a more formal tone',
      guidanceCount: '{count}/600',
      formatLabel: 'Output format',
      formatAuto: 'Default · keep structure',
      formatSteps: 'Step checklist',
      formatSections: 'Structured sections',
      formatConcise: 'Tight bullet points',
      recommendLabel: 'Look up and suggest skills and plugins',
      recommendHint: 'When off, only the rewrite runs; no skills, plugins, or market lookup',
      startEnhance: 'Enhance now',
      recSkipped: 'Skill and plugin lookup is turned off in settings.',
      resultLabel: 'Rewritten prompt',
      statusApplied: 'Written to the draft · not sent',
      statusNotApplied: 'Not written to the draft',
      applyDraft: 'Write to input',
      appliedNotice: 'Written to the draft. Nothing was sent.',
      retry: 'Retry',
      recHeading: 'Worth a look',
      recSources: 'Searched {skills} skills · {plugins} plugins',
      recMarketOnline: ' · market online',
      recNoMarket: ' · market off',
      recFailed: 'Skill and plugin suggestions are unavailable right now; the rewrite is unaffected.',
      marketFailed: 'The plugin market is unreachable; suggestions only cover local skills and installed plugins.',
      recEmpty: 'No existing skill or plugin fits closely enough — the rewritten prompt is ready to use.',
      badgeSkill: 'Skill',
      badgePlugin: 'Plugin',
      badgeCreateSkill: 'New skill',
      badgeCreatePlugin: 'New plugin',
      badgeInstalled: 'Installed',
      badgeInstalledOff: 'Installed · off',
      badgeOfficial: 'Official · available',
      badgeMarket: 'Market · not installed',
      badgeModelOnly: 'Model-only',
      actionInsertSkill: 'Insert call',
      actionOpenPlugin: 'Open plugin',
      actionShowGuide: 'Install steps',
      actionHideGuide: 'Hide steps',
      actionCreate: 'Write creation request',
      guideStepOpen: 'Open the Plugins page from the left sidebar.',
      guideStepDiscover: 'Switch to the Discover tab and search for this package:',
      guideStepInstall: 'Open the entry and click Install.',
      guideStepCli: 'Or run in a terminal',
      guideStepEnable: 'After install, enable it as prompted; restart DSH if asked.',
      guideCopy: 'Copy name',
      guideCopied: 'Copied package name: {name}',
      guideCopyFailed: 'Copy failed — select the package name manually: {name}',
      guideOpenPage: 'Open Plugins',
      guidePluginPageUnavailable: 'Open the Plugins page from the left sidebar.',
      pluginOpened: 'Opened plugin: {name}',
      pluginPageOpened: 'Opened the Plugins page',
      skillApplied: 'Inserted /{name} at the start of the draft. Nothing was sent.',
      skillAlready: 'The draft already starts with /{name}.',
      skillNotInvocable: 'This skill is model-invoked only; it cannot be called from the input box.',
      createApplied: 'Creation request written to the input. Nothing was sent.',
      undo: 'Restore original',
      undone: 'Restored the draft from before enhancement',
      undoUnavailable: 'Could not restore the draft; try again',
      undoExpired: 'The draft was cleared, so the restore point is gone',
      cancelled: 'Enhancement cancelled',
      empty: 'Type something to enhance first',
      inlineRefs: 'Drafts with @ reference chips cannot be enhanced yet',
      quotes: 'Drafts with quoted content (lines starting with >) cannot be enhanced yet',
      command: 'Slash commands cannot be enhanced',
      commandBusy: 'A slash command is being processed; try again in a moment',
      locked: 'A message is being submitted; try again in a moment',
      noSession: 'This session is not ready yet. Try again in a moment.',
      draftChanged: 'The draft changed; the rewrite was not applied',
      tooLong: 'This prompt is too long to enhance',
      noModel: 'No model is selected for this session',
      modelFailed: 'The model request failed. Try again.',
      incomplete: 'The model response was incomplete and was not applied',
      emptyResult: 'The model returned no text',
      network: 'Could not reach the local enhance service',
      failed: 'Enhance failed. Try again.',
    }

    const CSS = `
.dsh-pe-root { position: relative; display: inline-flex; align-items: center; gap: 4px; min-width: 0; }
.dsh-pe-settings-btn {
  display: inline-flex; align-items: center; justify-content: center;
  height: 30px; width: 30px; padding: 0; flex: none;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 999px;
  background: transparent; color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease;
}
.dsh-pe-settings-btn:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
.dsh-pe-settings-btn:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color);
  outline-offset: 2px;
}
.dsh-pe-settings-btn[aria-expanded="true"] {
  color: var(--dsw-alias-state-business-primary);
  border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 28%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 10%, var(--dsw-alias-bg-base));
}
.dsh-pe-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 30px; padding: 0 11px 0 9px;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-business-primary) 18%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 8%, var(--dsw-alias-bg-base));
  color: var(--dsw-alias-state-business-primary);
  font-family: inherit; font-size: 13px; font-weight: 600; line-height: 20px;
  white-space: nowrap; cursor: pointer;
  transition: background-color 140ms ease, border-color 140ms ease, transform 140ms ease;
}
.dsh-pe-btn:hover:not([aria-disabled="true"]) {
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 14%, var(--dsw-alias-bg-base));
  border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 28%, transparent);
}
.dsh-pe-btn:active:not([aria-disabled="true"]) { transform: translateY(0.5px); }
.dsh-pe-btn:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color);
  outline-offset: 2px;
}
.dsh-pe-btn[aria-disabled="true"] { opacity: 0.55; cursor: default; }
.dsh-pe-icon { flex: none; display: block; }
.dsh-pe-icon-busy { animation: dsh-pe-pulse 1.1s ease-in-out infinite; }
.dsh-pe-sr {
  position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
  overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;
}
.dsh-pe-panel {
  position: fixed; z-index: 1100; box-sizing: border-box;
  display: flex; flex-direction: column; overflow: hidden;
  color: var(--dsw-alias-label-primary, inherit);
  background: var(--dsw-specific-menu, var(--dsw-alias-bg-base));
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-lg, 16px);
  box-shadow: var(--dsw-elevation-prominent, 0 18px 48px rgba(0, 0, 0, 0.28));
  backdrop-filter: var(--dsw-menu-backdrop-filter, blur(18px));
  -webkit-backdrop-filter: var(--dsw-menu-backdrop-filter, blur(18px));
  font-family: inherit;
  animation: dsh-pe-rise 180ms cubic-bezier(0.2, 0.8, 0.2, 1);
  outline: none;
}
.dsh-pe-panel::before {
  content: ''; position: absolute; inset: 0 0 auto 0; height: 2px; pointer-events: none;
  background: linear-gradient(90deg, transparent 0%, color-mix(in srgb, var(--dsw-alias-state-business-primary) 70%, transparent) 22%, color-mix(in srgb, var(--dsw-alias-state-business-primary) 28%, transparent) 72%, transparent 100%);
}
.dsh-pe-head { display: flex; align-items: flex-start; gap: 10px; padding: 15px 15px 9px 16px; flex: none; }
.dsh-pe-mark {
  flex: none; width: 30px; height: 30px; display: grid; place-items: center; border-radius: 10px;
  color: var(--dsw-alias-state-business-primary);
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 12%, transparent);
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-business-primary) 18%, transparent);
}
.dsh-pe-headtext { flex: 1; min-width: 0; }
.dsh-pe-kicker {
  font-size: 9.5px; line-height: 14px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-pe-title {
  margin: 0; font-size: 15px; line-height: 21px; font-weight: 650; letter-spacing: -0.01em;
  color: var(--dsw-alias-label-primary);
}
.dsh-pe-close {
  flex: none; width: 28px; height: 28px; display: grid; place-items: center;
  border: 0; border-radius: 8px; background: transparent; color: var(--dsw-alias-label-tertiary);
  cursor: pointer; transition: background-color 120ms ease, color 120ms ease;
}
.dsh-pe-close:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
.dsh-pe-body {
  flex: 1 1 auto; min-height: 0; overflow-y: auto;
  padding: 4px 16px 16px; display: flex; flex-direction: column; gap: 14px;
  scrollbar-width: thin; scrollbar-color: var(--dsw-alias-scrollbar-bg-l2, var(--dsw-alias-border-l1)) transparent;
}
.dsh-pe-body::-webkit-scrollbar, .dsh-pe-preview::-webkit-scrollbar { width: 8px; }
.dsh-pe-body::-webkit-scrollbar-thumb, .dsh-pe-preview::-webkit-scrollbar-thumb {
  background: var(--dsw-alias-scrollbar-bg-l2, var(--dsw-alias-border-l1));
  border-radius: 999px; border: 2px solid transparent; background-clip: padding-box;
}
.dsh-pe-notice {
  display: flex; align-items: flex-start; gap: 8px; padding: 8px 10px; border-radius: 10px;
  font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary);
  border: 1px solid var(--dsw-alias-border-l1); background: color-mix(in srgb, var(--dsw-alias-bg-base) 70%, transparent);
}
.dsh-pe-notice::before {
  content: ''; flex: none; width: 6px; height: 6px; margin-top: 6px; border-radius: 50%;
  background: currentColor; opacity: 0.7;
}
.dsh-pe-notice-success {
  color: var(--dsw-alias-state-success-primary);
  border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 22%, var(--dsw-alias-border-l1));
  background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 8%, transparent);
}
.dsh-pe-notice-warn {
  color: var(--dsw-alias-state-warn-primary);
  border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 22%, var(--dsw-alias-border-l1));
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 8%, transparent);
}
.dsh-pe-notice-error {
  color: var(--dsw-alias-state-error-primary);
  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 22%, var(--dsw-alias-border-l1));
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent);
}
.dsh-pe-section { display: flex; flex-direction: column; gap: 8px; }
.dsh-pe-section + .dsh-pe-section {
  padding-top: 12px; border-top: 1px solid color-mix(in srgb, var(--dsw-alias-border-l1) 70%, transparent);
}
.dsh-pe-section-head { display: flex; align-items: center; gap: 8px; min-height: 18px; min-width: 0; }
.dsh-pe-index {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 10px; letter-spacing: 0.08em; color: var(--dsw-alias-label-tertiary);
}
.dsh-pe-section-title {
  font-size: 12px; line-height: 18px; font-weight: 650; letter-spacing: 0.01em;
  color: var(--dsw-alias-label-secondary); white-space: nowrap;
}
.dsh-pe-section-meta {
  margin-left: auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  font-size: 11px; line-height: 16px; color: var(--dsw-alias-label-tertiary);
}
.dsh-pe-preview {
  margin: 0; padding: 11px 12px 11px 14px; max-height: 178px; overflow-y: auto;
  border-radius: 10px;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-business-primary) 16%, var(--dsw-alias-border-l1));
  border-left: 2px solid color-mix(in srgb, var(--dsw-alias-state-business-primary) 65%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 5%, var(--dsw-alias-bg-base));
  font-size: 13px; line-height: 1.6; color: var(--dsw-alias-label-primary);
  white-space: pre-wrap; word-break: break-word; overflow-wrap: anywhere;
}
.dsh-pe-result-foot { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.dsh-pe-status {
  display: inline-flex; align-items: center; gap: 6px; font-size: 12px; line-height: 18px;
  color: var(--dsw-alias-label-secondary);
}
.dsh-pe-status-dot {
  flex: none; width: 6px; height: 6px; border-radius: 50%;
  background: var(--dsw-alias-state-success-primary);
}
.dsh-pe-status.is-pending .dsh-pe-status-dot { background: var(--dsw-alias-label-tertiary); }
.dsh-pe-actions { margin-left: auto; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.dsh-pe-ghost, .dsh-pe-subtle {
  display: inline-flex; align-items: center; justify-content: center; gap: 5px;
  height: 26px; padding: 0 9px; border-radius: 8px;
  font-family: inherit; font-size: 12px; font-weight: 550; line-height: 18px;
  white-space: nowrap; cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease, border-color 120ms ease;
}
.dsh-pe-ghost {
  color: var(--dsw-alias-label-secondary); background: transparent;
  border: 1px solid var(--dsw-alias-border-l1);
}
.dsh-pe-ghost:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
.dsh-pe-subtle {
  color: var(--dsw-alias-state-business-primary);
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 9%, transparent);
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-business-primary) 14%, transparent);
}
.dsh-pe-subtle:hover { background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 16%, transparent); }
.dsh-pe-panel button:focus-visible, .dsh-pe-panel [tabindex]:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color);
  outline-offset: 2px;
}
.dsh-pe-list { display: flex; flex-direction: column; gap: 8px; }
.dsh-pe-rec {
  position: relative; display: flex; flex-direction: column; gap: 8px;
  padding: 10px 10px 9px; border-radius: 12px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: color-mix(in srgb, var(--dsw-alias-bg-base) 45%, transparent);
}
.dsh-pe-rec-create {
  border-style: dashed;
  border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary, var(--dsw-alias-state-business-primary)) 35%, var(--dsw-alias-border-l1));
}
.dsh-pe-rec-main { display: flex; align-items: flex-start; gap: 10px; }
.dsh-pe-tile {
  flex: none; width: 30px; height: 30px; display: grid; place-items: center; border-radius: 9px;
  color: var(--dsw-alias-label-secondary);
  background: color-mix(in srgb, var(--dsw-alias-label-secondary) 8%, transparent);
}
.dsh-pe-tile-skill {
  color: var(--dsw-alias-state-business-primary);
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 12%, transparent);
}
.dsh-pe-tile-create {
  color: var(--dsw-alias-state-warn-primary, var(--dsw-alias-state-business-primary));
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, var(--dsw-alias-state-business-primary)) 10%, transparent);
  border: 1px dashed color-mix(in srgb, var(--dsw-alias-state-warn-primary, var(--dsw-alias-state-business-primary)) 30%, transparent);
}
.dsh-pe-rec-text { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 3px; }
.dsh-pe-rec-top { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.dsh-pe-rec-title {
  font-size: 13px; line-height: 19px; font-weight: 650; color: var(--dsw-alias-label-primary);
  overflow-wrap: anywhere;
}
.dsh-pe-badge {
  display: inline-flex; align-items: center; height: 18px; padding: 0 6px; border-radius: 999px;
  font-size: 10.5px; line-height: 18px; font-weight: 600; letter-spacing: 0.01em; white-space: nowrap;
  color: var(--dsw-alias-label-secondary);
  background: color-mix(in srgb, var(--dsw-alias-label-secondary) 9%, transparent);
  border: 1px solid color-mix(in srgb, var(--dsw-alias-label-secondary) 12%, transparent);
}
.dsh-pe-badge-accent {
  color: var(--dsw-alias-state-business-primary);
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 10%, transparent);
  border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 16%, transparent);
}
.dsh-pe-badge-success {
  color: var(--dsw-alias-state-success-primary);
  background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 10%, transparent);
  border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 16%, transparent);
}
.dsh-pe-badge-warn {
  color: var(--dsw-alias-state-warn-primary, var(--dsw-alias-state-business-primary));
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, var(--dsw-alias-state-business-primary)) 10%, transparent);
  border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary, var(--dsw-alias-state-business-primary)) 16%, transparent);
}
.dsh-pe-pkg {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 10.5px; line-height: 16px; color: var(--dsw-alias-label-tertiary);
  overflow-wrap: anywhere;
}
.dsh-pe-rec-desc {
  margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary);
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  overflow-wrap: anywhere;
}
.dsh-pe-reason {
  margin: 2px 0 0; display: flex; gap: 5px;
  font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary);
}
.dsh-pe-reason-mark {
  flex: none; font-size: 10px; line-height: 18px; color: var(--dsw-alias-state-business-primary);
}
.dsh-pe-rec-actions { display: flex; align-items: center; justify-content: flex-end; gap: 6px; flex-wrap: wrap; }
.dsh-pe-guide {
  display: flex; flex-direction: column; gap: 7px; padding: 9px 10px; border-radius: 10px;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-business-primary) 12%, var(--dsw-alias-border-l1));
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 5%, var(--dsw-alias-bg-base));
}
.dsh-pe-guide-steps {
  margin: 0; padding: 0 0 0 16px; display: flex; flex-direction: column; gap: 5px;
  font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary);
}
.dsh-pe-guide-steps li::marker { color: var(--dsw-alias-label-tertiary); font-size: 11px; }
.dsh-pe-code {
  display: inline-block; padding: 1px 5px; border-radius: 5px;
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent);
  color: var(--dsw-alias-label-primary);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px; line-height: 16px; word-break: break-all;
}
.dsh-pe-guide-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.dsh-pe-empty {
  padding: 12px; border-radius: 10px; border: 1px dashed var(--dsw-alias-border-l1);
  font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); text-align: center;
}
.dsh-pe-inline-note { font-size: 11.5px; line-height: 17px; color: var(--dsw-alias-label-tertiary); }
.dsh-pe-settings {
  display: flex; flex-direction: column; gap: 10px;
  padding: 11px 12px; border-radius: 12px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: color-mix(in srgb, var(--dsw-alias-bg-base) 55%, transparent);
}
.dsh-pe-field { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
.dsh-pe-field-head { display: flex; align-items: baseline; gap: 8px; min-width: 0; }
.dsh-pe-field-label {
  font-size: 11.5px; line-height: 16px; font-weight: 650;
  color: var(--dsw-alias-label-secondary);
}
.dsh-pe-field-meta {
  margin-left: auto; flex: none;
  font-size: 10.5px; line-height: 16px; color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
}
.dsh-pe-textarea, .dsh-pe-select {
  box-sizing: border-box; width: 100%;
  border: 1px solid var(--dsw-alias-border-l1); border-radius: 9px;
  background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary);
  font-family: inherit; font-size: 12.5px; line-height: 18px;
  padding: 7px 9px;
  transition: border-color 140ms ease, box-shadow 140ms ease;
}
.dsh-pe-textarea { min-height: 58px; resize: vertical; display: block; }
.dsh-pe-textarea::placeholder { color: var(--dsw-alias-label-tertiary); }
.dsh-pe-select { appearance: auto; cursor: pointer; }
.dsh-pe-textarea:focus-visible, .dsh-pe-select:focus-visible {
  outline: none;
  border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 55%, var(--dsw-alias-border-l1));
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-state-business-primary) 16%, transparent);
}
.dsh-pe-switch-row { display: flex; align-items: flex-start; gap: 10px; }
.dsh-pe-switch-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.dsh-pe-switch-hint { font-size: 11px; line-height: 16px; color: var(--dsw-alias-label-tertiary); }
.dsh-pe-switch { position: relative; flex: none; display: inline-flex; width: 34px; height: 20px; margin-top: 1px; }
.dsh-pe-switch input {
  position: absolute; inset: 0; width: 100%; height: 100%; margin: 0;
  opacity: 0; cursor: pointer;
}
.dsh-pe-switch-track {
  position: absolute; inset: 0; border-radius: 999px;
  background: color-mix(in srgb, var(--dsw-alias-label-tertiary) 32%, transparent);
  transition: background-color 140ms ease;
  pointer-events: none;
}
.dsh-pe-switch-track::after {
  content: ''; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px;
  border-radius: 50%; background: var(--dsw-alias-bg-base);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
  transition: transform 140ms ease;
}
.dsh-pe-switch input:checked + .dsh-pe-switch-track { background: var(--dsw-alias-state-business-primary); }
.dsh-pe-switch input:checked + .dsh-pe-switch-track::after { transform: translateX(14px); }
.dsh-pe-switch input:focus-visible + .dsh-pe-switch-track {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color);
  outline-offset: 2px;
}
.dsh-pe-idle-actions { display: flex; justify-content: flex-end; align-items: center; gap: 6px; }
.dsh-pe-close.is-active {
  color: var(--dsw-alias-state-business-primary);
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 10%, transparent);
}
.dsh-pe-undo {
  display: inline-flex; align-items: center; gap: 4px;
  height: 30px; padding: 0 10px 0 8px; flex: none;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: transparent; color: var(--dsw-alias-label-secondary);
  font-family: inherit; font-size: 12px; font-weight: 550; line-height: 18px;
  white-space: nowrap; cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease;
}
.dsh-pe-undo:hover {
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-interactive-bg-hover);
  border-color: var(--dsw-alias-border-l2);
}
.dsh-pe-undo:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color);
  outline-offset: 2px;
}
.dsh-pe-btn:disabled { opacity: 0.5; cursor: default; }
.dsh-pe-loading { display: flex; flex-direction: column; gap: 12px; padding: 4px 0 2px; }
.dsh-pe-loading-line { display: flex; align-items: center; gap: 8px; font-size: 12.5px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
.dsh-pe-loading-note { font-size: 11.5px; line-height: 17px; color: var(--dsw-alias-label-tertiary); }
.dsh-pe-skeleton { display: flex; flex-direction: column; gap: 7px; }
.dsh-pe-skeleton-row {
  height: 11px; border-radius: 6px;
  background: linear-gradient(90deg, color-mix(in srgb, var(--dsw-alias-label-tertiary) 9%, transparent) 0%, color-mix(in srgb, var(--dsw-alias-label-tertiary) 18%, transparent) 45%, color-mix(in srgb, var(--dsw-alias-label-tertiary) 9%, transparent) 100%);
  background-size: 200% 100%; animation: dsh-pe-shimmer 1.4s ease-in-out infinite;
}
.dsh-pe-skeleton-row:nth-child(2) { width: 86%; }
.dsh-pe-skeleton-row:nth-child(3) { width: 62%; }
.dsh-pe-loading-actions { display: flex; justify-content: flex-end; }
.dsh-pe-error {
  display: flex; flex-direction: column; gap: 10px; padding: 12px; border-radius: 10px;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 22%, var(--dsw-alias-border-l1));
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 6%, transparent);
}
.dsh-pe-error-text { font-size: 12.5px; line-height: 19px; color: var(--dsw-alias-state-error-primary); }
.dsh-pe-error-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
@keyframes dsh-pe-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
@keyframes dsh-pe-rise { from { opacity: 0; transform: translateY(6px) scale(0.985); } to { opacity: 1; transform: none; } }
@keyframes dsh-pe-shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
@media (prefers-reduced-motion: reduce) {
  .dsh-pe-btn, .dsh-pe-settings-btn, .dsh-pe-close, .dsh-pe-ghost, .dsh-pe-subtle { transition: none; }
  .dsh-pe-textarea, .dsh-pe-select, .dsh-pe-switch-track, .dsh-pe-switch-track::after { transition: none; }
  .dsh-pe-panel { animation: none; }
  .dsh-pe-icon-busy, .dsh-pe-skeleton-row { animation: none; }
}
`

    function fallbackText(key) {
      let language = ''
      try {
        language = String((typeof navigator !== 'undefined' && navigator.language) || '').toLowerCase()
      } catch {
        language = ''
      }
      return (language.startsWith('zh') ? zh : en)[key] || key
    }

    function formatText(template, params) {
      if (!params) return template
      return String(template).replace(/\{(\w+)\}/g, (match, name) =>
        params[name] === undefined ? match : String(params[name]),
      )
    }

    function errorKey(code) {
      switch (code) {
        case 'empty-draft': return 'empty'
        case 'draft-too-long': return 'tooLong'
        case 'no-session': return 'noSession'
        case 'no-model': return 'noModel'
        case 'model-failed': return 'modelFailed'
        case 'incomplete': return 'incomplete'
        case 'empty-result': return 'emptyResult'
        default: return 'failed'
      }
    }

    const SETTINGS_KEY = 'dsh-prompt-enhancer:settings'
    const FORMAT_VALUES = ['auto', 'steps', 'sections', 'concise']
    const GUIDANCE_MAX_CHARS = 600
    const DEFAULT_SETTINGS = { guidance: '', format: 'auto', recommend: true }

    function loadSettings() {
      try {
        const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(SETTINGS_KEY) : null
        if (!raw) return { ...DEFAULT_SETTINGS }
        const parsed = JSON.parse(raw)
        if (parsed === null || typeof parsed !== 'object') return { ...DEFAULT_SETTINGS }
        return {
          guidance: typeof parsed.guidance === 'string'
            ? parsed.guidance.slice(0, GUIDANCE_MAX_CHARS)
            : '',
          format: typeof parsed.format === 'string' && FORMAT_VALUES.includes(parsed.format)
            ? parsed.format
            : 'auto',
          recommend: parsed.recommend !== false,
        }
      } catch {
        return { ...DEFAULT_SETTINGS }
      }
    }

    function saveSettings(settings) {
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
        }
      } catch {
        // Settings still work for this session when storage is unavailable.
      }
    }

    function blockedReasonKey(draft, phase, occurrenceCount, sessionId) {
      if (typeof sessionId !== 'string' || sessionId.length === 0) return 'noSession'
      if (phase === 'claimed' || phase === 'adjudicating') return 'commandBusy'
      if (phase === 'submitting' || phase === 'sending') return 'locked'
      if (/^\s*>/m.test(draft)) return 'quotes'
      if (occurrenceCount > 0) return 'inlineRefs'
      if (draft.trim().length === 0) return 'empty'
      if (/^\s*\//.test(draft)) return 'command'
      if (draft.length > MAX_DRAFT_CHARS) return 'tooLong'
      return ''
    }

    function draftLockKey(now) {
      if (now.phase !== 'plain') {
        if (now.phase === 'claimed' || now.phase === 'adjudicating') return 'commandBusy'
        if (now.phase === 'submitting' || now.phase === 'sending') return 'locked'
        return 'locked'
      }
      if (/^\s*>/m.test(now.draft)) return 'quotes'
      if (now.occurrenceCount > 0) return 'inlineRefs'
      return ''
    }

    function sanitizeRecommendations(raw) {
      if (!Array.isArray(raw)) return []
      const output = []
      for (const entry of raw) {
        if (entry === null || typeof entry !== 'object') continue
        if (output.length >= 3) break
        const kind = entry.kind
        if (kind !== 'skill' && kind !== 'plugin' && kind !== 'create-skill' && kind !== 'create-plugin') continue
        const item = {
          id: typeof entry.id === 'string' && entry.id.length > 0 ? entry.id : `rec-${output.length}`,
          kind,
          reason: typeof entry.reason === 'string' ? entry.reason : '',
        }
        if (kind === 'skill' || kind === 'plugin') {
          if (typeof entry.name !== 'string' || entry.name.length === 0) continue
          item.name = entry.name
        }
        if (kind === 'skill') {
          item.userInvocable = entry.userInvocable !== false
        } else if (kind === 'plugin') {
          item.title = typeof entry.title === 'string' && entry.title.length > 0 ? entry.title : entry.name
          item.description = typeof entry.description === 'string' ? entry.description : ''
          item.installed = Boolean(entry.installed)
          item.enabled = Boolean(entry.enabled)
          item.manageable = Boolean(entry.manageable)
          item.origin = typeof entry.origin === 'string' ? entry.origin : 'market'
        } else {
          item.title = typeof entry.title === 'string' ? entry.title : ''
          item.description = typeof entry.description === 'string' ? entry.description : ''
          item.createPrompt = typeof entry.createPrompt === 'string' ? entry.createPrompt.trim() : ''
          if (item.createPrompt.length === 0) continue
        }
        output.push(item)
      }
      return output
    }

    function sanitizeSources(raw) {
      const market = raw && (raw.market === 'ok' || raw.market === 'failed' || raw.market === 'off')
        ? raw.market
        : 'off'
      return {
        skills: Number.isFinite(raw?.skills) ? raw.skills : 0,
        plugins: Number.isFinite(raw?.plugins) ? raw.plugins : 0,
        market,
      }
    }

    async function copyText(text) {
      try {
        const clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : undefined
        if (clipboard && typeof clipboard.writeText === 'function') {
          await clipboard.writeText(text)
          return true
        }
      } catch {
        // Fall through to the legacy path.
      }
      try {
        const area = document.createElement('textarea')
        area.value = text
        area.setAttribute('readonly', '')
        area.style.position = 'fixed'
        area.style.opacity = '0'
        document.body.appendChild(area)
        area.select()
        const copied = document.execCommand('copy')
        area.remove()
        return copied
      } catch {
        return false
      }
    }

    function Sparkle({ busy }) {
      return h('svg', {
        className: busy ? 'dsh-pe-icon dsh-pe-icon-busy' : 'dsh-pe-icon',
        width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true',
      },
        h('path', { d: 'M8 1.5l1.55 4.95L14.5 8l-4.95 1.55L8 14.5 6.45 9.55 1.5 8l4.95-1.55L8 1.5z', fill: 'currentColor' }),
        h('path', { d: 'M12.8 1.2l.55 1.75 1.75.55-1.75.55-.55 1.75-.55-1.75-1.75-.55 1.75-.55.55-1.75z', fill: 'currentColor', opacity: '0.55' }),
      )
    }

    function SkillIcon() {
      return h('svg', { width: 15, height: 15, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
        h('path', { d: 'M8 1.7 13.2 8 8 14.3 2.8 8 8 1.7Z', stroke: 'currentColor', strokeWidth: '1.3', strokeLinejoin: 'round' }),
        h('path', { d: 'M8 5.1 9.7 8 8 10.9 6.3 8 8 5.1Z', fill: 'currentColor', opacity: '0.45' }))
    }

    function PluginIcon() {
      return h('svg', { width: 15, height: 15, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
        h('path', { d: 'M8 1.6 13.7 4.8v6.4L8 14.4 2.3 11.2V4.8L8 1.6Z', stroke: 'currentColor', strokeWidth: '1.3', strokeLinejoin: 'round' }),
        h('path', { d: 'M2.5 4.9 8 8l5.5-3.1M8 8v6.2', stroke: 'currentColor', strokeWidth: '1.3', strokeLinejoin: 'round' }))
    }

    function CreateIcon() {
      return h('svg', { width: 15, height: 15, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
        h('path', { d: 'M8 3v10M3 8h10', stroke: 'currentColor', strokeWidth: '1.5', strokeLinecap: 'round' }))
    }

    function CloseIcon() {
      return h('svg', { width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
        h('path', { d: 'm4 4 8 8M12 4l-8 8', stroke: 'currentColor', strokeWidth: '1.5', strokeLinecap: 'round' }))
    }

    function SlidersIcon() {
      return h('svg', { width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
        h('path', { d: 'M2.5 4.5h5M10.5 4.5h3M2.5 11.5h3M8.5 11.5h5', stroke: 'currentColor', strokeWidth: '1.4', strokeLinecap: 'round' }),
        h('circle', { cx: '9', cy: '4.5', r: '1.5', stroke: 'currentColor', strokeWidth: '1.3' }),
        h('circle', { cx: '7', cy: '11.5', r: '1.5', stroke: 'currentColor', strokeWidth: '1.3' }))
    }

    function UndoIcon() {
      return h('svg', { width: 12, height: 12, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
        h('path', { d: 'M5.5 3.5 2.8 6.2l2.7 2.7', stroke: 'currentColor', strokeWidth: '1.5', strokeLinecap: 'round', strokeLinejoin: 'round' }),
        h('path', { d: 'M3 6.2h6a3.8 3.8 0 0 1 0 7.6H6.4', stroke: 'currentColor', strokeWidth: '1.5', strokeLinecap: 'round' }))
    }

    function ChevronIcon({ open }) {
      return h('svg', {
        width: 10, height: 10, viewBox: '0 0 12 12', fill: 'none', 'aria-hidden': 'true',
        style: { transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 140ms ease' },
      },
      h('path', { d: 'm3 4.5 3 3 3-3', stroke: 'currentColor', strokeWidth: '1.4', strokeLinecap: 'round', strokeLinejoin: 'round' }))
    }

    function RecommendationCard({ item, tr, expanded, onAction }) {
      const isSkill = item.kind === 'skill'
      const isPlugin = item.kind === 'plugin'
      const isCreate = item.kind === 'create-skill' || item.kind === 'create-plugin'
      const createSkill = item.kind === 'create-skill'
      const title = isSkill ? item.name : (item.title || item.name || '')
      const pkg = isSkill ? `/${item.name}` : (isPlugin && item.title && item.title !== item.name ? item.name : '')
      const badges = []
      if (isSkill) {
        badges.push({ label: tr('badgeSkill'), tone: 'accent' })
        if (!item.userInvocable) badges.push({ label: tr('badgeModelOnly'), tone: '' })
      } else if (isPlugin) {
        badges.push({ label: tr('badgePlugin'), tone: 'accent' })
        if (item.origin === 'market') {
          badges.push({ label: tr(item.installed ? 'badgeInstalled' : 'badgeMarket'), tone: item.installed ? 'success' : 'accent' })
        } else if (item.installed) {
          badges.push({ label: tr(item.enabled ? 'badgeInstalled' : 'badgeInstalledOff'), tone: item.enabled ? 'success' : '' })
        } else {
          badges.push({ label: tr('badgeOfficial'), tone: '' })
        }
      } else if (isCreate) {
        badges.push({ label: tr(createSkill ? 'badgeCreateSkill' : 'badgeCreatePlugin'), tone: 'warn' })
      }
      const showGuide = isPlugin && expanded && !item.manageable
      const description = item.description || ''

      return h('article', { className: 'dsh-pe-rec' + (isCreate ? ' dsh-pe-rec-create' : '') },
        h('div', { className: 'dsh-pe-rec-main' },
          h('div', {
            className: 'dsh-pe-tile' + (isSkill ? ' dsh-pe-tile-skill' : isCreate ? ' dsh-pe-tile-create' : ' dsh-pe-tile-plugin'),
          }, isSkill ? h(SkillIcon) : isCreate ? h(CreateIcon) : h(PluginIcon)),
          h('div', { className: 'dsh-pe-rec-text' },
            h('div', { className: 'dsh-pe-rec-top' },
              h('span', { className: 'dsh-pe-rec-title' }, title),
              badges.map((badge, index) => h('span', {
                key: `${badge.label}-${index}`,
                className: 'dsh-pe-badge' + (badge.tone ? ` dsh-pe-badge-${badge.tone}` : ''),
              }, badge.label))),
            pkg ? h('span', { className: 'dsh-pe-pkg' }, pkg) : null,
            description ? h('p', { className: 'dsh-pe-rec-desc' }, description) : null,
            item.reason ? h('p', { className: 'dsh-pe-reason' },
              h('span', { className: 'dsh-pe-reason-mark', 'aria-hidden': 'true' }, '✦'),
              h('span', null, item.reason)) : null)),
        (isSkill && item.userInvocable) || isPlugin || isCreate
          ? h('div', { className: 'dsh-pe-rec-actions' },
              isSkill && item.userInvocable
                ? h('button', {
                    type: 'button', className: 'dsh-pe-subtle',
                    onClick: () => onAction('skill', item),
                  }, tr('actionInsertSkill'))
                : null,
              isPlugin && item.manageable
                ? h('button', {
                    type: 'button', className: 'dsh-pe-subtle',
                    onClick: () => onAction('plugin', item),
                  }, tr('actionOpenPlugin'))
                : null,
              isPlugin && !item.manageable
                ? h('button', {
                    type: 'button', className: 'dsh-pe-ghost',
                    'aria-expanded': expanded ? 'true' : 'false',
                    onClick: () => onAction('guide', item),
                  }, tr(expanded ? 'actionHideGuide' : 'actionShowGuide'), h(ChevronIcon, { open: expanded }))
                : null,
              isCreate
                ? h('button', {
                    type: 'button', className: 'dsh-pe-subtle',
                    onClick: () => onAction('create', item),
                  }, tr('actionCreate'))
                : null)
          : null,
        showGuide
          ? h('div', { className: 'dsh-pe-guide' },
              h('ol', { className: 'dsh-pe-guide-steps' },
                h('li', null, tr('guideStepOpen')),
                h('li', null, tr('guideStepDiscover'), ' ', h('code', { className: 'dsh-pe-code' }, item.name)),
                h('li', null, tr('guideStepInstall')),
                h('li', null, tr('guideStepCli'), ' ', h('code', { className: 'dsh-pe-code' }, `dsh plugin add ${item.name}`)),
                h('li', null, tr('guideStepEnable'))),
              h('div', { className: 'dsh-pe-guide-actions' },
                h('button', {
                  type: 'button', className: 'dsh-pe-ghost',
                  onClick: () => onAction('copy', item),
                }, tr('guideCopy')),
                h('button', {
                  type: 'button', className: 'dsh-pe-ghost',
                  onClick: () => onAction('open-list', item),
                }, tr('guideOpenPage'))))
          : null)
    }

    function PromptEnhancerButton(props) {
      const { useInput, inputActions, sessionId, t } = props
      const draft = useInput((state) => state.draft)
      const draftRev = useInput((state) => state.draftRev)
      const phase = useInput((state) => state.phase)
      const occurrenceCount = useInput((state) => state.occurrences.length)

      const [busy, setBusy] = useState(false)
      const [panelOpen, setPanelOpen] = useState(false)
      const [result, setResult] = useState(null)
      const [error, setError] = useState(null)
      const [notice, setNotice] = useState(null)
      const [undoState, setUndoState] = useState(null)
      const [guideFor, setGuideFor] = useState(null)
      const [pos, setPos] = useState(null)
      const [settings, setSettings] = useState(() => loadSettings())
      const [settingsOpen, setSettingsOpen] = useState(false)

      const latest = useRef({ draft, draftRev, phase, occurrenceCount })
      latest.current = { draft, draftRev, phase, occurrenceCount }
      const mounted = useRef(true)
      const abortRef = useRef(null)
      const seqRef = useRef(0)
      const rootRef = useRef(null)
      const buttonRef = useRef(null)
      const panelRef = useRef(null)
      const idsRef = useRef(null)
      if (idsRef.current === null) {
        componentSeq += 1
        idsRef.current = {
          desc: `dsh-pe-desc-${componentSeq}`,
          panel: `dsh-pe-panel-${componentSeq}`,
          title: `dsh-pe-title-${componentSeq}`,
          guidance: `dsh-pe-guidance-${componentSeq}`,
          format: `dsh-pe-format-${componentSeq}`,
          recommend: `dsh-pe-recommend-${componentSeq}`,
        }
      }
      const ids = idsRef.current

      const tr = (key) => {
        let value
        if (typeof t === 'function') {
          try {
            value = t(key)
          } catch {
            value = undefined
          }
        }
        if (typeof value !== 'string' || value.length === 0 || value === key) value = fallbackText(key)
        return value
      }

      const noticeText = (entry) => (entry ? formatText(tr(entry.key), entry.params) : '')
      const showNotice = (key, params, kind) => {
        setNotice({ key, params: params || null, kind: kind || 'notice' })
      }

      const updateSettings = (patch) => {
        setSettings((previous) => ({ ...previous, ...patch }))
      }

      const focusComposer = () => {
        const root = rootRef.current
        if (!root) return
        const scope = root.closest('[data-composer-card]') || root.closest('[data-composer-seat]') || document
        const input = scope.querySelector('[data-composer-input]')
        if (input && typeof input.focus === 'function') {
          try {
            input.focus({ preventScroll: true })
          } catch {
            input.focus()
          }
        }
      }

      const focusTrigger = () => {
        const button = buttonRef.current
        if (button && typeof button.focus === 'function') {
          try {
            button.focus({ preventScroll: true })
          } catch {
            button.focus()
          }
        }
      }

      const getNavigation = () => {
        try {
          if (typeof props.getPluginNavigation === 'function') return props.getPluginNavigation()
          if (props.pluginNavigation) return props.pluginNavigation
        } catch {
          // Ignore a broken optional service.
        }
        return undefined
      }

      const isFocusInPanel = () => {
        const panel = panelRef.current
        if (!panel) return false
        const active = typeof document !== 'undefined' ? document.activeElement : null
        return active !== null && active !== undefined && panel.contains(active)
      }

      const cancelRequest = (closeAfter) => {
        const controller = abortRef.current
        seqRef.current += 1
        abortRef.current = null
        if (controller !== null) controller.abort()
        if (!mounted.current) return
        setBusy(false)
        if (closeAfter) {
          setPanelOpen(false)
          setNotice(null)
          setError(null)
          setGuideFor(null)
        } else {
          setError(null)
          showNotice('cancelled', null, 'notice')
        }
      }

      const closePanel = (restoreFocus) => {
        const activeInPanel = isFocusInPanel()
        if (busy) {
          cancelRequest(true)
        } else {
          setPanelOpen(false)
          setNotice(null)
          setError(null)
          setGuideFor(null)
        }
        if (restoreFocus !== false && activeInPanel) focusTrigger()
      }

      const replaceDraftForAction = (newDraft, noticeKey, params) => {
        const now = latest.current
        const lock = draftLockKey(now)
        if (lock.length > 0) {
          showNotice(lock, null, 'notice')
          return false
        }
        if (typeof inputActions?.insertText !== 'function') return false
        const original = now.draft
        const applied = inputActions.insertText(newDraft, {
          start: 0,
          end: original.length,
          draftRev: now.draftRev,
        })
        if (!applied) {
          showNotice('draftChanged', null, 'warn')
          return false
        }
        setUndoState((previous) => ({
          original: previous && typeof previous.original === 'string' ? previous.original : original,
          enhanced: newDraft,
        }))
        showNotice(noticeKey, params, 'success')
        focusComposer()
        return true
      }

      const openPluginPage = (item) => {
        const navigation = getNavigation()
        if (navigation && typeof navigation.openList === 'function') {
          try {
            navigation.openList()
            showNotice('pluginPageOpened', null, 'success')
            return
          } catch {
            // Fall through to the hint.
          }
        }
        showNotice('guidePluginPageUnavailable', null, 'notice')
      }

      const handleRecAction = (action, item) => {
        if (action === 'skill') {
          if (!item.userInvocable) {
            showNotice('skillNotInvocable', null, 'notice')
            return
          }
          const now = latest.current
          const lock = draftLockKey(now)
          if (lock.length > 0) {
            showNotice(lock, null, 'notice')
            return
          }
          const prefix = `/${item.name} `
          if (now.draft.startsWith(prefix)) {
            showNotice('skillAlready', { name: item.name }, 'notice')
            focusComposer()
            return
          }
          replaceDraftForAction(prefix + now.draft, 'skillApplied', { name: item.name })
          return
        }
        if (action === 'plugin') {
          const navigation = getNavigation()
          if (navigation && typeof navigation.openBundle === 'function') {
            try {
              navigation.openBundle(item.name)
              showNotice('pluginOpened', { name: item.name }, 'success')
              return
            } catch {
              // Fall through to the hint.
            }
          }
          showNotice('guidePluginPageUnavailable', null, 'notice')
          return
        }
        if (action === 'guide') {
          setGuideFor((previous) => (previous === item.id ? null : item.id))
          return
        }
        if (action === 'create') {
          const prompt = typeof item.createPrompt === 'string' ? item.createPrompt.trim() : ''
          if (prompt.length === 0) {
            showNotice('failed', null, 'error')
            return
          }
          replaceDraftForAction(prompt, 'createApplied', null)
          return
        }
        if (action === 'copy') {
          void copyText(item.name).then((copied) => {
            if (!mounted.current) return
            if (copied) showNotice('guideCopied', { name: item.name }, 'success')
            else showNotice('guideCopyFailed', { name: item.name }, 'warn')
          })
          return
        }
        if (action === 'open-list') openPluginPage(item)
      }

      const startEnhance = async () => {
        if (busy) return
        const blocked = blockedReasonKey(draft, phase, occurrenceCount, sessionId)
        if (blocked.length > 0) {
          setError(null)
          showNotice(blocked, null, 'notice')
          setPanelOpen(true)
          return
        }
        if (typeof inputActions?.insertText !== 'function') return

        const snapshot = { ...latest.current }
        const mySeq = ++seqRef.current
        const requestSettings = settings
        setError(null)
        setNotice(null)
        setResult(null)
        setGuideFor(null)
        setBusy(true)
        setSettingsOpen(false)
        setPanelOpen(true)
        const controller = new AbortController()
        abortRef.current = controller
        try {
          const response = await fetch(ROUTE, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              sessionId,
              draft: snapshot.draft,
              guidance: requestSettings.guidance.trim(),
              format: requestSettings.format,
              recommend: requestSettings.recommend,
            }),
            signal: controller.signal,
          })
          let payload = null
          try {
            payload = await response.json()
          } catch {
            payload = null
          }
          if (!mounted.current || mySeq !== seqRef.current) return
          if (!response.ok) {
            const code = payload && typeof payload.code === 'string' ? payload.code : ''
            setError({ key: errorKey(code) })
            return
          }
          const enhanced = payload && typeof payload.text === 'string' ? payload.text.trim() : ''
          if (enhanced.length === 0) {
            setError({ key: 'emptyResult' })
            return
          }
          const recommendations = sanitizeRecommendations(payload?.recommendations)
          const sources = sanitizeSources(payload?.sources)
          const recommendationsUnavailable = payload?.recommendationsUnavailable === true
          const recommendationsSkipped = payload?.recommendationsSkipped === true
            || !requestSettings.recommend
          const now = latest.current
          const canAutoApply = now.draft === snapshot.draft
            && now.draftRev === snapshot.draftRev
            && now.phase === 'plain'
            && now.occurrenceCount === 0
            && !/^\s*>/m.test(now.draft)
          let applied = false
          if (canAutoApply) {
            applied = inputActions.insertText(enhanced, {
              start: 0,
              end: snapshot.draft.length,
              draftRev: snapshot.draftRev,
            })
          }
          setResult({
            text: enhanced,
            recommendations,
            sources,
            recommendationsUnavailable,
            recommendationsSkipped,
            applied: Boolean(applied),
          })
          setPanelOpen(true)
          if (applied) {
            setUndoState((previous) => ({
              original: previous && typeof previous.original === 'string' ? previous.original : snapshot.draft,
              enhanced,
            }))
            const active = typeof document !== 'undefined' ? document.activeElement : null
            const panel = panelRef.current
            const canRefocus = active === null || active === undefined || active === document.body
              || active === buttonRef.current || (panel !== null && panel.contains(active))
            if (canRefocus) focusComposer()
          } else {
            showNotice('draftChanged', null, 'warn')
          }
        } catch {
          if (!mounted.current || mySeq !== seqRef.current) return
          if (controller.signal.aborted) return
          setError({ key: 'network' })
        } finally {
          if (abortRef.current === controller) abortRef.current = null
          if (mounted.current && mySeq === seqRef.current) setBusy(false)
        }
      }

      const onUndo = () => {
        if (undoState === null || typeof inputActions?.insertText !== 'function') return
        const now = latest.current
        if (now.phase !== 'plain') {
          const lock = draftLockKey({ ...now, draft: '', occurrenceCount: 0 })
          showNotice(lock.length > 0 ? lock : 'undoUnavailable', null, 'warn')
          return
        }
        if (now.draft === undoState.original) return
        const restored = inputActions.insertText(undoState.original, {
          start: 0,
          end: now.draft.length,
          draftRev: now.draftRev,
        })
        if (!restored) {
          showNotice('undoUnavailable', null, 'warn')
          return
        }
        setResult((previous) => (previous ? { ...previous, applied: undoState.original === previous.text } : previous))
        showNotice('undone', null, 'success')
        focusComposer()
      }

      const applyEnhanced = () => {
        if (!result || busy || typeof inputActions?.insertText !== 'function') return
        const now = latest.current
        const lock = draftLockKey(now)
        if (lock.length > 0) {
          showNotice(lock, null, 'notice')
          return
        }
        const applied = inputActions.insertText(result.text, {
          start: 0,
          end: now.draft.length,
          draftRev: now.draftRev,
        })
        if (!applied) {
          showNotice('draftChanged', null, 'warn')
          return
        }
        setUndoState((previous) => ({
          original: previous && typeof previous.original === 'string' ? previous.original : now.draft,
          enhanced: result.text,
        }))
        setResult({ ...result, applied: true })
        setNotice(null)
        focusComposer()
      }

      useEffect(() => {
        mounted.current = true
        return () => {
          mounted.current = false
          seqRef.current += 1
          if (abortRef.current !== null) abortRef.current.abort()
        }
      }, [])

      useEffect(() => {
        saveSettings(settings)
      }, [settings])

      useEffect(() => {
        if (draft.length === 0 && undoState !== null) {
          setUndoState(null)
          showNotice('undoExpired', null, 'notice')
        }
      }, [draft])

      useIsoLayoutEffect(() => {
        if (!panelOpen) {
          setPos(null)
          return undefined
        }
        const update = () => {
          const anchor = rootRef.current
          if (!anchor) return
          const rect = anchor.getBoundingClientRect()
          const viewportWidth = window.innerWidth || 1024
          const viewportHeight = window.innerHeight || 768
          const width = Math.min(PANEL_WIDTH, Math.max(0, viewportWidth - 24))
          const left = Math.max(12, Math.min(rect.right - width, viewportWidth - width - 12))
          const above = rect.top - PANEL_GAP - 12
          const below = viewportHeight - rect.bottom - PANEL_GAP - 12
          const placeAbove = above >= 200 || above >= below
          const available = placeAbove ? above : below
          const maxHeight = Math.min(600, Math.max(180, available))
          const next = placeAbove
            ? { left: Math.round(left), width: Math.round(width), bottom: Math.round(viewportHeight - rect.top + PANEL_GAP), maxHeight: Math.round(maxHeight) }
            : { left: Math.round(left), width: Math.round(width), top: Math.round(rect.bottom + PANEL_GAP), maxHeight: Math.round(maxHeight) }
          setPos((previous) => {
            if (previous
              && previous.left === next.left
              && previous.width === next.width
              && previous.top === next.top
              && previous.bottom === next.bottom
              && previous.maxHeight === next.maxHeight) return previous
            return next
          })
        }
        update()
        window.addEventListener('resize', update)
        document.addEventListener('scroll', update, true)
        let observer = null
        if (typeof ResizeObserver === 'function' && rootRef.current) {
          observer = new ResizeObserver(update)
          observer.observe(rootRef.current)
        }
        return () => {
          window.removeEventListener('resize', update)
          document.removeEventListener('scroll', update, true)
          if (observer !== null) observer.disconnect()
        }
      }, [panelOpen])

      useEffect(() => {
        if (!panelOpen) return undefined
        const panel = panelRef.current
        if (!panel) return undefined
        const active = document.activeElement
        if (active === null || active === undefined || active === document.body || active === buttonRef.current) {
          try {
            panel.focus({ preventScroll: true })
          } catch {
            panel.focus()
          }
        }
        return undefined
      }, [panelOpen])

      useEffect(() => {
        if (!panelOpen) return undefined
        const onPointerDown = (event) => {
          if (busy) return
          const panel = panelRef.current
          const root = rootRef.current
          const target = event.target
          if (!(target instanceof Node)) return
          if (panel && panel.contains(target)) return
          if (root && root.contains(target)) return
          closePanel(false)
        }
        const onKeyDown = (event) => {
          if (event.key !== 'Escape') return
          event.stopPropagation()
          if (busy) cancelRequest(false)
          else closePanel(true)
        }
        document.addEventListener('pointerdown', onPointerDown, true)
        document.addEventListener('keydown', onKeyDown, true)
        return () => {
          document.removeEventListener('pointerdown', onPointerDown, true)
          document.removeEventListener('keydown', onKeyDown, true)
        }
      }, [panelOpen, busy])

      const reasonKey = blockedReasonKey(draft, phase, occurrenceCount, sessionId)
      const reason = reasonKey.length > 0 ? tr(reasonKey) : ''
      const label = busy ? tr('cancel') : tr('enhance')
      const accessibleLabel = busy ? tr('cancelAria') : tr('enhanceAria')
      const hint = busy ? tr('cancelHint') : reason.length > 0 ? reason : tr('hint')

      let announcement = ''
      if (busy) announcement = tr('enhancing')
      else if (error) announcement = tr(error.key)
      else if (notice) announcement = noticeText(notice)
      else if (result) announcement = tr(result.applied && draft === result.text ? 'appliedNotice' : 'statusNotApplied')

      const onClick = () => {
        if (busy) {
          cancelRequest(false)
          return
        }
        if (reasonKey.length > 0) {
          setError(null)
          showNotice(reasonKey, null, 'notice')
          setPanelOpen(true)
          return
        }
        void startEnhance()
      }

      const panelStyle = pos
        ? {
            left: `${pos.left}px`,
            width: `${pos.width}px`,
            maxHeight: `${pos.maxHeight}px`,
            ...(pos.bottom !== undefined ? { bottom: `${pos.bottom}px` } : { top: `${pos.top}px` }),
          }
        : { left: '12px', bottom: '80px', width: '320px', visibility: 'hidden' }

      const renderNotice = () => notice
        ? h('div', {
            className: 'dsh-pe-notice' + (notice.kind && notice.kind !== 'notice' ? ` dsh-pe-notice-${notice.kind}` : ''),
            role: 'status',
            'aria-live': 'polite',
          }, h('span', null, noticeText(notice)))
        : null

      const renderLoading = () => h('div', { className: 'dsh-pe-loading' },
        h('div', { className: 'dsh-pe-loading-line' }, h(Sparkle, { busy: true }), h('span', null, tr('enhancing'))),
        h('div', { className: 'dsh-pe-loading-note' }, tr('loadingNote')),
        h('div', { className: 'dsh-pe-skeleton', 'aria-hidden': 'true' },
          h('div', { className: 'dsh-pe-skeleton-row' }),
          h('div', { className: 'dsh-pe-skeleton-row' }),
          h('div', { className: 'dsh-pe-skeleton-row' })),
        h('div', { className: 'dsh-pe-loading-actions' },
          h('button', { type: 'button', className: 'dsh-pe-ghost', onClick: () => cancelRequest(false) }, tr('cancel'))))

      const renderError = () => h('div', { className: 'dsh-pe-error', role: 'alert' },
        h('div', { className: 'dsh-pe-error-text' }, tr(error.key)),
        h('div', { className: 'dsh-pe-error-actions' },
          h('button', { type: 'button', className: 'dsh-pe-subtle', onClick: () => { void startEnhance() } }, tr('retry')),
          h('button', { type: 'button', className: 'dsh-pe-ghost', onClick: () => closePanel(true) }, tr('close'))))

      const renderResult = () => {
        const sources = result.sources
        const recommendations = result.recommendations
        const stillApplied = result.applied && draft === result.text
        const recommendSkipped = result.recommendationsSkipped === true
        const recommendationMeta = recommendSkipped
          ? []
          : [formatText(tr('recSources'), { skills: sources.skills, plugins: sources.plugins })]
        if (!recommendSkipped && sources.market === 'ok') recommendationMeta.push(tr('recMarketOnline'))
        else if (!recommendSkipped && sources.market === 'off') recommendationMeta.push(tr('recNoMarket'))
        const hasList = recommendations.length > 0 && !result.recommendationsUnavailable && !recommendSkipped
        return h(React.Fragment, null,
          h('section', { className: 'dsh-pe-section' },
            h('div', { className: 'dsh-pe-section-head' },
              h('span', { className: 'dsh-pe-section-title' }, tr('resultLabel'))),
            h('div', {
              className: 'dsh-pe-preview',
              tabIndex: 0,
              role: 'textbox',
              'aria-readonly': 'true',
              'aria-label': tr('resultLabel'),
            }, result.text),
            h('div', { className: 'dsh-pe-result-foot' },
              h('span', { className: 'dsh-pe-status' + (stillApplied ? '' : ' is-pending') },
                h('span', { className: 'dsh-pe-status-dot', 'aria-hidden': 'true' }),
                h('span', null, tr(stillApplied ? 'statusApplied' : 'statusNotApplied'))),
              h('span', { className: 'dsh-pe-actions' },
                stillApplied
                  ? null
                  : h('button', { type: 'button', className: 'dsh-pe-subtle', onClick: applyEnhanced }, tr('applyDraft')),
                undoState === null || draft === undoState.original
                  ? null
                  : h('button', { type: 'button', className: 'dsh-pe-ghost', onClick: onUndo }, tr('undo'))))),
          h('section', { className: 'dsh-pe-section' },
            h('div', { className: 'dsh-pe-section-head' },
              h('span', { className: 'dsh-pe-section-title' }, tr('recHeading')),
              recommendationMeta.length > 0
                ? h('span', { className: 'dsh-pe-section-meta', title: recommendationMeta.join('') }, recommendationMeta.join(''))
                : null),
            recommendSkipped
              ? h('div', { className: 'dsh-pe-empty' }, tr('recSkipped'))
              : result.recommendationsUnavailable
                ? h('div', { className: 'dsh-pe-empty' }, tr('recFailed'))
                : hasList
                  ? h('div', { className: 'dsh-pe-list' },
                      recommendations.map((item) => h(RecommendationCard, {
                        key: item.id,
                        item,
                        tr,
                        expanded: guideFor === item.id,
                        onAction: handleRecAction,
                      })))
                  : h('div', { className: 'dsh-pe-empty' }, tr('recEmpty')),
            sources.market === 'failed'
              ? h('div', { className: 'dsh-pe-inline-note' }, tr('marketFailed'))
              : null))
      }

      const renderSettings = () => h('section', { className: 'dsh-pe-section' },
        h('div', { className: 'dsh-pe-section-head' },
          h('span', { className: 'dsh-pe-section-title' }, tr('settingsTitle'))),
        h('div', { className: 'dsh-pe-settings' },
          h('div', { className: 'dsh-pe-field' },
            h('div', { className: 'dsh-pe-field-head' },
              h('label', { className: 'dsh-pe-field-label', htmlFor: ids.guidance }, tr('guidanceLabel')),
              h('span', { className: 'dsh-pe-field-meta' }, formatText(tr('guidanceCount'), { count: settings.guidance.length }))),
            h('textarea', {
              id: ids.guidance,
              className: 'dsh-pe-textarea',
              value: settings.guidance,
              maxLength: GUIDANCE_MAX_CHARS,
              rows: 3,
              placeholder: tr('guidancePlaceholder'),
              onChange: (event) => updateSettings({ guidance: event.target.value.slice(0, GUIDANCE_MAX_CHARS) }),
            })),
          h('div', { className: 'dsh-pe-field' },
            h('div', { className: 'dsh-pe-field-head' },
              h('label', { className: 'dsh-pe-field-label', htmlFor: ids.format }, tr('formatLabel'))),
            h('select', {
              id: ids.format,
              className: 'dsh-pe-select',
              value: settings.format,
              onChange: (event) => updateSettings({
                format: FORMAT_VALUES.includes(event.target.value) ? event.target.value : 'auto',
              }),
            },
            h('option', { value: 'auto' }, tr('formatAuto')),
            h('option', { value: 'steps' }, tr('formatSteps')),
            h('option', { value: 'sections' }, tr('formatSections')),
            h('option', { value: 'concise' }, tr('formatConcise')))),
          h('div', { className: 'dsh-pe-field' },
            h('div', { className: 'dsh-pe-switch-row' },
              h('div', { className: 'dsh-pe-switch-text' },
                h('label', { className: 'dsh-pe-field-label', htmlFor: ids.recommend }, tr('recommendLabel')),
                h('span', { className: 'dsh-pe-switch-hint' }, tr('recommendHint'))),
              h('label', { className: 'dsh-pe-switch' },
                h('input', {
                  id: ids.recommend,
                  type: 'checkbox',
                  checked: settings.recommend,
                  onChange: (event) => updateSettings({ recommend: event.target.checked }),
                }),
                h('span', { className: 'dsh-pe-switch-track', 'aria-hidden': 'true' }))))),
        h('div', { className: 'dsh-pe-inline-note' }, tr('settingsHint')))

      const renderIdle = () => h('section', { className: 'dsh-pe-section' },
        h('div', { className: 'dsh-pe-idle-actions' },
          h('button', {
            type: 'button',
            className: 'dsh-pe-btn',
            disabled: reasonKey.length > 0,
            title: reason.length > 0 ? reason : undefined,
            onClick,
          }, tr('startEnhance'))))

      const panel = h('div', {
        className: 'dsh-pe-panel',
        id: ids.panel,
        ref: panelRef,
        role: 'dialog',
        'aria-modal': 'false',
        'aria-labelledby': ids.title,
        tabIndex: -1,
        style: panelStyle,
      },
      h('div', { className: 'dsh-pe-head' },
        h('div', { className: 'dsh-pe-mark', 'aria-hidden': 'true' }, h(Sparkle, { busy })),
        h('div', { className: 'dsh-pe-headtext' },
          h('div', { className: 'dsh-pe-kicker' }, tr('panelKicker')),
          h('h2', { className: 'dsh-pe-title', id: ids.title }, tr('panelTitle'))),
        h('button', {
          type: 'button',
          className: 'dsh-pe-close' + (settingsOpen ? ' is-active' : ''),
          'aria-label': tr('settingsAria'),
          'aria-pressed': settingsOpen ? 'true' : 'false',
          title: tr('settingsTitle'),
          onClick: () => setSettingsOpen((open) => !open),
        }, h(SlidersIcon)),
        h('button', {
          type: 'button',
          className: 'dsh-pe-close',
          'aria-label': tr('closeAria'),
          onClick: () => closePanel(true),
        }, h(CloseIcon))),
      h('div', { className: 'dsh-pe-body' },
        renderNotice(),
        settingsOpen ? renderSettings() : null,
        busy ? renderLoading() : error ? renderError() : result ? renderResult() : renderIdle()))

      const portal = panelOpen ? panel : null

      return h(React.Fragment, null,
        h('style', null, CSS),
        h('span', { className: 'dsh-pe-root', ref: rootRef },
          h('button', {
            type: 'button',
            ref: buttonRef,
            className: 'dsh-pe-btn',
            'aria-disabled': !busy && reasonKey.length > 0 ? 'true' : undefined,
            'aria-busy': busy ? 'true' : undefined,
            'aria-label': accessibleLabel,
            'aria-haspopup': 'dialog',
            'aria-expanded': panelOpen ? 'true' : 'false',
            'aria-controls': panelOpen ? ids.panel : undefined,
            'aria-describedby': ids.desc,
            title: hint,
            onClick,
            onMouseDown: (event) => event.preventDefault(),
          },
          h(Sparkle, { busy }),
          h('span', null, label)),
          h('button', {
            type: 'button',
            className: 'dsh-pe-settings-btn',
            'aria-label': tr('settingsAria'),
            'aria-expanded': panelOpen && settingsOpen ? 'true' : 'false',
            title: tr('settingsTitle'),
            disabled: busy || undefined,
            onClick: () => {
              const next = !(panelOpen && settingsOpen)
              setSettingsOpen(next)
              if (next) setPanelOpen(true)
            },
            onMouseDown: (event) => event.preventDefault(),
          }, h(SlidersIcon)),
          undoState !== null && !busy && !panelOpen && draft !== undoState.original
            ? h('button', {
                type: 'button',
                className: 'dsh-pe-undo',
                onClick: onUndo,
                onMouseDown: (event) => event.preventDefault(),
              }, h(UndoIcon), h('span', null, tr('undo')))
            : null,
          h('span', { id: ids.desc, className: 'dsh-pe-sr' }, hint),
          h('span', {
            className: 'dsh-pe-sr',
            role: 'status',
            'aria-live': 'polite',
            'aria-atomic': 'true',
          }, announcement)),
        portal === null
          ? null
          : createPortal
            ? createPortal(portal, document.body, ids.panel)
            : portal)
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-prompt-workbench: locale dictionaries')
        const getPluginNavigation = () => {
          try {
            if (typeof ctx.get === 'function') {
              const navigation = ctx.get('pluginNavigation')
              if (navigation && typeof navigation.openBundle === 'function') return navigation
            }
          } catch {
            // The plugin manager is optional.
          }
          return undefined
        }
        ctx.slots.inject('conversation.input.right', () =>
          ctx.slots.register({
            name: 'conversation.input.right',
            id: 'dsh-prompt-workbench',
            order: 100,
            locale: NS,
            label: 'Prompt Workbench',
          }, (props) => h(PromptEnhancerButton, { ...props, getPluginNavigation })))
      },
    }
  },
})

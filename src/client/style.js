
export const CSS = `
.tsPage { width: 100%; height: 100%; min-height: 0; overflow: auto; box-sizing: border-box; color: var(--ts-ui-label-primary); background: var(--ts-ui-bg-base); font-size: 14px; line-height: 1.5; }
/* Plugin-owned theme layer. Classic pages map these tokens to DSH host tokens;
   the cockpit theme overrides only this map, never the host aliases. */
.tsPage {
  --ts-ui-bg-base: var(--dsw-alias-bg-base);
  --ts-ui-bg-layer-1: var(--dsw-alias-bg-layer-1);
  --ts-ui-bg-layer-2: var(--dsw-alias-bg-layer-2);
  --ts-ui-border-l1: var(--dsw-alias-border-l1);
  --ts-ui-border-l2: var(--dsw-alias-border-l2);
  --ts-ui-brand-primary: var(--dsw-alias-brand-primary);
  --ts-ui-label-primary: var(--dsw-alias-label-primary);
  --ts-ui-label-primary-foreground: var(--dsw-alias-label-primary-foreground);
  --ts-ui-label-secondary: var(--dsw-alias-label-secondary);
  --ts-ui-state-error-primary: var(--dsw-alias-state-error-primary);
  --ts-ui-state-idle-primary: var(--dsw-alias-state-idle-primary);
  --ts-ui-state-success-primary: var(--dsw-alias-state-success-primary);
  --ts-ui-state-warn-primary: var(--dsw-alias-state-warn-primary);
}
.tsPage *, .tsPage *::before, .tsPage *::after { box-sizing: border-box; }
.tsPageHeader { max-width: 1400px; margin: 0 auto; padding: 28px clamp(20px, 4vw, 48px) 0; display: flex; flex-direction: column; gap: 18px; }
.tsHeaderBrand { display: flex; align-items: center; gap: 12px; min-width: 0; }
.tsBrandIcon { flex: none; width: 42px; height: 42px; display: flex; align-items: center; justify-content: center; border-radius: 12px; color: var(--ts-ui-brand-primary); background: color-mix(in srgb, var(--ts-ui-brand-primary) 12%, transparent); border: 1px solid color-mix(in srgb, var(--ts-ui-brand-primary) 22%, var(--ts-ui-border-l1)); }
.tsPageTitle { margin: 0; font-size: 24px; line-height: 1.25; font-weight: 600; letter-spacing: -0.01em; }
.tsPageSubtitle { margin: 5px 0 0; font-size: 13px; line-height: 1.5; color: var(--ts-ui-label-secondary); }
.tsTabs { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; border-bottom: 1px solid var(--ts-ui-border-l1); padding-bottom: 0; }
.tsTab { display: inline-flex; align-items: center; gap: 6px; min-height: 36px; padding: 0 12px; border: 1px solid transparent; border-bottom: 2px solid transparent; border-radius: 8px 8px 0 0; background: transparent; color: var(--ts-ui-label-secondary); font: inherit; font-size: 13px; cursor: pointer; transition: background .15s, color .15s; }
.tsTab:hover { color: var(--ts-ui-label-primary); background: color-mix(in srgb, var(--ts-ui-label-primary) 5%, transparent); }
.tsTabActive { color: var(--ts-ui-label-primary); font-weight: 600; border-bottom-color: var(--ts-ui-brand-primary); background: color-mix(in srgb, var(--ts-ui-brand-primary) 7%, transparent); }
.tsTabCount { font-size: 11px; line-height: 18px; min-width: 18px; padding: 0 5px; border-radius: 999px; background: color-mix(in srgb, var(--ts-ui-label-primary) 7%, transparent); color: var(--ts-ui-label-secondary); text-align: center; }
.tsPageMain { max-width: 1400px; margin: 0 auto; padding: 22px clamp(20px, 4vw, 48px) 56px; }
.tsPageState { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; min-height: 260px; padding: 56px 24px; text-align: center; color: var(--ts-ui-label-secondary); }
.tsPageState p { margin: 0; max-width: 560px; font-size: 13px; line-height: 1.6; }
.tsPageState .ts-banner { text-align: left; max-width: 680px; width: 100%; }
.tsSection { display: flex; flex-direction: column; gap: 0; min-width: 0; }
.tsSectionHead { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 12px 20px; margin-bottom: 18px; }
.tsSectionHead > div:first-child { min-width: 0; }
.tsSectionTitle { margin: 0; font-size: 18px; line-height: 1.4; font-weight: 600; }
.tsSectionSub { margin: 5px 0 0; max-width: 780px; font-size: 13px; line-height: 1.55; color: var(--ts-ui-label-secondary); }
.tsHeadActions { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px; }
.tsFilterBar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 16px; }
.tsAdvisorBar { display: flex; flex-direction: column; gap: 10px; margin-bottom: 16px; padding: 12px 14px; border: 1px solid var(--ts-ui-border-l2); border-radius: 10px; background: var(--ts-ui-bg-layer-1); }
.tsAdvisorHead { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 12px; }
.tsAdvisorHead strong { font-size: 13px; font-weight: 600; }
.tsAdvisorFields { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 10px 12px; }
.tsAdvisorFields > .ts-field { flex: 1 1 220px; min-width: 180px; }
.tsAdvisorActions { display: flex; flex: 0 0 auto; align-items: center; justify-content: flex-end; gap: 8px; margin-left: auto; }
.tsAdvisorTables { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.tsAdvisorTablesHead { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; }
.tsAdvisorTablesCount { font-size: 12px; color: var(--ts-ui-brand-primary); }
.tsAdvisorTablesState { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--ts-ui-label-secondary); }
.tsAdvisorTablesSearch { max-width: 260px; }
.tsAdvisorTablesGrid { max-height: 120px; }
.tsFilterSearch { flex: 1 1 240px; max-width: 380px; min-width: 180px; }
.tsFilterSelect { flex: 0 1 auto; width: auto; min-width: 130px; max-width: 220px; }
.tsFilterCount { color: var(--ts-ui-label-secondary); font-size: 12px; white-space: nowrap; }
.ts-backBtn { display: inline-flex; align-items: center; gap: 4px; margin: 0 0 5px; padding: 0; border: 0; background: transparent; color: var(--ts-ui-label-secondary); font: inherit; font-size: 12px; cursor: pointer; }
.ts-backBtn:hover { color: var(--ts-ui-label-primary); }
.ts-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 32px; padding: 0 12px; border: 1px solid var(--ts-ui-border-l2); border-radius: 8px; background: var(--ts-ui-bg-layer-1); color: var(--ts-ui-label-primary); font: inherit; font-size: 13px; line-height: 1.2; white-space: nowrap; cursor: pointer; transition: background .15s, border-color .15s, color .15s; }
.ts-btn:hover:not(:disabled) { background: color-mix(in srgb, var(--ts-ui-label-primary) 5%, var(--ts-ui-bg-layer-1)); }
.ts-btn:disabled { opacity: 0.5; cursor: default; }
.ts-btnPrimary { background: var(--ts-ui-brand-primary); border-color: var(--ts-ui-brand-primary); color: var(--ts-ui-label-primary-foreground); }
.ts-btnPrimary:hover:not(:disabled) { background: color-mix(in srgb, var(--ts-ui-brand-primary) 86%, var(--ts-ui-label-primary)); border-color: var(--ts-ui-brand-primary); }
.ts-btnDanger { color: var(--ts-ui-state-error-primary); border-color: color-mix(in srgb, var(--ts-ui-state-error-primary) 42%, var(--ts-ui-border-l2)); background: color-mix(in srgb, var(--ts-ui-state-error-primary) 6%, var(--ts-ui-bg-layer-1)); }
.ts-btnDanger:hover:not(:disabled) { background: color-mix(in srgb, var(--ts-ui-state-error-primary) 13%, var(--ts-ui-bg-layer-1)); }
.ts-btnSmall { min-height: 26px; padding: 0 8px; font-size: 12px; border-radius: 6px; }
.ts-iconBtn { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 30px; height: 30px; padding: 0; border: 1px solid transparent; border-radius: 8px; background: transparent; color: var(--ts-ui-label-secondary); cursor: pointer; }
.ts-iconBtn:hover:not(:disabled) { background: color-mix(in srgb, var(--ts-ui-label-primary) 7%, transparent); color: var(--ts-ui-label-primary); }
.ts-iconBtn:disabled { opacity: 0.45; cursor: default; }
.ts-iconBtnDanger:hover:not(:disabled) { color: var(--ts-ui-state-error-primary); background: color-mix(in srgb, var(--ts-ui-state-error-primary) 10%, transparent); }
.ts-banner { display: flex; align-items: flex-start; gap: 8px; margin-bottom: 14px; padding: 9px 11px; border: 1px solid var(--ts-ui-border-l1); border-radius: 10px; font-size: 13px; line-height: 1.45; }
.tsFormCard .ts-banner { margin-bottom: 0; }
.ts-banner-error { background: color-mix(in srgb, var(--ts-ui-state-error-primary) 7%, transparent); border-color: color-mix(in srgb, var(--ts-ui-state-error-primary) 28%, var(--ts-ui-border-l1)); }
.ts-banner-success { background: color-mix(in srgb, var(--ts-ui-state-success-primary) 8%, transparent); border-color: color-mix(in srgb, var(--ts-ui-state-success-primary) 28%, var(--ts-ui-border-l1)); }
.ts-bannerIcon { display: inline-flex; flex: none; margin-top: 2px; }
.ts-banner-error .ts-bannerIcon { color: var(--ts-ui-state-error-primary); }
.ts-banner-success .ts-bannerIcon { color: var(--ts-ui-state-success-primary); }
.ts-bannerText { flex: 1; min-width: 0; overflow-wrap: anywhere; white-space: pre-wrap; }
.ts-bannerClose { width: 22px; height: 22px; margin: -2px -3px -2px auto; }
.ts-spinner { display: inline-block; flex: none; width: 14px; height: 14px; border: 2px solid color-mix(in srgb, var(--ts-ui-label-secondary) 30%, transparent); border-top-color: var(--ts-ui-brand-primary); border-radius: 50%; animation: tsSpin .8s linear infinite; }
@keyframes tsSpin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .ts-spinner { animation-duration: 2.4s; } }
.ts-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 48px 24px; border: 1px dashed var(--ts-ui-border-l2); border-radius: 16px; background: color-mix(in srgb, var(--ts-ui-bg-layer-1) 72%, transparent); text-align: center; color: var(--ts-ui-label-secondary); }
.ts-emptyIcon { display: flex; align-items: center; justify-content: center; width: 58px; height: 58px; border-radius: 16px; color: var(--ts-ui-brand-primary); background: color-mix(in srgb, var(--ts-ui-brand-primary) 11%, transparent); }
.ts-empty h3 { margin: 0; font-size: 17px; line-height: 1.4; font-weight: 600; color: var(--ts-ui-label-primary); }
.ts-empty p { margin: 0; max-width: 480px; font-size: 13px; line-height: 1.6; }
.ts-emptyActions { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 8px; }
.ts-field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.ts-label { font-size: 13px; font-weight: 600; color: var(--ts-ui-label-primary); }
.ts-sublabel { display: block; margin-bottom: 6px; font-size: 12px; font-weight: 500; color: var(--ts-ui-label-secondary); }
.ts-help { margin: 0; font-size: 12px; line-height: 1.45; color: var(--ts-ui-label-secondary); }
.tsPaginationGuide { display: flex; flex-direction: column; gap: 5px; padding: 10px 12px; border: 1px solid var(--ts-ui-border-l1); border-radius: 10px; background: color-mix(in srgb, var(--ts-ui-brand-primary) 5%, transparent); }
.tsPaginationExample { margin: 0; font-size: 12px; line-height: 1.55; color: var(--ts-ui-label-secondary); overflow-wrap: anywhere; }
.ts-span2 { grid-column: 1 / -1; min-width: 0; }
.ts-fieldSpacer { display: none; }
.tsFormCard { display: flex; flex-direction: column; gap: 18px; min-width: 0; padding: 20px; border: 1px solid var(--ts-ui-border-l1); border-radius: 14px; background: var(--ts-ui-bg-layer-1); }
.tsFormIntro { display: flex; align-items: flex-start; gap: 9px; padding: 10px 12px; border-radius: 8px; background: color-mix(in srgb, var(--ts-ui-brand-primary) 6%, transparent); color: var(--ts-ui-label-secondary); font-size: 12.5px; line-height: 1.5; }
.tsFormIntro > svg { flex: none; margin-top: 1px; color: var(--ts-ui-brand-primary); }
.tsFormNotices { display: flex; flex-direction: column; gap: 10px; }
.tsCopyNote { display: flex; align-items: flex-start; gap: 8px; padding: 8px 10px; border: 1px solid color-mix(in srgb, var(--ts-ui-brand-primary) 24%, var(--ts-ui-border-l1)); border-radius: 8px; background: color-mix(in srgb, var(--ts-ui-brand-primary) 5%, transparent); color: var(--ts-ui-label-secondary); font-size: 12px; line-height: 1.5; }
.tsCopyNote > svg { flex: none; margin-top: 2px; color: var(--ts-ui-brand-primary); }
.tsCopyNote > span { min-width: 0; overflow-wrap: anywhere; }
.tsFormGrid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px 20px; min-width: 0; }
.tsFormActions { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding-top: 16px; border-top: 1px solid var(--ts-ui-border-l1); }
.tsFormActionRight { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px; }
.ts-input { width: 100%; min-height: 34px; padding: 6px 10px; border: 1px solid var(--ts-ui-border-l2); border-radius: 8px; background: var(--ts-ui-bg-base); color: var(--ts-ui-label-primary); font: inherit; font-size: 13px; line-height: 1.45; transition: border-color .15s, box-shadow .15s; }
.ts-input::placeholder { color: var(--ts-ui-label-secondary); opacity: 0.78; }
.ts-input:focus { outline: none; border-color: var(--ts-ui-brand-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--ts-ui-brand-primary) 18%, transparent); }
.ts-input:disabled { opacity: 0.55; }
.ts-select { cursor: pointer; }
.ts-textarea { min-height: 190px; resize: vertical; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12.5px; line-height: 1.55; white-space: pre-wrap; overflow-wrap: anywhere; word-break: break-word; tab-size: 2; overflow: auto; }
.tsSqlActions { display: flex; justify-content: flex-start; margin-top: 6px; }
.ts-secretWrap { position: relative; }
.ts-secretWrap .ts-input { padding-right: 36px; }
.ts-secretToggle { position: absolute; top: 50%; right: 3px; width: 28px; height: 28px; transform: translateY(-50%); }
.ts-checkboxRow { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; color: var(--ts-ui-label-secondary); cursor: pointer; }
.ts-checkboxRow input { margin: 0; accent-color: var(--ts-ui-brand-primary); }
.ts-checkGrid { display: flex; flex-wrap: wrap; gap: 6px; max-height: 152px; min-height: 38px; padding: 5px; overflow: auto; border: 1px solid var(--ts-ui-border-l1); border-radius: 8px; background: var(--ts-ui-bg-base); }
.ts-checkPill { display: inline-flex; align-items: center; gap: 6px; padding: 4px 8px; border-radius: 6px; font-size: 12px; color: var(--ts-ui-label-secondary); cursor: pointer; }
.ts-checkPill input { margin: 0; accent-color: var(--ts-ui-brand-primary); }
.ts-checkPillOn { color: var(--ts-ui-label-primary); background: color-mix(in srgb, var(--ts-ui-brand-primary) 10%, transparent); }
.ts-checkPillDisabled { opacity: 0.5; cursor: not-allowed; }
.ts-segmented { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
.ts-segment { min-height: 30px; padding: 0 10px; border: 1px solid var(--ts-ui-border-l1); border-radius: 7px; background: transparent; color: var(--ts-ui-label-secondary); font: inherit; font-size: 12px; line-height: 1.2; cursor: pointer; transition: background .15s, color .15s, border-color .15s; }
.ts-segment:hover:not(:disabled) { color: var(--ts-ui-label-primary); background: color-mix(in srgb, var(--ts-ui-label-primary) 5%, transparent); }
.ts-segmentActive { color: var(--ts-ui-label-primary); border-color: var(--ts-ui-brand-primary); background: color-mix(in srgb, var(--ts-ui-brand-primary) 11%, transparent); font-weight: 600; }
.ts-segment:disabled { opacity: 0.55; cursor: default; }
.tsCardGrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 330px), 1fr)); gap: 16px; align-items: start; }
.tsReportGrid { grid-template-columns: repeat(auto-fill, minmax(min(100%, 360px), 1fr)); }
.tsCard { display: flex; flex-direction: column; gap: 13px; min-width: 0; padding: 18px; border: 1px solid var(--ts-ui-border-l1); border-radius: 14px; background: var(--ts-ui-bg-layer-1); transition: border-color .15s; }
.tsCard:hover { border-color: var(--ts-ui-border-l2); }
.tsCardTop { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 10px 12px; min-width: 0; }
.tsCardTitleWrap { display: flex; flex: 1 1 180px; flex-direction: column; gap: 6px; min-width: 0; }
.tsCardTitleRow { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; min-width: 0; }
.tsCardTitle { margin: 0; font-size: 15px; line-height: 1.35; font-weight: 600; overflow-wrap: anywhere; }
.tsBadge { flex: none; padding: 2px 8px; border: 1px solid var(--ts-ui-border-l2); border-radius: 999px; color: var(--ts-ui-label-secondary); font-size: 11px; line-height: 1.45; white-space: nowrap; }
.tsBadgeTd { color: var(--ts-ui-brand-primary); border-color: color-mix(in srgb, var(--ts-ui-brand-primary) 30%, var(--ts-ui-border-l1)); background: color-mix(in srgb, var(--ts-ui-brand-primary) 8%, transparent); }
.tsBadgeInflux { color: var(--ts-ui-label-primary); border-color: var(--ts-ui-border-l2); background: color-mix(in srgb, var(--ts-ui-label-primary) 6%, transparent); }
.tsCardUrl { margin: 0; color: var(--ts-ui-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 1.45; overflow-wrap: anywhere; word-break: break-all; }
.tsCardDesc { margin: 0; color: var(--ts-ui-label-secondary); font-size: 13px; line-height: 1.45; overflow-wrap: anywhere; }
.tsDeleteNotice { padding: 8px 10px; border-radius: 8px; background: color-mix(in srgb, var(--ts-ui-state-warn-primary) 11%, transparent); color: var(--ts-ui-state-warn-primary); font-size: 12.5px; line-height: 1.45; }
.tsCardActions { display: flex; flex: none; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 5px; }
.tsMetaGrid { display: grid; grid-template-columns: repeat(auto-fit, minmax(105px, 1fr)); gap: 10px 14px; margin: 0; }
.tsMetaGrid dt { margin: 0 0 2px; color: var(--ts-ui-label-secondary); font-size: 11px; line-height: 1.4; }
.tsMetaGrid dd { margin: 0; font-size: 13px; line-height: 1.45; overflow-wrap: anywhere; }
.tsCredentialSaved { color: var(--ts-ui-state-success-primary); }
.tsCredentialEmpty { color: var(--ts-ui-label-secondary); }
/* List cards share a tinted gradient rim and inset highlight so each edge reads as a crafted surface, not a faint outline. */
.tsConnectionCard, .tsModelSourceCard, .tsModelDictCard, .tsReportCard { --ts-card-accent: var(--ts-ui-brand-primary); border: 1px solid transparent; border-radius: 16px; background: linear-gradient(180deg, color-mix(in srgb, var(--ts-card-accent) 5%, var(--ts-ui-bg-layer-1)) 0%, var(--ts-ui-bg-layer-1) 38%) padding-box, linear-gradient(140deg, color-mix(in srgb, var(--ts-card-accent) 52%, var(--ts-ui-border-l2)) 0%, color-mix(in srgb, var(--ts-ui-border-l2) 86%, var(--ts-ui-border-l1)) 32%, var(--ts-ui-border-l2) 68%, color-mix(in srgb, var(--ts-card-accent) 30%, var(--ts-ui-border-l2)) 100%) border-box; background-origin: padding-box, border-box; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.46), 0 1px 2px rgba(9, 25, 48, 0.07), 0 8px 22px -12px rgba(9, 25, 48, 0.3); transition: box-shadow .18s ease; }
.tsConnectionCard:hover, .tsModelSourceCard:hover, .tsModelDictCard:hover, .tsReportCard:hover { border-color: transparent; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.58), 0 0 0 1px color-mix(in srgb, var(--ts-card-accent) 24%, transparent), 0 2px 4px rgba(9, 25, 48, 0.08), 0 12px 28px -12px rgba(9, 25, 48, 0.36); }
.tsTestResult { display: flex; align-items: flex-start; gap: 8px; padding: 8px 10px; border-radius: 8px; background: color-mix(in srgb, var(--ts-ui-label-primary) 4%, transparent); font-size: 12.5px; line-height: 1.45; }
.tsTestResult > div { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.tsTestResult strong { font-weight: 500; }
.tsTestResult > svg { flex: none; margin-top: 2px; }
.tsTestResultOk { background: color-mix(in srgb, var(--ts-ui-state-success-primary) 8%, transparent); }
.tsTestResultOk > svg { color: var(--ts-ui-state-success-primary); }
.tsTestResultError { background: color-mix(in srgb, var(--ts-ui-state-error-primary) 8%, transparent); }
.tsTestResultError > svg { color: var(--ts-ui-state-error-primary); }
.tsTestDetail { display: block; color: var(--ts-ui-label-secondary); font-size: 12px; overflow-wrap: anywhere; }
.tsDangerText { color: var(--ts-ui-state-error-primary); }
.tsModelBlock { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
.tsModelBlock + .tsModelBlock { margin-top: 26px; padding-top: 22px; border-top: 1px solid var(--ts-ui-border-l1); }
.tsModelBlockHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.tsModelBlockTitle { margin: 0 0 4px; font-size: 15px; line-height: 1.4; font-weight: 600; }
.tsModelSubsection { display: flex; flex-direction: column; gap: 12px; padding-top: 18px; border-top: 1px solid var(--ts-ui-border-l1); }
.tsModelSubTitle { margin: 0; font-size: 14px; line-height: 1.4; font-weight: 600; }
.tsModelLines { min-height: 82px; white-space: pre; }
.tsModelMapGrid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px 14px; }
.tsModelPreviewBlock { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.tsModelPreviewTitle { margin: 0; font-size: 13px; line-height: 1.4; font-weight: 600; }
.tsModelTableScroll { height: auto; max-height: 290px; }
.tsModelCode { display: block; margin-top: 2px; color: var(--ts-ui-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; line-height: 1.45; overflow-wrap: anywhere; }
.tsModelDictGrid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 460px), 1fr)); gap: 16px; align-items: start; }
.tsModelDictCard { min-width: 0; }
.tsModelSyncRow { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 8px; min-width: 0; padding-top: 2px; }
.tsModelSyncRow .ts-field { flex: 1 1 220px; }
.tsModelColumnEditor { display: flex; flex-direction: column; gap: 8px; min-width: 0; padding-top: 2px; }
.tsModelColumnGrid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px 14px; min-width: 0; }
.tsModelColumnGrid .ts-field { min-width: 0; }
.tsModelColumnActions { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; min-width: 0; }
.tsModelColumnActions .ts-help { flex: 1 1 220px; min-width: 0; }
.tsModelManualBlock { display: flex; flex-direction: column; gap: 10px; min-width: 0; padding-top: 12px; border-top: 1px solid var(--ts-ui-border-l1); }
.tsModelManualHead { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; min-width: 0; }
.tsModelManualButtons { display: flex; flex-wrap: wrap; gap: 6px; }
.tsModelManualForm { display: flex; flex-direction: column; gap: 10px; min-width: 0; padding: 10px 12px; border: 1px solid var(--ts-ui-border-l1); border-radius: 10px; background: var(--ts-ui-bg-base); }
.tsModelManualFormTitle { margin: 0; font-size: 12.5px; line-height: 1.4; font-weight: 600; }
.tsModelManualFormActions { display: flex; flex-wrap: wrap; gap: 8px; }
.tsModelManualList { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.tsModelManualGroup { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.tsModelManualItem { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; min-width: 0; padding: 8px 10px; border: 1px solid var(--ts-ui-border-l1); border-radius: 8px; background: var(--ts-ui-bg-base); }
.tsModelManualModelRow { border-color: var(--ts-ui-border-l2); }
.tsModelManualChildren { display: flex; flex-direction: column; gap: 4px; min-width: 0; margin-left: 14px; padding-left: 12px; border-left: 2px solid var(--ts-ui-border-l1); }
.tsModelManualChild { background: color-mix(in srgb, var(--ts-ui-bg-base) 72%, transparent); }
.tsModelManualInfo { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-width: 0; }
.tsModelManualInfo strong { font-size: 13px; font-weight: 600; overflow-wrap: anywhere; }
.tsModelManualInfo .tsModelCode { display: inline; margin-top: 0; }
.tsModelManualItemActions { display: flex; flex-wrap: wrap; gap: 6px; }
.tsModelOriginBadge { margin-left: 4px; }
.tsModelSourceCard .tsMetaGrid { min-height: 60px; }
.tsModelSourceCard .ts-help { margin: 0; }
/* Connection cards share the square report-card footprint so the grid reads as even tiles.
   Columns are capped at the same 320px as the square card; with 1fr tracks wider than 320px the
   aspect-ratio card still shrinks to 320px wide and leaves a wide gap before the next card. */
.tsConnectionGrid { grid-template-columns: repeat(auto-fill, minmax(0, 320px)); justify-content: start; gap: 8px; align-items: stretch; }
.tsConnectionGrid > .tsConnectionCard { aspect-ratio: 1 / 1; max-height: 320px; }
.tsReportMeta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; color: var(--ts-ui-label-secondary); font-size: 12px; }
.tsConnectionName { overflow-wrap: anywhere; }
.tsDot { opacity: 0.6; }
.tsSqlSnippet { margin: 0; max-height: 104px; padding: 10px 12px; overflow: auto; border: 1px solid var(--ts-ui-border-l1); border-radius: 8px; background: var(--ts-ui-bg-base); color: var(--ts-ui-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; line-height: 1.5; white-space: pre; tab-size: 2; }
/* Report library cards: an accent glyph, a calm hierarchy and a compact SQL preview. */
.tsReportGrid { gap: 8px; align-items: stretch; grid-auto-rows: 1fr; }
.tsReportCard { --ts-report-accent: var(--ts-ui-brand-primary); --ts-card-accent: var(--ts-report-accent); --ts-report-ink: color-mix(in srgb, var(--ts-report-accent) 58%, var(--ts-ui-label-primary)); position: relative; gap: 13px; padding: 18px 20px 20px; overflow: hidden; }
/* Saved report cards use a square footprint so the library reads as even tiles; suggestion cards hold a fixed-height chart preview and stay auto-height.
   Like connection cards, saved-report columns are capped at the square card's 320px so tiles fill their columns instead of leaving wide gaps. */
.tsReportGrid:not(.tsSuggestionGrid) { grid-template-columns: repeat(auto-fill, minmax(0, 320px)); justify-content: start; }
.tsReportGrid:not(.tsSuggestionGrid) > .tsReportCard { aspect-ratio: 1 / 1; max-height: 320px; }
.tsReportGrid > .tsReportCard .tsSqlBlock { display: flex; flex: 1 1 auto; flex-direction: column; min-height: 0; }
.tsReportGrid > .tsReportCard .tsSqlSnippet { flex: 1 1 auto; min-height: 0; }
.tsReportGrid > .tsReportCard .tsReportHead,
.tsReportGrid > .tsReportCard .tsReportMeta,
.tsReportGrid > .tsReportCard .tsDeleteNotice,
.tsReportGrid > .tsReportCard .tsSuggestionPreview { flex: none; }
.tsReportCard::before { content: ''; position: absolute; inset: 0 0 auto 0; height: 2px; pointer-events: none; opacity: .82; background: linear-gradient(90deg, var(--ts-report-accent), color-mix(in srgb, var(--ts-report-accent) 30%, transparent) 46%, transparent 92%); }
.tsReportCard[data-chart-type="area"] { --ts-report-accent: var(--ts-ui-state-success-primary); }
.tsReportCard[data-chart-type="bar"] { --ts-report-accent: var(--ts-ui-state-warn-primary); }
.tsReportCard[data-chart-type="combo"] { --ts-report-accent: color-mix(in srgb, var(--ts-ui-brand-primary) 55%, var(--ts-ui-state-warn-primary)); }
.tsReportCard[data-chart-type="stackedBar"] { --ts-report-accent: color-mix(in srgb, var(--ts-ui-state-success-primary) 60%, var(--ts-ui-brand-primary)); }
.tsReportCard[data-chart-type="stackedArea"] { --ts-report-accent: color-mix(in srgb, var(--ts-ui-state-success-primary) 70%, var(--ts-ui-state-idle-primary)); }
.tsReportCard[data-chart-type="dualCombo"] { --ts-report-accent: color-mix(in srgb, var(--ts-ui-brand-primary) 58%, var(--ts-ui-state-warn-primary)); }
.tsReportCard[data-chart-type="scatter"] { --ts-report-accent: color-mix(in srgb, var(--ts-ui-brand-primary) 58%, var(--ts-ui-state-success-primary)); }
.tsReportCard[data-chart-type="heatmap"] { --ts-report-accent: color-mix(in srgb, var(--ts-ui-state-warn-primary) 58%, var(--ts-ui-state-error-primary)); }
.tsReportCard[data-chart-type="histogram"] { --ts-report-accent: color-mix(in srgb, var(--ts-ui-brand-primary) 50%, var(--ts-ui-state-idle-primary)); }
.tsReportCard[data-chart-type="alarmList"] { --ts-report-accent: var(--ts-ui-state-error-primary); }
.tsReportCard[data-chart-type="stateTimeline"] { --ts-report-accent: color-mix(in srgb, var(--ts-ui-state-success-primary) 56%, var(--ts-ui-state-warn-primary)); }
.tsReportCard[data-chart-type="stat"] { --ts-report-accent: color-mix(in srgb, var(--ts-ui-brand-primary) 45%, var(--ts-ui-state-idle-primary)); }
.tsReportCard[data-chart-type="gauge"] { --ts-report-accent: color-mix(in srgb, var(--ts-ui-state-warn-primary) 65%, var(--ts-ui-brand-primary)); }
.tsReportCard[data-chart-type="tank"] { --ts-report-accent: color-mix(in srgb, var(--ts-ui-state-idle-primary) 68%, var(--ts-ui-brand-primary)); }
.tsReportCard[data-chart-type="sparkline"] { --ts-report-accent: color-mix(in srgb, var(--ts-ui-state-success-primary) 55%, var(--ts-ui-brand-primary)); }
.tsReportCard[data-chart-type="pie"] { --ts-report-accent: color-mix(in srgb, var(--ts-ui-state-warn-primary) 52%, var(--ts-ui-state-error-primary)); }
.tsReportCard[data-chart-type="donut"] { --ts-report-accent: color-mix(in srgb, var(--ts-ui-brand-primary) 50%, var(--ts-ui-state-idle-primary)); }
.tsReportCard[data-chart-type="table"] { --ts-report-accent: var(--ts-ui-label-secondary); }
.tsReportHead { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 10px 12px; min-width: 0; }
.tsReportLead { display: flex; flex: 1 1 220px; align-items: flex-start; gap: 12px; min-width: 0; }
.tsReportGlyph { display: flex; flex: none; align-items: center; justify-content: center; width: 40px; height: 40px; border: 1px solid color-mix(in srgb, var(--ts-report-accent) 24%, transparent); border-radius: 11px; color: var(--ts-report-ink); background: color-mix(in srgb, var(--ts-report-accent) 10%, transparent); }
.tsReportHeading { display: flex; flex: 1; flex-direction: column; gap: 5px; min-width: 0; }
/* Reserve two title lines so cards with a one-line title keep the same head height as wrapped ones. */
.tsReportTitle { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; min-height: 2.7em; overflow: hidden; font-size: 16px; line-height: 1.35; letter-spacing: -.01em; }
.tsReportBadge { color: var(--ts-report-ink); border-color: color-mix(in srgb, var(--ts-report-accent) 28%, var(--ts-ui-border-l1)); background: color-mix(in srgb, var(--ts-report-accent) 8%, transparent); font-weight: 500; }
.tsReportDesc { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; min-height: 3em; margin: 0; overflow: hidden; color: var(--ts-ui-label-secondary); font-size: 12.5px; line-height: 1.5; overflow-wrap: anywhere; }
.tsReportDescEmpty { opacity: .66; font-style: italic; }
.tsReportActions { align-items: center; gap: 2px; }
.tsReportEdit { min-height: 28px; padding: 0 8px; gap: 4px; border-color: transparent; background: transparent; color: var(--ts-ui-label-secondary); }
.tsReportEdit:hover:not(:disabled) { color: var(--ts-ui-label-primary); background: color-mix(in srgb, var(--ts-ui-label-primary) 6%, transparent); }
.tsReportDelete { width: 28px; height: 28px; }
.tsReportMeta { display: flex; flex-wrap: wrap; align-items: center; gap: 5px 7px; min-width: 0; padding: 8px 10px; border: 1px solid color-mix(in srgb, var(--ts-ui-border-l1) 72%, transparent); border-radius: 9px; background: color-mix(in srgb, var(--ts-ui-label-primary) 2.5%, transparent); color: var(--ts-ui-label-secondary); font-size: 11.5px; line-height: 1.4; }
.tsReportSource { display: inline-flex; align-items: center; gap: 5px; min-width: 0; color: var(--ts-ui-label-primary); font-weight: 500; }
.tsReportSource > svg { flex: none; color: var(--ts-report-ink); }
.tsReportSource.tsDangerText { color: var(--ts-ui-state-error-primary); }
.tsReportSource.tsDangerText > svg { color: currentColor; }
.tsReportDb { min-width: 0; overflow-wrap: anywhere; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; }
.tsReportDb.tsDangerText { color: var(--ts-ui-state-error-primary); }
.tsReportUsage { display: inline-flex; align-items: center; gap: 4px; margin-left: auto; color: var(--ts-ui-label-secondary); white-space: nowrap; }
.tsReportUsage > svg { flex: none; }
.tsSqlBlock { overflow: hidden; border: 1px solid var(--ts-ui-border-l1); border-radius: 10px; background: color-mix(in srgb, var(--ts-ui-bg-base) 86%, var(--ts-ui-bg-layer-1)); transition: border-color .18s; }
.tsReportCard:hover .tsSqlBlock { border-color: color-mix(in srgb, var(--ts-report-accent) 20%, var(--ts-ui-border-l1)); }
.tsSqlBlockHead { display: flex; align-items: center; gap: 5px; padding: 6px 11px; border-bottom: 1px solid color-mix(in srgb, var(--ts-ui-border-l1) 75%, transparent); color: var(--ts-ui-label-secondary); font-size: 10.5px; line-height: 1.35; letter-spacing: .04em; }
.tsSqlBlockHead > svg { flex: none; opacity: .78; }
.tsSqlBlockType { margin-left: auto; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 10px; letter-spacing: .08em; opacity: .62; }
.tsReportCard .tsSqlSnippet { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 4; max-height: none; padding: 9px 11px 11px; overflow: hidden; border: 0; border-radius: 0; background: transparent; color: color-mix(in srgb, var(--ts-ui-label-secondary) 84%, var(--ts-ui-label-primary)); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; line-height: 1.55; white-space: pre-wrap; overflow-wrap: anywhere; word-break: break-word; tab-size: 2; }
.tsEditorLayout { display: grid; grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr); align-items: start; gap: 18px; min-width: 0; }
.tsReportForm { min-width: 0; }
.tsReportFormActions { margin-top: 0; }
.ts-fieldSection { display: flex; flex-direction: column; gap: 6px; padding-top: 2px; }
.ts-fieldSectionTitle { margin: 0; font-size: 13px; font-weight: 600; }
.ts-fieldGrid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 14px; }
.tsPreviewPanel { display: flex; flex-direction: column; gap: 12px; min-width: 0; padding: 16px; border: 1px solid var(--ts-ui-border-l1); border-radius: 14px; background: var(--ts-ui-bg-layer-1); }
.tsPreviewHead { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 8px; }
.tsPreviewTitle { margin: 0; font-size: 15px; line-height: 1.4; font-weight: 600; }
.tsPreviewMeta { margin: 4px 0 0; color: var(--ts-ui-label-secondary); font-size: 12px; }
.tsStaleNote { display: flex; align-items: flex-start; gap: 6px; padding: 8px 10px; border-radius: 8px; background: color-mix(in srgb, var(--ts-ui-state-warn-primary) 11%, transparent); color: var(--ts-ui-state-warn-primary); font-size: 12px; line-height: 1.45; }
.tsStaleNote > svg { flex: none; margin-top: 1px; }
.tsPreviewBody { display: flex; flex-direction: column; height: 430px; min-height: 260px; min-width: 0; }
.tsPreviewBody > * { flex: 1; min-width: 0; min-height: 0; }
.ts-dataEmpty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; width: 100%; height: 100%; min-height: 100px; padding: 16px; text-align: center; color: var(--ts-ui-label-secondary); font-size: 13px; line-height: 1.5; }
.ts-tableScroll { width: 100%; height: 100%; min-height: 0; overflow: auto; border: 1px solid var(--ts-ui-border-l1); border-radius: 8px; background: var(--ts-ui-bg-base); }
.ts-table { width: 100%; min-width: max-content; border-collapse: collapse; font-size: 12px; line-height: 1.45; }
.ts-table th { position: sticky; top: 0; z-index: 1; padding: 7px 10px; background: var(--ts-ui-bg-layer-2); color: var(--ts-ui-label-secondary); font-weight: 600; text-align: left; white-space: nowrap; border-bottom: 1px solid var(--ts-ui-border-l2); }
.ts-table td { max-width: 280px; padding: 6px 10px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; border-bottom: 1px solid var(--ts-ui-border-l1); }
.ts-table tbody tr:last-child td { border-bottom: 0; }
.ts-table tbody tr:hover td { background: color-mix(in srgb, var(--ts-ui-label-primary) 4%, transparent); }
.ts-fallback { display: flex; flex-direction: column; gap: 8px; width: 100%; height: 100%; min-height: 0; }
.ts-fallback .ts-tableScroll { flex: 1; }
.ts-fallbackNote { margin: 0; color: var(--ts-ui-label-secondary); font-size: 12px; }
.ts-stat { display: flex; flex-direction: column; align-items: flex-start; justify-content: center; gap: 2px; width: 100%; height: 100%; min-width: 0; padding: 8px 6px 4px; }
.ts-statValue { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--ts-ui-label-primary); font-size: clamp(26px, 4vw, 42px); line-height: 1.15; font-weight: 600; letter-spacing: -0.02em; }
.ts-statLabel { max-width: 100%; overflow-wrap: anywhere; color: var(--ts-ui-label-secondary); font-size: 12px; }
.ts-statMeta { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--ts-ui-label-secondary); font-size: 11px; opacity: 0.82; }
.ts-gaugeConfig { display: flex; flex-direction: column; gap: 10px; padding: 12px 14px; border: 1px solid var(--ts-ui-border-l1); border-radius: 10px; background: color-mix(in srgb, var(--ts-ui-label-primary) 2.5%, transparent); }
.ts-gaugeFields { grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); }
.tsGaugeWrap { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; width: 100%; height: 100%; min-width: 0; min-height: 0; padding: 2px 4px; overflow: hidden; }
.tsGauge { --ts-gauge-color: var(--ts-ui-state-success-primary); position: relative; flex: 0 1 auto; width: min(100%, 190px); max-height: 100%; min-height: 0; aspect-ratio: 1; margin: 0 auto; }
.tsGauge-warn { --ts-gauge-color: var(--ts-ui-state-warn-primary); }
.tsGauge-danger { --ts-gauge-color: var(--ts-ui-state-error-primary); }
.tsGauge svg { display: block; width: 100%; height: 100%; overflow: visible; }
.tsGaugeTrack { fill: none; stroke: color-mix(in srgb, var(--ts-ui-border-l2) 55%, transparent); stroke-width: 8; stroke-linecap: round; }
.tsGaugeArc { fill: none; stroke: var(--ts-gauge-color); stroke-width: 8; stroke-linecap: round; transition: stroke-dasharray .35s ease, stroke .2s ease; }
.tsGaugeCenter { position: absolute; inset: 12% 12% 16%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; min-width: 0; text-align: center; pointer-events: none; }
.tsGaugeValueRow { display: flex; align-items: baseline; justify-content: center; gap: 3px; max-width: 100%; }
.tsGaugeValue { max-width: 100%; overflow: hidden; color: var(--ts-ui-label-primary); font-size: clamp(24px, 3.2vw, 38px); line-height: 1.06; font-weight: 650; letter-spacing: -.03em; font-variant-numeric: tabular-nums; text-overflow: ellipsis; white-space: nowrap; }
.tsGaugeUnit { flex: none; color: var(--ts-ui-label-secondary); font-size: 11.5px; }
.tsGaugeLabel { max-width: 100%; overflow: hidden; color: var(--ts-ui-label-secondary); font-size: 11.5px; line-height: 1.35; text-overflow: ellipsis; white-space: nowrap; }
.tsGaugeMeta { max-width: 100%; overflow: hidden; color: var(--ts-ui-label-secondary); font-size: 10.5px; line-height: 1.3; opacity: .72; text-overflow: ellipsis; white-space: nowrap; }
.tsGaugeRange { display: flex; justify-content: space-between; width: min(100%, 190px); margin-top: -4px; color: var(--ts-ui-label-secondary); font-size: 10px; line-height: 1.2; font-variant-numeric: tabular-nums; }
.tsGaugeChips { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 10px; max-width: 100%; color: var(--ts-ui-label-secondary); font-size: 10px; line-height: 1.35; }
.tsGaugeChip { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
.tsGaugeChipDot { flex: none; width: 6px; height: 6px; border-radius: 50%; }
.tsGaugeChipWarn .tsGaugeChipDot { background: var(--ts-ui-state-warn-primary); }
.tsGaugeChipDanger .tsGaugeChipDot { background: var(--ts-ui-state-error-primary); }
.tsPieFrame { display: flex; flex-direction: column; width: 100%; height: 100%; min-width: 0; min-height: 0; }
.tsPieBody { display: flex; flex: 1; flex-wrap: wrap; align-items: center; gap: 6px 14px; min-width: 0; min-height: 0; }
.tsPieCanvas { position: relative; display: flex; flex: 1 1 150px; align-self: stretch; align-items: center; justify-content: center; min-width: 108px; min-height: 100px; overflow: hidden; }
.tsPieCanvas svg { display: block; overflow: visible; }
.tsPieSlice { stroke: var(--ts-ui-bg-layer-1); stroke-width: 1.2; transition: opacity .15s; }
.tsPieSlice:hover { opacity: 0.82; }
.tsPiePercent { fill: var(--ts-ui-label-primary-foreground); font-family: inherit; font-size: 10.5px; font-weight: 650; font-variant-numeric: tabular-nums; pointer-events: none; }
.tsPieCenter { position: absolute; top: 50%; left: 50%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; width: 44%; max-width: 120px; text-align: center; transform: translate(-50%, -50%); pointer-events: none; }
.tsPieCenterValue { max-width: 100%; overflow: hidden; color: var(--ts-ui-label-primary); font-size: clamp(15px, 2vw, 24px); line-height: 1.1; font-weight: 650; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; text-overflow: ellipsis; white-space: nowrap; }
.tsPieCenterLabel { max-width: 100%; overflow: hidden; color: var(--ts-ui-label-secondary); font-size: 10px; line-height: 1.35; text-overflow: ellipsis; white-space: nowrap; }
.tsPieLegend { display: flex; flex: 1 1 120px; flex-direction: column; gap: 5px; align-self: center; max-height: 100%; min-width: 100px; margin: 0; padding: 0 2px 0 0; overflow: auto; list-style: none; }
.tsPieLegendItem { display: grid; grid-template-columns: auto minmax(0, 1fr) auto auto; align-items: center; gap: 4px 6px; min-width: 0; color: var(--ts-ui-label-secondary); font-size: 11px; line-height: 1.4; }
.tsPieLegendSwatch { flex: none; width: 8px; height: 8px; border-radius: 2px; }
.tsPieLegendLabel { min-width: 0; overflow: hidden; color: var(--ts-ui-label-primary); text-overflow: ellipsis; white-space: nowrap; }
.tsPieLegendValue, .tsPieLegendPercent { font-variant-numeric: tabular-nums; white-space: nowrap; }
.tsPieLegendValue { color: var(--ts-ui-label-primary); font-weight: 600; }
.tsPieLegendPercent { min-width: 32px; text-align: right; }
.tsTankWrap { display: flex; align-items: stretch; justify-content: center; width: 100%; height: 100%; min-width: 0; min-height: 0; padding: 4px 6px; overflow: hidden; }
.tsTank { --ts-tank-color: var(--ts-ui-brand-primary); display: grid; grid-template-columns: minmax(70px, 96px) minmax(86px, 1fr); align-items: center; gap: 14px; width: 100%; max-width: 340px; height: 100%; min-width: 0; min-height: 0; }
.tsTank-warn { --ts-tank-color: var(--ts-ui-state-warn-primary); }
.tsTank-danger { --ts-tank-color: var(--ts-ui-state-error-primary); }
.tsTankVessel { position: relative; justify-self: center; align-self: center; width: min(100%, 94px); height: min(78%, 170px); min-height: 70px; overflow: hidden; border: 2px solid color-mix(in srgb, var(--ts-tank-color) 55%, var(--ts-ui-border-l2)); border-radius: 20px 20px 16px 16px; background: color-mix(in srgb, var(--ts-ui-bg-layer-2) 76%, transparent); box-shadow: inset 0 0 0 3px color-mix(in srgb, var(--ts-ui-bg-base) 30%, transparent); }
.tsTankFill { position: absolute; right: 0; bottom: 0; left: 0; min-height: 0; border-radius: 0 0 13px 13px; background: linear-gradient(180deg, color-mix(in srgb, var(--ts-tank-color) 78%, transparent), var(--ts-tank-color)); opacity: 0.88; transition: height .35s ease, background .2s ease; }
.tsTankFill::before { position: absolute; top: -4px; right: -15%; left: -15%; height: 8px; border-radius: 50%; background: var(--ts-tank-color); opacity: 0.7; content: ''; }
.tsTankMark { position: absolute; right: 0; left: 0; z-index: 2; border-top: 1px dashed var(--ts-ui-state-warn-primary); pointer-events: none; }
.tsTankMarkDanger { border-top-color: var(--ts-ui-state-error-primary); }
.tsTankSide { display: flex; flex-direction: column; align-items: flex-start; gap: 3px; min-width: 0; max-width: 100%; }
.tsTankLabel { max-width: 100%; overflow: hidden; color: var(--ts-ui-label-secondary); font-size: 11.5px; line-height: 1.4; text-overflow: ellipsis; white-space: nowrap; }
.tsTankValueRow { display: flex; align-items: baseline; gap: 4px; max-width: 100%; }
.tsTankValue { max-width: 100%; overflow: hidden; color: var(--ts-ui-label-primary); font-size: clamp(25px, 3.2vw, 40px); line-height: 1.08; font-weight: 650; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; text-overflow: ellipsis; white-space: nowrap; }
.tsTankUnit { flex: none; color: var(--ts-ui-label-secondary); font-size: 11.5px; }
.tsTankPercent { align-self: flex-start; padding: 1px 8px; border: 1px solid color-mix(in srgb, var(--ts-tank-color) 32%, transparent); border-radius: 999px; background: color-mix(in srgb, var(--ts-tank-color) 10%, transparent); color: var(--ts-tank-color); font-size: 11px; font-weight: 600; line-height: 1.5; font-variant-numeric: tabular-nums; }
.tsTankRange { display: flex; justify-content: space-between; gap: 10px; width: 100%; color: var(--ts-ui-label-secondary); font-size: 10px; line-height: 1.35; font-variant-numeric: tabular-nums; }
.tsTankChips { justify-content: flex-start; }
.tsSparkWrap { display: flex; flex-direction: column; gap: 4px; width: 100%; height: 100%; min-width: 0; min-height: 0; padding: 4px 4px 2px; overflow: hidden; }
.tsSparkHead { display: flex; flex: 1 1 auto; flex-direction: column; align-items: flex-start; justify-content: center; gap: 1px; min-width: 0; min-height: 0; }
.tsSparkValue { max-width: 100%; overflow: hidden; color: var(--ts-ui-label-primary); font-size: clamp(27px, 4vw, 44px); line-height: 1.12; font-weight: 650; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; text-overflow: ellipsis; white-space: nowrap; }
.tsSparkLabel { max-width: 100%; overflow: hidden; color: var(--ts-ui-label-secondary); font-size: 12px; line-height: 1.35; text-overflow: ellipsis; white-space: nowrap; }
.tsSparkMeta { max-width: 100%; overflow: hidden; color: var(--ts-ui-label-secondary); font-size: 10.5px; line-height: 1.35; opacity: 0.82; text-overflow: ellipsis; white-space: nowrap; }
.tsSparkChart { flex: 0 1 42%; width: 100%; min-width: 0; min-height: 26px; overflow: hidden; }
.tsSparkChart svg { display: block; width: 100%; height: 100%; overflow: visible; }
.tsSparkArea { fill: var(--ts-ui-brand-primary); fill-opacity: 0.13; }
.tsSparkLine { stroke: var(--ts-ui-brand-primary); stroke-width: 2; vector-effect: non-scaling-stroke; }
.tsAlarmWrap { display: flex; flex-direction: column; gap: 8px; width: 100%; height: 100%; min-width: 0; min-height: 0; }
.tsAlarmSummary { display: flex; flex: none; flex-wrap: wrap; align-items: center; gap: 5px 8px; }
.tsAlarmTotal { color: var(--ts-ui-label-primary); font-size: 12px; font-weight: 600; line-height: 1.45; }
.tsAlarmSummaryTag { padding: 1px 8px; border: 1px solid var(--ts-ui-border-l1); border-radius: 999px; font-size: 11px; font-weight: 600; line-height: 1.5; white-space: nowrap; }
.tsAlarmSummaryTag.tsAlarmTone-danger { color: var(--ts-ui-state-error-primary); border-color: color-mix(in srgb, var(--ts-ui-state-error-primary) 30%, transparent); background: color-mix(in srgb, var(--ts-ui-state-error-primary) 10%, transparent); }
.tsAlarmSummaryTag.tsAlarmTone-warn { color: var(--ts-ui-state-warn-primary); border-color: color-mix(in srgb, var(--ts-ui-state-warn-primary) 30%, transparent); background: color-mix(in srgb, var(--ts-ui-state-warn-primary) 10%, transparent); }
.tsAlarmList { display: flex; flex: 1; flex-direction: column; gap: 4px; min-height: 0; margin: 0; padding: 0 2px 0 0; overflow: auto; list-style: none; }
.tsAlarmItem { display: flex; flex: none; align-items: flex-start; gap: 8px; padding: 7px 9px; border: 1px solid color-mix(in srgb, var(--ts-ui-border-l1) 72%, transparent); border-left: 2px solid var(--ts-ui-border-l2); border-radius: 8px; background: color-mix(in srgb, var(--ts-ui-label-primary) 2.5%, transparent); }
.tsAlarmItem.tsAlarmTone-danger { border-left-color: var(--ts-ui-state-error-primary); background: color-mix(in srgb, var(--ts-ui-state-error-primary) 5%, transparent); }
.tsAlarmItem.tsAlarmTone-warn { border-left-color: var(--ts-ui-state-warn-primary); background: color-mix(in srgb, var(--ts-ui-state-warn-primary) 5%, transparent); }
.tsAlarmItem.tsAlarmTone-info { border-left-color: var(--ts-ui-state-idle-primary); }
.tsAlarmDot { flex: none; width: 7px; height: 7px; margin-top: 5px; border-radius: 50%; background: var(--ts-ui-label-secondary); }
.tsAlarmItem.tsAlarmTone-danger .tsAlarmDot { background: var(--ts-ui-state-error-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--ts-ui-state-error-primary) 16%, transparent); }
.tsAlarmItem.tsAlarmTone-warn .tsAlarmDot { background: var(--ts-ui-state-warn-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--ts-ui-state-warn-primary) 15%, transparent); }
.tsAlarmItem.tsAlarmTone-info .tsAlarmDot { background: var(--ts-ui-state-idle-primary); }
.tsAlarmBody { display: flex; flex: 1; flex-direction: column; gap: 2px; min-width: 0; }
.tsAlarmTop { display: flex; flex-wrap: wrap; align-items: center; gap: 3px 7px; min-width: 0; }
.tsAlarmBadge { max-width: 100%; padding: 0 7px; overflow: hidden; border: 1px solid var(--ts-ui-border-l2); border-radius: 999px; color: var(--ts-ui-label-secondary); font-size: 10.5px; font-weight: 600; line-height: 1.55; text-overflow: ellipsis; white-space: nowrap; }
.tsAlarmBadge.tsAlarmTone-danger { color: var(--ts-ui-state-error-primary); border-color: color-mix(in srgb, var(--ts-ui-state-error-primary) 34%, transparent); background: color-mix(in srgb, var(--ts-ui-state-error-primary) 9%, transparent); }
.tsAlarmBadge.tsAlarmTone-warn { color: var(--ts-ui-state-warn-primary); border-color: color-mix(in srgb, var(--ts-ui-state-warn-primary) 34%, transparent); background: color-mix(in srgb, var(--ts-ui-state-warn-primary) 9%, transparent); }
.tsAlarmBadge.tsAlarmTone-info { color: var(--ts-ui-state-idle-primary); border-color: color-mix(in srgb, var(--ts-ui-state-idle-primary) 34%, transparent); background: color-mix(in srgb, var(--ts-ui-state-idle-primary) 8%, transparent); }
.tsAlarmTime { margin-left: auto; max-width: 100%; overflow: hidden; color: var(--ts-ui-label-secondary); font-size: 10.5px; line-height: 1.5; font-variant-numeric: tabular-nums; text-overflow: ellipsis; white-space: nowrap; }
.tsAlarmMessage { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; margin: 0; overflow: hidden; color: var(--ts-ui-label-primary); font-size: 12.5px; line-height: 1.45; overflow-wrap: anywhere; }
.tsAlarmMore { flex: none; margin: 0; color: var(--ts-ui-label-secondary); font-size: 11.5px; line-height: 1.4; }
.tsHistogramFrame { gap: 4px; }
.tsHistMeta { flex: none; align-self: flex-start; max-width: 100%; padding: 0 8px; overflow: hidden; border: 1px solid var(--ts-ui-border-l1); border-radius: 999px; color: var(--ts-ui-label-secondary); font-size: 10.5px; line-height: 1.55; font-variant-numeric: tabular-nums; text-overflow: ellipsis; white-space: nowrap; }
.tsHistBar { fill: var(--ts-ui-brand-primary); fill-opacity: 0.82; transition: fill-opacity .15s; }
.tsHistBar:hover { fill-opacity: 1; }
.tsHeatmapFrame { gap: 4px; }
.tsHeatLegend { display: flex; flex: none; align-items: center; gap: 6px; min-width: 0; padding: 0 2px 1px; color: var(--ts-ui-label-secondary); font-size: 10.5px; line-height: 1.4; }
.tsHeatLegendTitle { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tsHeatLegendMin, .tsHeatLegendMax { flex: none; font-variant-numeric: tabular-nums; }
.tsHeatLegendScale { flex: none; width: 64px; height: 7px; border-radius: 999px; background: linear-gradient(90deg, color-mix(in srgb, var(--ts-ui-brand-primary) 12%, var(--ts-ui-bg-layer-2)), var(--ts-ui-brand-primary)); }
.tsHeatCell rect { transition: opacity .15s; }
.tsHeatCell:hover rect { opacity: 0.84; }
.tsHeatValue { fill: var(--ts-ui-label-primary); font-family: inherit; font-size: 10px; font-weight: 600; font-variant-numeric: tabular-nums; pointer-events: none; }
.tsTimelineFrame { gap: 2px; }
.tsTimelineLegend { max-height: 58px; }
.tsTimelineDuration { color: var(--ts-ui-label-secondary); font-size: 10px; font-variant-numeric: tabular-nums; opacity: 0.82; white-space: nowrap; }
.tsTimelineSegment { transition: opacity .15s; }
.tsTimelineSegment:hover { opacity: 0.84; }
.tsTimelineLabel { fill: var(--ts-ui-label-primary-foreground); font-family: inherit; font-size: 10.5px; font-weight: 600; pointer-events: none; }
.ts-chartFrame { display: flex; flex-direction: column; width: 100%; height: 100%; min-width: 0; min-height: 0; }
.tsLegend { display: flex; flex: none; flex-wrap: wrap; align-items: center; gap: 4px 12px; max-height: 46px; min-height: 20px; padding: 0 4px 6px; overflow: hidden; }
.tsLegendItem { display: inline-flex; align-items: center; gap: 5px; min-width: 0; color: var(--ts-ui-label-secondary); font-size: 11px; }
.tsLegendSwatch { flex: none; width: 8px; height: 8px; border-radius: 50%; }
.tsLegendLabel { max-width: 160px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tsLegendAxis { padding: 0 5px; border: 1px solid var(--ts-ui-border-l1); border-radius: 999px; font-size: 9.5px; line-height: 1.5; white-space: nowrap; }
.tsLegendMore { color: var(--ts-ui-label-secondary); font-size: 11px; }
.ts-chartCanvas { position: relative; flex: 1; width: 100%; min-width: 0; min-height: 0; overflow: hidden; }
.ts-chartCanvas svg { display: block; }
.tsAxisText { fill: var(--ts-ui-label-secondary); font-family: inherit; font-size: 10px; }
.tsGridLine { stroke: var(--ts-ui-border-l1); stroke-width: 1; }
.tsAxisBase { stroke: var(--ts-ui-border-l2); stroke-width: 1; }
.ts-inlineEmpty { display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; padding: 8px; text-align: center; color: var(--ts-ui-label-secondary); font-size: 12px; }
.tsNewDashForm { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 16px; padding: 12px; border: 1px solid var(--ts-ui-border-l1); border-radius: 12px; background: var(--ts-ui-bg-layer-1); }
.tsNewDashForm .ts-input { flex: 1 1 220px; max-width: 420px; }
.tsNewDashError { flex-basis: 100%; color: var(--ts-ui-state-error-primary); font-size: 12px; }
.tsTemplateBar { display: flex; flex-direction: column; gap: 10px; margin-bottom: 16px; padding: 12px 14px; border: 1px solid var(--ts-ui-border-l2); border-radius: 10px; background: var(--ts-ui-bg-layer-1); }
.tsTemplateHead { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 12px; }
.tsTemplateHead strong { font-size: 13px; font-weight: 600; }
.tsTemplateInputArea { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.tsTemplateTextarea { min-height: 120px; max-height: 260px; }
.tsTemplateFileRow { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.tsTemplatePreview { display: flex; flex-direction: column; gap: 12px; padding-top: 10px; border-top: 1px solid var(--ts-ui-border-l1); }
.tsTemplatePreviewHead { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 12px; }
.tsTemplatePreviewHead strong { font-size: 13px; font-weight: 600; }
.tsTemplateSummary { color: var(--ts-ui-label-secondary); font-size: 12px; }
.tsTemplateSection { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.tsTemplateSectionTitle { margin: 0; font-size: 12.5px; font-weight: 600; }
.tsTemplateConnList { display: flex; flex-direction: column; gap: 8px; }
.tsTemplateConnRow { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 12px; padding: 8px 10px; border: 1px solid var(--ts-ui-border-l1); border-radius: 8px; background: var(--ts-ui-bg-base); }
.tsTemplateConnInfo { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.tsTemplateConnInfo strong { font-size: 12.5px; font-weight: 600; overflow-wrap: anywhere; }
.tsTemplateConnMeta { color: var(--ts-ui-label-secondary); font-size: 11.5px; overflow-wrap: anywhere; }
.tsTemplateConnSelect { flex: 0 1 280px; width: auto; min-width: 180px; max-width: 320px; }
.tsTemplateReportList { display: flex; flex-direction: column; gap: 8px; }
.tsTemplateReport { padding: 8px 10px; border: 1px solid var(--ts-ui-border-l1); border-radius: 8px; background: var(--ts-ui-bg-base); min-width: 0; }
.tsTemplateReportHead { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 10px; }
.tsTemplateReportHead strong { font-size: 12.5px; font-weight: 600; overflow-wrap: anywhere; }
.tsTemplateReportMeta { color: var(--ts-ui-label-secondary); font-size: 11.5px; }
.tsTemplateSql { margin: 6px 0 0; padding: 8px; max-height: 140px; overflow: auto; border-radius: 6px; background: color-mix(in srgb, var(--ts-ui-label-primary) 4%, var(--ts-ui-bg-base)); color: var(--ts-ui-label-primary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; }
@media (max-width: 640px) { .tsTemplateConnRow { align-items: stretch; flex-direction: column; } .tsTemplateConnSelect { flex: 1 1 auto; width: 100%; max-width: none; } }
.tsDashToolbar { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 12px 16px; margin-bottom: 12px; }
.tsDashToolbarLeft { display: flex; flex: 1 1 auto; flex-wrap: wrap; align-items: flex-end; gap: 12px 16px; min-width: 0; }
.tsDashSelectWrap { display: flex; flex: 1 1 260px; flex-direction: column; gap: 5px; min-width: 0; max-width: 460px; }
.tsDashRangeWrap { flex: 0 0 auto; max-width: none; }
.ts-selectLabel { color: var(--ts-ui-label-secondary); font-size: 12px; }
.tsDashSelect { width: 100%; max-width: 420px; }
.tsDashRangeSelect { width: auto; min-width: 108px; max-width: 160px; }
.tsDashActions { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px; }
.tsDashRefreshStatus { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border: 1px solid var(--ts-ui-border-l1); border-radius: 999px; color: var(--ts-ui-label-secondary); font-size: 11.5px; line-height: 1.45; white-space: nowrap; }
.tsDirtyBadge { padding: 2px 8px; border-radius: 999px; background: color-mix(in srgb, var(--ts-ui-state-warn-primary) 13%, transparent); color: var(--ts-ui-state-warn-primary); font-size: 11px; line-height: 1.45; }
.tsDirtyBadgeClean { background: color-mix(in srgb, var(--ts-ui-state-success-primary) 11%, transparent); color: var(--ts-ui-state-success-primary); }
.tsDashMetaEditor { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-bottom: 14px; }
.tsDashRefreshHelp { grid-column: 1 / -1; margin-top: -4px; }
.tsDashDescription { margin: 0 0 14px; color: var(--ts-ui-label-secondary); font-size: 13px; line-height: 1.5; }
.tsDashLayout { display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; gap: 16px; min-width: 0; }
.tsDashLayoutEditing { grid-template-columns: 252px minmax(0, 1fr); align-items: stretch; }
/* The editing canvas stretches alongside the report palette so items below a
   short dashboard can still be dropped onto the right column. */
.tsDashLayoutEditing .tsDashMain > .tsCanvas { flex: 1; }
.tsDashMain { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.tsPalette { display: flex; flex-direction: column; gap: 12px; min-width: 0; padding: 14px; border: 1px solid var(--ts-ui-border-l1); border-radius: 14px; background: var(--ts-ui-bg-layer-1); }
.tsPaletteHead { display: flex; flex-direction: column; gap: 4px; }
.tsPaletteTitle { margin: 0; font-size: 14px; line-height: 1.4; font-weight: 600; }
.tsPaletteHelp { margin: 4px 0 0; color: var(--ts-ui-label-secondary); font-size: 12px; line-height: 1.45; }
.tsPaletteSearch { flex: none; min-height: 30px; padding: 4px 9px; font-size: 12.5px; }
.tsPaletteList { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.tsPaletteItem { display: flex; align-items: center; gap: 7px; min-width: 0; padding: 8px; border: 1px solid var(--ts-ui-border-l1); border-radius: 10px; background: var(--ts-ui-bg-base); cursor: grab; user-select: none; }
.tsPaletteItem:hover { border-color: var(--ts-ui-border-l2); }
.tsPaletteItem:active { cursor: grabbing; }
.tsPaletteGrip { display: flex; flex: none; color: var(--ts-ui-label-secondary); }
.tsPaletteText { display: flex; flex: 1; flex-direction: column; gap: 2px; min-width: 0; }
.tsPaletteText strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12.5px; font-weight: 600; }
.tsPaletteType { color: var(--ts-ui-label-secondary); font-size: 11px; }
.tsPaletteItem .ts-btn { flex: none; }
.tsPaletteEmpty { display: flex; flex-direction: column; gap: 10px; color: var(--ts-ui-label-secondary); font-size: 12.5px; line-height: 1.5; }
.tsPaletteEmpty p { margin: 0; }
.tsCanvas { display: flex; flex-direction: column; gap: 10px; min-width: 0; min-height: 280px; padding: 12px; border: 1px solid var(--ts-ui-border-l1); border-radius: 14px; background: color-mix(in srgb, var(--ts-ui-bg-layer-1) 68%, var(--ts-ui-bg-base)); transition: border-color .15s, box-shadow .15s, background .15s; }
.tsCanvasEditing { border-style: dashed; border-color: var(--ts-ui-border-l2); }
.tsDropActive { border-color: var(--ts-ui-brand-primary); background: color-mix(in srgb, var(--ts-ui-brand-primary) 5%, var(--ts-ui-bg-base)); box-shadow: 0 0 0 2px color-mix(in srgb, var(--ts-ui-brand-primary) 18%, transparent); }
.tsCanvasHint { display: flex; flex: none; align-items: center; gap: 6px; color: var(--ts-ui-label-secondary); font-size: 12px; line-height: 1.4; }
.tsDashGrid { display: grid; flex: 1; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-auto-rows: 54px; gap: 12px; align-content: start; min-width: 0; min-height: 180px; }
.tsDropGhost { z-index: 0; pointer-events: none; border: 2px dashed var(--ts-ui-brand-primary); border-radius: 12px; background: color-mix(in srgb, var(--ts-ui-brand-primary) 8%, transparent); }
.tsDropGhostMove { border-style: solid; border-color: color-mix(in srgb, var(--ts-ui-brand-primary) 54%, transparent); background: color-mix(in srgb, var(--ts-ui-brand-primary) 5%, transparent); }
.tsDashEmpty { display: flex; grid-column: 1 / -1; grid-row: span 4; flex-direction: column; align-items: center; justify-content: center; gap: 10px; min-height: 220px; margin: 0; padding: 24px; border: 1px dashed var(--ts-ui-border-l2); border-radius: 10px; color: var(--ts-ui-label-secondary); font-size: 13px; line-height: 1.55; text-align: center; }
.tsDashEmpty p { margin: 0; max-width: 420px; }
.tsDashEmptyIcon { display: flex; align-items: center; justify-content: center; width: 48px; height: 48px; border-radius: 12px; background: color-mix(in srgb, var(--ts-ui-label-primary) 6%, transparent); }
.tsDashEmptyDrop { border-color: var(--ts-ui-brand-primary); background: color-mix(in srgb, var(--ts-ui-brand-primary) 7%, transparent); }
.tsWidget { position: relative; display: flex; flex-direction: column; min-width: 0; min-height: 0; overflow: hidden; border: 1px solid var(--ts-ui-border-l1); border-radius: 12px; background: var(--ts-ui-bg-layer-1); transition: border-color .15s, box-shadow .15s, opacity .15s; }
.tsWidgetEditing { border-color: var(--ts-ui-border-l2); cursor: grab; }
.tsWidgetEditing .tsWidgetHead, .tsWidgetEditing .tsWidgetBody, .tsWidgetEditing .tsWidgetTitle { user-select: none; -webkit-user-select: none; }
.tsWidgetDragging { opacity: 0.38; cursor: grabbing !important; }
.tsWidgetDropTarget { z-index: 4; outline: 2px solid var(--ts-accent, var(--ts-ui-brand-primary)); outline-offset: -2px; box-shadow: 0 0 0 4px color-mix(in srgb, var(--ts-accent, var(--ts-ui-brand-primary)) 22%, transparent), 0 0 26px color-mix(in srgb, var(--ts-accent, var(--ts-ui-brand-primary)) 34%, transparent); }
.tsWidgetDropBadge { position: absolute; top: 8px; right: 42px; z-index: 6; padding: 3px 9px; border-radius: 999px; background: var(--ts-accent, var(--ts-ui-brand-primary)); color: var(--ts-ui-label-primary-foreground); font-size: 11px; line-height: 1.4; font-weight: 600; letter-spacing: 0.03em; white-space: nowrap; pointer-events: none; box-shadow: 0 0 14px color-mix(in srgb, var(--ts-accent, var(--ts-ui-brand-primary)) 55%, transparent); }
.tsWidgetMissing { border-style: dashed; }
.tsWidgetHead { display: flex; flex: none; align-items: center; gap: 6px; min-height: 38px; padding: 8px 10px; border-bottom: 1px solid var(--ts-ui-border-l1); background: color-mix(in srgb, var(--ts-ui-bg-layer-1) 88%, var(--ts-ui-bg-base)); }
.tsWidgetTitle { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; font-weight: 600; line-height: 1.4; }
.tsDragHandle { display: inline-flex; flex: none; align-items: center; justify-content: center; width: 26px; height: 28px; border-radius: 5px; color: var(--ts-ui-label-secondary); cursor: grab; }
.tsDragHandle:hover { color: var(--ts-ui-label-primary); background: color-mix(in srgb, var(--ts-ui-label-primary) 7%, transparent); }
.tsDragHandle:active { cursor: grabbing; }
.tsWidgetBody { display: flex; flex: 1; flex-direction: column; min-width: 0; min-height: 0; padding: 10px 12px 12px; overflow: hidden; }
.tsWidgetBody > * { flex: 1; min-width: 0; min-height: 0; }
.tsWidgetData { position: relative; display: flex; flex-direction: column; width: 100%; height: 100%; min-width: 0; min-height: 0; }
.tsWidgetData > * { flex: 1; min-width: 0; min-height: 0; }
.tsWidgetRefreshError { position: absolute; top: 2px; right: 2px; z-index: 5; display: flex; align-items: center; gap: 5px; max-width: min(92%, 360px); padding: 3px 4px 3px 7px; border: 1px solid color-mix(in srgb, var(--ts-ui-state-warn-primary) 38%, var(--ts-ui-border-l2)); border-radius: 7px; background: color-mix(in srgb, var(--ts-ui-bg-layer-2) 96%, transparent); color: var(--ts-ui-state-warn-primary); font-size: 11px; line-height: 1.35; box-shadow: 0 3px 10px rgba(0, 0, 0, 0.16); }
.tsWidgetRefreshError > svg { flex: none; }
.tsWidgetRefreshErrorText { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tsWidgetRefreshRetry { width: 22px; height: 22px; border-radius: 5px; }
.tsWidgetError { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; width: 100%; height: 100%; padding: 8px; text-align: center; color: var(--ts-ui-label-secondary); font-size: 12px; line-height: 1.45; }
.tsWidgetError > svg { flex: none; color: var(--ts-ui-state-error-primary); }
.tsWidgetError p { margin: 0; max-height: 100%; overflow: auto; overflow-wrap: anywhere; }
.tsResizeHandle { position: absolute; right: 2px; bottom: 2px; z-index: 2; display: flex; align-items: flex-end; justify-content: flex-end; width: 28px; height: 28px; padding: 4px; border: 0; border-radius: 6px; background: color-mix(in srgb, var(--ts-ui-bg-layer-1) 80%, transparent); color: var(--ts-ui-label-secondary); cursor: nwse-resize; touch-action: none; }
.tsResizeHandle:hover { color: var(--ts-ui-brand-primary); background: color-mix(in srgb, var(--ts-ui-brand-primary) 14%, transparent); }
.ts-srOnly { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
.tsPage button:focus-visible, .tsPage [role="button"]:focus-visible, .tsPage .tsSqlSnippet:focus-visible { outline: 2px solid var(--ts-ui-brand-primary); outline-offset: 2px; }
@media (max-width: 1240px) {
  .tsDashLayoutEditing { grid-template-columns: minmax(0, 1fr); }
  .tsPaletteList { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr)); }
}
@media (max-width: 1040px) {
  .tsEditorLayout { grid-template-columns: minmax(0, 1fr); }
  .tsPreviewBody { height: 360px; }
  .tsDashLayoutEditing { grid-template-columns: minmax(0, 1fr); }
  .tsPaletteList { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr)); }
}
@media (max-width: 720px) {
  .tsPageHeader { padding-top: 20px; }
  .tsPageTitle { font-size: 21px; }
  .tsPageMain { padding-bottom: 40px; }
  .tsFormGrid, .ts-fieldGrid, .tsDashMetaEditor { grid-template-columns: minmax(0, 1fr); }
  .ts-span2 { grid-column: auto; }
  .tsFormCard { padding: 16px; }
  .ts-empty { padding: 36px 18px; }
  .tsReportFormActions { align-items: stretch; }
  .tsReportFormActions > .ts-btn, .tsFormActionRight { width: 100%; }
  .tsFormActionRight .ts-btn { flex: 1; }
  .tsDashActions { justify-content: flex-start; }
  .tsDashSelectWrap { max-width: none; }
  .tsDashSelect { max-width: none; }
  .tsHeadActions { justify-content: flex-start; }
}
@media (max-width: 380px) {
  /* Below this width a square card is shorter than its content, so let it grow. */
  .tsReportGrid:not(.tsSuggestionGrid) > .tsReportCard,
  .tsConnectionGrid > .tsConnectionCard { aspect-ratio: auto; max-height: none; }
}
/* Cockpit theme: midnight aurora — overrides plugin tokens, not DSH host tokens. */
.tsPageCockpit {
  --ts-noise: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.86' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.16'/%3E%3C/svg%3E");
  --ts-series-1: #7fd9ee;
  --ts-series-2: #a6a8ff;
  --ts-series-3: #78dcc3;
  --ts-series-4: #f0b999;
  --ts-series-5: #9fbcd8;
  --ts-series-6: #e7c98a;
  --ts-series-7: #e9a8c4;
  --ts-series-8: #b7d58c;
  --ts-ui-bg-base: #070e1a;
  --ts-ui-bg-layer-1: #0c1728;
  --ts-ui-bg-layer-2: #12233b;
  --ts-ui-label-primary: #e2eff9;
  --ts-ui-label-secondary: #89a3bc;
  --ts-ui-label-primary-foreground: #06121e;
  --ts-ui-border-l1: rgba(143, 202, 236, 0.12);
  --ts-ui-border-l2: rgba(143, 202, 236, 0.24);
  --ts-ui-brand-primary: #7ad9ec;
  --ts-ui-state-success-primary: #7ddcbf;
  --ts-ui-state-warn-primary: #edca8b;
  --ts-ui-state-error-primary: #ef9ba4;
  --ts-ui-state-idle-primary: #9caef5;
  --ts-cockpit-page-a: #070d19;
  --ts-cockpit-page-b: #050911;
  --ts-cockpit-canvas-a: #0e1b2f;
  --ts-cockpit-canvas-b: #0a1425;
  --ts-cockpit-canvas-c: #070e1b;
  --ts-cockpit-glow-a-rgb: 64, 170, 230;
  --ts-cockpit-glow-b-rgb: 129, 116, 245;
  --ts-cockpit-glow-c-rgb: 45, 212, 191;
  --ts-cockpit-grid-rgb: 127, 207, 255;
  --ts-cockpit-line-rgb: 143, 202, 236;
  --ts-cockpit-card-a-rgb: 21, 38, 61;
  --ts-cockpit-card-b-rgb: 12, 25, 44;
  --ts-cockpit-card-c-rgb: 7, 16, 30;
  --ts-cockpit-pulse-rgb: 94, 234, 212;
  --ts-cockpit-title-1: #f7fcff;
  --ts-cockpit-title-2: #d5f3ff;
  --ts-cockpit-title-3: #93d7ff;
  --ts-cockpit-title-4: #a9b5ff;
  --ts-cockpit-title-5: #c4b5fd;
  --ts-cockpit-beam-1: #7dd3fc;
  --ts-cockpit-beam-2: #a5b4fc;
  --ts-cockpit-beam-3: #5eead4;
  --ts-cockpit-card-accent-1: #7dd9ed;
  --ts-cockpit-card-accent-1-rgb: 125, 217, 237;
  --ts-cockpit-card-accent-2: #84d8c2;
  --ts-cockpit-card-accent-2-rgb: 132, 216, 194;
  --ts-cockpit-card-accent-3: #8bbdf8;
  --ts-cockpit-card-accent-3-rgb: 139, 189, 248;
  --ts-cockpit-card-accent-4: #afa7f5;
  --ts-cockpit-card-accent-4-rgb: 175, 167, 245;
  color-scheme: dark;
  scrollbar-width: thin;
  scrollbar-color: rgba(125, 211, 252, 0.28) transparent;
  background:
radial-gradient(1100px 540px at 12% -16%, rgba(64, 170, 230, 0.16), transparent 65%),
radial-gradient(1000px 620px at 102% 0%, rgba(129, 116, 245, 0.15), transparent 66%),
radial-gradient(760px 440px at 55% 110%, rgba(45, 212, 191, 0.06), transparent 66%),
linear-gradient(180deg, #070d19 0%, #050911 100%);
}
.tsPageCockpit[data-cockpit-theme="cockpit-frost"] {
  --ts-series-1: #8ed9f2;
  --ts-series-2: #9fbdff;
  --ts-series-3: #8cdcd3;
  --ts-series-4: #e9c5a2;
  --ts-series-5: #a8c2dd;
  --ts-series-6: #e4d29d;
  --ts-series-7: #e5b4c8;
  --ts-series-8: #b7d69e;
  --ts-ui-bg-base: #071120;
  --ts-ui-bg-layer-1: #0d1d31;
  --ts-ui-bg-layer-2: #142b45;
  --ts-ui-label-primary: #e8f4ff;
  --ts-ui-label-secondary: #8ea9c3;
  --ts-ui-label-primary-foreground: #061322;
  --ts-ui-border-l1: rgba(158, 205, 244, 0.12);
  --ts-ui-border-l2: rgba(158, 205, 244, 0.24);
  --ts-ui-brand-primary: #8fd8f2;
  --ts-ui-state-success-primary: #7ddcbf;
  --ts-ui-state-warn-primary: #edca8b;
  --ts-ui-state-error-primary: #ef9ba4;
  --ts-ui-state-idle-primary: #9caef5;
  --ts-cockpit-page-a: #081321;
  --ts-cockpit-page-b: #060d19;
  --ts-cockpit-canvas-a: #10243d;
  --ts-cockpit-canvas-b: #0a1930;
  --ts-cockpit-canvas-c: #07111f;
  --ts-cockpit-glow-a-rgb: 76, 164, 235;
  --ts-cockpit-glow-b-rgb: 112, 133, 240;
  --ts-cockpit-glow-c-rgb: 79, 185, 226;
  --ts-cockpit-grid-rgb: 160, 213, 250;
  --ts-cockpit-line-rgb: 158, 205, 244;
  --ts-cockpit-card-a-rgb: 23, 45, 72;
  --ts-cockpit-card-b-rgb: 13, 28, 51;
  --ts-cockpit-card-c-rgb: 8, 18, 34;
  --ts-cockpit-pulse-rgb: 143, 216, 242;
  --ts-cockpit-title-1: #f8fdff;
  --ts-cockpit-title-2: #dff5ff;
  --ts-cockpit-title-3: #a9deff;
  --ts-cockpit-title-4: #a4c0ff;
  --ts-cockpit-title-5: #bfc5ff;
  --ts-cockpit-beam-1: #8fd8f2;
  --ts-cockpit-beam-2: #a6c8ff;
  --ts-cockpit-beam-3: #a2e1ec;
  --ts-cockpit-card-accent-1: #8ed9f2;
  --ts-cockpit-card-accent-1-rgb: 142, 217, 242;
  --ts-cockpit-card-accent-2: #9fbdff;
  --ts-cockpit-card-accent-2-rgb: 159, 189, 255;
  --ts-cockpit-card-accent-3: #8cdcd3;
  --ts-cockpit-card-accent-3-rgb: 140, 220, 211;
  --ts-cockpit-card-accent-4: #a9bcf0;
  --ts-cockpit-card-accent-4-rgb: 169, 188, 240;
}
.tsPageCockpit[data-cockpit-theme="cockpit-deep"] {
  --ts-series-1: #72d3e6;
  --ts-series-2: #89b4f4;
  --ts-series-3: #7dd9cf;
  --ts-series-4: #e8c49f;
  --ts-series-5: #90b4d3;
  --ts-series-6: #d8c798;
  --ts-series-7: #dfaec4;
  --ts-series-8: #a8d3a8;
  --ts-ui-bg-base: #06121b;
  --ts-ui-bg-layer-1: #0a1e2c;
  --ts-ui-bg-layer-2: #112d3c;
  --ts-ui-label-primary: #e1f1fa;
  --ts-ui-label-secondary: #82a3b7;
  --ts-ui-label-primary-foreground: #06141d;
  --ts-ui-border-l1: rgba(130, 200, 225, 0.12);
  --ts-ui-border-l2: rgba(130, 200, 225, 0.24);
  --ts-ui-brand-primary: #73d4e3;
  --ts-ui-state-success-primary: #7ddcbf;
  --ts-ui-state-warn-primary: #edca8b;
  --ts-ui-state-error-primary: #ef9ba4;
  --ts-ui-state-idle-primary: #9caef5;
  --ts-cockpit-page-a: #06131c;
  --ts-cockpit-page-b: #040b12;
  --ts-cockpit-canvas-a: #0c2637;
  --ts-cockpit-canvas-b: #081b2a;
  --ts-cockpit-canvas-c: #06121e;
  --ts-cockpit-glow-a-rgb: 51, 160, 216;
  --ts-cockpit-glow-b-rgb: 70, 121, 222;
  --ts-cockpit-glow-c-rgb: 64, 186, 190;
  --ts-cockpit-grid-rgb: 128, 206, 230;
  --ts-cockpit-line-rgb: 130, 200, 225;
  --ts-cockpit-card-a-rgb: 19, 45, 62;
  --ts-cockpit-card-b-rgb: 11, 30, 46;
  --ts-cockpit-card-c-rgb: 7, 20, 33;
  --ts-cockpit-pulse-rgb: 115, 212, 227;
  --ts-cockpit-title-1: #f5fcff;
  --ts-cockpit-title-2: #d3f2ff;
  --ts-cockpit-title-3: #8edcf0;
  --ts-cockpit-title-4: #8cbcf6;
  --ts-cockpit-title-5: #aabff7;
  --ts-cockpit-beam-1: #73d4e3;
  --ts-cockpit-beam-2: #8fb8fb;
  --ts-cockpit-beam-3: #86d9d5;
  --ts-cockpit-card-accent-1: #72d3e6;
  --ts-cockpit-card-accent-1-rgb: 114, 211, 230;
  --ts-cockpit-card-accent-2: #89b4f4;
  --ts-cockpit-card-accent-2-rgb: 137, 180, 244;
  --ts-cockpit-card-accent-3: #7dd9cf;
  --ts-cockpit-card-accent-3-rgb: 125, 217, 207;
  --ts-cockpit-card-accent-4: #90b4d3;
  --ts-cockpit-card-accent-4-rgb: 144, 180, 211;
}
.tsPageCockpit[data-cockpit-theme="cockpit-mist"] {
  --ts-series-1: #9bcfe2;
  --ts-series-2: #a8b9dd;
  --ts-series-3: #99d0ce;
  --ts-series-4: #dcc5ae;
  --ts-series-5: #a8b9ca;
  --ts-series-6: #d2c9a8;
  --ts-series-7: #d8b8c6;
  --ts-series-8: #b4cfb0;
  --ts-ui-bg-base: #09131c;
  --ts-ui-bg-layer-1: #101f2d;
  --ts-ui-bg-layer-2: #172c3d;
  --ts-ui-label-primary: #e5eef5;
  --ts-ui-label-secondary: #93a7b8;
  --ts-ui-label-primary-foreground: #07131c;
  --ts-ui-border-l1: rgba(158, 193, 216, 0.12);
  --ts-ui-border-l2: rgba(158, 193, 216, 0.24);
  --ts-ui-brand-primary: #9acfe0;
  --ts-ui-state-success-primary: #7ddcbf;
  --ts-ui-state-warn-primary: #edca8b;
  --ts-ui-state-error-primary: #ef9ba4;
  --ts-ui-state-idle-primary: #9caef5;
  --ts-cockpit-page-a: #09141d;
  --ts-cockpit-page-b: #070e16;
  --ts-cockpit-canvas-a: #14273b;
  --ts-cockpit-canvas-b: #101e2e;
  --ts-cockpit-canvas-c: #0a1420;
  --ts-cockpit-glow-a-rgb: 91, 145, 184;
  --ts-cockpit-glow-b-rgb: 104, 125, 189;
  --ts-cockpit-glow-c-rgb: 88, 160, 177;
  --ts-cockpit-grid-rgb: 150, 185, 214;
  --ts-cockpit-line-rgb: 158, 193, 216;
  --ts-cockpit-card-a-rgb: 26, 47, 67;
  --ts-cockpit-card-b-rgb: 16, 33, 50;
  --ts-cockpit-card-c-rgb: 10, 23, 36;
  --ts-cockpit-pulse-rgb: 154, 207, 224;
  --ts-cockpit-title-1: #f7fbfe;
  --ts-cockpit-title-2: #dcecf7;
  --ts-cockpit-title-3: #a8d1e6;
  --ts-cockpit-title-4: #a8bce0;
  --ts-cockpit-title-5: #c4c5df;
  --ts-cockpit-beam-1: #9acfe0;
  --ts-cockpit-beam-2: #a8b9dd;
  --ts-cockpit-beam-3: #9dcfd1;
  --ts-cockpit-card-accent-1: #9bcfe2;
  --ts-cockpit-card-accent-1-rgb: 155, 207, 226;
  --ts-cockpit-card-accent-2: #a8b9dd;
  --ts-cockpit-card-accent-2-rgb: 168, 185, 221;
  --ts-cockpit-card-accent-3: #99d0ce;
  --ts-cockpit-card-accent-3-rgb: 153, 208, 206;
  --ts-cockpit-card-accent-4: #a8b9ca;
  --ts-cockpit-card-accent-4-rgb: 168, 185, 202;
}
.tsPageCockpit[data-cockpit-theme="cockpit-galaxy"] {
  --ts-series-1: #8bc5fa;
  --ts-series-2: #a1b8ff;
  --ts-series-3: #8ad8e8;
  --ts-series-4: #e4c2b2;
  --ts-series-5: #a4b7dc;
  --ts-series-6: #d9c693;
  --ts-series-7: #dbaacb;
  --ts-series-8: #afc9cf;
  --ts-ui-bg-base: #080e1e;
  --ts-ui-bg-layer-1: #0f1a34;
  --ts-ui-bg-layer-2: #17274a;
  --ts-ui-label-primary: #e8edff;
  --ts-ui-label-secondary: #8d9fc4;
  --ts-ui-label-primary-foreground: #07101f;
  --ts-ui-border-l1: rgba(154, 174, 243, 0.12);
  --ts-ui-border-l2: rgba(154, 174, 243, 0.24);
  --ts-ui-brand-primary: #8fc6fb;
  --ts-ui-state-success-primary: #7ddcbf;
  --ts-ui-state-warn-primary: #edca8b;
  --ts-ui-state-error-primary: #ef9ba4;
  --ts-ui-state-idle-primary: #9caef5;
  --ts-cockpit-page-a: #080f20;
  --ts-cockpit-page-b: #050913;
  --ts-cockpit-canvas-a: #111d3d;
  --ts-cockpit-canvas-b: #0b152c;
  --ts-cockpit-canvas-c: #080f20;
  --ts-cockpit-glow-a-rgb: 76, 137, 236;
  --ts-cockpit-glow-b-rgb: 105, 119, 224;
  --ts-cockpit-glow-c-rgb: 83, 160, 224;
  --ts-cockpit-grid-rgb: 150, 176, 245;
  --ts-cockpit-line-rgb: 154, 174, 243;
  --ts-cockpit-card-a-rgb: 23, 37, 68;
  --ts-cockpit-card-b-rgb: 14, 25, 50;
  --ts-cockpit-card-c-rgb: 8, 17, 35;
  --ts-cockpit-pulse-rgb: 143, 198, 251;
  --ts-cockpit-title-1: #f8fbff;
  --ts-cockpit-title-2: #dfe9ff;
  --ts-cockpit-title-3: #a8cafd;
  --ts-cockpit-title-4: #a9b9ff;
  --ts-cockpit-title-5: #c1c5f2;
  --ts-cockpit-beam-1: #8fc6fb;
  --ts-cockpit-beam-2: #a1b8ff;
  --ts-cockpit-beam-3: #8ad8e8;
  --ts-cockpit-card-accent-1: #8bc5fa;
  --ts-cockpit-card-accent-1-rgb: 139, 197, 250;
  --ts-cockpit-card-accent-2: #a1b8ff;
  --ts-cockpit-card-accent-2-rgb: 161, 184, 255;
  --ts-cockpit-card-accent-3: #8ad8e8;
  --ts-cockpit-card-accent-3-rgb: 138, 216, 232;
  --ts-cockpit-card-accent-4: #a4b7dc;
  --ts-cockpit-card-accent-4-rgb: 164, 183, 220;
}
.tsPageCockpit ::selection { color: #f4fcff; background: rgba(125, 211, 252, 0.28); }
.tsPageCockpit .tsPageHeader { max-width: 1600px; padding-top: 8px; padding-left: clamp(18px, 2.4vw, 32px); padding-right: clamp(18px, 2.4vw, 32px); }
.tsPageCockpit .tsHeaderBrand { display: none; }
.tsPageCockpit .tsSectionHead { justify-content: flex-end; margin-bottom: 8px; }
.tsPageCockpit .tsSectionHead > div:first-child { display: none; }
.tsPageCockpit .tsPageMain { max-width: 1600px; padding-top: 14px; padding-left: clamp(18px, 2.4vw, 32px); padding-right: clamp(18px, 2.4vw, 32px); }
.tsPageCockpit .tsTabs { border-bottom-color: rgba(143, 202, 236, 0.14); }
.tsPageCockpit .tsTab { color: #839eb7; }
.tsPageCockpit .tsTab:hover { color: #e8f7ff; background: rgba(125, 211, 252, 0.07); }
.tsPageCockpit .tsTabActive { color: #effaff; border-bottom-color: #7ad9ec; background: linear-gradient(180deg, transparent, rgba(125, 211, 252, 0.09)); text-shadow: none; }
.tsPageCockpit .tsTabCount { color: #8bdcf0; background: rgba(125, 211, 252, 0.1); }
.tsPageCockpit .tsDashDescription { display: none; }
.tsDashThemeField { grid-column: 1 / -1; display: flex; align-items: center; gap: 10px; min-width: 0; }
.tsDashThemeField .ts-selectLabel { flex: none; }
.tsDashThemeField select { max-width: 260px; }
.tsDashCustomTheme { grid-column: 1 / -1; display: flex; flex-direction: column; gap: 10px; min-width: 0; padding: 12px 14px; border: 1px solid var(--ts-ui-border-l1); border-radius: 10px; background: color-mix(in srgb, var(--ts-ui-label-primary) 2.5%, transparent); }
.tsDashAccentControls { display: flex; flex: 1; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; }
.tsDashAccentPicker { flex: none; width: 42px; height: 36px; padding: 3px; border: 1px solid var(--ts-ui-border-l2); border-radius: 8px; background: var(--ts-ui-bg-base); cursor: pointer; }
.tsDashAccentInput { flex: none; width: 112px; min-height: 36px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; }
.tsDashAccentHint { flex: 1 1 160px; min-width: 0; font-size: 11.5px; line-height: 1.4; overflow-wrap: anywhere; }
.tsDashAccentHintOk { color: var(--ts-ui-state-success-primary); }
.tsDashAccentHintWarn { color: var(--ts-ui-state-warn-primary); }
.tsDashPaletteField { align-items: flex-start; flex-wrap: wrap; }
.tsDashPaletteField .ts-selectLabel { padding-top: 7px; }
.tsDashPalettePreviewWrap { display: flex; flex: 1 1 260px; flex-direction: column; gap: 4px; min-width: 0; padding-top: 4px; }
.tsDashPalettePreview { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; min-width: 0; }
.tsDashPaletteSwatch { flex: none; width: 18px; height: 18px; border: 1px solid color-mix(in srgb, var(--ts-ui-label-primary) 18%, transparent); border-radius: 5px; cursor: default; }
.tsThemeCustom.tsCanvas {
  --ts-ui-bg-base: #f4f7fb;
  --ts-ui-bg-layer-1: #ffffff;
  --ts-ui-bg-layer-2: #eef3f8;
  --ts-ui-border-l1: rgba(27, 45, 70, 0.12);
  --ts-ui-border-l2: rgba(27, 45, 70, 0.22);
  --ts-ui-label-primary: #172033;
  --ts-ui-label-secondary: #52647a;
  --ts-ui-label-primary-foreground: #ffffff;
  --ts-ui-state-success-primary: #0f766e;
  --ts-ui-state-warn-primary: #b45309;
  --ts-ui-state-error-primary: #be123c;
  --ts-ui-state-idle-primary: #4f46e5;
  position: relative;
  isolation: isolate;
  color: var(--ts-ui-label-primary);
  border-color: color-mix(in srgb, var(--ts-ui-brand-primary) 24%, var(--ts-ui-border-l2));
  background:
radial-gradient(900px 360px at 100% 0%, color-mix(in srgb, var(--ts-ui-brand-primary) 11%, transparent), transparent 65%),
linear-gradient(180deg, #fbfdff 0%, #f4f7fb 100%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.85), 0 18px 45px rgba(22, 41, 68, 0.08);
}
.tsThemeCustom.tsCanvas::before { content: ''; position: absolute; top: 0; right: 24px; left: 24px; height: 2px; z-index: 2; pointer-events: none; border-radius: 0 0 2px 2px; background: linear-gradient(90deg, var(--ts-ui-brand-primary), color-mix(in srgb, var(--ts-ui-brand-primary) 28%, transparent) 55%, transparent); }
.tsThemeCustom > * { position: relative; z-index: 1; }
.tsThemeCustom .tsCanvasHint { color: var(--ts-ui-label-secondary); }
.tsThemeCustom .tsWidget { border-color: color-mix(in srgb, var(--ts-ui-brand-primary) 10%, var(--ts-ui-border-l1)); box-shadow: 0 3px 12px rgba(21, 40, 65, 0.05); }
.tsThemeCustom .tsWidget:hover { border-color: color-mix(in srgb, var(--ts-ui-brand-primary) 24%, var(--ts-ui-border-l1)); }
.tsThemeCustom .tsWidgetHead { border-bottom-color: color-mix(in srgb, var(--ts-ui-brand-primary) 10%, var(--ts-ui-border-l1)); background: color-mix(in srgb, var(--ts-ui-brand-primary) 4%, var(--ts-ui-bg-layer-1)); }
.tsThemeCustom .tsDashEmpty { border-color: color-mix(in srgb, var(--ts-ui-brand-primary) 24%, var(--ts-ui-border-l2)); background: color-mix(in srgb, var(--ts-ui-brand-primary) 3%, var(--ts-ui-bg-layer-1)); }
.tsThemeCockpit.tsCanvas { position: relative; isolation: isolate; overflow: hidden; gap: 16px; padding: 20px; border: 1px solid rgba(135, 205, 241, 0.24); border-radius: 20px; background-color: #070e1b; background-image: var(--ts-noise), linear-gradient(rgba(127, 207, 255, 0.028) 1px, transparent 1px), linear-gradient(90deg, rgba(127, 207, 255, 0.028) 1px, transparent 1px), radial-gradient(900px 400px at 8% 0%, rgba(79, 181, 235, 0.16), transparent 62%), radial-gradient(820px 440px at 96% 15%, rgba(128, 113, 241, 0.16), transparent 64%), linear-gradient(155deg, #0e1b2f 0%, #0a1425 46%, #070e1b 100%); background-size: 180px 180px, 48px 48px, 48px 48px, auto, auto, auto; box-shadow: inset 0 1px 0 rgba(216, 244, 255, 0.09), inset 0 0 0 1px rgba(255, 255, 255, 0.02), inset 0 0 90px rgba(2, 8, 20, 0.3), 0 34px 90px rgba(0, 0, 0, 0.6), 0 0 80px rgba(70, 150, 230, 0.08); }
.tsThemeCockpit.tsCanvas::before { content: ''; position: absolute; inset: -25%; z-index: 0; pointer-events: none; background: radial-gradient(32% 42% at 24% 36%, rgba(60, 182, 239, 0.25), transparent 69%), radial-gradient(30% 38% at 76% 28%, rgba(130, 112, 246, 0.23), transparent 68%), radial-gradient(30% 35% at 56% 78%, rgba(45, 212, 191, 0.11), transparent 70%); filter: blur(32px); opacity: 0.78; will-change: transform; animation: tsAuroraDrift 24s ease-in-out infinite alternate; }
.tsThemeCockpit.tsCanvas::after { content: ''; position: absolute; top: 0; left: 12%; right: 12%; height: 1px; z-index: 2; pointer-events: none; opacity: 0.86; background: linear-gradient(90deg, transparent, #7dd3fc 22%, #a5b4fc 50%, #5eead4 76%, transparent); background-size: 200% 100%; animation: tsCockpitBeam 9s linear infinite; filter: drop-shadow(0 0 6px rgba(125, 211, 252, 0.4)); }
@keyframes tsAuroraDrift {
  0% { transform: translate3d(-2%, -1.5%, 0) scale(1) rotate(0deg); }
  100% { transform: translate3d(3%, 1.5%, 0) scale(1.06) rotate(2deg); }
}
@keyframes tsCockpitBeam {
  from { background-position: 200% 0; }
  to { background-position: -200% 0; }
}
.tsThemeCockpit > * { position: relative; z-index: 1; }
.tsCockpitHero { position: relative; z-index: 1; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 18px 28px; padding: 4px 10px 18px; margin: 0; border-bottom: 1px solid rgba(143, 202, 236, 0.16); overflow: hidden; }
.tsCockpitHero::before { content: ''; position: absolute; right: 24%; top: 50%; width: 300px; height: 300px; z-index: 0; border-radius: 50%; pointer-events: none; opacity: 0.55; background: repeating-radial-gradient(circle at 50% 50%, transparent 0 26px, rgba(124, 211, 248, 0.11) 27px 28px, transparent 29px 52px), conic-gradient(from 0deg at 50% 50%, transparent 0deg, rgba(125, 211, 252, 0.15) 28deg, transparent 58deg, transparent 360deg); -webkit-mask-image: radial-gradient(closest-side, #000 0%, rgba(0, 0, 0, 0.55) 62%, transparent 100%); mask-image: radial-gradient(closest-side, #000 0%, rgba(0, 0, 0, 0.55) 62%, transparent 100%); animation: tsCockpitRadar 28s linear infinite; }
.tsCockpitHero::after { content: ''; position: absolute; left: 0; right: 0; bottom: -1px; height: 1px; pointer-events: none; opacity: 0.82; background: linear-gradient(90deg, rgba(125, 211, 252, 0.76) 0%, rgba(165, 180, 252, 0.58) 22%, rgba(94, 234, 212, 0.3) 52%, transparent 100%); }
.tsCockpitHero > * { position: relative; z-index: 1; }
@keyframes tsCockpitRadar {
  from { transform: translateY(-50%) rotate(0deg); }
  to { transform: translateY(-50%) rotate(360deg); }
}
.tsCanvasEditing .tsCockpitHero::before { opacity: 0.22; }
.tsCockpitHeroMain { min-width: 0; }
.tsCockpitKicker { display: flex; align-items: center; gap: 10px; color: #83d1e9; font-family: 'Bahnschrift', 'Segoe UI', sans-serif; font-size: 9.5px; line-height: 1.2; font-weight: 600; letter-spacing: 0.36em; text-transform: uppercase; }
.tsCockpitKicker::before { content: ''; flex: none; width: 28px; height: 1px; background: linear-gradient(90deg, rgba(125, 211, 252, 0.12), #7dd3fc); box-shadow: 0 0 8px rgba(125, 211, 252, 0.3); }
.tsCockpitTitle { margin: 6px 0 0; color: #eaf8ff; font-family: 'Microsoft YaHei UI', 'PingFang SC', 'Noto Sans SC', 'Segoe UI', sans-serif; font-size: clamp(28px, 3vw, 42px); line-height: 1.12; font-weight: 600; letter-spacing: 0.12em; background: linear-gradient(100deg, #f7fcff 0%, #d5f3ff 30%, #93d7ff 54%, #a9b5ff 82%, #c4b5fd 100%); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; filter: drop-shadow(0 5px 18px rgba(0, 0, 0, 0.48)); }
.tsCockpitSubtitle { margin: 8px 0 0; max-width: 780px; color: #8ba8c2; font-size: 12.5px; line-height: 1.6; letter-spacing: 0.055em; }
.tsCockpitTelemetry { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 14px 18px; }
.tsCockpitMeta { display: flex; flex-direction: column; gap: 3px; padding-left: 16px; border-left: 1px solid rgba(125, 211, 252, 0.18); }
.tsCockpitMetaLabel { color: #7096b2; font-family: 'Bahnschrift', 'Segoe UI', sans-serif; font-size: 9px; line-height: 1.2; font-weight: 600; letter-spacing: 0.2em; text-transform: uppercase; }
.tsCockpitMetaValue { color: #d6ecfa; font-size: 12px; line-height: 1.35; font-weight: 500; letter-spacing: 0.045em; white-space: nowrap; }
.tsCockpitClockWrap { display: flex; flex-direction: column; align-items: flex-end; gap: 3px; padding-left: 16px; border-left: 1px solid rgba(125, 211, 252, 0.18); }
.tsCockpitClock { color: #e8f8ff; font-family: 'Bahnschrift', 'DIN Alternate', 'Segoe UI', monospace; font-size: 24px; line-height: 1.05; font-weight: 500; letter-spacing: 0.09em; font-variant-numeric: tabular-nums; text-shadow: 0 0 18px rgba(103, 232, 249, 0.18); }
.tsCockpitDate { color: #6d91ac; font-size: 9.5px; line-height: 1.25; letter-spacing: 0.15em; text-transform: uppercase; }
.tsCockpitLive { display: inline-flex; align-items: center; gap: 8px; padding: 7px 13px; border: 1px solid rgba(94, 234, 212, 0.28); border-radius: 999px; background: rgba(45, 212, 191, 0.065); color: #94e5d3; font-size: 11.5px; line-height: 1.35; letter-spacing: 0.09em; white-space: nowrap; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04), 0 0 18px rgba(45, 212, 191, 0.055); }
.tsCockpitPulse { flex: none; width: 6px; height: 6px; border-radius: 50%; background: #5eead4; box-shadow: 0 0 0 2px rgba(94, 234, 212, 0.14); animation: tsCockpitPulse 2.4s ease-in-out infinite; }
@keyframes tsCockpitPulse {
  0%, 100% { opacity: 0.95; box-shadow: 0 0 0 2px rgba(var(--ts-cockpit-pulse-rgb), 0.14), 0 0 7px rgba(var(--ts-cockpit-pulse-rgb), 0.2); }
  50% { opacity: 0.55; box-shadow: 0 0 0 5px rgba(var(--ts-cockpit-pulse-rgb), 0.025), 0 0 7px rgba(var(--ts-cockpit-pulse-rgb), 0.12); }
}
.tsThemeCockpit .tsDashGrid { gap: 12px; counter-reset: cockpit-card; }
.tsThemeCockpit .tsWidget { --ts-accent: #7ad9ec; --ts-accent-rgb: 122, 217, 236; counter-increment: cockpit-card; border: 1px solid rgba(143, 200, 236, 0.16); border-radius: 14px; background: var(--ts-noise), radial-gradient(120% 120% at 100% 0%, rgba(var(--ts-accent-rgb), 0.09), transparent 46%), linear-gradient(155deg, rgba(21, 38, 61, 0.9) 0%, rgba(12, 25, 44, 0.95) 45%, rgba(7, 16, 30, 0.975) 100%); background-size: 180px 180px, auto, auto; box-shadow: inset 0 1px 0 rgba(220, 244, 255, 0.09), inset 0 0 0 1px rgba(255, 255, 255, 0.014), 0 18px 36px rgba(0, 0, 0, 0.36), 0 2px 4px rgba(0, 0, 0, 0.26), 0 0 24px rgba(var(--ts-accent-rgb), 0.035); transition: border-color 0.2s, box-shadow 0.25s, transform 0.25s; }
.tsThemeCockpit .tsWidget:not(.tsWidgetEditing):hover { transform: translateY(-2px); border-color: rgba(var(--ts-accent-rgb), 0.34); box-shadow: inset 0 1px 0 rgba(220, 244, 255, 0.11), inset 0 0 0 1px rgba(255, 255, 255, 0.018), 0 24px 46px rgba(0, 0, 0, 0.42), 0 0 28px rgba(var(--ts-accent-rgb), 0.1); }
.tsThemeCockpit .tsDashGrid > .tsWidget:nth-child(1) { --ts-accent: #7dd9ed; --ts-accent-rgb: 125, 217, 237; }
.tsThemeCockpit .tsDashGrid > .tsWidget:nth-child(2) { --ts-accent: #84d8c2; --ts-accent-rgb: 132, 216, 194; }
.tsThemeCockpit .tsDashGrid > .tsWidget:nth-child(3) { --ts-accent: #8bbdf8; --ts-accent-rgb: 139, 189, 248; }
.tsThemeCockpit .tsDashGrid > .tsWidget:nth-child(4) { --ts-accent: #afa7f5; --ts-accent-rgb: 175, 167, 245; }
.tsThemeCockpit .tsWidget::before { content: ''; position: absolute; top: 0; left: 20px; width: 60px; height: 1px; z-index: 3; pointer-events: none; opacity: 0.94; background: linear-gradient(90deg, rgba(var(--ts-accent-rgb), 0.95), rgba(var(--ts-accent-rgb), 0)); box-shadow: 0 0 9px rgba(var(--ts-accent-rgb), 0.32); }
.tsThemeCockpit .tsWidget::after { content: ''; position: absolute; right: 16px; bottom: 12px; width: 3px; height: 3px; z-index: 3; border-radius: 50%; pointer-events: none; background: rgba(var(--ts-accent-rgb), 0.46); box-shadow: 0 0 8px rgba(var(--ts-accent-rgb), 0.32); }
.tsThemeCockpit .tsWidgetEditing { border-color: rgba(var(--ts-accent-rgb), 0.42); }
.tsThemeCockpit .tsWidget.tsWidgetDropTarget { outline: 1px solid rgba(var(--ts-accent-rgb), 0.92); border-color: rgba(var(--ts-accent-rgb), 0.9); box-shadow: 0 0 0 1px rgba(var(--ts-accent-rgb), 0.24), 0 0 0 6px rgba(var(--ts-accent-rgb), 0.11), 0 20px 42px rgba(0, 0, 0, 0.38), 0 0 28px rgba(var(--ts-accent-rgb), 0.16); }
.tsThemeCockpit .tsWidgetDropBadge { color: #06131d; background: rgba(var(--ts-accent-rgb), 0.95); box-shadow: 0 4px 16px rgba(0, 0, 0, 0.36); }
.tsThemeCockpit .tsWidgetHead { min-height: 42px; padding: 10px 16px 8px; border-bottom: 1px solid rgba(164, 217, 246, 0.075); background: linear-gradient(180deg, rgba(186, 231, 255, 0.026), transparent); }
.tsThemeCockpit .tsWidget:not(.tsWidgetEditing) .tsWidgetHead::after { content: counter(cockpit-card, decimal-leading-zero); flex: none; margin-left: auto; color: rgba(142, 196, 226, 0.34); font-family: 'Bahnschrift', 'Segoe UI', monospace; font-size: 9.5px; line-height: 1; font-weight: 500; letter-spacing: 0.12em; }
.tsThemeCockpit .tsWidgetTitle { position: relative; padding-left: 12px; color: #b9d5ea; font-size: 12px; font-weight: 600; letter-spacing: 0.105em; }
.tsThemeCockpit .tsWidgetTitle::before { content: ''; position: absolute; left: 0; top: 50%; width: 2px; height: 12px; transform: translateY(-50%); border-radius: 1px; background: var(--ts-accent); box-shadow: 0 0 8px rgba(var(--ts-accent-rgb), 0.42); }
.tsThemeCockpit .tsWidgetBody { padding: 8px 16px 14px; }
.tsThemeCockpit .tsWidget[data-chart-type="stat"] { border-color: rgba(var(--ts-accent-rgb), 0.26); background: var(--ts-noise), radial-gradient(circle at 90% 18%, rgba(var(--ts-accent-rgb), 0.13), transparent 50%), linear-gradient(155deg, rgba(21, 38, 61, 0.94) 0%, rgba(12, 24, 43, 0.97) 56%, rgba(7, 15, 29, 0.985) 100%); background-size: 180px 180px, auto, auto; }
.tsThemeCockpit .tsWidget[data-chart-type="stat"] .ts-stat { align-items: flex-start; justify-content: center; gap: 0; padding: 3px 6px 2px; }
.tsThemeCockpit .tsWidget[data-chart-type="stat"] .ts-statValue { max-width: 100%; color: var(--ts-accent); font-family: 'Bahnschrift', 'DIN Alternate', 'Segoe UI Variable Display', 'Segoe UI', sans-serif; font-size: clamp(46px, 4.1vw, 64px); line-height: 1.03; font-weight: 600; letter-spacing: 0.015em; background: linear-gradient(180deg, #f8fdff 0%, #dff4ff 42%, var(--ts-accent) 140%); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; filter: drop-shadow(0 4px 16px rgba(0, 0, 0, 0.44)) drop-shadow(0 0 17px rgba(var(--ts-accent-rgb), 0.16)); }
.tsThemeCockpit .tsWidget[data-chart-type="stat"] .ts-statLabel { display: none; }
.tsThemeCockpit .tsWidget[data-chart-type="stat"] .ts-statMeta { order: -1; max-width: 100%; margin-bottom: 3px; color: rgba(var(--ts-accent-rgb), 0.94); font-size: 11.5px; font-weight: 600; letter-spacing: 0.16em; opacity: 0.96; text-shadow: 0 0 12px rgba(var(--ts-accent-rgb), 0.18); }
.tsThemeCockpit .tsLegend { gap: 6px 18px; padding: 0 2px 8px; }
.tsThemeCockpit .tsLegendItem { color: #9bb7cc; font-size: 11px; letter-spacing: 0.07em; }
.tsThemeCockpit .tsLegendSwatch { width: 12px; height: 3px; border-radius: 999px; box-shadow: 0 0 7px currentColor; opacity: 0.95; }
.tsThemeCockpit .tsGridLine { stroke: rgba(155, 213, 242, 0.095); stroke-dasharray: 2 6; }
.tsThemeCockpit .tsAxisBase { stroke: rgba(155, 213, 242, 0.2); }
.tsThemeCockpit .tsAxisText { fill: #86a3ba; font-size: 10px; letter-spacing: 0.02em; }
.tsThemeCockpit .tsLinePath { filter: drop-shadow(0 0 4px rgba(145, 215, 248, 0.26)); }
.tsThemeCockpit .tsPoint { filter: none; }
.tsThemeCockpit .tsPointLast { filter: drop-shadow(0 0 5px rgba(185, 231, 255, 0.58)); }
.tsThemeCockpit .tsBarRect { filter: drop-shadow(0 12px 16px rgba(0, 0, 0, 0.22)) drop-shadow(0 0 7px rgba(122, 217, 236, 0.13)); }
.tsThemeCockpit .ts-tableScroll { border: 1px solid rgba(150, 211, 243, 0.11); border-radius: 10px; background: rgba(6, 14, 26, 0.68); scrollbar-width: thin; scrollbar-color: rgba(125, 211, 252, 0.28) transparent; }
.tsThemeCockpit .ts-table { color: #c4d5e3; font-family: 'Segoe UI', 'Microsoft YaHei UI', sans-serif; font-size: 12px; font-variant-numeric: tabular-nums; }
.tsThemeCockpit .ts-table th { padding: 8px 12px; color: #8fcfe7; font-size: 10.5px; font-weight: 600; letter-spacing: 0.11em; text-transform: uppercase; background: rgba(107, 194, 227, 0.06); border-bottom: 1px solid rgba(125, 211, 252, 0.2); }
.tsThemeCockpit .ts-table td { padding: 7px 12px; border-bottom: 1px solid rgba(173, 220, 247, 0.055); }
.tsThemeCockpit .ts-table tbody tr:nth-child(even) td { background: rgba(125, 211, 252, 0.021); }
.tsThemeCockpit .ts-table tbody tr:hover td { color: #eefaff; background: rgba(103, 232, 249, 0.07); }
.tsThemeCockpit *::-webkit-scrollbar { width: 6px; height: 6px; }
.tsThemeCockpit *::-webkit-scrollbar-track { background: transparent; }
.tsThemeCockpit *::-webkit-scrollbar-thumb { border-radius: 999px; background: rgba(125, 211, 252, 0.28); }
.tsThemeCockpit *::-webkit-scrollbar-thumb:hover { background: rgba(125, 211, 252, 0.46); }
/* Cockpit styles share one layout; these variables recolor the same glass and telemetry layers. */
.tsPageCockpit[data-cockpit-theme] {
  scrollbar-color: rgba(var(--ts-cockpit-line-rgb), 0.28) transparent;
  background:
radial-gradient(1100px 540px at 12% -16%, rgba(var(--ts-cockpit-glow-a-rgb), 0.16), transparent 65%),
radial-gradient(1000px 620px at 102% 0%, rgba(var(--ts-cockpit-glow-b-rgb), 0.15), transparent 66%),
radial-gradient(760px 440px at 55% 110%, rgba(var(--ts-cockpit-glow-c-rgb), 0.06), transparent 66%),
linear-gradient(180deg, var(--ts-cockpit-page-a) 0%, var(--ts-cockpit-page-b) 100%);
}
.tsPageCockpit[data-cockpit-theme] .tsTabs { border-bottom-color: rgba(var(--ts-cockpit-line-rgb), 0.14); }
.tsPageCockpit[data-cockpit-theme] .tsTab { color: var(--ts-ui-label-secondary); }
.tsPageCockpit[data-cockpit-theme] .tsTab:hover { color: var(--ts-ui-label-primary); background: color-mix(in srgb, var(--ts-ui-brand-primary) 7%, transparent); }
.tsPageCockpit[data-cockpit-theme] .tsTabActive { color: var(--ts-ui-label-primary); border-bottom-color: var(--ts-ui-brand-primary); background: linear-gradient(180deg, transparent, color-mix(in srgb, var(--ts-ui-brand-primary) 9%, transparent)); }
.tsPageCockpit[data-cockpit-theme] .tsTabCount { color: var(--ts-ui-brand-primary); background: color-mix(in srgb, var(--ts-ui-brand-primary) 10%, transparent); }
.tsThemeCockpit.tsCanvas[data-cockpit-theme] {
  border-color: rgba(var(--ts-cockpit-line-rgb), 0.24);
  background-color: var(--ts-cockpit-canvas-c);
  background-image:
var(--ts-noise),
linear-gradient(rgba(var(--ts-cockpit-grid-rgb), 0.028) 1px, transparent 1px),
linear-gradient(90deg, rgba(var(--ts-cockpit-grid-rgb), 0.028) 1px, transparent 1px),
radial-gradient(900px 400px at 8% 0%, rgba(var(--ts-cockpit-glow-a-rgb), 0.16), transparent 62%),
radial-gradient(820px 440px at 96% 15%, rgba(var(--ts-cockpit-glow-b-rgb), 0.16), transparent 64%),
linear-gradient(155deg, var(--ts-cockpit-canvas-a) 0%, var(--ts-cockpit-canvas-b) 46%, var(--ts-cockpit-canvas-c) 100%);
  box-shadow: inset 0 1px 0 rgba(216, 244, 255, 0.09), inset 0 0 0 1px rgba(255, 255, 255, 0.02), inset 0 0 90px rgba(2, 8, 20, 0.3), 0 34px 90px rgba(0, 0, 0, 0.6), 0 0 80px rgba(var(--ts-cockpit-glow-a-rgb), 0.08);
}
.tsThemeCockpit.tsCanvas[data-cockpit-theme]::before {
  background:
radial-gradient(32% 42% at 24% 36%, rgba(var(--ts-cockpit-glow-a-rgb), 0.25), transparent 69%),
radial-gradient(30% 38% at 76% 28%, rgba(var(--ts-cockpit-glow-b-rgb), 0.23), transparent 68%),
radial-gradient(30% 35% at 56% 78%, rgba(var(--ts-cockpit-glow-c-rgb), 0.11), transparent 70%);
}
.tsThemeCockpit.tsCanvas[data-cockpit-theme]::after {
  background: linear-gradient(90deg, transparent, var(--ts-cockpit-beam-1) 22%, var(--ts-cockpit-beam-2) 50%, var(--ts-cockpit-beam-3) 76%, transparent);
  filter: drop-shadow(0 0 6px color-mix(in srgb, var(--ts-cockpit-beam-1) 40%, transparent));
}
.tsPageCockpit[data-cockpit-theme] .tsCockpitHero { border-bottom-color: rgba(var(--ts-cockpit-line-rgb), 0.16); }
.tsPageCockpit[data-cockpit-theme] .tsCockpitHero::before {
  background: repeating-radial-gradient(circle at 50% 50%, transparent 0 26px, rgba(var(--ts-cockpit-grid-rgb), 0.11) 27px 28px, transparent 29px 52px), conic-gradient(from 0deg at 50% 50%, transparent 0deg, rgba(var(--ts-cockpit-grid-rgb), 0.15) 28deg, transparent 58deg, transparent 360deg);
}
.tsPageCockpit[data-cockpit-theme] .tsCockpitHero::after {
  background: linear-gradient(90deg, color-mix(in srgb, var(--ts-ui-brand-primary) 76%, transparent) 0%, color-mix(in srgb, var(--ts-cockpit-beam-2) 58%, transparent) 22%, color-mix(in srgb, var(--ts-cockpit-beam-3) 30%, transparent) 52%, transparent 100%);
}
.tsPageCockpit[data-cockpit-theme] .tsCockpitKicker { color: var(--ts-ui-brand-primary); }
.tsPageCockpit[data-cockpit-theme] .tsCockpitKicker::before { background: linear-gradient(90deg, color-mix(in srgb, var(--ts-ui-brand-primary) 12%, transparent), var(--ts-ui-brand-primary)); box-shadow: 0 0 8px color-mix(in srgb, var(--ts-ui-brand-primary) 30%, transparent); }
.tsPageCockpit[data-cockpit-theme] .tsCockpitTitle { background: linear-gradient(100deg, var(--ts-cockpit-title-1) 0%, var(--ts-cockpit-title-2) 30%, var(--ts-cockpit-title-3) 54%, var(--ts-cockpit-title-4) 82%, var(--ts-cockpit-title-5) 100%); -webkit-background-clip: text; background-clip: text; }
.tsPageCockpit[data-cockpit-theme] .tsCockpitSubtitle { color: var(--ts-ui-label-secondary); }
.tsPageCockpit[data-cockpit-theme] .tsCockpitMeta { border-left-color: rgba(var(--ts-cockpit-line-rgb), 0.18); }
.tsPageCockpit[data-cockpit-theme] .tsCockpitMetaLabel,
.tsPageCockpit[data-cockpit-theme] .tsCockpitDate { color: var(--ts-ui-label-secondary); }
.tsPageCockpit[data-cockpit-theme] .tsCockpitMetaValue,
.tsPageCockpit[data-cockpit-theme] .tsCockpitClock { color: var(--ts-ui-label-primary); }
.tsPageCockpit[data-cockpit-theme] .tsCockpitClock { text-shadow: 0 0 18px color-mix(in srgb, var(--ts-ui-brand-primary) 18%, transparent); }
.tsPageCockpit[data-cockpit-theme] .tsCockpitClockWrap { border-left-color: rgba(var(--ts-cockpit-line-rgb), 0.18); }
.tsPageCockpit[data-cockpit-theme] .tsCockpitLive { color: var(--ts-ui-brand-primary); border-color: color-mix(in srgb, var(--ts-ui-brand-primary) 28%, transparent); background: color-mix(in srgb, var(--ts-ui-brand-primary) 6.5%, transparent); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04), 0 0 18px color-mix(in srgb, var(--ts-ui-brand-primary) 5.5%, transparent); }
.tsPageCockpit[data-cockpit-theme] .tsCockpitPulse { background: var(--ts-ui-brand-primary); box-shadow: 0 0 0 2px rgba(var(--ts-cockpit-pulse-rgb), 0.14); }
.tsThemeCockpit[data-cockpit-theme] .tsWidget {
  --ts-accent: var(--ts-cockpit-card-accent-1);
  --ts-accent-rgb: var(--ts-cockpit-card-accent-1-rgb);
  border-color: rgba(var(--ts-cockpit-line-rgb), 0.16);
  background: var(--ts-noise), radial-gradient(120% 120% at 100% 0%, rgba(var(--ts-accent-rgb), 0.09), transparent 46%), linear-gradient(155deg, rgba(var(--ts-cockpit-card-a-rgb), 0.9) 0%, rgba(var(--ts-cockpit-card-b-rgb), 0.95) 45%, rgba(var(--ts-cockpit-card-c-rgb), 0.975) 100%);
  background-size: 180px 180px, auto, auto;
}
.tsThemeCockpit[data-cockpit-theme] .tsDashGrid > .tsWidget:nth-child(1) { --ts-accent: var(--ts-cockpit-card-accent-1); --ts-accent-rgb: var(--ts-cockpit-card-accent-1-rgb); }
.tsThemeCockpit[data-cockpit-theme] .tsDashGrid > .tsWidget:nth-child(2) { --ts-accent: var(--ts-cockpit-card-accent-2); --ts-accent-rgb: var(--ts-cockpit-card-accent-2-rgb); }
.tsThemeCockpit[data-cockpit-theme] .tsDashGrid > .tsWidget:nth-child(3) { --ts-accent: var(--ts-cockpit-card-accent-3); --ts-accent-rgb: var(--ts-cockpit-card-accent-3-rgb); }
.tsThemeCockpit[data-cockpit-theme] .tsDashGrid > .tsWidget:nth-child(4) { --ts-accent: var(--ts-cockpit-card-accent-4); --ts-accent-rgb: var(--ts-cockpit-card-accent-4-rgb); }
.tsThemeCockpit[data-cockpit-theme] .tsWidget[data-chart-type="stat"] {
  border-color: rgba(var(--ts-accent-rgb), 0.26);
  background: var(--ts-noise), radial-gradient(circle at 90% 18%, rgba(var(--ts-accent-rgb), 0.13), transparent 50%), linear-gradient(155deg, rgba(var(--ts-cockpit-card-a-rgb), 0.94) 0%, rgba(var(--ts-cockpit-card-b-rgb), 0.97) 56%, rgba(var(--ts-cockpit-card-c-rgb), 0.985) 100%);
  background-size: 180px 180px, auto, auto;
}
.tsThemeCockpit[data-cockpit-theme] .tsWidgetHead { border-bottom-color: rgba(var(--ts-cockpit-line-rgb), 0.075); background: linear-gradient(180deg, rgba(var(--ts-cockpit-grid-rgb), 0.026), transparent); }
.tsThemeCockpit[data-cockpit-theme] .tsWidgetTitle { color: var(--ts-ui-label-primary); }
.tsThemeCockpit[data-cockpit-theme] .tsLegendItem { color: var(--ts-ui-label-secondary); }
.tsThemeCockpit[data-cockpit-theme] .tsGridLine { stroke: rgba(var(--ts-cockpit-grid-rgb), 0.095); }
.tsThemeCockpit[data-cockpit-theme] .tsAxisBase { stroke: rgba(var(--ts-cockpit-grid-rgb), 0.2); }
.tsThemeCockpit[data-cockpit-theme] .tsAxisText { fill: var(--ts-ui-label-secondary); }
.tsThemeCockpit[data-cockpit-theme] .ts-tableScroll { background: rgba(var(--ts-cockpit-card-c-rgb), 0.68); scrollbar-color: rgba(var(--ts-cockpit-line-rgb), 0.28) transparent; }
.tsThemeCockpit[data-cockpit-theme] .ts-table { color: color-mix(in srgb, var(--ts-ui-label-primary) 86%, var(--ts-ui-label-secondary)); }
.tsThemeCockpit[data-cockpit-theme] .ts-table th { color: var(--ts-ui-brand-primary); background: rgba(var(--ts-cockpit-grid-rgb), 0.06); border-bottom-color: rgba(var(--ts-cockpit-line-rgb), 0.2); }
.tsThemeCockpit[data-cockpit-theme] *::-webkit-scrollbar-thumb { background: rgba(var(--ts-cockpit-line-rgb), 0.28); }
.tsThemeCockpit[data-cockpit-theme] *::-webkit-scrollbar-thumb:hover { background: rgba(var(--ts-cockpit-line-rgb), 0.46); }
@media (prefers-reduced-motion: reduce) {
  .tsThemeCockpit.tsCanvas::before, .tsThemeCockpit.tsCanvas::after, .tsCockpitPulse, .tsCockpitHero::before { animation: none; }
  .tsThemeCockpit .tsWidget:not(.tsWidgetEditing):hover { transform: none; }
}
@media (max-width: 720px) {
  .tsThemeCockpit.tsCanvas { padding: 12px; }
  .tsCockpitTelemetry { justify-content: flex-start; }
  .tsCockpitClockWrap { align-items: flex-start; }
  .tsDashThemeField { flex-wrap: wrap; }
}
.tsSuggestionSection { display: flex; flex-direction: column; gap: 12px; margin-bottom: 20px; padding: 14px; border: 1px solid var(--ts-ui-border-l2); border-radius: 12px; background: color-mix(in srgb, var(--ts-ui-brand-primary) 4%, var(--ts-ui-bg-layer-1)); transition: outline-color .25s ease, box-shadow .25s ease; outline: 2px solid transparent; outline-offset: 2px; }
.tsSuggestionSectionFocus { outline-color: var(--ts-ui-brand-primary); box-shadow: 0 0 0 4px color-mix(in srgb, var(--ts-ui-brand-primary) 18%, transparent); }
.tsSuggestionHead { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 10px; min-width: 0; }
.tsSuggestionHeading { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.tsSuggestionTitle { display: flex; align-items: center; gap: 7px; margin: 0; font-size: 15px; font-weight: 600; color: var(--ts-ui-label-primary); }
.tsSuggestionTitle svg { color: var(--ts-ui-brand-primary); flex: none; }
.tsSuggestionCount { font-weight: 500; }
.tsSuggestionHelp { margin: 0; color: var(--ts-ui-label-secondary); font-size: 12px; line-height: 1.5; }
.tsSuggestionCard { gap: 11px; }
.tsSuggestionTag { margin-left: auto; }
.tsSuggestionPreview { display: flex; flex-direction: column; height: 240px; min-height: 200px; min-width: 0; overflow: hidden; border: 1px solid var(--ts-ui-border-l1); border-radius: 10px; padding: 6px; background: var(--ts-ui-bg-base); }
.tsSuggestionPreview > * { flex: 1; min-width: 0; min-height: 0; }
.tsSuggestionList { display: grid; grid-auto-rows: 1fr; gap: 12px; min-width: 0; }
.tsDashSuggestionCard { min-width: 0; }
.tsDashSuggestionCard .tsReportHead,
.tsDashSuggestionCard .tsReportMeta { flex: none; }
.tsDashSuggestionCard .tsDashSuggestPreview { flex: 1 1 auto; align-content: start; min-height: 0; }
.tsDashSuggestPreview { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 8px; min-width: 0; padding: 8px; border: 1px solid var(--ts-ui-border-l1); border-radius: 10px; background: var(--ts-ui-bg-base); }
.tsDashSuggestWidget { display: flex; flex-direction: column; min-width: 0; height: 180px; overflow: hidden; border: 1px solid var(--ts-ui-border-l1); border-radius: 10px; background: var(--ts-ui-bg-layer-1); }
.tsDashSuggestWidgetHead { display: flex; flex: none; align-items: center; gap: 6px; min-height: 32px; padding: 6px 10px; border-bottom: 1px solid var(--ts-ui-border-l1); }
.tsDashSuggestWidgetTitle { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; font-weight: 600; }
.tsDashSuggestWidgetBody { display: flex; flex: 1; flex-direction: column; min-width: 0; min-height: 0; padding: 8px 10px 10px; overflow: hidden; }
.tsDashSuggestWidgetBody > * { flex: 1; min-width: 0; min-height: 0; }
`

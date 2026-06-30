# Release: i18n/zh-CN

## Notes
- Adds English ⇄ Chinese (zh-CN) language switcher
- 75 DOM nodes marked with `data-i18n` 
- Standalone `i18n.js` (94 keys × 2 locales, hand-curated from `LukasT03/LTS-Control-Android` strings.xml + BLE protocol semantics)
- Original LTS upstream HTML kept intact (MPL-2.0 preserved)
- Header: top-right `EN | 中` toggle, persists in localStorage, follows `navigator.language` by default
- Translation source: `LukasT03/LTS-Control-Android` strings.xml + `LukasT03/LTS-Respooler` README + BLE protocol STATUS/SET JSON
- Translation style: LTS official Web Control Google-Translate terms where consistent; native Chinese terms where Google Translate is wrong (e.g. `filament` = 耗材 not 灯丝)

## Out-of-scope (deliberate, see follow-ups)
- `webble-manager.js` dynamic text — kept unchanged; `window.LTS_i18n.t()` exposed for follow-up PR
- `ui-control.js` / `ui-settings.js` / `ui-status.js` UI logic scripts — unchanged (above)
- Modal-internal SVGs/icons — kept original svg paths

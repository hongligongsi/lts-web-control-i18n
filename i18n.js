/*!
 * LTS Web Control - i18n overlay (EN / zh-CN)
 *
 * SPDX-License-Identifier: MPL-2.0
 * Original LTS Web Control by Lukas T. (https://github.com/LukasT03/LTS-Control-Web)
 * i18n overlay 2026-06-30 by an independent author.
 *
 * Translation source: hand-curated from the LTS official Android strings (MPL-2.0),
 * LTS Web Control rendered HTML, and BLE protocol field semantics from
 * LukasT03/LTS-Respooler.
 *
 * Usage:
 *   <script src="./i18n.js"></script>          // load LAST in <body>
 *   // Header will get a language switcher automatically.
 *   // Keys are read from localStorage("lts.lang") => "" | "en" | "zh".
 *   // Default follows browser language.
 */
(function () {
  "use strict";

  // === Key catalogues split by source ===
  // Values are *runtime translated strings*, not file copies. Hand-curated.
  const I18N = {
    en: {
      "lang_native": "English",
      "lang_en": "English",
      "lang_zh": "中文",

      "app_title": "LTS Web Control",

      // Unsupported overlay
      "unsupported_browser": "Browser",
      "unsupported": "Not Supported",
      "unsupported_desc":
        "To connect to your Respooler, use a compatible browser like Chrome or Edge on desktop and Android. You can also download the app for iOS.",
      "btn_have_a_look": "Have A Look",
      "btn_ios_download": "Download iOS App",

      // Status pills
      "status_connection": "Connection",
      "status_disconnected": "Disconnected",
      "status_connected": "Connected",
      "status_filament": "Filament",
      "filament_none": "Not Detected",
      "filament_detected": "Detected",
      "value_loading": "…",

      // Info card
      "info_respooler_v4": "Respooler V4",
      "info_respooler_pro": "Respooler Pro",
      "info_board_version": "Board version",
      "info_board_firmware": "Board firmware",
      "info_wifi_status": "Wi-Fi Status",
      "info_unknown": "Unknown",
      "info_wifi_not_connected": "Not connected",
      "btn_connect_respooler": "Connect Respooler",

      // Control card
      "progress_0": "0%",
      "progress_runtime": "{n}%",
      "btn_start": "Start",
      "btn_stop": "Stop",
      "btn_pause": "Pause",
      "btn_resume": "Resume",
      "label_runtime": "—",

      // Speed card
      "settings_speed": "Speed:",

      // Settings card
      "settings_led": "LED Brightness:",
      "settings_transfer_amount": "Transfer Amount:",
      "transfer_entire_spool": "Entire Spool",
      "transfer_1kg": "1.0 kg",
      "transfer_500g": "0.5 kg",
      "transfer_250g": "0.25 kg",
      "settings_use_filament": "Use Filament Sensor",
      "settings_jingle": "Completion Sound:",
      "opt_off": "Off",
      "opt_simple": "Simple",
      "opt_gliss": "Glissando",
      "opt_starwars": "Star Wars",

      // Servo (Pro)
      "servo_calibration": "Servo Calibration:",
      "btn_calibrate": "Calibrate",
      "settings_step_distance": "Step distance:",
      "step_default": "1.75 mm",
      "settings_home_position": "Home position:",
      "home_right": "Right",
      "home_left": "Left",
      "servo_settings_pro_only": "(Respooler Pro only)",

      // Motor / direction / hs / autostop
      "settings_motor_strength": "Motor Strength:",
      "value_100pct": "100%",
      "settings_direction": "Change Direction",
      "settings_high_speed": "High-Speed",
      "settings_autostop": "Auto-Stop Sensitivity:",
      "opt_low": "Low",
      "opt_medium": "Medium",
      "opt_high": "High",

      // Fan
      "settings_fan_speed": "Fan Speed:",
      "settings_fan_always_on": "Fan Always On",

      // Duration
      "settings_reference_time": "Reference Time:",
      "duration_default": "14 m 55 s",

      // Footer
      "footer_powered_by": "Powered by",
      "footer_webbluetooth": "WebBluetooth",
      "footer_github": "GitHub",
      "footer_lts_design": "lts-design.com",

      // Wi-Fi modal
      "wifi_modal_title": "Create Wi-Fi Connection",
      "wifi_modal_desc":
        "To establish a Wi-Fi connection, scan for available networks and enter the password. Only 2.4 GHz networks are supported.",
      "wifi_ready": "Ready to connect",
      "wifi_network": "Network:",
      "wifi_select": "Select (0)",
      "btn_scan": "Scan",
      "wifi_password": "Password:",
      "btn_wifi_connect": "Connect",

      // Variant modal
      "variant_title": "Select Respooler variant",
      "variant_desc":
        "Your board reports an unknown Respooler version. Please select the correct one and press \"Save\".",
      "variant_v4": "Respooler V4",
      "variant_pro": "Respooler Pro",
      "btn_save": "Save",

      // Servo calibration modal
      "servo_modal_title": "Calibrate end positions",
      "servo_modal_desc":
        "Adjust the left and right end stops so the filament guide just touches both sides.",
      "servo_angle": "Angle: 175°",
      "side_left": "Left",
      "side_right": "Right",

      // Dynamic runtime strings (placeholder pattern)
      "status_idle": "Idle",
      "status_running": "Running",
      "status_paused": "Paused",
      "status_done": "Done",
      "status_connecting": "Connecting…",
      "status_updating": "Updating",
      "status_autostop": "Auto-Stop",
      "status_unknown": "Unknown",
    },
    zh: {
      "lang_native": "中文",
      "lang_en": "English",
      "lang_zh": "中文",

      "app_title": "LTS Web 控制",

      "unsupported_browser": "浏览器",
      "unsupported": "不支持。",
      "unsupported_desc":
        "要连接到您的 Respooler,请在桌面端和安卓设备上使用 Chrome 或 Edge 等兼容浏览器,也可以下载 iOS 应用。",
      "btn_have_a_look": "看看",
      "btn_ios_download": "下载 iOS 应用",

      "status_connection": "连接",
      "status_disconnected": "未连接",
      "status_connected": "已连接",
      "status_filament": "耗材",
      "filament_none": "未检测到",
      "filament_detected": "已检测",
      "value_loading": "…",

      "info_respooler_v4": "Respooler V4",
      "info_respooler_pro": "Respooler Pro",
      "info_board_version": "板版",
      "info_board_firmware": "板级固件",
      "info_wifi_status": "Wi-Fi 状态",
      "info_unknown": "未知",
      "info_wifi_not_connected": "未连接",
      "btn_connect_respooler": "连接重排程序",

      "progress_0": "0%",
      "progress_runtime": "{n}%",
      "btn_start": "开始",
      "btn_stop": "停止",
      "btn_pause": "暂停",
      "btn_resume": "继续",
      "label_runtime": "—",

      "settings_speed": "速度:",
      "settings_led": "LED 亮度:",
      "settings_transfer_amount": "转账金额:",
      "transfer_entire_spool": "整卷",
      "transfer_1kg": "1.0 公斤",
      "transfer_500g": "0.5 公斤",
      "transfer_250g": "0.25 千克",
      "settings_use_filament": "使用耗材传感器",
      "settings_jingle": "完成音效:",
      "opt_off": "离开",
      "opt_simple": "简单的",
      "opt_gliss": "滑音",
      "opt_starwars": "星球大战",

      "servo_calibration": "伺服校准:",
      "btn_calibrate": "校准",
      "settings_step_distance": "步距:",
      "step_default": "1.75 毫米",
      "settings_home_position": "主场位置:",
      "home_right": "右边",
      "home_left": "左边",
      "servo_settings_pro_only": "(仅 Respooler Pro 支持)",

      "settings_motor_strength": "运动能力:",
      "value_100pct": "100%",
      "settings_direction": "转向",
      "settings_high_speed": "高速",
      "settings_autostop": "自动停止灵敏度:",
      "opt_low": "低的",
      "opt_medium": "中等的",
      "opt_high": "高的",

      "settings_fan_speed": "风扇转速:",
      "settings_fan_always_on": "风扇常开",

      "settings_reference_time": "参考时间:",
      "duration_default": "14 分 55 秒",

      "footer_powered_by": "由",
      "footer_webbluetooth": "WebBluetooth 提供支持",
      "footer_github": "GitHub",
      "footer_lts_design": "lts-design.com",

      "wifi_modal_title": "创建 Wi-Fi 连接",
      "wifi_modal_desc":
        "要建立 Wi-Fi 连接,请扫描可用网络并输入密码。仅支持 2.4 GHz 网络。",
      "wifi_ready": "已准备好连接",
      "wifi_network": "网络:",
      "wifi_select": "选择(0)",
      "btn_scan": "扫描",
      "wifi_password": "密码:",
      "btn_wifi_connect": "连接",

      "variant_title": "选择重排程序变体",
      "variant_desc":
        "您的主板报告了未知的重排程序版本。请选择正确的版本并按『保存』。",
      "variant_v4": "Respooler V4",
      "variant_pro": "Respooler Pro",
      "btn_save": "节省",

      "servo_modal_title": "校准末端位置",
      "servo_modal_desc":
        "调整左右限位器,使线材导向器刚好接触两侧。",
      "servo_angle": "角度:175°",
      "side_left": "左侧",
      "side_right": "右侧",

      "status_idle": "空闲",
      "status_running": "运行中",
      "status_paused": "已暂停",
      "status_done": "完成",
      "status_connecting": "连接中…",
      "status_updating": "更新中",
      "status_autostop": "自动停止",
      "status_unknown": "未知",
    },
  };

  // === Public API ===
  const STORAGE_KEY = "lts.lang";
  const DEFAULT_LANG = ""; // "" = 自动跟随系统

  function getStoredLang() {
    try { return localStorage.getItem(STORAGE_KEY) || DEFAULT_LANG; }
    catch (_) { return DEFAULT_LANG; }
  }
  function setStoredLang(tag) {
    try { localStorage.setItem(STORAGE_KEY, tag); } catch (_) {}
  }

  function detectLang() {
    const stored = getStoredLang();
    if (stored === "en" || stored === "zh") return stored;
    const nav = (navigator.language || "en").toLowerCase();
    if (nav.startsWith("zh")) return "zh";
    return "en";
  }

  function currentLang() {
    return getStoredLang() || detectLang();
  }

  function t(key) {
    const lang = currentLang();
    return (I18N[lang] && I18N[lang][key]) || (I18N.en[key] || key);
  }

  /** Translate a single node in place; preserve icons / child elements. */
  function applyNode(el) {
    const key = el.getAttribute("data-i18n");
    if (!key) return;
    const text = t(key);
    // If the node has no inline element children, just set textContent
    // (preserves the chevron <svg> inside buttons because we wrapped those separately).
    // We never want to wipe child SVGs unless they're inside a wrapper we added.
    const hasSvgOnly = el.children.length === 1 && el.firstElementChild.tagName === "SVG" ||
                       el.children.length === 1 && el.firstElementChild.classList.contains("btn-chevron");
    if (!hasSvgOnly && el.children.length === 0) {
      el.textContent = text;
      return;
    }
    // Otherwise look for a translatable child wrapper
    const wrapper = el.querySelector("[data-i18n-wrap]");
    if (wrapper) {
      wrapper.textContent = text;
      return;
    }
    // As a fallback: don't destroy the structure; just set on a wrapper if already present
    el.textContent = text;
  }

  function applyAll(root = document) {
    const nodes = root.querySelectorAll("[data-i18n]");
    for (const n of nodes) applyNode(n);
    // Update <title> if needed
    if (document.title) {
      document.title = t("app_title") === "app_title" ? document.title : t("app_title");
    }
  }

  // === Language switcher ===
  function buildSwitcher() {
    const host = document.getElementById("langSwitcher");
    if (!host) return;
    host.innerHTML = "";
    const nav = document.createElement("nav");
    nav.style.cssText = "display:flex; gap:6px; align-items:center; font-size:0.95rem; margin-left:auto;";
    nav.setAttribute("aria-label", "Language");

    const langs = [
      { tag: "en", label: "EN" },
      { tag: "zh", label: "中" },
    ];

    for (const L of langs) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = L.label;
      b.style.cssText = "appearance:none; border:1px solid currentColor; background:transparent; color:inherit; padding:2px 10px; border-radius:999px; font:inherit; cursor:pointer; line-height:1.4;";
      b.setAttribute("aria-pressed", String(currentLang() === L.tag));
      if (currentLang() === L.tag) b.style.fontWeight = "700";
      b.addEventListener("click", () => {
        setStoredLang(L.tag);
        document.documentElement.lang = (L.tag === "zh") ? "zh-CN" : "en";
        applyAll();
        // Re-style active state
        buildSwitcher();
      });
      nav.appendChild(b);
    }
    host.appendChild(nav);
  }

  // === Boot ===
  function boot() {
    const lang = currentLang();
    document.documentElement.lang = (lang === "zh") ? "zh-CN" : "en";
    applyAll();
    buildSwitcher();
  }

  // Run after DOM is parsed (script loaded near end of body)
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  // Expose for external use (e.g. dynamic content from webble-manager.js)
  window.LTS_i18n = {
    t,
    applyAll,
    setLang(tag) {
      setStoredLang(tag);
      document.documentElement.lang = (tag === "zh") ? "zh-CN" : "en";
      applyAll();
      buildSwitcher();
    },
    currentLang,
  };
})();

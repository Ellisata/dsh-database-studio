(() => {
  // shared/dashboard-policy.js
  var DASHBOARD_THEME_PRESETS = Object.freeze({
    sea: Object.freeze({ accent: "#0e7490", palette: "cool" }),
    forest: Object.freeze({ accent: "#0f766e", palette: "balanced" }),
    amber: Object.freeze({ accent: "#b45309", palette: "warm" }),
    violet: Object.freeze({ accent: "#7c3aed", palette: "contrast" })
  });
  var DASHBOARD_COCKPIT_THEMES = Object.freeze([
    "cockpit",
    "cockpit-frost",
    "cockpit-deep",
    "cockpit-mist",
    "cockpit-galaxy"
  ]);
  var DASHBOARD_RETIRED_COCKPIT_THEMES = Object.freeze([
    "cockpit-jade",
    "cockpit-ember",
    "cockpit-violet"
  ]);
  var dashboardThemes = /* @__PURE__ */ new Set([
    "classic",
    "custom",
    ...Object.keys(DASHBOARD_THEME_PRESETS),
    ...DASHBOARD_COCKPIT_THEMES
  ]);
  var DASHBOARD_DEFAULT_ACCENT = "#2563eb";
  var DASHBOARD_REFRESH_INTERVAL_OPTIONS = Object.freeze([0, 5, 10, 30, 60, 300, 900, 1800, 3600]);
  var DASHBOARD_SERIES_PALETTES = Object.freeze({
    balanced: Object.freeze(["#2563eb", "#c2410c", "#0f766e", "#7c3aed", "#4d7c0f", "#be123c", "#0e7490", "#a21caf"]),
    cool: Object.freeze(["#1d4ed8", "#0e7490", "#0f766e", "#4338ca", "#7e22ce", "#0369a1", "#155e75", "#3730a3"]),
    warm: Object.freeze(["#b91c1c", "#c2410c", "#92400e", "#be123c", "#a16207", "#9a3412", "#9f1239", "#7c2d12"]),
    contrast: Object.freeze(["#004488", "#b45309", "#007f5f", "#7e1e9c", "#8a4b00", "#005f8a", "#b00040", "#222222"])
  });
  var DASHBOARD_CUSTOM_SURFACE = "#f4f7fb";
  var DASHBOARD_MIN_ACCENT_CONTRAST = 4.5;
  function normalizeHexColorInput(value) {
    if (typeof value !== "string") return "";
    let text = value.trim().toLowerCase();
    if (/^#[0-9a-f]{3}$/.test(text)) {
      text = `#${text[1]}${text[1]}${text[2]}${text[2]}${text[3]}${text[3]}`;
    }
    return /^#[0-9a-f]{6}$/.test(text) ? text : "";
  }
  function relativeLuminance(hex) {
    const channels = [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255).map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  }
  function contrastRatio(left, right) {
    const a = relativeLuminance(left);
    const b = relativeLuminance(right);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  }
  function dashboardAccentInfo(raw, fallback = DASHBOARD_DEFAULT_ACCENT) {
    const input = typeof raw === "string" ? raw.trim() : "";
    const hex = normalizeHexColorInput(input);
    if (!hex) {
      return { raw: input, hex: "", formatOk: false, accepted: false, color: fallback, contrast: null };
    }
    const contrast = Math.min(
      contrastRatio(hex, "#ffffff"),
      contrastRatio(hex, DASHBOARD_CUSTOM_SURFACE)
    );
    const accepted = contrast >= DASHBOARD_MIN_ACCENT_CONTRAST;
    return { raw: input, hex, formatOk: true, accepted, color: accepted ? hex : fallback, contrast };
  }
  function normalizeDashboardRefreshInterval(value, fallback = 0) {
    if (value === void 0 || value === null || value === "") return fallback;
    const seconds = Number(value);
    return DASHBOARD_REFRESH_INTERVAL_OPTIONS.includes(seconds) ? seconds : fallback;
  }

  // shared/rpc-actions.js
  var RPC_CHANNEL = "/dsh-database-studio";
  var RPC_ENDPOINT = "rpc";
  var RPC_ACTIONS = Object.freeze({
    STATE: "state",
    CONNECTIONS_SAVE: "connections.save",
    CONNECTIONS_DELETE: "connections.delete",
    CONNECTIONS_TEST: "connections.test",
    CONNECTIONS_TABLES: "connections.tables",
    THING_SOURCES_SAVE: "thingSources.save",
    THING_SOURCES_DELETE: "thingSources.delete",
    THING_SOURCES_TEST: "thingSources.test",
    THING_SOURCES_SYNC: "thingSources.sync",
    DICTIONARIES_SAVE: "dictionaries.save",
    DICTIONARIES_MANUAL_SAVE: "dictionaries.manual.save",
    DICTIONARIES_MANUAL_DELETE: "dictionaries.manual.delete",
    DICTIONARIES_DELETE: "dictionaries.delete",
    REPORTS_SAVE: "reports.save",
    REPORTS_DELETE: "reports.delete",
    REPORTS_RUN: "reports.run",
    REPORTS_PREVIEW: "reports.preview",
    SUGGESTIONS_ACCEPT: "suggestions.accept",
    SUGGESTIONS_DISMISS: "suggestions.dismiss",
    SUGGESTIONS_CLEAR: "suggestions.clear",
    DASHBOARDS_SAVE: "dashboards.save",
    DASHBOARDS_DELETE: "dashboards.delete",
    DASHBOARDS_EXPORT: "dashboards.export",
    DASHBOARDS_IMPORT: "dashboards.import",
    DASHBOARD_SUGGESTIONS_ACCEPT: "dashboardSuggestions.accept",
    DASHBOARD_SUGGESTIONS_DISMISS: "dashboardSuggestions.dismiss",
    DASHBOARD_SUGGESTIONS_CLEAR: "dashboardSuggestions.clear"
  });

  // src/client/constants.js
  var NS = "dsh-database-studio";
  var ENTRY_ID = "dsh-database-studio";
  var PANEL_ID = "dsh-database-studio";
  var DASH_ROW_HEIGHT = 54;
  var DASH_GAP = 12;
  var MAX_SERIES = 8;
  var SERIES_COLORS = [
    "var(--ts-series-1, var(--ts-ui-brand-primary))",
    "var(--ts-series-2, var(--ts-ui-state-success-primary))",
    "var(--ts-series-3, var(--ts-ui-state-warn-primary))",
    "var(--ts-series-4, var(--ts-ui-state-error-primary))",
    "var(--ts-series-5, var(--ts-ui-state-idle-primary))",
    "var(--ts-series-6, color-mix(in srgb, var(--ts-ui-brand-primary) 58%, var(--ts-ui-state-success-primary)))",
    "var(--ts-series-7, color-mix(in srgb, var(--ts-ui-brand-primary) 58%, var(--ts-ui-state-warn-primary)))",
    "var(--ts-series-8, color-mix(in srgb, var(--ts-ui-state-success-primary) 58%, var(--ts-ui-state-idle-primary)))"
  ];
  var DASHBOARD_PALETTE_IDS = Object.keys(DASHBOARD_SERIES_PALETTES);
  var DASHBOARD_COCKPIT_LABEL_KEYS = {
    cockpit: "dash.themeCockpit",
    "cockpit-frost": "dash.themeCockpitFrost",
    "cockpit-deep": "dash.themeCockpitDeep",
    "cockpit-mist": "dash.themeCockpitMist",
    "cockpit-galaxy": "dash.themeCockpitGalaxy"
  };

  // src/client/host-adapter.js
  var SLOT_MAIN = "main";
  var SLOT_SIDEBAR_PANELLIST = "sidebar.panellist";
  var CLIENT_SERVICE_NAMES = Object.freeze(["slots", "locale", "connection"]);
  function defineClientModule({ id, initRuntime: initRuntime2, createPlugin }) {
    const loader = globalThis.window?.__ModuleLoader__;
    if (loader === void 0 || typeof loader.load !== "function") {
      throw new Error("DSH client module loader is not available");
    }
    loader.load({
      id,
      factory(require2) {
        initRuntime2(require2("react"));
        return createPlugin();
      }
    });
  }
  function readClientService(ctx, name) {
    if (ctx === null || ctx === void 0) return void 0;
    try {
      const value = ctx[name];
      if (value !== void 0 && value !== null) return value;
    } catch {
    }
    try {
      return typeof ctx.get === "function" ? ctx.get(name) : void 0;
    } catch {
      return void 0;
    }
  }
  function registerLocale(locale, dictionaries) {
    return locale.register(NS, dictionaries);
  }
  function canBindLocale(locale) {
    return typeof locale?.bind === "function";
  }
  function localeTranslator(locale) {
    return (key) => locale.bind(NS)(key);
  }
  function injectSlot(slots, name, callback) {
    return slots.inject(name, callback);
  }
  function registerSlot(slots, registration, component) {
    return slots.register(registration, component);
  }
  var connectionRpc = null;
  var connectionApi = null;
  function bindConnectionRpc(ctx) {
    const connection = readClientService(ctx, "connection");
    const rpc = connection?.rpc;
    if (rpc === void 0 || rpc === null || typeof rpc.call !== "function") return false;
    connectionRpc = rpc;
    connectionApi = connection?.api ?? null;
    return true;
  }
  function hasConnectionRpc() {
    return connectionRpc !== null;
  }
  function callConnectionRpc(payload, signal) {
    if (connectionRpc === null) {
      return Promise.reject(new Error("\u6570\u636E\u5E93\u5DE5\u4F5C\u53F0\u5C1A\u672A\u8FDE\u63A5\u5230\u5BBF\u4E3B\u670D\u52A1\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002"));
    }
    return connectionRpc.call(RPC_CHANNEL, RPC_ENDPOINT, payload, signal);
  }
  var conversationCtx = null;
  function bindConversationBridge(ctx) {
    conversationCtx = ctx ?? null;
  }
  function pickRecentSessionSummary(snapshot) {
    const ids = Array.isArray(snapshot?.ids) ? snapshot.ids : Object.keys(snapshot?.byId || {});
    let best;
    let bestUpdated = -Infinity;
    for (const id of ids) {
      if (typeof id !== "string" || id === "") continue;
      const summary = snapshot?.byId ? snapshot.byId[id] : void 0;
      const updated = Number.isFinite(summary?.updatedAt) ? summary.updatedAt : 0;
      if (best === void 0 || updated > bestUpdated) {
        best = { id, summary };
        bestUpdated = updated;
      }
    }
    return best;
  }
  function pickRecentSessionId(snapshot) {
    return pickRecentSessionSummary(snapshot)?.id;
  }
  function preferredSessionId(snapshot) {
    if (nonEmptyString(snapshot?.current)) return snapshot.current;
    return pickRecentSessionId(snapshot);
  }
  function selectSession(sessions, id) {
    try {
      if (typeof sessions.open === "function") sessions.open(id);
    } catch {
    }
  }
  function revealSession(uiWorkspace, sessions, id) {
    if (uiWorkspace !== void 0 && uiWorkspace !== null && typeof uiWorkspace.openSession === "function") {
      try {
        uiWorkspace.openSession(id);
        return;
      } catch {
      }
    }
    selectSession(sessions, id);
  }
  function conversationOf(scope) {
    if (scope === void 0 || scope === null) return void 0;
    let conversation;
    try {
      conversation = scope.conversation;
    } catch {
      conversation = void 0;
    }
    if ((conversation === void 0 || conversation === null) && typeof scope.get === "function") {
      try {
        conversation = scope.get("conversation");
      } catch {
        conversation = void 0;
      }
    }
    return conversation !== void 0 && conversation !== null && typeof conversation.send === "function" ? conversation : void 0;
  }
  function nonEmptyString(value) {
    return typeof value === "string" && value !== "";
  }
  function shortError(error) {
    const text = error && error.message ? String(error.message) : String(error);
    return text.slice(0, 120);
  }
  function browserTimeZone() {
    try {
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      return nonEmptyString(zone) ? zone : void 0;
    } catch {
      return void 0;
    }
  }
  function workspaceDirectories(item, environments) {
    if (!Array.isArray(environments) || !nonEmptyString(item?.defaultEnvironmentId)) return [];
    const environment = environments.find((entry) => entry?.environmentId === item.defaultEnvironmentId);
    if (!Array.isArray(environment?.resources)) return [];
    return environment.resources.filter((resource) => resource?.kind === "dir" && nonEmptyString(resource.path)).map((resource) => resource.path);
  }
  function pickWorkspaceId(workspaceSnapshot, snapshot, environments) {
    const items = Array.isArray(workspaceSnapshot?.items) ? workspaceSnapshot.items : [];
    const preferred = preferredSessionId(snapshot);
    if (nonEmptyString(preferred)) {
      const bySession = items.find((item) => Array.isArray(item.sessionIds) && item.sessionIds.includes(preferred));
      if (nonEmptyString(bySession?.workspaceId)) return bySession.workspaceId;
      const cwd = snapshot?.byId?.[preferred]?.cwd;
      if (nonEmptyString(cwd)) {
        const byCwd = items.find((item) => item.path === cwd || workspaceDirectories(item, environments).includes(cwd));
        if (nonEmptyString(byCwd?.workspaceId)) return byCwd.workspaceId;
      }
    }
    const recentWorkspace = workspaceSnapshot?.recentWorkspaceId;
    if (nonEmptyString(recentWorkspace)) return recentWorkspace;
    const first = items[0]?.workspaceId;
    return nonEmptyString(first) ? first : void 0;
  }
  function currentSessionCwd(snapshot) {
    const preferred = preferredSessionId(snapshot);
    if (!nonEmptyString(preferred)) return void 0;
    const cwd = snapshot?.byId?.[preferred]?.cwd;
    return nonEmptyString(cwd) ? cwd : void 0;
  }
  async function resolveSessionId({
    sessions,
    workspaces,
    uiWorkspace,
    workspaceSnapshot,
    environments,
    api,
    snapshot,
    trace
  }) {
    const targetWorkspace = pickWorkspaceId(workspaceSnapshot, snapshot, environments);
    trace.push(`workspace=${targetWorkspace ?? "none"}`);
    if (typeof uiWorkspace?.connectWorkspace === "function" && targetWorkspace !== void 0) {
      try {
        const created = await uiWorkspace.connectWorkspace(targetWorkspace);
        if (nonEmptyString(created)) {
          trace.push("created=uiWorkspace.connectWorkspace");
          return created;
        }
        trace.push("uiWorkspace.connectWorkspace=empty");
      } catch (error) {
        trace.push(`uiWorkspace.connectWorkspace=error:${shortError(error)}`);
      }
    }
    if (typeof workspaces?.connectWorkspace === "function" && targetWorkspace !== void 0) {
      try {
        const created = await workspaces.connectWorkspace(targetWorkspace);
        if (nonEmptyString(created)) {
          trace.push("created=connectWorkspace");
          return created;
        }
        trace.push("connectWorkspace=empty");
      } catch (error) {
        trace.push(`connectWorkspace=error:${shortError(error)}`);
      }
    }
    const cwd = currentSessionCwd(snapshot);
    const createPayload = targetWorkspace !== void 0 ? { workspaceId: targetWorkspace } : cwd !== void 0 ? { cwd } : {};
    if (typeof sessions?.create === "function") {
      try {
        const created = await sessions.create(createPayload);
        if (nonEmptyString(created)) {
          trace.push("created=sessions.create");
          return created;
        }
        trace.push("sessions.create=empty");
      } catch (error) {
        trace.push(`sessions.create=error:${shortError(error)}`);
      }
    }
    if (typeof api?.sessions?.create === "function") {
      try {
        const response = await api.sessions.create(createPayload);
        const result = response && typeof response === "object" && "result" in response ? response.result : response;
        const created = result?.ok === true ? result.value?.sessionId : void 0;
        if (nonEmptyString(created)) {
          trace.push("created=api.create");
          return created;
        }
        const message = result?.error?.message || result?.error?.code || "";
        trace.push(`api.create=failed${message ? `:${shortError(message)}` : ""}`);
      } catch (error) {
        trace.push(`api.create=error:${shortError(error)}`);
      }
    }
    if (nonEmptyString(snapshot?.current)) {
      trace.push("reuse=current");
      return snapshot.current;
    }
    const recent = pickRecentSessionId(snapshot);
    if (recent !== void 0) {
      trace.push("reuse=recent");
      return recent;
    }
    return void 0;
  }
  async function promptViaApi(api, sessionId, text) {
    const timeZone = browserTimeZone();
    let response;
    try {
      response = await api.sessions.prompt({
        sessionId,
        mode: "queue",
        content: [{ type: "text", text }],
        ...timeZone === void 0 ? {} : { clientTimeZone: timeZone }
      });
    } catch (error) {
      return { ok: false, reason: "failed", message: shortError(error) };
    }
    const result = response && typeof response === "object" && "result" in response ? response.result : response;
    if (result?.ok === true) return { ok: true };
    const message = result?.error?.message || result?.error?.code || "";
    return { ok: false, reason: "failed", message: typeof message === "string" ? message : "" };
  }
  var ADVICE_REFERENCE_SOURCE = "dsh-database-studio";
  async function promptViaSessionFace(sessions, sessionId, text, trace) {
    if (typeof sessions?.using !== "function") {
      trace.push("using=missing");
      return { ok: false, reason: "unavailable" };
    }
    try {
      return await sessions.using(sessionId, { source: ADVICE_REFERENCE_SOURCE }, async (reference) => {
        const binding = reference?.binding;
        const session = binding?.session;
        if (session !== void 0 && session !== null && typeof session.prompt === "function") {
          trace.push("prompt=session.prompt");
          const result = await session.prompt([{ type: "text", text }], "queue");
          if (result?.ok === true) return { ok: true };
          const message = result?.error?.message || result?.error?.code || "";
          return { ok: false, reason: "failed", message: typeof message === "string" ? message : "" };
        }
        const conversation = conversationOf(binding?.ctx);
        if (conversation === void 0) {
          trace.push("controller=missing");
          return { ok: false, reason: "unavailable" };
        }
        trace.push("prompt=conversation");
        try {
          await conversation.send(text);
          return { ok: true };
        } catch (error) {
          return { ok: false, reason: "failed", message: shortError(error) };
        }
      });
    } catch (error) {
      trace.push(`using=error:${shortError(error)}`);
      return { ok: false, reason: "failed", message: shortError(error) };
    }
  }
  async function promptViaConversation(sessions, sessionId, text, trace) {
    if (sessions === void 0 || sessions === null) {
      trace.push("scope=no-sessions");
      return { ok: false, reason: "unavailable" };
    }
    let scoped;
    try {
      scoped = typeof sessions.scope === "function" ? sessions.scope(sessionId) : void 0;
    } catch (error) {
      trace.push(`scope=error:${shortError(error)}`);
      scoped = void 0;
    }
    if (scoped === void 0 || scoped === null) {
      if (!trace.some((entry) => entry.startsWith("scope="))) trace.push("scope=missing");
      return { ok: false, reason: "no-session" };
    }
    trace.push("scope=yes");
    const conversation = conversationOf(scoped);
    if (conversation === void 0) {
      trace.push("controller=missing");
      return { ok: false, reason: "unavailable" };
    }
    trace.push("controller=yes");
    try {
      await conversation.send(text);
      return { ok: true };
    } catch (error) {
      return { ok: false, reason: "failed", message: shortError(error) };
    }
  }
  async function sendPromptToCurrentSession(text, ctx = conversationCtx) {
    if (!nonEmptyString(text) || text.trim() === "") return { ok: false, reason: "unavailable" };
    if (ctx === null || ctx === void 0) return { ok: false, reason: "unavailable" };
    const connection = readClientService(ctx, "connection");
    const api = connectionApi ?? connection?.api;
    const sessions = readClientService(ctx, "sessions");
    const workspaces = readClientService(ctx, "workspaces");
    const uiWorkspace = readClientService(ctx, "uiWorkspace");
    const hasUsing = typeof sessions?.using === "function";
    const hasApiPrompt = typeof api?.sessions?.prompt === "function";
    if ((sessions === void 0 || sessions === null) && !hasApiPrompt) return { ok: false, reason: "unavailable" };
    const trace = [];
    trace.push(`using=${hasUsing ? "yes" : "no"}`);
    trace.push(`api=${hasApiPrompt ? "yes" : api ? "partial" : "no"}`);
    trace.push(`connection=${connection ? "yes" : "no"}`);
    trace.push(`uiWorkspace=${uiWorkspace ? "yes" : "no"}`);
    let snapshot = {};
    if (sessions !== void 0 && sessions !== null) {
      try {
        const value = sessions.list?.getSnapshot?.();
        if (value !== void 0 && value !== null) snapshot = value;
      } catch {
        snapshot = {};
      }
    }
    trace.push(`current=${nonEmptyString(snapshot.current) ? "yes" : "no"}`);
    trace.push(`listed=${Array.isArray(snapshot.ids) ? snapshot.ids.length : 0}`);
    let workspaceSnapshot;
    try {
      workspaceSnapshot = workspaces?.list?.getSnapshot?.();
    } catch {
      workspaceSnapshot = void 0;
    }
    let environments;
    try {
      environments = workspaces?.environments?.getSnapshot?.();
    } catch {
      environments = void 0;
    }
    trace.push(`workspaces=${Array.isArray(workspaceSnapshot?.items) ? workspaceSnapshot.items.length : 0}`);
    let sessionId;
    try {
      sessionId = await resolveSessionId({ sessions, workspaces, uiWorkspace, workspaceSnapshot, environments, api, snapshot, trace });
    } catch (error) {
      trace.push(`resolve=error:${shortError(error)}`);
      sessionId = void 0;
    }
    if (!nonEmptyString(sessionId)) return { ok: false, reason: "no-session", detail: trace.join(", ") };
    const succeed = (result) => {
      revealSession(uiWorkspace, sessions, sessionId);
      return result;
    };
    if (hasUsing) {
      const viaFace = await promptViaSessionFace(sessions, sessionId, text, trace);
      if (viaFace.ok) return succeed(viaFace);
      if (viaFace.reason === "failed") return viaFace;
    }
    if (hasApiPrompt) {
      const viaApi = await promptViaApi(api, sessionId, text);
      if (viaApi.ok) return succeed(viaApi);
      if (viaApi.reason === "failed" && viaApi.message) return viaApi;
      trace.push(`api.prompt=${viaApi.reason}`);
    }
    const viaConversation = await promptViaConversation(sessions, sessionId, text, trace);
    if (viaConversation.ok) return succeed(viaConversation);
    if (viaConversation.reason === "failed") return viaConversation;
    trace.push(`conversation=${viaConversation.reason}`);
    const reason = !hasUsing && viaConversation.reason === "unavailable" ? "unavailable" : "no-session";
    return { ok: false, reason, detail: trace.join(", ") };
  }
  function selectMainPanel(panelId) {
    if (!nonEmptyString(panelId)) return false;
    const layout = readClientService(conversationCtx, "layout");
    if (layout === void 0 || layout === null || typeof layout.selectPanel !== "function") return false;
    try {
      layout.selectPanel(panelId);
      return true;
    } catch {
      return false;
    }
  }
  function confirmDialog(message) {
    if (typeof window === "undefined" || typeof window.confirm !== "function") return true;
    return window.confirm(message);
  }
  function requestFrame(callback) {
    if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
      return window.requestAnimationFrame(callback);
    }
    return setTimeout(callback, 0);
  }
  function focusElement(id) {
    if (typeof document === "undefined" || typeof document.getElementById !== "function") return;
    const element = document.getElementById(id);
    if (element && typeof element.focus === "function") element.focus();
  }
  function randomId(prefix = "w") {
    const cryptoApi = typeof globalThis.crypto !== "undefined" ? globalThis.crypto : typeof window !== "undefined" ? window.crypto : null;
    const random = cryptoApi && typeof cryptoApi.randomUUID === "function" ? cryptoApi.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10);
    return `${prefix}-${random}`;
  }
  function onBeforeUnload(listener) {
    if (typeof window === "undefined" || typeof window.addEventListener !== "function") return () => {
    };
    const handler = (event) => listener(event);
    window.addEventListener("beforeunload", handler);
    return () => {
      if (typeof window.removeEventListener === "function") {
        window.removeEventListener("beforeunload", handler);
      }
    };
  }
  function downloadTextFile(filename, text, mime = "application/json;charset=utf-8") {
    if (typeof document === "undefined" || typeof document.createElement !== "function") return false;
    const BlobCtor = globalThis.Blob;
    const UrlCtor = globalThis.URL;
    if (!BlobCtor || !UrlCtor || typeof UrlCtor.createObjectURL !== "function") return false;
    let url;
    try {
      url = UrlCtor.createObjectURL(new BlobCtor([text], { type: mime }));
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.style.display = "none";
      const parent = document.body || document.documentElement;
      if (parent && typeof parent.appendChild === "function") parent.appendChild(link);
      if (typeof link.click === "function") link.click();
      if (parent && typeof parent.removeChild === "function") parent.removeChild(link);
      return true;
    } catch {
      return false;
    } finally {
      if (url && typeof UrlCtor.revokeObjectURL === "function") {
        setTimeout(() => UrlCtor.revokeObjectURL(url), 0);
      }
    }
  }

  // src/client/runtime.js
  var React;
  var h;
  var useState;
  var useEffect;
  var useRef;
  var useMemo;
  var useCallback;
  function initRuntime(react) {
    React = react;
    h = react.createElement;
    useState = react.useState;
    useEffect = react.useEffect;
    useRef = react.useRef;
    useMemo = react.useMemo;
    useCallback = react.useCallback;
  }

  // src/client/locales.js
  var zh = {
    panel: "\u6570\u636E\u5E93\u5DE5\u4F5C\u53F0",
    title: "\u6570\u636E\u5E93\u5DE5\u4F5C\u53F0",
    subtitle: "\u8FDE\u63A5\u65F6\u5E8F\u6570\u636E\u5E93\uFF0C\u8BA9 AI \u67E5\u6570\uFF0C\u7528\u62D6\u62FD\u642D\u5EFA\u62A5\u8868\u770B\u677F\u3002",
    "tab.dashboards": "\u770B\u677F",
    "tab.reports": "\u62A5\u8868",
    "tab.connections": "\u8FDE\u63A5",
    "tab.thingModels": "\u7269\u6A21\u578B",
    "tm.title": "\u7269\u6A21\u578B",
    "tm.subtitle": "\u914D\u7F6E\u7269\u6A21\u578B OpenAPI \u6765\u6E90\uFF0C\u628A\u8FD4\u56DE\u7ED3\u679C\u8F6C\u6362\u4E3A\u56FA\u5B9A\u5B57\u6BB5\u5E76\u540C\u6B65\u5230\u7F16\u7801\u5B57\u5178\uFF1B\u62A5\u8868\u4E2D\u7684\u7269\u6A21\u578B\u548C\u5C5E\u6027\u7F16\u7801\u4F1A\u81EA\u52A8\u663E\u793A\u4E2D\u6587\u3002",
    "tm.add": "\u6DFB\u52A0\u7269\u6A21\u578B\u6E90",
    "tm.addTitle": "\u6DFB\u52A0\u7269\u6A21\u578B\u6E90",
    "tm.editTitle": "\u7F16\u8F91\u7269\u6A21\u578B\u6E90",
    "tm.copy": "\u590D\u5236\u7269\u6A21\u578B\u6E90",
    "tm.copyTitle": "\u590D\u5236\u7269\u6A21\u578B\u6E90",
    "tm.copyHint": "\u5DF2\u4ECE\u300C{name}\u300D\u590D\u5236\u7269\u6A21\u578B\u6E90\u7684\u914D\u7F6E\u3002\u53EF\u4FEE\u6539\u540D\u79F0\u6216\u53C2\u6570\u540E\u4FDD\u5B58\u4E3A\u65B0\u6765\u6E90\uFF0C\u539F\u6765\u6E90\u4E0D\u53D7\u5F71\u54CD\u3002",
    "tm.copyHintSecret": "\u5DF2\u4ECE\u300C{name}\u300D\u590D\u5236\u914D\u7F6E\u548C\u5DF2\u4FDD\u5B58\u7684\u5BC6\u94A5\u3002\u53EF\u586B\u5199\u65B0\u5BC6\u94A5\u66FF\u6362\u526F\u672C\u5BC6\u94A5\uFF0C\u6216\u76F4\u63A5\u4FEE\u6539\u540E\u4FDD\u5B58\uFF1B\u539F\u6765\u6E90\u4E0D\u53D7\u5F71\u54CD\u3002",
    "tm.back": "\u8FD4\u56DE\u7269\u6A21\u578B\u6E90",
    "tm.editorSubtitle": "\u5148\u6D4B\u8BD5\u62C9\u53D6\u548C\u56FA\u5B9A\u5B57\u6BB5\u8F6C\u6362\uFF0C\u518D\u4FDD\u5B58\uFF1B\u4FDD\u5B58\u540E\u53EF\u628A\u7ED3\u679C\u540C\u6B65\u5230\u4EFB\u610F\u6570\u636E\u8FDE\u63A5\u7684\u7F16\u7801\u5B57\u5178\u3002",
    "tm.emptyTitle": "\u8FD8\u6CA1\u6709\u7269\u6A21\u578B\u6E90",
    "tm.emptyDesc": "\u586B\u5199\u7269\u6A21\u578B OpenAPI \u7684\u5730\u5740\u3001\u5BC6\u94A5\u548C\u8FD4\u56DE\u6620\u5C04\uFF0C\u6D4B\u8BD5\u62C9\u53D6\u540E\u5373\u53EF\u751F\u6210\u7F16\u7801\u5B57\u5178\u3002",
    "tm.emptyCta": "\u6DFB\u52A0\u7B2C\u4E00\u4E2A\u7269\u6A21\u578B\u6E90",
    "tm.sourcesTitle": "\u7269\u6A21\u578B\u6E90",
    "tm.sourcesSubtitle": "\u5B9A\u4E49\u63A5\u53E3\u3001\u9274\u6743\u3001\u5206\u9875\u548C\u54CD\u5E94\u8F6C\u6362\u3002\u540C\u4E00\u6765\u6E90\u53EF\u4EE5\u7ED9\u591A\u4E2A\u65F6\u5E8F\u8FDE\u63A5\u590D\u7528\u3002",
    "tm.formIntro": "\u8BF7\u6C42\u7531\u63D2\u4EF6\u5BBF\u4E3B\u7AEF\u53D1\u51FA\u3002\u5BC6\u94A5\u53EA\u4FDD\u5B58\u5728 DSH \u51ED\u636E\u5E93\u4E2D\uFF0C\u5EFA\u8BAE\u4F18\u5148\u4F7F\u7528 HTTPS\u3002",
    "tm.test": "\u6D4B\u8BD5\u5E76\u9884\u89C8",
    "tm.testing": "\u62C9\u53D6\u4E2D\u2026",
    "tm.save": "\u4FDD\u5B58\u7269\u6A21\u578B\u6E90",
    "tm.savedMessage": "\u7269\u6A21\u578B\u6E90\u300C{name}\u300D\u5DF2\u4FDD\u5B58\u3002",
    "tm.deletedMessage": "\u7269\u6A21\u578B\u6E90\u5DF2\u5220\u9664\uFF0C\u5DF2\u540C\u6B65\u7684\u7F16\u7801\u5B57\u5178\u4F1A\u4FDD\u7559\u3002",
    "tm.confirmDeleteYes": "\u786E\u8BA4\u5220\u9664",
    "tm.unsavedConfirm": "\u7269\u6A21\u578B\u6E90\u6709\u672A\u4FDD\u5B58\u7684\u4FEE\u6539\uFF0C\u786E\u5B9A\u653E\u5F03\u5417\uFF1F",
    "tm.testOk": "\u62C9\u53D6\u6210\u529F\uFF08{ms} ms\uFF0C{pages} \u9875\uFF09",
    "tm.testDetail": "{models} \u4E2A\u7269\u6A21\u578B \xB7 {properties} \u4E2A\u5C5E\u6027",
    "tm.testEmpty": "\u63A5\u53E3\u8FD4\u56DE\u6210\u529F\uFF0C\u4F46\u6CA1\u6709\u7269\u6A21\u578B\u6570\u636E\u3002",
    "tm.testFailed": "\u62C9\u53D6\u6216\u8F6C\u6362\u5931\u8D25",
    "tm.previewTitle": "\u56FA\u5B9A\u5B57\u6BB5\u9884\u89C8",
    "tm.previewModel": "\u7269\u6A21\u578B",
    "tm.previewCode": "\u7F16\u7801",
    "tm.previewProperty": "\u5C5E\u6027",
    "tm.previewUnit": "\u5355\u4F4D",
    "tm.previewDataType": "\u6570\u636E\u7C7B\u578B",
    "tm.previewAccessMode": "\u8BBF\u95EE\u6A21\u5F0F",
    "tm.previewCap": "\u4EC5\u663E\u793A\u524D {shown} \u6761\u9884\u89C8\uFF1B\u540C\u6B65\u65F6\u4F1A\u8BFB\u53D6\u5168\u90E8\u6570\u636E\u3002",
    "tm.field.name": "\u7269\u6A21\u578B\u6E90\u540D\u79F0",
    "tm.field.namePlaceholder": "\u4F8B\u5982\uFF1A\u8BBE\u5907\u7269\u6A21\u578B OpenAPI",
    "tm.field.authType": "\u9274\u6743\u65B9\u5F0F",
    "tm.field.auth.none": "\u65E0\u9274\u6743",
    "tm.field.auth.bearer": "Bearer Token",
    "tm.field.auth.apiKeyHeader": "\u8BF7\u6C42\u5934 API Key",
    "tm.field.auth.apiKeyQuery": "\u67E5\u8BE2\u53C2\u6570 API Key",
    "tm.field.baseUrl": "\u63A5\u53E3\u57FA\u7840\u5730\u5740",
    "tm.field.baseUrlPlaceholder": "https://iot.example.com",
    "tm.field.baseUrlHelp": "\u53EA\u586B HTTP(S) \u57FA\u7840\u5730\u5740\uFF0C\u53EF\u5E26\u7EDF\u4E00\u8DEF\u5F84\u524D\u7F00\uFF1B\u5B8C\u6574\u63A5\u53E3\u8DEF\u5F84\u5728\u4E0B\u65B9\u586B\u5199\u3002",
    "tm.field.headerName": "\u5BC6\u94A5\u8BF7\u6C42\u5934\u540D\u79F0",
    "tm.field.headerNameHelp": "\u4F8B\u5982 X-API-Key \u6216 Authorization\u3002",
    "tm.field.queryName": "\u5BC6\u94A5\u67E5\u8BE2\u53C2\u6570\u540D",
    "tm.field.queryNameHelp": "\u4F1A\u8FFD\u52A0\u4E3A ?api_key=...\u3002\u67E5\u8BE2\u53C2\u6570\u53EF\u80FD\u51FA\u73B0\u5728\u8BBF\u95EE\u65E5\u5FD7\u4E2D\uFF0C\u4F18\u5148\u4F7F\u7528\u8BF7\u6C42\u5934\u3002",
    "tm.field.apiKey": "OpenAPI \u5BC6\u94A5",
    "tm.field.apiKeyPlaceholder": "\u8F93\u5165 OpenAPI \u5BC6\u94A5",
    "tm.field.apiKeyKeep": "\u5DF2\u4FDD\u5B58\u5BC6\u94A5\uFF0C\u7559\u7A7A\u4FDD\u6301\u4E0D\u53D8",
    "tm.field.apiKeyHelp": "\u53EA\u5199\u5165 DSH \u51ED\u636E\u5E93\uFF0C\u7531\u5BBF\u4E3B\u7AEF\u5728\u8BF7\u6C42\u65F6\u4F7F\u7528\uFF1B\u4E0D\u4F1A\u56DE\u4F20\u9875\u9762\uFF0C\u4E5F\u4E0D\u4F1A\u5199\u5165\u72B6\u6001\u6570\u636E\u5E93\u3002",
    "tm.field.showKey": "\u663E\u793A\u5BC6\u94A5",
    "tm.field.hideKey": "\u9690\u85CF\u5BC6\u94A5",
    "tm.field.clearApiKey": "\u6E05\u9664\u5DF2\u4FDD\u5B58\u7684\u5BC6\u94A5",
    "tm.field.secretSaved": "\u6B64\u6765\u6E90\u5DF2\u4FDD\u5B58\u5BC6\u94A5\u3002",
    "tm.section.request": "\u62C9\u53D6\u63A5\u53E3",
    "tm.field.method": "\u8BF7\u6C42\u65B9\u6CD5",
    "tm.field.path": "\u63A5\u53E3\u8DEF\u5F84",
    "tm.field.pathPlaceholder": "/v1/thing-models",
    "tm.field.pathHelp": "\u4ECE\u63A5\u53E3\u57FA\u7840\u5730\u5740\u540E\u5F00\u59CB\u586B\u5199\uFF0C\u4F8B\u5982 /v1/thing-models\uFF1B\u4E0D\u8981\u628A\u67E5\u8BE2\u4E32\u5199\u5728\u8DEF\u5F84\u91CC\u3002",
    "tm.field.headers": "\u56FA\u5B9A\u8BF7\u6C42\u5934",
    "tm.field.headersHelp": "\u6BCF\u884C\u4E00\u9879\uFF1A\u540D\u79F0=\u503C\u3002\u4E0D\u8981\u5728\u8FD9\u91CC\u586B\u5199 API \u5BC6\u94A5\u3002",
    "tm.field.headersPlaceholder": "X-Tenant-Id=123",
    "tm.field.query": "\u56FA\u5B9A\u67E5\u8BE2\u53C2\u6570",
    "tm.field.queryHelp": "\u6BCF\u884C\u4E00\u9879\uFF1A\u540D\u79F0=\u503C\u3002\u5206\u9875\u53C2\u6570\u7531\u4E0B\u65B9\u5206\u9875\u914D\u7F6E\u81EA\u52A8\u8FFD\u52A0\u3002",
    "tm.field.queryPlaceholder": "projectId=abc",
    "tm.field.timeoutMs": "\u8D85\u65F6\uFF08\u6BEB\u79D2\uFF09",
    "tm.field.timeoutHelp": "1,000\u201330,000 \u6BEB\u79D2\u3002",
    "tm.field.body": "JSON \u8BF7\u6C42\u4F53",
    "tm.field.bodyHelp": "\u4EC5 POST \u4F7F\u7528\uFF0C\u5FC5\u987B\u662F\u5408\u6CD5 JSON\uFF1B\u7559\u7A7A\u8868\u793A\u4E0D\u53D1\u9001\u8BF7\u6C42\u4F53\u3002",
    "tm.field.bodyPlaceholder": '{\n  "projectId": "abc"\n}',
    "tm.field.entryError": "\u7B2C {line} \u884C\u683C\u5F0F\u5E94\u4E3A \u540D\u79F0=\u503C\u3002",
    "tm.section.pagination": "\u5206\u9875\u8BBE\u7F6E",
    "tm.field.paginationMode": "\u5206\u9875\u65B9\u5F0F",
    "tm.field.pagination.none": "\u4E0D\u5206\u9875\uFF08\u53EA\u8BF7\u6C42\u4E00\u6B21\uFF09",
    "tm.field.pagination.page": "\u9875\u7801\u5206\u9875",
    "tm.field.pagination.cursor": "\u6E38\u6807\u5206\u9875",
    "tm.field.paginationIntro": "\u53C2\u6570\u540D\u8BF7\u7167\u63A5\u53E3\u6587\u6863\u586B\u5199\uFF0C\u63D2\u4EF6\u4F1A\u628A\u5BF9\u5E94\u503C\u62FC\u8FDB\u8BF7\u6C42 URL \u7684\u67E5\u8BE2\u53C2\u6570\u3002\u201C\u6700\u591A\u8BF7\u6C42\u9875\u6570\u201D\u53EA\u9650\u5236\u63D2\u4EF6\u81EA\u5DF1\u7FFB\u591A\u5C11\u9875\uFF0C\u4E0D\u4F1A\u53D1\u7ED9\u63A5\u53E3\u3002",
    "tm.field.paginationPageExample": "\u4F8B\uFF1A\u8D77\u59CB\u9875\u7801 1\u3001\u9875\u7801\u53C2\u6570 page\u3001\u6BCF\u9875\u6761\u6570\u53C2\u6570 pageSize\u3001\u6BCF\u9875\u6761\u6570 100 \u2192 \u4F9D\u6B21\u8BF7\u6C42 ?page=1&pageSize=100\u3001?page=2&pageSize=100\u2026\u2026",
    "tm.field.paginationCursorExample": "\u4F8B\uFF1A\u6E38\u6807\u53C2\u6570 cursor \u2192 \u7B2C\u4E00\u9875\u4E0D\u4F20\u6E38\u6807\uFF0C\u8BF7\u6C42 ?pageSize=100\uFF1B\u4E4B\u540E\u4ECE\u54CD\u5E94\u8BFB\u53D6\u4E0B\u4E00\u9875\u6E38\u6807\uFF0C\u518D\u8BF7\u6C42 ?pageSize=100&cursor=\u4E0A\u4E00\u9875\u8FD4\u56DE\u7684\u6E38\u6807\u3002",
    "tm.field.itemsPath": "\u6A21\u578B\u6570\u7EC4\u8DEF\u5F84",
    "tm.field.itemsPathHelp": "\u54CD\u5E94 JSON \u4E2D\u6A21\u578B\u6570\u7EC4\u7684\u70B9\u8DEF\u5F84\uFF0C\u4F8B\u5982 data.items\uFF1B\u4E5F\u7528\u4E8E\u5224\u65AD\u6BCF\u9875\u662F\u5426\u8FD8\u6709\u6570\u636E\u3002",
    "tm.field.pageParam": "\u9875\u7801\u53C2\u6570\u540D",
    "tm.field.pageParamHelp": "\u9875\u7801\u5728 URL \u67E5\u8BE2\u53C2\u6570\u91CC\u7684\u540D\u5B57\u3002\u63A5\u53E3\u7528 ?page=2\uFF0C\u8FD9\u91CC\u5C31\u586B page\u3002",
    "tm.field.pageSizeParam": "\u6BCF\u9875\u6761\u6570\u53C2\u6570\u540D",
    "tm.field.pageSizeParamHelp": "\u6BCF\u9875\u6761\u6570\u5728 URL \u67E5\u8BE2\u53C2\u6570\u91CC\u7684\u540D\u5B57\u3002\u63A5\u53E3\u7528 ?size=100\uFF0C\u8FD9\u91CC\u5C31\u586B size\u3002\u9875\u7801\u5206\u9875\u548C\u6E38\u6807\u5206\u9875\u90FD\u4F1A\u53D1\u9001\uFF1B\u6E38\u6807\u5206\u9875\u53EF\u7559\u7A7A\uFF0C\u8868\u793A\u4E0D\u53D1\u9001\u3002",
    "tm.field.pageStart": "\u8D77\u59CB\u9875\u7801",
    "tm.field.pageStartHelp": "\u63A5\u53E3\u7B2C\u4E00\u9875\u7684\u9875\u7801\u3002\u591A\u6570\u63A5\u53E3\u586B 1\uFF0C\u6709\u4E9B\u4ECE 0 \u5F00\u59CB\uFF1B\u5B83\u53EA\u51B3\u5B9A\u4ECE\u54EA\u4E00\u9875\u5F00\u59CB\uFF0C\u4E0D\u8868\u793A\u603B\u9875\u6570\u3002",
    "tm.field.pageSize": "\u6BCF\u9875\u6761\u6570",
    "tm.field.pageSizeHelp": "\u6BCF\u6B21\u8BF7\u6C42\u5E0C\u671B\u63A5\u53E3\u8FD4\u56DE\u591A\u5C11\u6761\u6A21\u578B\uFF0C\u4F8B\u5982 100\u3002\u5B83\u662F\u8981\u53D1\u9001\u7684\u6570\u503C\uFF0C\u5BF9\u5E94\u7684 URL \u53C2\u6570\u540D\u586B\u5728\u300C\u6BCF\u9875\u6761\u6570\u53C2\u6570\u540D\u300D\uFF1B\u5B9E\u9645\u8FD4\u56DE\u6570\u91CF\u4EE5\u63A5\u53E3\u4E3A\u51C6\u3002",
    "tm.field.totalPath": "\u603B\u6570\u8DEF\u5F84",
    "tm.field.totalPathHelp": "\u9875\u7801\u5206\u9875\u53EF\u9009\u3002\u54CD\u5E94 JSON \u4E2D\u603B\u6761\u6570\u6240\u5728\u7684\u8DEF\u5F84\uFF0C\u4F8B\u5982 data.total\u3002\u586B\u4E86\u4EE5\u540E\uFF0C\u8BFB\u53D6\u5230\u8BE5\u603B\u6570\u5C31\u505C\u6B62\u7FFB\u9875\u3002",
    "tm.field.cursorParam": "\u6E38\u6807\u53C2\u6570\u540D",
    "tm.field.cursorParamHelp": "\u6E38\u6807\u5728 URL \u67E5\u8BE2\u53C2\u6570\u91CC\u7684\u540D\u5B57\u3002\u63A5\u53E3\u7528 ?cursor=abc\uFF0C\u8FD9\u91CC\u5C31\u586B cursor\u3002\u7B2C\u4E00\u9875\u4E0D\u4F20\u6E38\u6807\uFF1B\u4E4B\u540E\u628A\u4E0A\u4E00\u9875\u8FD4\u56DE\u7684\u4E0B\u4E00\u9875\u6E38\u6807\u539F\u6837\u4F20\u7ED9\u5B83\uFF0C\u8FD9\u91CC\u586B\u7684\u4E0D\u662F\u6E38\u6807\u503C\u3002",
    "tm.field.cursorPath": "\u4E0B\u4E00\u9875\u6E38\u6807\u8DEF\u5F84",
    "tm.field.cursorPathHelp": "\u54CD\u5E94 JSON \u4E2D\u4E0B\u4E00\u9875\u6E38\u6807\u6240\u5728\u7684\u4F4D\u7F6E\uFF0C\u4F8B\u5982 data.nextCursor\uFF1B\u8FD9\u91CC\u586B\u8DEF\u5F84\uFF0C\u4E0D\u662F URL \u53C2\u6570\u540D\u6216\u6E38\u6807\u503C\u3002\u6E38\u6807\u4E3A\u7A7A\u8868\u793A\u6700\u540E\u4E00\u9875\u3002",
    "tm.field.hasMorePath": "hasMore \u5B57\u6BB5\u8DEF\u5F84\uFF08\u53EF\u9009\uFF09",
    "tm.field.hasMorePathHelp": "\u54CD\u5E94 JSON \u4E2D\u8868\u793A\u201C\u8FD8\u6709\u4E0B\u4E00\u9875\u201D\u7684\u5E03\u5C14\u5B57\u6BB5\u8DEF\u5F84\uFF0C\u4F8B\u5982 data.hasMore\u3002\u4E3A false \u65F6\u505C\u6B62\uFF1B\u4E3A true \u4F46\u6CA1\u6709\u4E0B\u4E00\u9875\u6E38\u6807\u65F6\u4F1A\u62A5\u9519\uFF0C\u907F\u514D\u6F0F\u9875\u3002",
    "tm.field.maxPages": "\u6700\u591A\u8BF7\u6C42\u9875\u6570\uFF08\u8BFB\u53D6\u4E0A\u9650\uFF09",
    "tm.field.maxPagesHelp": "\u53EA\u9650\u5236\u63D2\u4EF6\u6700\u591A\u8BF7\u6C42\u591A\u5C11\u9875\uFF0C\u4E0D\u4F1A\u53D1\u7ED9\u63A5\u53E3\u3002\u8303\u56F4 1\u201350\uFF1B\u4F8B\u5982\u6BCF\u9875 100 \u6761\u3001\u6700\u591A 20 \u9875\uFF0C\u6700\u591A\u8BFB\u53D6\u7EA6 2,000 \u6761\u3002\u8FBE\u5230\u4E0A\u9650\u540E\u4ECD\u6709\u4E0B\u4E00\u9875\u4F1A\u62A5\u9519\uFF0C\u907F\u514D\u53EA\u540C\u6B65\u4E00\u90E8\u5206\u3002",
    "tm.section.transform": "\u54CD\u5E94\u8F6C\u6362",
    "tm.field.transformMode": "\u8F6C\u6362\u65B9\u5F0F",
    "tm.field.transform.mapping": "\u5B57\u6BB5\u6620\u5C04",
    "tm.field.transform.jsonata": "JSONata \u811A\u672C",
    "tm.field.mappingHelp": "\u5B57\u6BB5\u8DEF\u5F84\u76F8\u5BF9\u4E8E\u6A21\u578B\u5BF9\u8C61\uFF1B\u5C5E\u6027\u5B57\u6BB5\u76F8\u5BF9\u4E8E\u5C5E\u6027\u5BF9\u8C61\u3002\u652F\u6301\u70B9\u8DEF\u5F84\u3001\u6570\u7EC4\u4E0B\u6807\u548C\u5E26\u5F15\u53F7\u7684\u5B57\u6BB5\u540D\u3002",
    "tm.field.map.modelCode": "\u6A21\u578B\u7F16\u7801\u5B57\u6BB5",
    "tm.field.map.modelName": "\u6A21\u578B\u540D\u79F0\u5B57\u6BB5",
    "tm.field.map.properties": "\u5C5E\u6027\u5217\u8868\u5B57\u6BB5",
    "tm.field.map.propertyCode": "\u5C5E\u6027\u7F16\u7801\u5B57\u6BB5",
    "tm.field.map.propertyName": "\u5C5E\u6027\u540D\u79F0\u5B57\u6BB5",
    "tm.field.map.unit": "\u5355\u4F4D\u5B57\u6BB5",
    "tm.field.map.dataType": "\u6570\u636E\u7C7B\u578B\u5B57\u6BB5",
    "tm.field.map.accessMode": "\u8BBF\u95EE\u6A21\u5F0F\u5B57\u6BB5",
    "tm.field.map.description": "\u8BF4\u660E\u5B57\u6BB5",
    "tm.field.map.optional": "\u53EF\u9009",
    "tm.field.map.pathPlaceholder": "\u4F8B\u5982 code",
    "tm.field.map.optionalPlaceholder": "\u7559\u7A7A\u8868\u793A\u4E0D\u8BFB\u53D6",
    "tm.field.script": "JSONata \u8F6C\u6362\u8868\u8FBE\u5F0F",
    "tm.field.scriptHelp": "\u8F93\u5165\u4E3A\u63A5\u53E3\u539F\u59CB\u54CD\u5E94\uFF0C\u8F93\u51FA\u5FC5\u987B\u7B26\u5408\u56FA\u5B9A\u7ED3\u6784\uFF1AthingModels \u4E3A\u6570\u7EC4\uFF0C\u6BCF\u9879\u5305\u542B thingModelCode\u3001thingModelName \u548C properties\uFF1B\u6BCF\u4E2A\u5C5E\u6027\u5305\u542B propertyCode\u3001propertyName\uFF0C\u4EE5\u53CA\u53EF\u9009\u7684 unit\u3001dataType\u3001accessMode\u3001description\u3002\u811A\u672C\u5728\u5DE5\u4F5C\u7EBF\u7A0B\u4E2D\u8FD0\u884C\uFF0C\u4E0D\u80FD\u8BBF\u95EE\u7F51\u7EDC\u6216\u6587\u4EF6\u3002",
    "tm.field.scriptPlaceholder": '{\n  "thingModels": [ $map(data.items, function($m) { ... }) ]\n}',
    "tm.field.scriptExample": "\u586B\u5165\u793A\u4F8B",
    "tm.sourceMeta.request": "\u8BF7\u6C42",
    "tm.sourceMeta.pagination": "\u5206\u9875",
    "tm.sourceMeta.mapping": "\u8F6C\u6362",
    "tm.sourceMeta.secret": "\u5BC6\u94A5",
    "tm.sourceMeta.updated": "\u66F4\u65B0\u65F6\u95F4",
    "tm.secretSaved": "\u5BC6\u94A5\u5DF2\u4FDD\u5B58",
    "tm.secretMissing": "\u672A\u4FDD\u5B58\u5BC6\u94A5",
    "tm.dict.title": "\u7F16\u7801\u5B57\u5178",
    "tm.dict.subtitle": "\u540C\u6B65\u4E0E\u624B\u52A8\u586B\u5199\u7684\u7269\u6A21\u578B\u3001\u5C5E\u6027\u4E2D\u6587\u540D\u6309\u6570\u636E\u8FDE\u63A5\u4FDD\u5B58\uFF0C\u624B\u52A8\u6761\u76EE\u4F18\u5148\u4E8E\u540C\u6B65\u9879\u3002\u9ED8\u8BA4\u7FFB\u8BD1 thing_model_code\u3001property_code \u5217\uFF0C\u4E5F\u53EF\u4EE5\u81EA\u5B9A\u4E49\u8981\u7FFB\u8BD1\u7684\u5217\u540D\uFF1B\u7ED3\u679C\u8868\u683C\u60AC\u505C\u53EF\u770B\u539F\u7F16\u7801\u3002",
    "tm.dict.modelColumns": "\u6A21\u578B\u7F16\u7801\u5217\u540D",
    "tm.dict.propertyColumns": "\u5C5E\u6027\u7F16\u7801\u5217\u540D",
    "tm.dict.columnsHelp": "\u591A\u4E2A\u5217\u540D\u7528\u9017\u53F7\u6216\u6362\u884C\u5206\u9694\uFF0C\u4E0D\u533A\u5206\u5927\u5C0F\u5199\uFF1B\u7559\u7A7A\u8868\u793A\u4E0D\u7FFB\u8BD1\u8BE5\u7C7B\u5217\u3002",
    "tm.dict.saveColumns": "\u4FDD\u5B58\u5217\u540D",
    "tm.dict.savingColumns": "\u4FDD\u5B58\u4E2D\u2026",
    "tm.dict.columnsSaved": "\u5DF2\u4FDD\u5B58\u300C{connection}\u300D\u7684\u7FFB\u8BD1\u5217\u540D\u3002",
    "tm.dict.connectionEmpty": "\u8FD8\u6CA1\u6709\u6570\u636E\u8FDE\u63A5\uFF0C\u5148\u5230\u300C\u8FDE\u63A5\u300D\u6DFB\u52A0\u8FDE\u63A5\u3002",
    "tm.dict.noSources": "\u5148\u6DFB\u52A0\u4E00\u4E2A\u7269\u6A21\u578B\u6E90\uFF0C\u518D\u540C\u6B65\u3002",
    "tm.dict.empty": "\u5C1A\u672A\u540C\u6B65\u7269\u6A21\u578B\u5B57\u5178\uFF0C\u4E5F\u53EF\u4EE5\u624B\u52A8\u6DFB\u52A0\u6A21\u578B\u548C\u5C5E\u6027\u3002",
    "tm.dict.sourceValue": "\u6765\u6E90\uFF1A{source}{status}",
    "tm.dict.sourceMissing": "\u6765\u6E90\u5DF2\u5220\u9664",
    "tm.dict.manualOnly": "\u624B\u52A8\u914D\u7F6E",
    "tm.dict.syncSource": "\u7269\u6A21\u578B\u6E90",
    "tm.dict.sync": "\u540C\u6B65\u5230\u5B57\u5178",
    "tm.dict.syncing": "\u540C\u6B65\u4E2D\u2026",
    "tm.dict.syncConfirm": "\u5C06\u7528\u300C{source}\u300D\u7684\u7269\u6A21\u578B\u66FF\u6362\u300C{connection}\u300D\u5F53\u524D\u7684\u540C\u6B65\u5B57\u5178\uFF08\u624B\u52A8\u6761\u76EE\u4F1A\u4FDD\u7559\uFF09\uFF0C\u662F\u5426\u7EE7\u7EED\uFF1F",
    "tm.dict.syncConfirmNew": "\u5C06\u4ECE\u300C{source}\u300D\u62C9\u53D6\u7269\u6A21\u578B\u5E76\u5199\u5165\u300C{connection}\u300D\u7684\u7F16\u7801\u5B57\u5178\uFF0C\u662F\u5426\u7EE7\u7EED\uFF1F",
    "tm.dict.syncDone": "\u5DF2\u540C\u6B65 {models} \u4E2A\u7269\u6A21\u578B\u3001{properties} \u4E2A\u5C5E\u6027\u5230\u300C{connection}\u300D\u3002",
    "tm.dict.modelCount": "\u7269\u6A21\u578B",
    "tm.dict.propertyCount": "\u5C5E\u6027",
    "tm.dict.syncedAt": "\u540C\u6B65\u65F6\u95F4",
    "tm.dict.view": "\u67E5\u770B\u5B57\u5178",
    "tm.dict.hide": "\u6536\u8D77\u5B57\u5178",
    "tm.dict.clear": "\u6E05\u7A7A\u5B57\u5178",
    "tm.dict.confirmClear": "\u6E05\u7A7A\u300C{connection}\u300D\u7684\u7F16\u7801\u5B57\u5178\uFF08\u5305\u62EC\u624B\u52A8\u6761\u76EE\uFF09\uFF1F",
    "tm.dict.cleared": "\u300C{connection}\u300D\u7684\u7F16\u7801\u5B57\u5178\u5DF2\u6E05\u7A7A\u3002",
    "tm.dict.detailTitle": "\u5B57\u5178\u660E\u7EC6",
    "tm.dict.modelName": "\u7269\u6A21\u578B\u4E2D\u6587\u540D",
    "tm.dict.propertyName": "\u5C5E\u6027\u4E2D\u6587\u540D",
    "tm.dict.unit": "\u5355\u4F4D",
    "tm.dict.dataType": "\u6570\u636E\u7C7B\u578B",
    "tm.dict.accessMode": "\u8BBF\u95EE\u6A21\u5F0F",
    "tm.dict.truncated": "\u4EC5\u663E\u793A\u524D 240 \u6761\uFF1B\u53EF\u518D\u6B21\u540C\u6B65\u5237\u65B0\u5B8C\u6574\u5B57\u5178\u3002",
    "tm.dict.manualTitle": "\u624B\u52A8\u6761\u76EE",
    "tm.dict.manualEmpty": "\u8FD8\u6CA1\u6709\u624B\u52A8\u6761\u76EE\uFF1B\u540C\u6B65\u4E4B\u5916\u53EF\u624B\u52A8\u6DFB\u52A0\u6A21\u578B\u548C\u5C5E\u6027\u3002",
    "tm.dict.addManualModel": "\u6DFB\u52A0\u6A21\u578B",
    "tm.dict.addManualProperty": "\u6DFB\u52A0\u5C5E\u6027",
    "tm.dict.manualAddModelTitle": "\u6DFB\u52A0\u624B\u52A8\u7269\u6A21\u578B",
    "tm.dict.manualEditModelTitle": "\u7F16\u8F91\u624B\u52A8\u7269\u6A21\u578B",
    "tm.dict.manualAddPropertyTitle": "\u6DFB\u52A0\u624B\u52A8\u5C5E\u6027",
    "tm.dict.manualEditPropertyTitle": "\u7F16\u8F91\u624B\u52A8\u5C5E\u6027",
    "tm.dict.manualModelCode": "\u6A21\u578B\u7F16\u7801",
    "tm.dict.manualModelName": "\u6A21\u578B\u4E2D\u6587\u540D",
    "tm.dict.manualPropertyModel": "\u6240\u5C5E\u6A21\u578B",
    "tm.dict.manualPropertyCode": "\u5C5E\u6027\u7F16\u7801",
    "tm.dict.manualPropertyName": "\u5C5E\u6027\u4E2D\u6587\u540D",
    "tm.dict.manualUnit": "\u5355\u4F4D",
    "tm.dict.manualDataType": "\u6570\u636E\u7C7B\u578B",
    "tm.dict.manualAccessMode": "\u8BBF\u95EE\u6A21\u5F0F",
    "tm.dict.manualDescription": "\u8BF4\u660E",
    "tm.dict.savingManual": "\u4FDD\u5B58\u4E2D\u2026",
    "tm.dict.manualSaved": "\u5DF2\u4FDD\u5B58\u300C{connection}\u300D\u7684\u624B\u52A8\u6761\u76EE\u3002",
    "tm.dict.manualDeleted": "\u5DF2\u5220\u9664\u300C{connection}\u300D\u7684\u624B\u52A8\u6761\u76EE\u3002",
    "tm.dict.showMoreModels": "\u663E\u793A\u66F4\u591A\u6A21\u578B\uFF08\u8FD8\u6709 {count} \u4E2A\uFF09",
    "tm.dict.manualDeleteConfirm": "\u5220\u9664\u300C{connection}\u300D\u7684\u624B\u52A8\u6761\u76EE\u300C{name}\u300D\uFF1F",
    "tm.dict.originManual": "\u624B\u52A8",
    "tm.dict.originOverride": "\u624B\u52A8\u8986\u76D6",
    loading: "\u6B63\u5728\u52A0\u8F7D\u6570\u636E\u5E93\u5DE5\u4F5C\u53F0\u2026",
    loadFailed: "\u6570\u636E\u5E93\u5DE5\u4F5C\u53F0\u52A0\u8F7D\u5931\u8D25",
    retry: "\u91CD\u8BD5",
    refresh: "\u5237\u65B0",
    refreshing: "\u5237\u65B0\u4E2D\u2026",
    back: "\u8FD4\u56DE",
    cancel: "\u53D6\u6D88",
    close: "\u5173\u95ED",
    delete: "\u5220\u9664",
    edit: "\u7F16\u8F91",
    add: "\u6DFB\u52A0",
    save: "\u4FDD\u5B58",
    saving: "\u4FDD\u5B58\u4E2D\u2026",
    saved: "\u5DF2\u4FDD\u5B58",
    unknown: "\u672A\u77E5",
    "common.retry": "\u91CD\u8BD5",
    "common.close": "\u5173\u95ED",
    "copy.suffix": "\uFF08\u526F\u672C\uFF09",
    "copy.suffixNumbered": "\uFF08\u526F\u672C {n}\uFF09",
    "conn.title": "\u6570\u636E\u8FDE\u63A5",
    "conn.subtitle": "\u914D\u7F6E TDengine 3.x \u6216 InfluxDB 3 \u7684\u8BFB\u53D6\u5165\u53E3\u3002\u5BC6\u7801\u4E0E Token \u7531 DSH \u51ED\u636E\u5E93\u4FDD\u7BA1\u3002",
    "conn.add": "\u6DFB\u52A0\u8FDE\u63A5",
    "conn.refresh": "\u5237\u65B0\u8FDE\u63A5",
    "conn.emptyTitle": "\u5148\u8FDE\u63A5\u4E00\u4E2A\u65F6\u5E8F\u6570\u636E\u5E93",
    "conn.emptyDesc": "\u914D\u7F6E\u5730\u5740\u4E0E\u6570\u636E\u5E93\u540E\uFF0CAI \u5C31\u80FD\u7528\u5DE5\u5177\u67E5\u8BE2\uFF0C\u62A5\u8868\u4E5F\u53EF\u4EE5\u76F4\u63A5\u4ECE\u8FD9\u91CC\u53D6\u6570\uFF1BTDengine \u8FD8\u53EF\u9009\u586B\u9ED8\u8BA4\u8D85\u7EA7\u8868\u3002",
    "conn.emptyCta": "\u6DFB\u52A0\u7B2C\u4E00\u4E2A\u8FDE\u63A5",
    "conn.kind.tdengine": "TDengine 3.x",
    "conn.kind.influxdb3": "InfluxDB 3",
    "conn.test": "\u6D4B\u8BD5\u8FDE\u63A5",
    "conn.testing": "\u6D4B\u8BD5\u4E2D\u2026",
    "conn.testOk": "\u6D4B\u8BD5\u901A\u8FC7\uFF08{ms} ms\uFF09",
    "conn.testFailed": "\u6D4B\u8BD5\u5931\u8D25",
    "conn.testDetailTd": "\u9ED8\u8BA4\u8D85\u7EA7\u8868\u300C{table}\u300D\u53EF\u8BBF\u95EE\uFF08{fields} \u4E2A\u5B57\u6BB5\uFF09\u3002",
    "conn.testDetailTdDb": "\u6570\u636E\u5E93\u300C{database}\u300D\u53EF\u8BBF\u95EE\u3002",
    "conn.testDetailInflux": "\u6570\u636E\u5E93\u300C{database}\u300D\u53EF\u8BBF\u95EE\u3002",
    "conn.editTitle": "\u7F16\u8F91\u8FDE\u63A5",
    "conn.addTitle": "\u6DFB\u52A0\u8FDE\u63A5",
    "conn.copy": "\u590D\u5236\u8FDE\u63A5",
    "conn.copyTitle": "\u590D\u5236\u8FDE\u63A5",
    "conn.copyHint": "\u5DF2\u4ECE\u300C{name}\u300D\u590D\u5236\u914D\u7F6E\u548C\u5DF2\u4FDD\u5B58\u7684\u51ED\u636E\u3002\u53EF\u4FEE\u6539\u540E\u4FDD\u5B58\u4E3A\u65B0\u8FDE\u63A5\uFF0C\u539F\u8FDE\u63A5\u4E0D\u53D7\u5F71\u54CD\u3002",
    "conn.copyHintPlain": "\u5DF2\u4ECE\u300C{name}\u300D\u590D\u5236\u8FDE\u63A5\u914D\u7F6E\u3002\u53EF\u4FEE\u6539\u540E\u4FDD\u5B58\u4E3A\u65B0\u8FDE\u63A5\uFF0C\u539F\u8FDE\u63A5\u4E0D\u53D7\u5F71\u54CD\u3002",
    "conn.back": "\u8FD4\u56DE\u8FDE\u63A5\u5217\u8868",
    "conn.field.name": "\u8FDE\u63A5\u540D\u79F0",
    "conn.field.namePlaceholder": "\u4F8B\u5982\uFF1A\u8F66\u95F4\u7535\u8868\u751F\u4EA7\u5E93",
    "conn.field.kind": "\u6570\u636E\u5E93\u7C7B\u578B",
    "conn.field.url": "\u8FDE\u63A5\u5730\u5740",
    "conn.field.urlPlaceholderTd": "http://127.0.0.1:6041",
    "conn.field.urlPlaceholderInflux": "http://127.0.0.1:8181",
    "conn.field.urlHelp": "\u586B\u5199 HTTP(S) \u57FA\u7840\u5730\u5740\uFF0C\u4E0D\u9700\u8981\u5E26 /rest/sql \u6216 /api/v3/query_sql\uFF1B\u5426\u5219\u4F1A\u81EA\u52A8\u53BB\u6389\u3002",
    "conn.field.database": "\u6570\u636E\u5E93\u540D\u79F0",
    "conn.field.databasePlaceholderTd": "\u4F8B\u5982\uFF1Ademo",
    "conn.field.databasePlaceholderInflux": "\u4F8B\u5982\uFF1Ametrics",
    "conn.field.superTable": "\u9ED8\u8BA4\u8D85\u7EA7\u8868\uFF08\u53EF\u9009\uFF09",
    "conn.field.superTablePlaceholder": "\u4F8B\u5982\uFF1Ameters\uFF1B\u7559\u7A7A\u8868\u793A\u4E0D\u6307\u5B9A",
    "conn.field.superTableHelp": "TDengine \u8FDE\u63A5\u6309\u6570\u636E\u5E93\u8BBF\u95EE\uFF0C\u53EF\u67E5\u8BE2\u5E93\u4E2D\u4EFB\u610F\u8D85\u7EA7\u8868\uFF1B\u9ED8\u8BA4\u8D85\u7EA7\u8868\u4EC5\u4F5C\u4E3A AI \u63CF\u8FF0\u8868\u7ED3\u6784\u548C\u63A8\u8350\u62A5\u8868\u65F6\u7684\u9996\u9009\u8868\u3002",
    "conn.field.username": "\u7528\u6237\u540D",
    "conn.field.usernamePlaceholder": "root",
    "conn.field.usernameHelp": "\u4EC5 TDengine \u4F7F\u7528\uFF1B\u5EFA\u8BAE\u4F7F\u7528\u53EA\u8BFB\u6743\u9650\u8D26\u53F7\u3002",
    "conn.insecureWarning": "\u8BE5\u5730\u5740\u4F7F\u7528\u660E\u6587 HTTP\uFF1B\u5BC6\u7801/Token \u4E0E\u67E5\u8BE2\u6570\u636E\u4F1A\u5728\u7F51\u7EDC\u4E2D\u660E\u6587\u4F20\u8F93\u3002\u975E\u672C\u673A\u90E8\u7F72\u8BF7\u6539\u7528 HTTPS\u3002",
    "conn.insecureConfirm": "\u8BE5\u8FDE\u63A5\u4F7F\u7528\u975E\u672C\u673A HTTP \u5730\u5740\uFF0C\u5BC6\u7801/Token \u4E0E\u67E5\u8BE2\u6570\u636E\u4F1A\u5728\u7F51\u7EDC\u4E2D\u660E\u6587\u4F20\u8F93\u3002\u4ECD\u8981\u4FDD\u5B58\u5417\uFF1F",
    "conn.field.kindFixed": "\u5DF2\u4FDD\u5B58\u7684\u8FDE\u63A5\u4E0D\u80FD\u66F4\u6539\u6570\u636E\u5E93\u7C7B\u578B\u3002",
    "conn.field.showPassword": "\u663E\u793A\u5BC6\u7801\u6216 Token",
    "conn.field.hidePassword": "\u9690\u85CF\u5BC6\u7801\u6216 Token",
    "conn.field.password": "\u5BC6\u7801",
    "conn.field.token": "Token",
    "conn.field.secretKeep": "\u5DF2\u4FDD\u5B58\u51ED\u636E\uFF0C\u7559\u7A7A\u5219\u4FDD\u6301\u4E0D\u53D8",
    "conn.field.passwordPlaceholder": "\u8F93\u5165\u5BC6\u7801",
    "conn.field.tokenPlaceholder": "\u8F93\u5165 Bearer Token\uFF1B\u65E0\u9274\u6743\u53EF\u7559\u7A7A",
    "conn.field.secretHelp": "\u53EA\u5199\u5165 DSH \u51ED\u636E\u5E93\uFF0C\u4E0D\u968F\u72B6\u6001\u56DE\u4F20\u9875\u9762\uFF0C\u4E5F\u4E0D\u4F1A\u53D1\u9001\u7ED9 AI \u5DE5\u5177\u3002",
    "conn.field.clearSecret": "\u6E05\u9664\u5DF2\u4FDD\u5B58\u7684\u51ED\u636E",
    "conn.save": "\u4FDD\u5B58\u8FDE\u63A5",
    "conn.savedMessage": "\u8FDE\u63A5\u300C{name}\u300D\u5DF2\u4FDD\u5B58\u3002",
    "conn.deletedMessage": "\u8FDE\u63A5\u5DF2\u5220\u9664\u3002",
    "conn.confirmDelete": "\u786E\u8BA4\u5220\u9664",
    "conn.meta.database": "\u6570\u636E\u5E93",
    "conn.meta.superTable": "\u9ED8\u8BA4\u8D85\u7EA7\u8868",
    "conn.meta.username": "\u7528\u6237\u540D",
    "conn.meta.address": "\u5730\u5740",
    "conn.meta.secretSaved": "\u51ED\u636E\u5DF2\u4FDD\u5B58",
    "conn.meta.noSecret": "\u672A\u4FDD\u5B58\u51ED\u636E",
    "conn.kindHelp": "TDengine 3.x \u4F7F\u7528 taosAdapter REST API\uFF08\u9ED8\u8BA4 6041 \u7AEF\u53E3\uFF09\uFF0C\u6309\u6570\u636E\u5E93\u8FDE\u63A5\uFF0C\u53EF\u9009\u914D\u7F6E\u9ED8\u8BA4\u8D85\u7EA7\u8868\uFF1BInfluxDB 3 \u4F7F\u7528 /api/v3/query_sql\uFF08\u9ED8\u8BA4 8181 \u7AEF\u53E3\uFF09\u3002",
    "conn.validation.name": "\u8BF7\u586B\u5199\u8FDE\u63A5\u540D\u79F0\u3002",
    "conn.validation.url": "\u8BF7\u586B\u5199\u8FDE\u63A5\u5730\u5740\u3002",
    "conn.validation.database": "\u8BF7\u586B\u5199\u6570\u636E\u5E93\u540D\u79F0\u3002",
    "conn.validation.username": "\u8BF7\u586B\u5199\u7528\u6237\u540D\u3002",
    "conn.unsavedConfirm": "\u8FDE\u63A5\u8868\u5355\u6709\u672A\u4FDD\u5B58\u7684\u4FEE\u6539\uFF0C\u786E\u5B9A\u653E\u5F03\u5417\uFF1F",
    "reports.title": "\u62A5\u8868",
    "reports.subtitle": "\u4FDD\u5B58\u53EA\u8BFB SQL \u548C\u56FE\u8868\u914D\u7F6E\u3002\u4FDD\u5B58\u540E\u7684\u62A5\u8868\u4F1A\u51FA\u73B0\u5728\u770B\u677F\u7F16\u8F91\u6A21\u5F0F\u7684\u62A5\u8868\u62BD\u5C49\u4E2D\u3002",
    "reports.new": "\u65B0\u5EFA\u62A5\u8868",
    "reports.refresh": "\u5237\u65B0\u62A5\u8868",
    "reports.advisor.action": "AI \u63A8\u8350\u62A5\u8868",
    "reports.advisor.hint": "\u8BA9 AI \u6839\u636E\u6240\u9009\u8FDE\u63A5\u7684\u8868\u7ED3\u6784\u548C\u6570\u636E\u5206\u5E03\u63A8\u8350\u62A5\u8868\uFF0C\u5E76\u8BF4\u660E\u4E3A\u4EC0\u4E48\u9002\u5408\u3002",
    "reports.advisor.title": "\u8BA9 AI \u63A8\u8350\u62A5\u8868",
    "reports.advisor.desc": "\u6BCF\u6B21\u53D1\u9001\u90FD\u4F1A\u65B0\u5EFA\u4E00\u4E2A AI \u5BF9\u8BDD\uFF0C\u4F7F\u7528 /db-report-advisor \u6280\u80FD\u5206\u6790\u6240\u9009\u8FDE\u63A5\u5E76\u7ED9\u51FA\u63A8\u8350\u3002",
    "reports.advisor.connection": "\u76EE\u6807\u6570\u636E\u8FDE\u63A5",
    "reports.advisor.tables": "\u5206\u6790\u7684\u8868\uFF08\u53EF\u9009\uFF09",
    "reports.advisor.tablesTd": "\u5206\u6790\u7684\u8D85\u7EA7\u8868\uFF08\u53EF\u9009\uFF09",
    "reports.advisor.tablesHelp": "\u4E0D\u9009\u5219\u7531 AI \u81EA\u884C\u6311\u9009\uFF1B\u53EF\u591A\u9009\u5E93\u4E2D\u7684\u8868\u6765\u9650\u5B9A\u63A8\u8350\u8303\u56F4\uFF0C\u6700\u591A {max} \u5F20\u3002",
    "reports.advisor.tablesHelpTd": "\u4E0D\u9009\u5219\u7531 AI \u81EA\u884C\u6311\u9009\uFF1B\u53EF\u591A\u9009\u5E93\u4E2D\u7684\u8D85\u7EA7\u8868\u6765\u9650\u5B9A\u63A8\u8350\u8303\u56F4\uFF0C\u6700\u591A {max} \u5F20\u3002",
    "reports.advisor.tablesLoading": "\u6B63\u5728\u8BFB\u53D6\u5E93\u4E2D\u7684\u8868\u2026",
    "reports.advisor.tablesEmpty": "\u5E93\u4E2D\u6CA1\u6709\u627E\u5230\u53EF\u7528\u7684\u7528\u6237\u8868\u3002",
    "reports.advisor.tablesEmptyTd": "\u5E93\u4E2D\u6CA1\u6709\u627E\u5230\u53EF\u7528\u7684\u8D85\u7EA7\u8868\u3002",
    "reports.advisor.tablesError": "\u8BFB\u53D6\u8868\u5217\u8868\u5931\u8D25\uFF1A{message}\uFF08\u4ECD\u53EF\u76F4\u63A5\u53D1\u9001\uFF0C\u7531 AI \u81EA\u884C\u9009\u8868\uFF09",
    "reports.advisor.tablesSearch": "\u641C\u7D22\u8868\u540D\u2026",
    "reports.advisor.tablesNoMatch": "\u6CA1\u6709\u5339\u914D\u7684\u8868\u540D\u3002",
    "reports.advisor.tablesTruncated": "\u5E93\u4E2D\u7684\u8868\u8F83\u591A\uFF0C\u4EC5\u5217\u51FA\u524D {count} \u5F20\uFF0C\u53EF\u7528\u641C\u7D22\u8FC7\u6EE4\u3002",
    "reports.advisor.tablesSelected": "\u5DF2\u9009 {count} \u5F20",
    "reports.advisor.tablesClear": "\u6E05\u7A7A\u9009\u62E9",
    "reports.advisor.superTableHint": "\u8BE5\u8FDE\u63A5\u914D\u7F6E\u4E86\u9ED8\u8BA4\u8D85\u7EA7\u8868\u300C{name}\u300D\uFF0C\u5DF2\u9ED8\u8BA4\u52FE\u9009\uFF1B\u53EF\u53D6\u6D88\u52FE\u9009\u6216\u8FFD\u52A0\u5176\u4ED6\u8D85\u7EA7\u8868\u3002",
    "reports.advisor.note": "\u8865\u5145\u8BF4\u660E\uFF08\u53EF\u9009\uFF09",
    "reports.advisor.notePlaceholder": "\u4F8B\u5982\uFF1A\u91CD\u70B9\u770B\u7535\u538B\u8D8B\u52BF\u548C\u544A\u8B66",
    "reports.advisor.send": "\u53D1\u9001\u5230 AI \u5BF9\u8BDD",
    "reports.advisor.sending": "\u53D1\u9001\u4E2D\u2026",
    "reports.advisor.prompt": "/{skill} \u8BF7\u6839\u636E\u6570\u636E\u5E93\u5DE5\u4F5C\u53F0\u8FDE\u63A5\u300C{name}\u300D\uFF08id {connectionId}\uFF0C{kind}\uFF0C\u5E93 {database}\uFF09\u63A8\u8350\u9002\u5408\u751F\u6210\u7684\u62A5\u8868\uFF0C\u5E76\u8BF4\u660E\u6BCF\u4E2A\u63A8\u8350\u4E3A\u4EC0\u4E48\u9002\u5408\u3002",
    "reports.advisor.promptTables": "\u53EA\u5728\u4EE5\u4E0B\u8868\u8303\u56F4\u5185\u5206\u6790\u548C\u63A8\u8350\uFF1A{tables}\u3002",
    "reports.advisor.tablesSeparator": "\u3001",
    "reports.advisor.promptNote": "\u8865\u5145\u8981\u6C42\uFF1A{note}",
    "reports.advisor.sent": "\u5DF2\u5728\u65B0 AI \u5BF9\u8BDD\u4E2D\u53D1\u9001\u63A8\u8350\u8BF7\u6C42\uFF0C\u6B63\u5728\u4E3A\u300C{name}\u300D\u751F\u6210\u63A8\u8350\u62A5\u8868\uFF1B\u5982\u672A\u81EA\u52A8\u5207\u6362\uFF0C\u8BF7\u6253\u5F00\u8BE5\u5BF9\u8BDD\u67E5\u770B\u3002",
    "reports.advisor.noSession": "\u5F53\u524D\u6CA1\u6709\u53EF\u7528\u7684 AI \u5BF9\u8BDD\u4F1A\u8BDD\uFF0C\u8BF7\u5148\u6253\u5F00\u6216\u65B0\u5EFA\u4E00\u4E2A\u4F1A\u8BDD\uFF0C\u518D\u70B9\u51FB\u63A8\u8350\u3002",
    "reports.advisor.detail": "\uFF08\u8BCA\u65AD\uFF1A{detail}\uFF09",
    "reports.advisor.unavailable": "\u5F53\u524D\u5BBF\u4E3B\u4E0D\u652F\u6301\u4ECE\u9875\u9762\u53D1\u9001\u5BF9\u8BDD\u6D88\u606F\uFF0C\u8BF7\u5728 AI \u5BF9\u8BDD\u4E2D\u8F93\u5165 /db-report-advisor\u3002",
    "reports.advisor.failed": "\u53D1\u9001\u5931\u8D25\uFF1A{message}",
    "reports.searchPlaceholder": "\u641C\u7D22\u62A5\u8868\u540D\u79F0\u3001\u8BF4\u660E\u6216 SQL\u2026",
    "reports.filter.allConnections": "\u5168\u90E8\u8FDE\u63A5",
    "reports.filter.allChartTypes": "\u5168\u90E8\u56FE\u8868\u7C7B\u578B",
    "reports.filter.count": "\u663E\u793A {shown} / {total} \u5F20\u62A5\u8868",
    "reports.filter.clear": "\u6E05\u9664\u7B5B\u9009",
    "reports.filter.emptyTitle": "\u6CA1\u6709\u5339\u914D\u7684\u62A5\u8868",
    "reports.filter.emptyDesc": "\u6362\u4E00\u4E2A\u5173\u952E\u8BCD\uFF0C\u6216\u6E05\u9664\u7B5B\u9009\u6761\u4EF6\u67E5\u770B\u5168\u90E8\u62A5\u8868\u3002",
    "reports.sort.label": "\u6392\u5E8F",
    "reports.sort.recent": "\u6700\u8FD1\u66F4\u65B0",
    "reports.sort.name": "\u6309\u540D\u79F0",
    "reports.emptyTitle": "\u8FD8\u6CA1\u6709\u62A5\u8868",
    "reports.emptyDesc": "\u628A\u4E00\u6761 SQL \u4FDD\u5B58\u6210\u6298\u7EBF\u56FE\u3001\u67F1\u72B6\u56FE\u3001\u6307\u6807\u5361\u6216\u8868\u683C\uFF0C\u4E4B\u540E\u5C31\u53EF\u4EE5\u62D6\u8FDB\u770B\u677F\u3002",
    "reports.emptyCta": "\u65B0\u5EFA\u7B2C\u4E00\u4E2A\u62A5\u8868",
    "reports.emptyNoConn": "\u5148\u6DFB\u52A0\u4E00\u4E2A\u6570\u636E\u8FDE\u63A5\uFF0C\u518D\u521B\u5EFA\u62A5\u8868\u3002",
    "reports.goConnections": "\u53BB\u6DFB\u52A0\u8FDE\u63A5",
    "reports.editTitle": "\u7F16\u8F91\u62A5\u8868",
    "reports.newTitle": "\u65B0\u5EFA\u62A5\u8868",
    "reports.back": "\u8FD4\u56DE\u62A5\u8868\u5217\u8868",
    "reports.field.name": "\u62A5\u8868\u540D\u79F0",
    "reports.field.namePlaceholder": "\u4F8B\u5982\uFF1A\u6628\u65E5\u5404\u8F66\u95F4\u5E73\u5747\u6E29\u5EA6",
    "reports.field.description": "\u8BF4\u660E",
    "reports.field.descriptionPlaceholder": "\u53EF\u9009\uFF1A\u544A\u8BC9\u4F7F\u7528\u8005\u8FD9\u5F20\u62A5\u8868\u5728\u770B\u4EC0\u4E48",
    "reports.field.connection": "\u6570\u636E\u8FDE\u63A5",
    "reports.field.connectionPlaceholder": "\u8BF7\u9009\u62E9\u6570\u636E\u8FDE\u63A5",
    "reports.field.chartType": "\u56FE\u8868\u7C7B\u578B",
    "reports.field.sql": "\u53EA\u8BFB SQL",
    "reports.field.sqlHelp": "\u4EC5\u5141\u8BB8\u5355\u6761\u53EA\u8BFB\u8BED\u53E5\uFF08SELECT / WITH / SHOW / DESCRIBE\uFF09\u3002TDengine \u8FDE\u63A5\u6309\u6570\u636E\u5E93\u8BBF\u95EE\uFF0C\u53EF\u67E5\u8BE2\u5E93\u4E2D\u4EFB\u610F\u8D85\u7EA7\u8868\u6216\u5B50\u8868\u3002\u65F6\u5E8F\u67E5\u8BE2\u8BF7\u5728 WHERE \u4E2D\u9650\u5B9A\u65F6\u95F4\u8303\u56F4\uFF08\u5982 TDengine \u7684 WHERE ts >= NOW() - 24h\u3001InfluxDB 3 \u7684 WHERE time >= now() - INTERVAL '24 hours'\uFF09\uFF1A\u65E2\u6CA1\u6709\u65F6\u95F4\u6761\u4EF6\u4E5F\u6CA1\u6709\u9876\u5C42 LIMIT \u7684\u67E5\u8BE2\u4F1A\u88AB\u62E6\u622A\uFF0C\u53EA\u6709 LIMIT \u65F6\u4F1A\u63D0\u793A\u7F3A\u5C11\u65F6\u95F4\u6761\u4EF6\uFF1B\u5355\u6B21\u67E5\u8BE2 20 \u79D2\u8D85\u65F6\uFF0C\u4E0D\u652F\u6301 {{start}} \u7B49\u6A21\u677F\u5360\u4F4D\u7B26\uFF0C\u6301\u7EED\u5237\u65B0\u7684\u62A5\u8868\u8BF7\u4F7F\u7528\u76F8\u5BF9\u65F6\u95F4\u8868\u8FBE\u5F0F\u3002\u653E\u8FDB\u770B\u677F\u7684\u62A5\u8868\u53EF\u6539\u7528\u53D7\u63A7\u65F6\u95F4\u5B8F {{range}}\uFF08\u65F6\u95F4\u8303\u56F4\u8D77\u70B9\uFF0C\u5982 WHERE ts >= {{range}}\uFF09\u548C {{bucket}}\uFF08\u805A\u5408\u6876\u5BBD\uFF0C\u5982 INTERVAL({{bucket}}) / date_bin({{bucket}}, time)\uFF09\uFF0C\u7531\u770B\u677F\u65F6\u95F4\u8303\u56F4\u5C55\u5F00\uFF1B\u9884\u89C8\u6309\u8FD1 24 \u5C0F\u65F6\u5C55\u5F00\u3002\u5E94\u7528\u5C42\u6821\u9A8C\u4E0D\u9650\u5236\u8868\u8303\u56F4\u3001JOIN \u6216\u5B50\u67E5\u8BE2\uFF0C\u8BF7\u4F7F\u7528\u6700\u5C0F\u6743\u9650\u7684\u53EA\u8BFB\u6570\u636E\u5E93\u8D26\u53F7\u3002",
    "reports.field.sqlPlaceholderTd": "SELECT _wstart AS ts, AVG(temp) AS avg_temp\nFROM meters\nWHERE ts >= NOW() - 24h\nINTERVAL(1h)\nORDER BY ts",
    "reports.field.sqlPlaceholderInflux": "SELECT date_bin(INTERVAL '1 hour', time) AS ts, avg(value) AS avg_value\nFROM cpu\nWHERE time >= now() - INTERVAL '24 hours'\nGROUP BY 1\nORDER BY 1",
    "reports.field.xField": "\u6A2A\u8F74 / \u65F6\u95F4\u5217",
    "reports.field.yFields": "\u6570\u503C\u5217",
    "reports.field.auto": "\u81EA\u52A8\u63A8\u65AD",
    "reports.field.autoHint": "\u81EA\u52A8\u4F7F\u7528\uFF1A{field}",
    "reports.field.yHelp": "\u52FE\u9009\u9700\u8981\u7ED8\u5236\u7684\u6570\u503C\u5217\u3002\u53EF\u5148\u8FD0\u884C\u9884\u89C8\u518D\u9009\u62E9\u3002",
    "reports.field.yNoPreview": "\u8FD0\u884C\u9884\u89C8\u540E\uFF0C\u8FD9\u91CC\u4F1A\u5217\u51FA\u53EF\u9009\u7684\u6570\u503C\u5217\u3002",
    "reports.field.statValue": "\u6307\u6807\u5217",
    "reports.field.gaugeValue": "\u4EEA\u8868\u76D8\u6570\u503C\u5217",
    "reports.field.tankValue": "\u6DB2\u4F4D\u6570\u503C\u5217",
    "reports.field.pieCategory": "\u5206\u7C7B\u5217",
    "reports.field.pieValue": "\u5360\u6BD4\u6570\u503C\u5217",
    "reports.field.sparkValue": "\u8D8B\u52BF\u6570\u503C\u5217",
    "reports.field.sparkHelp": "\u9009\u62E9\u65F6\u95F4/\u5206\u7C7B\u5217\u548C\u8D8B\u52BF\u6570\u503C\u5217\uFF1B\u5361\u7247\u4F1A\u663E\u793A\u6700\u65B0\u503C\u548C\u6309\u65F6\u95F4\u6392\u5217\u7684\u8FF7\u4F60\u8D8B\u52BF\u3002",
    "reports.field.gaugeRange": "\u91CF\u7A0B\u4E0E\u9608\u503C",
    "reports.field.gaugeMin": "\u91CF\u7A0B\u4E0B\u9650",
    "reports.field.gaugeMax": "\u91CF\u7A0B\u4E0A\u9650",
    "reports.field.gaugeWarn": "\u9884\u8B66\u9608\u503C",
    "reports.field.gaugeDanger": "\u544A\u8B66\u9608\u503C",
    "reports.field.gaugeUnit": "\u5355\u4F4D",
    "reports.field.gaugeHelp": "\u9608\u503C\u7559\u7A7A\u8868\u793A\u4E0D\u542F\u7528\uFF1B\u91CF\u7A0B\u548C\u9608\u503C\u4F7F\u7528\u67E5\u8BE2\u8FD4\u56DE\u7684\u539F\u59CB\u6570\u503C\u3002",
    "reports.field.comboHelp": "\u7B2C\u4E00\u4E2A\u6570\u503C\u5217\u753B\u67F1\u72B6\uFF0C\u5176\u4F59\u6570\u503C\u5217\u753B\u6298\u7EBF\uFF1B\u9002\u5408\u540C\u65F6\u770B\u6570\u91CF\u548C\u6BD4\u7387/\u7D2F\u8BA1\u503C\u3002",
    "reports.field.dualComboHelp": "\u7B2C\u4E00\u4E2A\u6570\u503C\u5217\u4F7F\u7528\u5DE6\u8F74\u753B\u67F1\u72B6\uFF0C\u5176\u4F59\u6570\u503C\u5217\u4F7F\u7528\u53F3\u8F74\u753B\u6298\u7EBF\uFF1B\u81F3\u5C11\u9700\u8981\u4E24\u4E2A\u6570\u503C\u5217\u3002",
    "reports.field.scatterX": "X \u6570\u503C\u5217",
    "reports.field.seriesField": "\u884C\u5206\u7C7B\u5217\uFF08\u8BBE\u5907 / \u6D4B\u70B9\uFF09",
    "reports.field.heatmapValue": "\u70ED\u529B\u503C\u5217",
    "reports.field.heatmapFields": "\u70ED\u529B\u56FE\u5B57\u6BB5\u6620\u5C04",
    "reports.field.heatmapHelp": "X \u8F74\u4F5C\u4E3A\u5217\uFF08\u901A\u5E38\u662F\u65F6\u95F4\uFF09\uFF0C\u884C\u5206\u7C7B\u5217\u4F5C\u4E3A\u884C\uFF0C\u518D\u9009\u4E00\u4E2A\u6570\u503C\u5217\u4F5C\u4E3A\u989C\u8272\u6DF1\u6D45\u3002\u76F8\u540C\u884C\u5217\u6709\u591A\u4E2A\u503C\u65F6\u53D6\u5E73\u5747\u3002",
    "reports.field.histogramValue": "\u76F4\u65B9\u56FE\u6570\u503C\u5217",
    "reports.field.histogramBins": "\u5206\u7BB1\u6570\u91CF",
    "reports.field.histogramFields": "\u76F4\u65B9\u56FE\u8BBE\u7F6E",
    "reports.field.histogramHelp": "\u9009\u62E9\u4E00\u4E2A\u6570\u503C\u5217\uFF0C\u6309\u5206\u7BB1\u6570\u91CF\u7EDF\u8BA1\u9891\u6B21\u3002\u5206\u7BB1\u6570\u8303\u56F4 3\u201340\uFF0C\u9ED8\u8BA4 12\u3002",
    "reports.field.scatterHelp": "X \u8F74\u9009\u4E00\u4E2A\u6570\u503C\u5217\uFF0C\u518D\u52FE\u9009\u4F5C\u4E3A Y \u8F74\u7684\u6570\u503C\u5217\uFF1B\u6BCF\u4E2A Y \u5217\u4F1A\u663E\u793A\u4E3A\u4E00\u79CD\u989C\u8272\u7684\u6563\u70B9\u3002",
    "reports.field.pieHelp": "\u9009\u62E9\u4E00\u4E2A\u5206\u7C7B\u5217\u548C\u4E00\u4E2A\u6570\u503C\u5217\uFF0C\u6309\u6B63\u6570\u503C\u5408\u8BA1\u8BA1\u7B97\u5360\u6BD4\uFF1B\u6700\u591A\u663E\u793A\u524D 8 \u4E2A\u5206\u7C7B\uFF0C\u5176\u4F59\u5408\u5E76\u4E3A\u300C\u5176\u4ED6\u300D\u3002",
    "reports.field.severityField": "\u544A\u8B66\u7EA7\u522B\u5217",
    "reports.field.messageField": "\u544A\u8B66\u5185\u5BB9\u5217",
    "reports.field.alarmFields": "\u544A\u8B66\u5B57\u6BB5\u6620\u5C04",
    "reports.field.alarmHelp": "\u6309\u65F6\u95F4\u5012\u5E8F\u663E\u793A\u544A\u8B66\uFF1B\u544A\u8B66\u7EA7\u522B\u652F\u6301\u5E38\u89C1\u6587\u672C\uFF08\u5982 critical\u3001warning\u3001\u544A\u8B66\u3001\u9884\u8B66\uFF09\u81EA\u52A8\u7740\u8272\u3002severityField \u7559\u7A7A\u65F6\u4F1A\u6309\u5E38\u89C1\u5217\u540D\u63A8\u65AD\u3002",
    "reports.field.stateField": "\u72B6\u6001\u5217",
    "reports.field.stateFields": "\u72B6\u6001\u65F6\u95F4\u7EBF\u5B57\u6BB5\u6620\u5C04",
    "reports.field.stateHelp": "\u6309\u65F6\u95F4\u987A\u5E8F\u628A\u72B6\u6001\u5217\u4E2D\u7684\u8FDE\u7EED\u72B6\u6001\u753B\u6210\u8272\u5E26\uFF1B\u5E38\u89C1\u72B6\u6001\u6587\u672C\uFF08\u5982 running\u3001fault\u3001\u8FD0\u884C\u3001\u6545\u969C\uFF09\u4F1A\u81EA\u52A8\u7740\u8272\uFF0C\u7559\u7A7A\u65F6\u6309\u5E38\u89C1\u5217\u540D\u63A8\u65AD\u3002",
    "reports.validation.gaugeRange": "\u91CF\u7A0B\u4E0A\u9650\u5FC5\u987B\u5927\u4E8E\u4E0B\u9650\u3002",
    "reports.validation.gaugeNumber": "\u91CF\u7A0B\u4E0B\u9650\u3001\u4E0A\u9650\u548C\u9608\u503C\u5FC5\u987B\u662F\u6570\u5B57\u3002",
    "reports.validation.histogramBins": "\u76F4\u65B9\u56FE\u5206\u7BB1\u6570\u91CF\u5FC5\u987B\u662F 3 \u5230 40 \u7684\u6574\u6570\u3002",
    "reports.preview": "\u8FD0\u884C\u9884\u89C8",
    "reports.previewing": "\u67E5\u8BE2\u4E2D\u2026",
    "reports.previewTitle": "\u67E5\u8BE2\u9884\u89C8",
    "reports.previewEmpty": "\u8FD0\u884C\u67E5\u8BE2\u540E\uFF0C\u8FD9\u91CC\u4F1A\u663E\u793A\u771F\u5B9E\u6570\u636E\u7684\u9884\u89C8\u3002",
    "reports.previewMeta": "{rows} \u884C \xB7 {ms} ms",
    "reports.previewTruncated": "\u7ED3\u679C\u8F83\u591A\uFF0C\u4EC5\u663E\u793A\u524D {rows} \u884C\u3002",
    "reports.previewStale": "SQL \u5DF2\u4FEE\u6539\uFF0C\u4E0B\u9762\u662F\u4E0A\u4E00\u6B21\u67E5\u8BE2\u7684\u9884\u89C8\u3002\u8BF7\u91CD\u65B0\u8FD0\u884C\u3002",
    "reports.previewWarnings": "\u67E5\u8BE2\u63D0\u793A",
    "reports.suggestions.title": "AI \u63A8\u8350\uFF08\u5F85\u786E\u8BA4\uFF09",
    "reports.suggestions.help": "AI \u6839\u636E\u8868\u7ED3\u6784\u4E0E\u6570\u636E\u753B\u50CF\u63A8\u8350\u7684\u62A5\u8868\uFF1B\u8FD9\u91CC\u76F4\u63A5\u663E\u793A\u771F\u5B9E\u67E5\u8BE2\u7ED3\u679C\u7684\u56FE\u8868\u9884\u89C8\uFF0C\u786E\u8BA4\u540E\u624D\u4F1A\u4FDD\u5B58\u4E3A\u6B63\u5F0F\u62A5\u8868\u3002",
    "reports.suggestions.accept": "\u4FDD\u5B58\u4E3A\u62A5\u8868",
    "reports.suggestions.dismiss": "\u5FFD\u7565",
    "reports.suggestions.clear": "\u5168\u90E8\u5FFD\u7565",
    "reports.suggestions.clearConfirm": "\u5FFD\u7565\u5168\u90E8 {count} \u6761 AI \u63A8\u8350\uFF1F",
    "reports.suggestions.previewing": "\u6B63\u5728\u52A0\u8F7D\u56FE\u8868\u2026",
    "reports.suggestions.previewError": "\u65E0\u6CD5\u52A0\u8F7D\u56FE\u8868\u9884\u89C8\uFF1A{message}",
    "reports.suggestions.pendingTag": "\u5F85\u786E\u8BA4",
    "reports.suggestions.accepted": "\u5DF2\u5C06\u300C{name}\u300D\u4FDD\u5B58\u4E3A\u62A5\u8868\u3002",
    "reports.suggestions.dismissed": "\u5DF2\u5FFD\u7565\u8BE5\u63A8\u8350\u3002",
    "reports.suggestions.cleared": "\u5DF2\u5FFD\u7565 {count} \u6761 AI \u63A8\u8350\u3002",
    "reports.turnTail.title": "AI \u5DF2\u751F\u6210 {count} \u6761\u62A5\u8868\u63A8\u8350",
    "reports.turnTail.hint": "\u5728\u300C\u6570\u636E\u5E93\u5DE5\u4F5C\u53F0 \u2192 \u62A5\u8868\u300D\u7684\u300CAI \u63A8\u8350\uFF08\u5F85\u786E\u8BA4\uFF09\u300D\u4E2D\u67E5\u770B\u56FE\u8868\u5E76\u786E\u8BA4\u4FDD\u5B58\u3002",
    "reports.turnTail.action": "\u67E5\u770B AI \u63A8\u8350",
    "reports.save": "\u4FDD\u5B58\u62A5\u8868",
    "reports.savedMessage": "\u62A5\u8868\u300C{name}\u300D\u5DF2\u4FDD\u5B58\u3002",
    "reports.deletedMessage": "\u62A5\u8868\u5DF2\u5220\u9664\u3002",
    "reports.deletedWithWidgets": "\u62A5\u8868\u5DF2\u5220\u9664\uFF0C\u5E76\u4ECE {count} \u4E2A\u770B\u677F\u7EC4\u4EF6\u4E2D\u79FB\u9664\u3002",
    "reports.deleteUsage": "\u8BE5\u62A5\u8868\u88AB {dashboards} \u4E2A\u770B\u677F\u4E2D\u7684 {widgets} \u4E2A\u7EC4\u4EF6\u4F7F\u7528\u3002\u5220\u9664\u62A5\u8868\u4F1A\u540C\u65F6\u79FB\u9664\u8FD9\u4E9B\u7EC4\u4EF6\u3002",
    "reports.deleteUsageNone": "\u5220\u9664\u540E\u65E0\u6CD5\u6062\u590D\u3002",
    "reports.validation.name": "\u8BF7\u586B\u5199\u62A5\u8868\u540D\u79F0\u3002",
    "reports.validation.connection": "\u8BF7\u9009\u62E9\u6570\u636E\u8FDE\u63A5\u3002",
    "reports.validation.sql": "\u8BF7\u586B\u5199\u67E5\u8BE2 SQL\u3002",
    "reports.unsavedConfirm": "\u62A5\u8868\u6709\u672A\u4FDD\u5B58\u7684\u4FEE\u6539\uFF0C\u786E\u5B9A\u653E\u5F03\u5417\uFF1F",
    "reports.connectionMissing": "\u6570\u636E\u8FDE\u63A5\u5DF2\u5220\u9664",
    "reports.noDescription": "\u6682\u65E0\u8BF4\u660E",
    "reports.sqlReadOnly": "\u53EA\u8BFB SQL",
    "reports.usageShort": "\u7528\u4E8E {count} \u4E2A\u770B\u677F",
    "reports.delete": "\u5220\u9664",
    "reports.confirmDelete": "\u786E\u8BA4\u5220\u9664",
    "reports.noConnectionsTitle": "\u5148\u8FDE\u63A5\u4E00\u4E2A\u65F6\u5E8F\u6570\u636E\u5E93",
    "reports.noConnectionsDesc": "\u62A5\u8868\u9700\u8981\u4ECE\u5DF2\u914D\u7F6E\u7684\u6570\u636E\u8FDE\u63A5\u53D6\u6570\u3002\u6DFB\u52A0\u8FDE\u63A5\u540E\u518D\u56DE\u6765\u521B\u5EFA\u62A5\u8868\u3002",
    "dash.title": "\u770B\u677F",
    "dash.subtitle": "\u4ECE\u62A5\u8868\u62BD\u5C49\u62D6\u5165\u771F\u5B9E\u62A5\u8868\uFF0C\u81EA\u7531\u6392\u5E8F\u548C\u8C03\u6574\u5927\u5C0F\uFF0C\u7EC4\u6210\u6309\u9700\u5237\u65B0\u6570\u636E\u7684\u770B\u677F\u3002",
    "dash.theme": "\u770B\u677F\u98CE\u683C",
    "dash.themeClassic": "\u7ECF\u5178\u6D45\u8272",
    "dash.themeCockpit": "\u9A7E\u9A76\u8231 \xB7 \u661F\u4E91\u6781\u5149",
    "dash.themeCockpitGroup": "\u9A7E\u9A76\u8231\u98CE\u683C",
    "dash.themeCockpitFrost": "\u9A7E\u9A76\u8231 \xB7 \u51B0\u84DD\u6781\u5149",
    "dash.themeCockpitDeep": "\u9A7E\u9A76\u8231 \xB7 \u6DF1\u6D77\u6781\u5149",
    "dash.themeCockpitMist": "\u9A7E\u9A76\u8231 \xB7 \u96FE\u84DD\u6781\u5149",
    "dash.themeCockpitGalaxy": "\u9A7E\u9A76\u8231 \xB7 \u661F\u6CB3\u6781\u5149",
    "dash.themePresetGroup": "\u5185\u7F6E\u98CE\u683C",
    "dash.themePreset.sea": "\u6D77\u76D0\u84DD",
    "dash.themePreset.forest": "\u677E\u6797\u7EFF",
    "dash.themePreset.amber": "\u7425\u73C0\u6696\u9633",
    "dash.themePreset.violet": "\u7D2B\u85E4\u96FE",
    "dash.themeCustomGroup": "\u9AD8\u7EA7\u81EA\u5B9A\u4E49",
    "dash.themeCustom": "\u81EA\u5B9A\u4E49\u914D\u8272 \xB7 \u6D45\u8272\u5E95",
    "dash.themeAccent": "\u5F3A\u8C03\u8272",
    "dash.themePalette": "\u7CFB\u5217\u8272\u677F",
    "dash.themePalette.balanced": "\u5747\u8861",
    "dash.themePalette.cool": "\u51B7\u8272",
    "dash.themePalette.warm": "\u6696\u8272",
    "dash.themePalette.contrast": "\u9AD8\u5BF9\u6BD4",
    "dash.themePalettePreview": "\u53EA\u8BFB\u9884\u89C8\uFF1A\u8FD9 8 \u683C\u662F\u5F53\u524D\u8272\u677F\u7684\u989C\u8272\u987A\u5E8F\u3002\u540C\u4E00\u5F20\u56FE\u4E2D\uFF0C\u6BCF\u4E2A\u6570\u636E\u7CFB\u5217\uFF08\u5982\u4E00\u6761\u6298\u7EBF\uFF09\u6309\u987A\u5E8F\u53D6\u8272\uFF1A\u7B2C 1 \u4E2A\u7528\u7B2C 1 \u683C\uFF0C\u7B2C 2 \u4E2A\u7528\u7B2C 2 \u683C\uFF0C\u4F9D\u6B64\u7C7B\u63A8\u3002\u6BCF\u5F20\u56FE\u90FD\u4ECE\u7B2C 1 \u683C\u5F00\u59CB\uFF0C\u8272\u5757\u4E0D\u80FD\u5355\u72EC\u70B9\u9009\u3002",
    "dash.themePaletteExample": "\u4F8B\uFF1A\u6298\u7EBF\u56FE\u9009\u4E86\u300C\u7535\u6D41\u300D\u300C\u7535\u538B\u300D\u4E24\u5217\uFF0C\u7535\u6D41\u7528\u7B2C 1 \u683C\uFF0C\u7535\u538B\u7528\u7B2C 2 \u683C\u3002",
    "dash.themePalettePreviewAria": "\u7CFB\u5217\u8272\u677F\u7528\u8272\u987A\u5E8F\uFF1A{colors}",
    "dash.themePaletteSwatchTitle": "\u7B2C {index} \u4E2A\u6570\u636E\u7CFB\u5217 \xB7 {color}",
    "dash.themeAccentHint": "\u652F\u6301 #RGB / #RRGGBB\uFF1B\u5F3A\u8C03\u8272\u9700\u540C\u65F6\u4FDD\u8BC1\u6D45\u8272\u5E95\u53EF\u8BFB\u3001\u767D\u5B57\u5728\u5F3A\u8C03\u8272\u4E0A\u53EF\u8BFB\uFF0C\u5BF9\u6BD4\u5EA6\u81F3\u5C11 4.5:1\u3002",
    "dash.themeAccentInvalid": "\u989C\u8272\u683C\u5F0F\u65E0\u6548\uFF0C\u4FDD\u5B58\u65F6\u5C06\u56DE\u9000\u5230\u9ED8\u8BA4\u5F3A\u8C03\u8272 {color}\u3002",
    "dash.themeAccentLowContrast": "\u5BF9\u6BD4\u5EA6 {ratio}:1 \u4F4E\u4E8E 4.5:1\uFF0C\u4FDD\u5B58\u65F6\u5C06\u56DE\u9000\u5230\u9ED8\u8BA4\u5F3A\u8C03\u8272 {color}\u3002",
    "dash.themeAccentOk": "\u5BF9\u6BD4\u5EA6 {ratio}:1\uFF0C\u901A\u8FC7\u3002",
    "dash.themeCustomHelp": "\u81EA\u5B9A\u4E49\u53EA\u4F5C\u7528\u4E8E\u770B\u677F\u5185\u5BB9\u533A\uFF1B\u6210\u529F\u3001\u9884\u8B66\u3001\u544A\u8B66\u548C\u6B63\u5E38\u72B6\u6001\u8272\u56FA\u5B9A\u3002\u5F3A\u8C03\u8272\u6216\u7CFB\u5217\u8272\u677F\u4E0D\u6EE1\u8DB3\u8981\u6C42\u65F6\u4F1A\u81EA\u52A8\u56DE\u9000\u3002",
    "cockpit.source": "\u6570\u636E\u6E90",
    "cockpit.live": "\u5B9E\u65F6\u94FE\u8DEF\u5728\u7EBF",
    "dash.new": "\u65B0\u5EFA\u770B\u677F",
    "dash.selectLabel": "\u9009\u62E9\u770B\u677F",
    "dash.namePlaceholder": "\u770B\u677F\u540D\u79F0",
    "dash.descPlaceholder": "\u770B\u677F\u8BF4\u660E\uFF08\u53EF\u9009\uFF09",
    "dash.edit": "\u7F16\u8F91\u770B\u677F",
    "dash.done": "\u5B8C\u6210\u5E76\u4FDD\u5B58",
    "dash.saving": "\u4FDD\u5B58\u4E2D\u2026",
    "dash.cancel": "\u653E\u5F03\u4FEE\u6539",
    "dash.delete": "\u5220\u9664\u770B\u677F",
    "dash.confirmDelete": "\u786E\u8BA4\u5220\u9664\u770B\u677F",
    "dash.emptyTitle": "\u8FD8\u6CA1\u6709\u770B\u677F",
    "dash.emptyDesc": "\u65B0\u5EFA\u770B\u677F\uFF0C\u628A\u4FDD\u5B58\u597D\u7684\u62A5\u8868\u62D6\u8FDB\u53BB\uFF0C\u518D\u6309\u9700\u5237\u65B0\u67E5\u770B\u6700\u65B0\u6570\u636E\u3002",
    "dash.emptyCta": "\u65B0\u5EFA\u7B2C\u4E00\u4E2A\u770B\u677F",
    "dash.noReportsTitle": "\u8FD8\u6CA1\u6709\u53EF\u62D6\u5165\u7684\u62A5\u8868",
    "dash.noReportsDesc": "\u5148\u5230\u300C\u62A5\u8868\u300D\u91CC\u4FDD\u5B58\u4E00\u5F20\u56FE\u8868\uFF0C\u518D\u56DE\u6765\u628A\u5B83\u62D6\u8FDB\u770B\u677F\u3002",
    "dash.goReports": "\u53BB\u521B\u5EFA\u62A5\u8868",
    "dash.paletteTitle": "\u62A5\u8868\u62BD\u5C49",
    "dash.paletteHelp": "\u628A\u62A5\u8868\u62D6\u8FDB\u753B\u5E03\uFF0C\u6216\u70B9\u51FB + \u6DFB\u52A0\u3002",
    "dash.paletteSearchPlaceholder": "\u641C\u7D22\u62A5\u8868\u2026",
    "dash.paletteNoMatch": "\u6CA1\u6709\u5339\u914D\u7684\u62A5\u8868\u3002",
    "dash.dragHint": "\u4ECE\u62A5\u8868\u62BD\u5C49\u62D6\u5230\u7F51\u683C\u7A7A\u4F4D\u5373\u53EF\u6309\u843D\u70B9\u653E\u7F6E\uFF1B\u628A\u4EFB\u610F\u62A5\u8868\u5361\u7247\u62D6\u5230\u7F51\u683C\u7A7A\u767D\u5904\u5373\u53EF\u79FB\u52A8\uFF0C\u62D6\u5230\u53E6\u4E00\u5F20\u5361\u7247\u4E0A\u5373\u53EF\u4E92\u6362\u4F4D\u7F6E\u3002\u62D6\u52A8\u53F3\u4E0B\u89D2\u6216\u7528\u65B9\u5411\u952E\u8C03\u6574\u5927\u5C0F\uFF0C\u805A\u7126\u5DE6\u4E0A\u89D2\u628A\u624B\u540E\u53EF\u7528\u65B9\u5411\u952E\u4EA4\u6362\u76F8\u90BB\u4F4D\u7F6E\u3002",
    "dash.swapShort": "\u677E\u5F00\u4E92\u6362",
    "dash.dropHint": "\u628A\u62A5\u8868\u62D6\u5230\u8FD9\u91CC",
    "dash.dropHintEdit": "\u628A\u62A5\u8868\u62D6\u5230\u8FD9\u91CC",
    "dash.dropAtEnd": "\u677E\u5F00\u4EE5\u653E\u5230\u672B\u5C3E",
    "dash.emptyView": "\u8FD9\u4E2A\u770B\u677F\u8FD8\u662F\u7A7A\u7684\u3002\u70B9\u51FB\u300C\u7F16\u8F91\u770B\u677F\u300D\uFF0C\u628A\u62A5\u8868\u62D6\u8FDB\u6765\u3002",
    "dash.widgetMissingReport": "\u62A5\u8868\u5DF2\u88AB\u5220\u9664\uFF0C\u8BF7\u79FB\u9664\u8FD9\u4E2A\u7EC4\u4EF6\u3002",
    "dash.remove": "\u79FB\u9664",
    "dash.dragHandle": "\u62D6\u52A8\u6392\u5E8F",
    "dash.resize": "\u8C03\u6574\u5927\u5C0F",
    "dash.dragHandleA11y": "\u62D6\u52A8\u79FB\u52A8\u6216\u4EA4\u6362\u4F4D\u7F6E\uFF1B\u4E5F\u53EF\u7528\u65B9\u5411\u952E\u4E0E\u76F8\u90BB\u7EC4\u4EF6\u4EA4\u6362",
    "dash.resizeA11y": "\u8C03\u6574\u5927\u5C0F\uFF1B\u4E5F\u53EF\u7528\u5DE6\u53F3\u65B9\u5411\u952E\u6539\u5BBD\u5EA6\u3001\u4E0A\u4E0B\u65B9\u5411\u952E\u6539\u9AD8\u5EA6",
    "dash.addReport": "\u6DFB\u52A0",
    "dash.unsaved": "\u672A\u4FDD\u5B58",
    "dash.savedMessage": "\u770B\u677F\u300C{name}\u300D\u5DF2\u4FDD\u5B58\u3002",
    "dash.deletedMessage": "\u770B\u677F\u5DF2\u5220\u9664\u3002",
    "dash.advisor.action": "AI \u63A8\u8350\u770B\u677F",
    "dash.advisor.hint": "\u8BA9 AI \u4ECE\u5DF2\u4FDD\u5B58\u62A5\u8868\u4E2D\u6311\u9009\u5E76\u7F16\u6392\u770B\u677F\u5E03\u5C40\uFF0C\u8BF4\u660E\u4E3A\u4EC0\u4E48\u8FD9\u6837\u7EC4\u5408\u3002",
    "dash.advisor.title": "\u8BA9 AI \u63A8\u8350\u770B\u677F",
    "dash.advisor.desc": "\u6BCF\u6B21\u53D1\u9001\u90FD\u4F1A\u65B0\u5EFA\u4E00\u4E2A AI \u5BF9\u8BDD\uFF0C\u4F7F\u7528 /db-dashboard-advisor \u6280\u80FD\u6839\u636E\u5DF2\u4FDD\u5B58\u62A5\u8868\u63A8\u8350\u770B\u677F\u4E0E\u5E03\u5C40\u3002",
    "dash.advisor.reports": "\u4F7F\u7528\u7684\u62A5\u8868\uFF08\u53EF\u9009\uFF09",
    "dash.advisor.reportsHelp": "\u4E0D\u9009\u5219\u7531 AI \u4ECE\u5DF2\u4FDD\u5B58\u62A5\u8868\u4E2D\u6311\u9009\uFF1B\u53EF\u591A\u9009\u6765\u9650\u5B9A\u8303\u56F4\uFF0C\u6700\u591A {max} \u5F20\u3002",
    "dash.advisor.reportsSelected": "\u5DF2\u9009 {count} \u5F20",
    "dash.advisor.reportsClear": "\u6E05\u7A7A\u9009\u62E9",
    "dash.advisor.reportsSearch": "\u641C\u7D22\u62A5\u8868\u540D\u79F0\u2026",
    "dash.advisor.reportsNoMatch": "\u6CA1\u6709\u5339\u914D\u7684\u62A5\u8868\u3002",
    "dash.advisor.noReports": "\u5C1A\u672A\u4FDD\u5B58\u4EFB\u4F55\u62A5\u8868\u3002\u8BF7\u5148\u5728\u300C\u62A5\u8868\u300D\u9875\u751F\u6210\u6216\u4FDD\u5B58\u62A5\u8868\uFF0C\u518D\u8BA9 AI \u63A8\u8350\u770B\u677F\u3002",
    "dash.advisor.note": "\u8865\u5145\u8BF4\u660E\uFF08\u53EF\u9009\uFF09",
    "dash.advisor.notePlaceholder": "\u4F8B\u5982\uFF1A\u505A\u4E00\u4E2A\u8F66\u95F4\u603B\u89C8\u5927\u5C4F\uFF0C\u5B9E\u65F6\u5237\u65B0",
    "dash.advisor.send": "\u53D1\u9001\u5230 AI \u5BF9\u8BDD",
    "dash.advisor.sending": "\u53D1\u9001\u4E2D\u2026",
    "dash.advisor.prompt": "/{skill} \u8BF7\u6839\u636E\u6570\u636E\u5E93\u5DE5\u4F5C\u53F0\u91CC\u5DF2\u4FDD\u5B58\u7684\u62A5\u8868\u63A8\u8350\u770B\u677F\u65B9\u6848\uFF0C\u7ED9\u51FA\u540D\u79F0\u3001\u4E3B\u9898\u3001\u5237\u65B0\u95F4\u9694\u3001\u7EC4\u4EF6\u6E05\u5355\u548C\u5E03\u5C40\u7406\u7531\u3002",
    "dash.advisor.promptReports": "\u53EA\u4F7F\u7528\u4EE5\u4E0B\u62A5\u8868\uFF1A{reports}\u3002",
    "dash.advisor.reportsSeparator": "\u3001",
    "dash.advisor.promptNote": "\u8865\u5145\u8981\u6C42\uFF1A{note}",
    "dash.advisor.sent": "\u5DF2\u5728\u65B0 AI \u5BF9\u8BDD\u4E2D\u53D1\u9001\u770B\u677F\u63A8\u8350\u8BF7\u6C42\uFF1B\u5982\u672A\u81EA\u52A8\u5207\u6362\uFF0C\u8BF7\u6253\u5F00\u8BE5\u5BF9\u8BDD\u67E5\u770B\u3002",
    "dash.advisor.noSession": "\u5F53\u524D\u6CA1\u6709\u53EF\u7528\u7684 AI \u5BF9\u8BDD\u4F1A\u8BDD\uFF0C\u8BF7\u5148\u6253\u5F00\u6216\u65B0\u5EFA\u4E00\u4E2A\u4F1A\u8BDD\uFF0C\u518D\u70B9\u51FB\u63A8\u8350\u3002",
    "dash.advisor.detail": "\uFF08\u8BCA\u65AD\uFF1A{detail}\uFF09",
    "dash.advisor.unavailable": "\u5F53\u524D\u5BBF\u4E3B\u4E0D\u652F\u6301\u4ECE\u9875\u9762\u53D1\u9001\u5BF9\u8BDD\u6D88\u606F\uFF0C\u8BF7\u5728 AI \u5BF9\u8BDD\u4E2D\u8F93\u5165 /db-dashboard-advisor\u3002",
    "dash.advisor.failed": "\u53D1\u9001\u5931\u8D25\uFF1A{message}",
    "dash.suggestions.title": "AI \u63A8\u8350\u770B\u677F\uFF08\u5F85\u786E\u8BA4\uFF09",
    "dash.suggestions.help": "AI \u6839\u636E\u5DF2\u4FDD\u5B58\u62A5\u8868\u7F16\u6392\u7684\u770B\u677F\u65B9\u6848\uFF1B\u8FD9\u91CC\u76F4\u63A5\u8FD0\u884C\u6BCF\u5F20\u62A5\u8868\u663E\u793A\u771F\u5B9E\u9884\u89C8\uFF0C\u786E\u8BA4\u540E\u624D\u4F1A\u4FDD\u5B58\u4E3A\u6B63\u5F0F\u770B\u677F\u3002",
    "dash.suggestions.accept": "\u4FDD\u5B58\u4E3A\u770B\u677F",
    "dash.suggestions.dismiss": "\u5FFD\u7565",
    "dash.suggestions.clear": "\u5168\u90E8\u5FFD\u7565",
    "dash.suggestions.clearConfirm": "\u5FFD\u7565\u5168\u90E8 {count} \u6761 AI \u770B\u677F\u63A8\u8350\uFF1F",
    "dash.suggestions.pendingTag": "\u5F85\u786E\u8BA4",
    "dash.suggestions.widgetCount": "{count} \u4E2A\u7EC4\u4EF6",
    "dash.suggestions.noRefresh": "\u4E0D\u81EA\u52A8\u5237\u65B0",
    "dash.suggestions.refreshInterval": "\u81EA\u52A8\u5237\u65B0\uFF1A{interval}",
    "dash.suggestions.timeRange": "\u65F6\u95F4\u8303\u56F4\uFF1A{range}",
    "dash.suggestions.previewAria": "\u770B\u677F\u9884\u89C8",
    "dash.suggestions.accepted": "\u5DF2\u5C06\u300C{name}\u300D\u4FDD\u5B58\u4E3A\u770B\u677F\u3002",
    "dash.suggestions.dismissed": "\u5DF2\u5FFD\u7565\u8BE5\u770B\u677F\u63A8\u8350\u3002",
    "dash.suggestions.cleared": "\u5DF2\u5FFD\u7565 {count} \u6761 AI \u770B\u677F\u63A8\u8350\u3002",
    "dash.turnTail.title": "AI \u5DF2\u751F\u6210 {count} \u6761\u770B\u677F\u63A8\u8350",
    "dash.turnTail.hint": "\u5728\u300C\u6570\u636E\u5E93\u5DE5\u4F5C\u53F0 \u2192 \u770B\u677F\u300D\u7684\u300CAI \u63A8\u8350\u770B\u677F\uFF08\u5F85\u786E\u8BA4\uFF09\u300D\u4E2D\u67E5\u770B\u9884\u89C8\u5E76\u786E\u8BA4\u4FDD\u5B58\u3002",
    "dash.turnTail.action": "\u67E5\u770B AI \u770B\u677F\u63A8\u8350",
    "dash.createdMessage": "\u5DF2\u65B0\u5EFA\u770B\u677F\u300C{name}\u300D\uFF0C\u53EF\u4EE5\u5F00\u59CB\u7F16\u8F91\u4E86\u3002",
    "dash.validation.name": "\u8BF7\u586B\u5199\u770B\u677F\u540D\u79F0\u3002",
    "dash.unsavedConfirm": "\u5F53\u524D\u770B\u677F\u6709\u672A\u4FDD\u5B58\u7684\u4FEE\u6539\uFF0C\u786E\u5B9A\u653E\u5F03\u5417\uFF1F",
    "dash.newNamePlaceholder": "\u65B0\u770B\u677F\u540D\u79F0",
    "dash.create": "\u521B\u5EFA",
    "dash.refreshData": "\u5237\u65B0\u6570\u636E",
    "dash.refreshInterval": "\u81EA\u52A8\u5237\u65B0",
    "dash.refreshOff": "\u4E0D\u8F6E\u8BE2\uFF08\u9ED8\u8BA4\uFF09",
    "dash.refreshEverySeconds": "\u6BCF {seconds} \u79D2",
    "dash.refreshEveryMinutes": "\u6BCF {minutes} \u5206\u949F",
    "dash.refreshEveryHours": "\u6BCF {hours} \u5C0F\u65F6",
    "dash.refreshHint": "\u4FDD\u5B58\u540E\u6309\u6240\u9009\u95F4\u9694\u81EA\u52A8\u91CD\u65B0\u8FD0\u884C\u770B\u677F\u4E2D\u7684\u62A5\u8868\u5E76\u8BFB\u53D6\u6700\u65B0\u6570\u636E\u3002\u7F16\u8F91\u770B\u677F\u65F6\u6682\u505C\uFF0C\u79BB\u5F00\u770B\u677F\u6216\u9009\u62E9\u300C\u4E0D\u8F6E\u8BE2\u300D\u540E\u505C\u6B62\u3002",
    "dash.refreshActive": "\u81EA\u52A8\u5237\u65B0\uFF1A{interval}",
    "dash.timeRange": "\u65F6\u95F4\u8303\u56F4",
    "dash.timeRange.1h": "\u8FD1 1 \u5C0F\u65F6",
    "dash.timeRange.6h": "\u8FD1 6 \u5C0F\u65F6",
    "dash.timeRange.24h": "\u8FD1 24 \u5C0F\u65F6",
    "dash.timeRange.7d": "\u8FD1 7 \u5929",
    "dash.timeRange.30d": "\u8FD1 30 \u5929",
    "dash.timeRangeHint": "\u770B\u677F\u5185\u62A5\u8868 SQL \u4F7F\u7528 {{range}}\uFF08\u65F6\u95F4\u8303\u56F4\u8D77\u70B9\uFF09\u548C {{bucket}}\uFF08\u805A\u5408\u6876\u5BBD\uFF09\u65F6\u4F1A\u6309\u6B64\u65F6\u95F4\u8303\u56F4\u5C55\u5F00\uFF1B\u672A\u4F7F\u7528\u5B8F\u7684\u62A5\u8868\u4ECD\u6309\u81EA\u8EAB SQL \u6267\u884C\u3002\u62A5\u8868\u9875\u5355\u72EC\u9884\u89C8\u65F6\u9ED8\u8BA4\u6309\u8FD1 24 \u5C0F\u65F6\u5C55\u5F00\u3002",
    "dash.viewTimeRange": "\u67E5\u770B\u65F6\u95F4\u8303\u56F4",
    "dash.loading": "\u6B63\u5728\u52A0\u8F7D\u6570\u636E\u2026",
    "dash.template.export": "\u5BFC\u51FA\u6A21\u677F",
    "dash.template.exporting": "\u6B63\u5728\u5BFC\u51FA\u2026",
    "dash.template.exportHint": "\u5BFC\u51FA\u5F53\u524D\u770B\u677F\u4E3A\u8131\u654F JSON \u6A21\u677F\uFF1A\u53EA\u542B\u8FDE\u63A5\u5360\u4F4D\u7B26\u3001\u53EA\u8BFB SQL\u3001\u5E03\u5C40\u548C\u4E3B\u9898\uFF0C\u4E0D\u542B\u5BC6\u7801 / Token / \u5730\u5740 / \u7528\u6237\u540D\uFF0C\u53EF\u76F4\u63A5\u5206\u4EAB\u6216\u63D0\u4EA4\u7248\u672C\u5E93\u3002",
    "dash.template.exportUnavailable": "\u5F53\u524D\u73AF\u5883\u4E0D\u652F\u6301\u4E0B\u8F7D\u6587\u4EF6\uFF0C\u65E0\u6CD5\u5BFC\u51FA\u6A21\u677F\u3002",
    "dash.template.exported": "\u5DF2\u5BFC\u51FA\u9759\u6001\u53EA\u8BFB\u6A21\u677F\u300C{name}\u300D\uFF08{file}\uFF09\uFF0C\u4E0D\u542B\u51ED\u636E\uFF0C\u53EF\u76F4\u63A5\u5206\u4EAB\u3002",
    "dash.template.import": "\u5BFC\u5165\u6A21\u677F",
    "dash.template.importHint": "\u5BFC\u5165\u5206\u4EAB\u6765\u7684\u770B\u677F\u6A21\u677F JSON\uFF1A\u53EA\u8BFB\u9884\u89C8\u5E76\u7ED1\u5B9A\u5230\u672C\u673A\u5DF2\u6709\u8FDE\u63A5\uFF0C\u4E0D\u4F1A\u521B\u5EFA\u6216\u4FEE\u6539\u8FDE\u63A5\u3002",
    "dash.template.importTitle": "\u5BFC\u5165\u770B\u677F\u6A21\u677F",
    "dash.template.importDesc": "\u7C98\u8D34\u6216\u9009\u62E9\u5206\u4EAB\u6765\u7684\u6A21\u677F JSON\uFF08\u9759\u6001\u53EA\u8BFB\uFF0C\u4E0D\u542B\u51ED\u636E\uFF09\u3002\u5BFC\u5165\u53EA\u4F1A\u628A\u8FDE\u63A5\u5360\u4F4D\u7B26\u7ED1\u5B9A\u5230\u672C\u673A\u5DF2\u6709\u8FDE\u63A5\uFF0C\u5E76\u65B0\u5EFA\u5BF9\u5E94\u7684\u62A5\u8868\u548C\u770B\u677F\uFF1B\u4E0D\u4F1A\u521B\u5EFA\u6216\u4FEE\u6539\u8FDE\u63A5\u3002",
    "dash.template.pasteLabel": "\u6A21\u677F JSON",
    "dash.template.pastePlaceholder": "\u5728\u6B64\u7C98\u8D34 .dashboard-template.json \u7684\u5185\u5BB9\u2026",
    "dash.template.chooseFile": "\u9009\u62E9 JSON \u6587\u4EF6",
    "dash.template.preview": "\u89E3\u6790\u5E76\u53EA\u8BFB\u9884\u89C8",
    "dash.template.previewTitle": "\u6A21\u677F\u9884\u89C8\uFF08\u53EA\u8BFB\uFF09",
    "dash.template.summary": "{reports} \u5F20\u62A5\u8868 \xB7 {widgets} \u4E2A\u7EC4\u4EF6 \xB7 \u4E3B\u9898 {theme}",
    "dash.template.timeRange": "\u5BFC\u5165\u540E\u7684\u65F6\u95F4\u8303\u56F4\uFF1A{range}",
    "dash.template.dashboardName": "\u5BFC\u5165\u540E\u7684\u770B\u677F\u540D\u79F0",
    "dash.template.connectionsTitle": "\u8FDE\u63A5\u5360\u4F4D\u7B26",
    "dash.template.connectionsHelp": "\u4E3A\u6BCF\u4E2A\u5360\u4F4D\u7B26\u9009\u62E9\u672C\u673A\u5DF2\u6709\u7684\u540C\u7C7B\u578B\u6570\u636E\u8FDE\u63A5\uFF1B\u5BFC\u5165\u540E\u62A5\u8868\u4F1A\u7ED1\u5B9A\u5230\u6240\u9009\u8FDE\u63A5\u3002",
    "dash.template.noConnections": "\u8BE5\u6A21\u677F\u4E0D\u9700\u8981\u6570\u636E\u8FDE\u63A5\uFF08\u7A7A\u770B\u677F\uFF09\u3002",
    "dash.template.selectConnection": "\u8BF7\u9009\u62E9\u672C\u673A\u8FDE\u63A5\u2026",
    "dash.template.selectConnectionAria": "\u4E3A\u8FDE\u63A5\u5360\u4F4D\u7B26\u300C{name}\u300D\u9009\u62E9\u672C\u673A\u8FDE\u63A5",
    "dash.template.noConnectionKind": "\u672C\u673A\u8FD8\u6CA1\u6709 {kind} \u8FDE\u63A5\uFF0C\u8BF7\u5148\u5230\u300C\u8FDE\u63A5\u300D\u9875\u6DFB\u52A0\u3002",
    "dash.template.reportsTitle": "\u5305\u542B\u7684\u62A5\u8868\uFF08\u53EA\u8BFB\uFF09",
    "dash.template.noReports": "\u8BE5\u6A21\u677F\u4E0D\u5305\u542B\u62A5\u8868\u3002",
    "dash.template.untitledReport": "\u672A\u547D\u540D\u62A5\u8868",
    "dash.template.readOnlyNote": "\u6A21\u677F\u53EA\u8BFB\uFF1A\u53EA\u5305\u542B\u8FDE\u63A5\u5360\u4F4D\u7B26\u3001\u53EA\u8BFB SQL\u3001\u5E03\u5C40\u548C\u4E3B\u9898\uFF0C\u4E0D\u5305\u542B\u51ED\u636E\u6216\u8FDE\u63A5\u5730\u5740\u3002\u5BFC\u5165\u540E\u4F1A\u65B0\u5EFA\u72EC\u7ACB\u526F\u672C\uFF0C\u53EF\u7EE7\u7EED\u7F16\u8F91\u3002",
    "dash.template.unmapped": "\u8BF7\u5148\u4E3A\u6240\u6709\u8FDE\u63A5\u5360\u4F4D\u7B26\u9009\u62E9\u672C\u673A\u8FDE\u63A5\u3002",
    "dash.template.importAction": "\u5BFC\u5165\u4E3A\u770B\u677F",
    "dash.template.importing": "\u5BFC\u5165\u4E2D\u2026",
    "dash.template.importDone": "\u5DF2\u5BFC\u5165\u770B\u677F\u300C{name}\u300D\u548C {reports} \u5F20\u62A5\u8868\u3002",
    "dash.template.errors.templateJson": "\u6A21\u677F\u4E0D\u662F\u6709\u6548\u7684 JSON\u3002",
    "dash.template.errors.templateShape": "\u770B\u677F\u6A21\u677F\u7ED3\u6784\u65E0\u6548\u3002",
    "dash.template.errors.templateFormat": "\u8FD9\u4E0D\u662F\u6570\u636E\u5E93\u5DE5\u4F5C\u53F0\u5BFC\u51FA\u7684\u770B\u677F\u6A21\u677F\uFF08format \u6807\u8BC6\u4E0D\u5339\u914D\uFF09\u3002",
    "dash.template.errors.templateVersion": "\u770B\u677F\u6A21\u677F\u7248\u672C\u4E0D\u53D7\u652F\u6301\uFF0C\u8BF7\u4F7F\u7528\u5F53\u524D\u7248\u672C\u7684\u6570\u636E\u5E93\u5DE5\u4F5C\u53F0\u5BFC\u51FA\u7684\u6A21\u677F\u3002",
    "dash.template.errors.templateTooLarge": "\u770B\u677F\u6A21\u677F\u5185\u5BB9\u8D85\u8FC7\u5141\u8BB8\u7684\u5927\u5C0F\u6216\u6570\u91CF\u4E0A\u9650\u3002",
    "dash.template.errors.templateConnectionMissing": "\u6A21\u677F\u4E2D\u7684\u62A5\u8868\u5F15\u7528\u4E86\u4E0D\u5B58\u5728\u7684\u8FDE\u63A5\u5360\u4F4D\u7B26\u3002",
    "dash.template.errors.templateReportMissing": "\u6A21\u677F\u4E2D\u7684\u770B\u677F\u7EC4\u4EF6\u5F15\u7528\u4E86\u4E0D\u5B58\u5728\u7684\u62A5\u8868\u3002",
    "chart.line": "\u6298\u7EBF\u56FE",
    "chart.area": "\u9762\u79EF\u56FE",
    "chart.bar": "\u67F1\u72B6\u56FE",
    "chart.combo": "\u67F1\u7EBF\u7EC4\u5408",
    "chart.stackedBar": "\u5806\u53E0\u67F1\u72B6\u56FE",
    "chart.stackedArea": "\u5806\u53E0\u9762\u79EF\u56FE",
    "chart.dualCombo": "\u53CC\u8F74\u7EC4\u5408",
    "chart.scatter": "\u6563\u70B9\u56FE",
    "chart.heatmap": "\u70ED\u529B\u56FE",
    "chart.histogram": "\u76F4\u65B9\u56FE",
    "chart.stat": "\u6307\u6807\u5361",
    "chart.gauge": "\u4EEA\u8868\u76D8",
    "chart.tank": "\u6DB2\u4F4D / \u50A8\u7F50\u56FE",
    "chart.sparkline": "Sparkline \u6307\u6807\u5361",
    "chart.pie": "\u997C\u56FE",
    "chart.donut": "\u73AF\u5F62\u56FE",
    "chart.alarmList": "\u544A\u8B66\u5217\u8868",
    "chart.stateTimeline": "\u72B6\u6001\u65F6\u95F4\u7EBF",
    "chart.table": "\u6570\u636E\u8868",
    "chart.empty": "\u67E5\u8BE2\u6210\u529F\uFF0C\u4F46\u6CA1\u6709\u8FD4\u56DE\u6570\u636E\u3002",
    "chart.noNumeric": "\u6CA1\u6709\u53EF\u7ED8\u56FE\u7684\u6570\u503C\u5217\uFF0C\u5DF2\u7528\u8868\u683C\u663E\u793A\u3002",
    "chart.aria": "\u67E5\u8BE2\u7ED3\u679C\u56FE\u8868",
    "chart.ariaDetailed": "\u56FE\u8868\uFF1A{series}\uFF0C\u5171 {points} \u4E2A\u6570\u636E\u70B9\u3002",
    "chart.dataTableCaption": "\u56FE\u8868\u5BF9\u5E94\u7684\u6570\u636E\u8868",
    "chart.tooSmall": "\u7A7A\u95F4\u8FC7\u5C0F\uFF0C\u62D6\u5927\u4E00\u4E9B\u67E5\u770B\u56FE\u8868\u3002",
    "chart.seriesCap": "\u6700\u591A\u7ED8\u5236 8 \u4E2A\u6570\u503C\u5217\u3002",
    "chart.gaugeEmpty": "\u6CA1\u6709\u53EF\u7528\u7684\u6570\u503C\uFF0C\u65E0\u6CD5\u7ED8\u5236\u4EEA\u8868\u76D8\u3002",
    "chart.gaugeAria": "\u4EEA\u8868\u76D8\uFF1A{name}\uFF0C\u5F53\u524D\u503C {value}{unit}",
    "chart.gaugeWarn": "\u9884\u8B66 \u2265 {value}",
    "chart.gaugeDanger": "\u544A\u8B66 \u2265 {value}",
    "chart.dualComboEmpty": "\u53CC\u8F74\u7EC4\u5408\u56FE\u81F3\u5C11\u9700\u8981\u4E24\u4E2A\u6570\u503C\u5217\uFF0C\u5DF2\u7528\u8868\u683C\u663E\u793A\u3002",
    "chart.dualComboAria": "\u53CC\u8F74\u7EC4\u5408\u56FE\uFF1A{series}\uFF0C\u5171 {points} \u4E2A\u6570\u636E\u70B9\uFF1B\u7B2C\u4E00\u9879\u4F7F\u7528\u5DE6\u8F74\uFF0C\u5176\u4F59\u4F7F\u7528\u53F3\u8F74\u3002",
    "chart.axisLeft": "\u5DE6\u8F74",
    "chart.axisRight": "\u53F3\u8F74",
    "chart.tankEmpty": "\u6CA1\u6709\u53EF\u7528\u7684\u6570\u503C\uFF0C\u65E0\u6CD5\u7ED8\u5236\u6DB2\u4F4D\u7F50\u56FE\u3002",
    "chart.tankAria": "\u6DB2\u4F4D\u7F50\u56FE\uFF1A{name}\uFF0C\u5F53\u524D\u503C {value}{unit}\uFF0C\u5360\u91CF\u7A0B {percent}%\u3002",
    "chart.pieEmpty": "\u9700\u8981\u5206\u7C7B\u5217\u548C\u6570\u503C\u5217\u624D\u80FD\u7ED8\u5236\u997C\u56FE\uFF0C\u5DF2\u7528\u8868\u683C\u663E\u793A\u3002",
    "chart.pieNoPositive": "\u6240\u6709\u6570\u503C\u90FD\u4E0D\u5927\u4E8E 0\uFF0C\u65E0\u6CD5\u7ED8\u5236\u5360\u6BD4\u3002",
    "chart.pieAria": "{type}\uFF1A{slices} \u4E2A\u5206\u7C7B\uFF0C\u5408\u8BA1 {total}\u3002",
    "chart.pieOther": "\u5176\u4ED6",
    "chart.pieShare": "\u5360\u6BD4",
    "chart.sparkEmpty": "\u6CA1\u6709\u53EF\u7528\u7684\u6570\u503C\uFF0C\u65E0\u6CD5\u7ED8\u5236\u8D8B\u52BF\u6307\u6807\u5361\u3002",
    "chart.sparkAria": "\u8D8B\u52BF\u6307\u6807\u5361\uFF1A{name}\uFF0C\u6700\u65B0\u503C {value}\uFF0C\u5171 {points} \u4E2A\u6570\u636E\u70B9\u3002",
    "chart.scatterEmpty": "\u9700\u8981 X \u548C Y \u4E24\u4E2A\u6570\u503C\u5217\u624D\u80FD\u7ED8\u5236\u6563\u70B9\u56FE\uFF0C\u5DF2\u7528\u8868\u683C\u663E\u793A\u3002",
    "chart.heatmapEmpty": "\u9700\u8981\u65F6\u95F4/\u5206\u7C7B\u5217\u548C\u4E00\u4E2A\u6570\u503C\u5217\u624D\u80FD\u7ED8\u5236\u70ED\u529B\u56FE\uFF0C\u5DF2\u7528\u8868\u683C\u663E\u793A\u3002",
    "chart.heatmapAria": "\u70ED\u529B\u56FE\uFF1A{series} \u884C\uFF0C{columns} \u5217\u3002",
    "chart.heatmapRange": "{min} \u2192 {max}",
    "chart.histogramEmpty": "\u6CA1\u6709\u53EF\u7528\u7684\u6570\u503C\u5217\uFF0C\u65E0\u6CD5\u7ED8\u5236\u76F4\u65B9\u56FE\uFF0C\u5DF2\u7528\u8868\u683C\u663E\u793A\u3002",
    "chart.histogramAria": "\u76F4\u65B9\u56FE\uFF1A{column}\uFF0C{count} \u4E2A\u6837\u672C\uFF0C\u8303\u56F4 {min} \u5230 {max}\u3002",
    "chart.histogramMeta": "{count} \u4E2A\u6837\u672C \xB7 {bins} \u4E2A\u5206\u7BB1",
    "chart.histogramRange": "\u533A\u95F4",
    "chart.histogramCount": "\u9891\u6B21",
    "chart.alarmAria": "\u544A\u8B66\u5217\u8868\uFF0C\u5171 {count} \u6761\u3002",
    "chart.alarmCount": "{count} \u6761\u544A\u8B66",
    "chart.alarmDanger": "\u4E25\u91CD {count}",
    "chart.alarmWarn": "\u9884\u8B66 {count}",
    "chart.alarmNoSeverity": "\u672A\u5206\u7EA7",
    "chart.alarmNoMessage": "\u65E0\u544A\u8B66\u5185\u5BB9",
    "chart.alarmTruncated": "\u4EC5\u663E\u793A\u6700\u65B0 {shown} \u6761\uFF0C\u5171 {total} \u6761\u3002",
    "chart.alarmTime": "\u65F6\u95F4",
    "chart.stateTimelineEmpty": "\u6CA1\u6709\u627E\u5230\u72B6\u6001\u5217\uFF0C\u8BF7\u5728\u62A5\u8868\u7F16\u8F91\u4E2D\u9009\u62E9\u72B6\u6001\u5217\uFF1B\u5F53\u524D\u5DF2\u7528\u8868\u683C\u663E\u793A\u3002",
    "chart.stateTimelineAria": "\u72B6\u6001\u65F6\u95F4\u7EBF\uFF1A{states} \u79CD\u72B6\u6001\uFF0C{segments} \u6BB5\u3002",
    "chart.stateUnknown": "\u672A\u77E5",
    "chart.stateStart": "\u5F00\u59CB",
    "chart.stateEnd": "\u7ED3\u675F",
    "chart.state": "\u72B6\u6001",
    "chart.duration": "\u6301\u7EED\u65F6\u957F",
    "chart.statEmpty": "\u6682\u65E0\u6570\u503C\u53EF\u663E\u793A\u3002",
    "chart.loading": "\u67E5\u8BE2\u4E2D\u2026",
    "chart.retry": "\u91CD\u65B0\u67E5\u8BE2",
    "chart.error": "\u67E5\u8BE2\u5931\u8D25",
    "chart.refreshFailed": "\u5237\u65B0\u5931\u8D25\uFF0C\u663E\u793A\u4E0A\u6B21\u7ED3\u679C\uFF1A{message}",
    "chart.rowMeta": "{rows} \u884C"
  };
  var en = {
    panel: "Database Studio",
    title: "Database Studio",
    subtitle: "Connect time-series databases, query with AI, and build dashboards by dragging reports.",
    "tab.dashboards": "Dashboards",
    "tab.reports": "Reports",
    "tab.connections": "Connections",
    "tab.thingModels": "Thing models",
    "tm.title": "Thing models",
    "tm.subtitle": "Configure a thing-model OpenAPI source, transform its response into fixed fields, and sync it into the code dictionary. Model and property codes in reports will show Chinese names automatically.",
    "tm.add": "Add thing-model source",
    "tm.addTitle": "Add thing-model source",
    "tm.editTitle": "Edit thing-model source",
    "tm.copy": "Duplicate thing-model source",
    "tm.copyTitle": "Duplicate thing-model source",
    "tm.copyHint": "Copied the thing-model source \u201C{name}\u201D. Edit the copy and save it as a new source; the original stays unchanged.",
    "tm.copyHintSecret": "Copied the configuration and saved key from \u201C{name}\u201D. Enter a new key to replace the copy\u2019s key, or keep it as is; the original stays unchanged.",
    "tm.back": "Back to thing-model sources",
    "tm.editorSubtitle": "Test the fetch and canonical conversion first, then save. After saving, sync the result into the code dictionary of any data connection.",
    "tm.emptyTitle": "No thing-model source yet",
    "tm.emptyDesc": "Enter the thing-model OpenAPI address, key and response mapping. Test the fetch to generate a code dictionary.",
    "tm.emptyCta": "Add the first thing-model source",
    "tm.sourcesTitle": "Thing-model sources",
    "tm.sourcesSubtitle": "Define the endpoint, authentication, pagination and response transform. One source can be reused by multiple time-series connections.",
    "tm.formIntro": "Requests are sent by the plugin host. The key is stored only in the DSH credential store; prefer HTTPS.",
    "tm.test": "Test and preview",
    "tm.testing": "Fetching\u2026",
    "tm.save": "Save thing-model source",
    "tm.savedMessage": "Thing-model source \u201C{name}\u201D saved.",
    "tm.deletedMessage": "Thing-model source deleted. Synced code dictionaries are kept.",
    "tm.confirmDeleteYes": "Confirm delete",
    "tm.unsavedConfirm": "Discard the unsaved thing-model source changes?",
    "tm.testOk": "Fetch succeeded ({ms} ms, {pages} pages)",
    "tm.testDetail": "{models} models \xB7 {properties} properties",
    "tm.testEmpty": "The endpoint returned success but no thing-model data.",
    "tm.testFailed": "Fetch or conversion failed",
    "tm.previewTitle": "Fixed-field preview",
    "tm.previewModel": "Thing model",
    "tm.previewCode": "Code",
    "tm.previewProperty": "Property",
    "tm.previewUnit": "Unit",
    "tm.previewDataType": "Data type",
    "tm.previewAccessMode": "Access mode",
    "tm.previewCap": "Showing the first {shown} preview rows; sync reads all data.",
    "tm.field.name": "Source name",
    "tm.field.namePlaceholder": "For example: Device thing-model OpenAPI",
    "tm.field.authType": "Authentication",
    "tm.field.auth.none": "None",
    "tm.field.auth.bearer": "Bearer token",
    "tm.field.auth.apiKeyHeader": "API key header",
    "tm.field.auth.apiKeyQuery": "API key query parameter",
    "tm.field.baseUrl": "API base URL",
    "tm.field.baseUrlPlaceholder": "https://iot.example.com",
    "tm.field.baseUrlHelp": "Enter only the HTTP(S) base URL, optionally with a shared path prefix. Put the full endpoint path below.",
    "tm.field.headerName": "API key header name",
    "tm.field.headerNameHelp": "For example X-API-Key or Authorization.",
    "tm.field.queryName": "API key query parameter",
    "tm.field.queryNameHelp": "Appended as ?api_key=... Query parameters may appear in access logs, so prefer a header.",
    "tm.field.apiKey": "OpenAPI key",
    "tm.field.apiKeyPlaceholder": "Enter the OpenAPI key",
    "tm.field.apiKeyKeep": "A key is saved; leave blank to keep it",
    "tm.field.apiKeyHelp": "Stored only in the DSH credential store and used by the host. It is never sent back to the page or written to the state database.",
    "tm.field.showKey": "Show key",
    "tm.field.hideKey": "Hide key",
    "tm.field.clearApiKey": "Clear the saved key",
    "tm.field.secretSaved": "A key is saved for this source.",
    "tm.section.request": "Fetch endpoint",
    "tm.field.method": "HTTP method",
    "tm.field.path": "Endpoint path",
    "tm.field.pathPlaceholder": "/v1/thing-models",
    "tm.field.pathHelp": "Start after the API base URL, for example /v1/thing-models. Do not put the query string in the path.",
    "tm.field.headers": "Fixed request headers",
    "tm.field.headersHelp": "One name=value pair per line. Do not put the API key here.",
    "tm.field.headersPlaceholder": "X-Tenant-Id=123",
    "tm.field.query": "Fixed query parameters",
    "tm.field.queryHelp": "One name=value pair per line. Pagination parameters are appended by the pagination settings below.",
    "tm.field.queryPlaceholder": "projectId=abc",
    "tm.field.timeoutMs": "Timeout (ms)",
    "tm.field.timeoutHelp": "1,000\u201330,000 ms.",
    "tm.field.body": "JSON request body",
    "tm.field.bodyHelp": "POST only. Must be valid JSON; leave blank to send no body.",
    "tm.field.bodyPlaceholder": '{\n  "projectId": "abc"\n}',
    "tm.field.entryError": "Line {line} must use name=value.",
    "tm.section.pagination": "Pagination",
    "tm.field.paginationMode": "Pagination mode",
    "tm.field.pagination.none": "No pagination (one request only)",
    "tm.field.pagination.page": "Page number",
    "tm.field.pagination.cursor": "Cursor",
    "tm.field.paginationIntro": "Use the exact query-parameter names from your API documentation. The plugin adds their values to the request URL. Maximum request pages is only a read limit inside the plugin and is never sent to the API.",
    "tm.field.paginationPageExample": "Example: first page 1, page parameter page, page-size parameter pageSize, page size 100 \u2192 requests ?page=1&pageSize=100, then ?page=2&pageSize=100, \u2026",
    "tm.field.paginationCursorExample": "Example: cursor parameter cursor \u2192 the first request has no cursor (?pageSize=100); later requests read the next cursor from the response and send ?pageSize=100&cursor=<the cursor from the previous page>.",
    "tm.field.itemsPath": "Model array path",
    "tm.field.itemsPathHelp": "Dot path to the model array in the response JSON, for example data.items. It also detects whether another page exists.",
    "tm.field.pageParam": "Page parameter",
    "tm.field.pageParamHelp": "Query-parameter name for the page number. If the API uses ?page=2, enter page.",
    "tm.field.pageSizeParam": "Page-size parameter",
    "tm.field.pageSizeParamHelp": "Query-parameter name for page size. If the API uses ?size=100, enter size. Sent in both page and cursor modes; leave it blank in cursor mode to omit the page-size parameter.",
    "tm.field.pageStart": "First page",
    "tm.field.pageStartHelp": "The API's first page number. Most APIs start at 1; some start at 0. It only sets where pagination begins, not the total number of pages.",
    "tm.field.pageSize": "Page size",
    "tm.field.pageSizeHelp": "Number of models to request on each page, for example 100. This is the value sent under the page-size parameter name; the API's actual response count still takes precedence.",
    "tm.field.totalPath": "Total-count path",
    "tm.field.totalPathHelp": "Optional for page-number pagination. Path in the response JSON to the total count, for example data.total. Fetching stops once that many rows have been read.",
    "tm.field.cursorParam": "Cursor parameter",
    "tm.field.cursorParamHelp": "Query-parameter name for the cursor. If the API uses ?cursor=abc, enter cursor. The first request has no cursor; later requests pass back the next cursor from the previous response unchanged. This is not the cursor value.",
    "tm.field.cursorPath": "Next-cursor path",
    "tm.field.cursorPathHelp": "Path in the response JSON where the next cursor is returned, for example data.nextCursor. This is a path, not a URL parameter name or cursor value. An empty cursor means the last page.",
    "tm.field.hasMorePath": "hasMore field path (optional)",
    "tm.field.hasMorePathHelp": "Path to the boolean \u201Cmore pages\u201D field in the response JSON, for example data.hasMore. false stops pagination; true without a next cursor is an error to avoid missing pages.",
    "tm.field.maxPages": "Maximum request pages (read limit)",
    "tm.field.maxPagesHelp": "Caps how many pages the plugin requests; it is never sent to the API. Range 1\u201350. For example, 100 per page with a maximum of 20 pages reads at most about 2,000 models. If another page exists after the limit, the fetch fails instead of syncing a partial result.",
    "tm.section.transform": "Response transform",
    "tm.field.transformMode": "Transform mode",
    "tm.field.transform.mapping": "Field mapping",
    "tm.field.transform.jsonata": "JSONata script",
    "tm.field.mappingHelp": "Paths are relative to a model object; property fields are relative to a property object. Dot paths, array indexes and quoted field names are supported.",
    "tm.field.map.modelCode": "Model code field",
    "tm.field.map.modelName": "Model name field",
    "tm.field.map.properties": "Properties field",
    "tm.field.map.propertyCode": "Property code field",
    "tm.field.map.propertyName": "Property name field",
    "tm.field.map.unit": "Unit field",
    "tm.field.map.dataType": "Data-type field",
    "tm.field.map.accessMode": "Access-mode field",
    "tm.field.map.description": "Description field",
    "tm.field.map.optional": "optional",
    "tm.field.map.pathPlaceholder": "e.g. code",
    "tm.field.map.optionalPlaceholder": "Leave blank to omit",
    "tm.field.script": "JSONata expression",
    "tm.field.scriptHelp": "Input is the raw API response. Output must match the fixed shape: thingModels is an array of objects with thingModelCode, thingModelName and properties; each property has propertyCode, propertyName and optional unit, dataType, accessMode and description. The script runs in a worker thread without network or file access.",
    "tm.field.scriptPlaceholder": '{\n  "thingModels": [ $map(data.items, function($m) { ... }) ]\n}',
    "tm.field.scriptExample": "Fill example",
    "tm.sourceMeta.request": "Request",
    "tm.sourceMeta.pagination": "Pagination",
    "tm.sourceMeta.mapping": "Transform",
    "tm.sourceMeta.secret": "Key",
    "tm.sourceMeta.updated": "Updated",
    "tm.secretSaved": "Key saved",
    "tm.secretMissing": "No key saved",
    "tm.dict.title": "Code dictionary",
    "tm.dict.subtitle": "Synced and manually entered Chinese model and property names are stored per data connection; manual entries take precedence over synced ones. thing_model_code and property_code columns show the Chinese name by default, and the translated column names can be customized; hover a result-table cell to see the raw code.",
    "tm.dict.modelColumns": "Model code columns",
    "tm.dict.propertyColumns": "Property code columns",
    "tm.dict.columnsHelp": "Separate multiple column names with commas or newlines (case-insensitive). Leave blank to skip translating that column type.",
    "tm.dict.saveColumns": "Save columns",
    "tm.dict.savingColumns": "Saving\u2026",
    "tm.dict.columnsSaved": "Saved translation column names for \u201C{connection}\u201D.",
    "tm.dict.connectionEmpty": "No data connection yet. Add one on the Connections tab.",
    "tm.dict.noSources": "Add a thing-model source before syncing.",
    "tm.dict.empty": "No thing-model dictionary has been synced. You can also add models and properties manually.",
    "tm.dict.sourceValue": "Source: {source}{status}",
    "tm.dict.sourceMissing": "source deleted",
    "tm.dict.manualOnly": "Manual entries",
    "tm.dict.syncSource": "Thing-model source",
    "tm.dict.sync": "Sync to dictionary",
    "tm.dict.syncing": "Syncing\u2026",
    "tm.dict.syncConfirm": "Replace the synced code dictionary of \u201C{connection}\u201D with the thing models from \u201C{source}\u201D? Manual entries are kept.",
    "tm.dict.syncConfirmNew": "Fetch thing models from \u201C{source}\u201D and write the code dictionary for \u201C{connection}\u201D?",
    "tm.dict.syncDone": "Synced {models} models and {properties} properties to \u201C{connection}\u201D.",
    "tm.dict.modelCount": "Models",
    "tm.dict.propertyCount": "Properties",
    "tm.dict.syncedAt": "Synced at",
    "tm.dict.view": "View dictionary",
    "tm.dict.hide": "Hide dictionary",
    "tm.dict.clear": "Clear dictionary",
    "tm.dict.confirmClear": "Clear the code dictionary of \u201C{connection}\u201D including manual entries?",
    "tm.dict.cleared": "The code dictionary of \u201C{connection}\u201D was cleared.",
    "tm.dict.detailTitle": "Dictionary details",
    "tm.dict.modelName": "Model name",
    "tm.dict.propertyName": "Property name",
    "tm.dict.unit": "Unit",
    "tm.dict.dataType": "Data type",
    "tm.dict.accessMode": "Access mode",
    "tm.dict.truncated": "Showing the first 240 rows; sync again to refresh the complete dictionary.",
    "tm.dict.manualTitle": "Manual entries",
    "tm.dict.manualEmpty": "No manual entries yet. Add models and properties manually in addition to syncing.",
    "tm.dict.addManualModel": "Add model",
    "tm.dict.addManualProperty": "Add property",
    "tm.dict.manualAddModelTitle": "Add manual model",
    "tm.dict.manualEditModelTitle": "Edit manual model",
    "tm.dict.manualAddPropertyTitle": "Add manual property",
    "tm.dict.manualEditPropertyTitle": "Edit manual property",
    "tm.dict.manualModelCode": "Model code",
    "tm.dict.manualModelName": "Model display name",
    "tm.dict.manualPropertyModel": "Model",
    "tm.dict.manualPropertyCode": "Property code",
    "tm.dict.manualPropertyName": "Property display name",
    "tm.dict.manualUnit": "Unit",
    "tm.dict.manualDataType": "Data type",
    "tm.dict.manualAccessMode": "Access mode",
    "tm.dict.manualDescription": "Description",
    "tm.dict.savingManual": "Saving\u2026",
    "tm.dict.manualSaved": "Saved the manual entry for \u201C{connection}\u201D.",
    "tm.dict.manualDeleted": "Deleted the manual entry for \u201C{connection}\u201D.",
    "tm.dict.showMoreModels": "Show more models ({count} remaining)",
    "tm.dict.manualDeleteConfirm": "Delete the manual entry \u201C{name}\u201D for \u201C{connection}\u201D?",
    "tm.dict.originManual": "Manual",
    "tm.dict.originOverride": "Manual override",
    loading: "Loading Database Studio\u2026",
    loadFailed: "Could not load Database Studio",
    retry: "Retry",
    refresh: "Refresh",
    refreshing: "Refreshing\u2026",
    back: "Back",
    cancel: "Cancel",
    close: "Close",
    delete: "Delete",
    edit: "Edit",
    add: "Add",
    save: "Save",
    saving: "Saving\u2026",
    saved: "Saved",
    unknown: "Unknown",
    "common.retry": "Retry",
    "common.close": "Close",
    "copy.suffix": " (copy)",
    "copy.suffixNumbered": " (copy {n})",
    "conn.title": "Connections",
    "conn.subtitle": "Configure read access to TDengine 3.x or InfluxDB 3. Passwords and tokens stay in the DSH credential store.",
    "conn.add": "Add connection",
    "conn.refresh": "Refresh connections",
    "conn.emptyTitle": "Connect a time-series database",
    "conn.emptyDesc": "Set the address and database. The AI can then query it with tools, and reports can read from it too; TDengine connections may also set a default super table.",
    "conn.emptyCta": "Add the first connection",
    "conn.kind.tdengine": "TDengine 3.x",
    "conn.kind.influxdb3": "InfluxDB 3",
    "conn.test": "Test connection",
    "conn.testing": "Testing\u2026",
    "conn.testOk": "Connection works ({ms} ms)",
    "conn.testFailed": "Test failed",
    "conn.testDetailTd": 'Default super table "{table}" is reachable ({fields} fields).',
    "conn.testDetailTdDb": 'Database "{database}" is reachable.',
    "conn.testDetailInflux": 'Database "{database}" is reachable.',
    "conn.editTitle": "Edit connection",
    "conn.addTitle": "Add connection",
    "conn.copy": "Duplicate connection",
    "conn.copyTitle": "Duplicate connection",
    "conn.copyHint": "Copied the configuration and saved credential from \u201C{name}\u201D. Edit the copy and save it as a new connection; the original stays unchanged.",
    "conn.copyHintPlain": "Copied the connection configuration from \u201C{name}\u201D. Edit the copy and save it as a new connection; the original stays unchanged.",
    "conn.back": "Back to connections",
    "conn.field.name": "Connection name",
    "conn.field.namePlaceholder": "e.g. Factory meter production",
    "conn.field.kind": "Database type",
    "conn.field.url": "Connection address",
    "conn.field.urlPlaceholderTd": "http://127.0.0.1:6041",
    "conn.field.urlPlaceholderInflux": "http://127.0.0.1:8181",
    "conn.field.urlHelp": "Enter the HTTP(S) base address without /rest/sql or /api/v3/query_sql; those suffixes are removed if present.",
    "conn.field.database": "Database name",
    "conn.field.databasePlaceholderTd": "e.g. demo",
    "conn.field.databasePlaceholderInflux": "e.g. metrics",
    "conn.field.superTable": "Default super table (optional)",
    "conn.field.superTablePlaceholder": "e.g. meters; leave blank for none",
    "conn.field.superTableHelp": "TDengine connections reach the whole database and can query any super table; the default super table is only the first choice when the AI describes structure or recommends reports.",
    "conn.field.username": "Username",
    "conn.field.usernamePlaceholder": "root",
    "conn.field.usernameHelp": "Used by TDengine only; use a read-only account if possible.",
    "conn.insecureWarning": "This address uses plain HTTP. Passwords/tokens and query data travel unencrypted. Use HTTPS for non-local deployments.",
    "conn.insecureConfirm": "This non-local HTTP address will send passwords/tokens and query data unencrypted. Save anyway?",
    "conn.field.kindFixed": "The database type of a saved connection cannot be changed.",
    "conn.field.showPassword": "Show password or token",
    "conn.field.hidePassword": "Hide password or token",
    "conn.field.password": "Password",
    "conn.field.token": "Token",
    "conn.field.secretKeep": "Saved credential \u2014 leave blank to keep it",
    "conn.field.passwordPlaceholder": "Enter password",
    "conn.field.tokenPlaceholder": "Bearer token; leave blank when auth is disabled",
    "conn.field.secretHelp": "Stored only in the DSH credential store. It never returns to the page or reaches the AI tools.",
    "conn.field.clearSecret": "Remove the saved credential",
    "conn.save": "Save connection",
    "conn.savedMessage": 'Connection "{name}" was saved.',
    "conn.deletedMessage": "Connection deleted.",
    "conn.confirmDelete": "Confirm delete",
    "conn.meta.database": "Database",
    "conn.meta.superTable": "Default super table",
    "conn.meta.username": "Username",
    "conn.meta.address": "Address",
    "conn.meta.secretSaved": "Credential saved",
    "conn.meta.noSecret": "No credential saved",
    "conn.kindHelp": "TDengine 3.x uses the taosAdapter REST API (default port 6041), connects at the database level, and takes an optional default super table; InfluxDB 3 uses /api/v3/query_sql (default port 8181).",
    "conn.validation.name": "Enter a connection name.",
    "conn.validation.url": "Enter a connection address.",
    "conn.validation.database": "Enter a database name.",
    "conn.validation.username": "Enter a username.",
    "conn.unsavedConfirm": "Discard the unsaved connection changes?",
    "reports.title": "Reports",
    "reports.subtitle": "Save read-only SQL and chart settings. Saved reports appear in the report drawer while editing a dashboard.",
    "reports.new": "New report",
    "reports.refresh": "Refresh reports",
    "reports.advisor.action": "AI report suggestions",
    "reports.advisor.hint": "Ask the AI to suggest reports from the selected connection's table structure and data profile, with reasons why they fit.",
    "reports.advisor.title": "Ask the AI for report suggestions",
    "reports.advisor.desc": "Each send starts a new AI conversation that uses the /db-report-advisor skill on the selected connection.",
    "reports.advisor.connection": "Target connection",
    "reports.advisor.tables": "Tables to analyze (optional)",
    "reports.advisor.tablesTd": "Super tables to analyze (optional)",
    "reports.advisor.tablesHelp": "Leave empty to let the AI choose; select tables from the database to scope the recommendations (up to {max}).",
    "reports.advisor.tablesHelpTd": "Leave empty to let the AI choose; select super tables from the database to scope the recommendations (up to {max}).",
    "reports.advisor.tablesLoading": "Loading tables\u2026",
    "reports.advisor.tablesEmpty": "No user tables found in this database.",
    "reports.advisor.tablesEmptyTd": "No super tables found in this database.",
    "reports.advisor.tablesError": "Failed to load tables: {message} (you can still send and let the AI choose).",
    "reports.advisor.tablesSearch": "Search tables\u2026",
    "reports.advisor.tablesNoMatch": "No matching tables.",
    "reports.advisor.tablesTruncated": "Many tables found; showing the first {count}. Use the search to filter.",
    "reports.advisor.tablesSelected": "{count} selected",
    "reports.advisor.tablesClear": "Clear",
    "reports.advisor.superTableHint": 'This connection has default super table "{name}", selected by default; untick it or add other super tables.',
    "reports.advisor.note": "Extra instructions (optional)",
    "reports.advisor.notePlaceholder": "e.g. focus on voltage trends and alarms",
    "reports.advisor.send": "Send to AI conversation",
    "reports.advisor.sending": "Sending\u2026",
    "reports.advisor.prompt": '/{skill} Please recommend suitable reports for the Database Studio connection "{name}" (id {connectionId}, {kind}, database {database}), and explain why each recommendation fits.',
    "reports.advisor.promptTables": "Scope the analysis and recommendations to these tables: {tables}.",
    "reports.advisor.tablesSeparator": ", ",
    "reports.advisor.promptNote": "Extra requirements: {note}",
    "reports.advisor.sent": 'Sent the suggestion request in a new AI conversation for "{name}"; open that conversation if it did not switch automatically.',
    "reports.advisor.noSession": "No AI conversation session is open. Open or start a session, then try again.",
    "reports.advisor.detail": "(details: {detail})",
    "reports.advisor.unavailable": "This host cannot send conversation messages from the page; type /db-report-advisor in the AI conversation instead.",
    "reports.advisor.failed": "Sending failed: {message}",
    "reports.searchPlaceholder": "Search name, description, or SQL\u2026",
    "reports.filter.allConnections": "All connections",
    "reports.filter.allChartTypes": "All chart types",
    "reports.filter.count": "Showing {shown} of {total} reports",
    "reports.filter.clear": "Clear filters",
    "reports.filter.emptyTitle": "No matching reports",
    "reports.filter.emptyDesc": "Try another keyword, or clear the filters to see all reports.",
    "reports.sort.label": "Sort",
    "reports.sort.recent": "Recently updated",
    "reports.sort.name": "Name",
    "reports.emptyTitle": "No reports yet",
    "reports.emptyDesc": "Save one SQL query as a line chart, bar chart, stat, or table. You can then drag it into a dashboard.",
    "reports.emptyCta": "Create the first report",
    "reports.emptyNoConn": "Add a data connection before creating a report.",
    "reports.goConnections": "Add a connection",
    "reports.editTitle": "Edit report",
    "reports.newTitle": "New report",
    "reports.back": "Back to reports",
    "reports.field.name": "Report name",
    "reports.field.namePlaceholder": "e.g. Average temperature by workshop",
    "reports.field.description": "Description",
    "reports.field.descriptionPlaceholder": "Optional: what this report shows",
    "reports.field.connection": "Data connection",
    "reports.field.connectionPlaceholder": "Choose a data connection",
    "reports.field.chartType": "Chart type",
    "reports.field.sql": "Read-only SQL",
    "reports.field.sqlHelp": "One read-only statement (SELECT / WITH / SHOW / DESCRIBE) is allowed. TDengine connects at the database level and can query any super or child table in it. Bound time-series queries with a WHERE time condition (TDengine: WHERE ts >= NOW() - 24h; InfluxDB 3: WHERE time >= now() - INTERVAL '24 hours'): queries with neither a time condition nor a top-level LIMIT are rejected, LIMIT-only queries get a missing-time-range warning, each query times out after 20 seconds, and template placeholders such as {{start}} are rejected. Use relative time expressions for reports that refresh. Reports placed on a dashboard may instead use the controlled macros {{range}} (range start, e.g. WHERE ts >= {{range}}) and {{bucket}} (bucket width, e.g. INTERVAL({{bucket}}) / date_bin({{bucket}}, time)), expanded from the dashboard time range; previews expand with the last 24 hours. This is an application check, not table-scope, JOIN or subquery isolation; use a least-privilege read-only database account.",
    "reports.field.sqlPlaceholderTd": "SELECT _wstart AS ts, AVG(temp) AS avg_temp\nFROM meters\nWHERE ts >= NOW() - 24h\nINTERVAL(1h)\nORDER BY ts",
    "reports.field.sqlPlaceholderInflux": "SELECT date_bin(INTERVAL '1 hour', time) AS ts, avg(value) AS avg_value\nFROM cpu\nWHERE time >= now() - INTERVAL '24 hours'\nGROUP BY 1\nORDER BY 1",
    "reports.field.xField": "X / time column",
    "reports.field.yFields": "Numeric columns",
    "reports.field.auto": "Infer automatically",
    "reports.field.autoHint": "Will use: {field}",
    "reports.field.yHelp": "Tick the numeric columns to draw. Run a preview first if you want suggestions.",
    "reports.field.yNoPreview": "Run a preview to list the available numeric columns.",
    "reports.field.statValue": "Value column",
    "reports.field.gaugeValue": "Gauge value column",
    "reports.field.tankValue": "Tank value column",
    "reports.field.pieCategory": "Category column",
    "reports.field.pieValue": "Share value column",
    "reports.field.sparkValue": "Trend value column",
    "reports.field.sparkHelp": "Choose a time/category column and a trend value column; the card shows the latest value with a compact time-ordered sparkline.",
    "reports.field.gaugeRange": "Range and thresholds",
    "reports.field.gaugeMin": "Minimum",
    "reports.field.gaugeMax": "Maximum",
    "reports.field.gaugeWarn": "Warning threshold",
    "reports.field.gaugeDanger": "Danger threshold",
    "reports.field.gaugeUnit": "Unit",
    "reports.field.gaugeHelp": "Leave a threshold empty to disable it. Range and thresholds use the numeric value returned by the query.",
    "reports.field.comboHelp": "The first numeric column becomes bars; the remaining columns become lines. Useful for quantity plus rate or cumulative values.",
    "reports.field.dualComboHelp": "The first numeric column uses the left axis as bars; the remaining numeric columns use the right axis as lines. Select at least two numeric columns.",
    "reports.field.scatterX": "X numeric column",
    "reports.field.seriesField": "Row category column (device / point)",
    "reports.field.heatmapValue": "Heat value column",
    "reports.field.heatmapFields": "Heatmap field mapping",
    "reports.field.heatmapHelp": "Use X as columns (usually time), a category column as rows, and one numeric column for color intensity. Multiple values in one cell are averaged.",
    "reports.field.histogramValue": "Histogram value column",
    "reports.field.histogramBins": "Bin count",
    "reports.field.histogramFields": "Histogram settings",
    "reports.field.histogramHelp": "Choose one numeric column and count values into equal-width bins. Bin count ranges from 3 to 40 and defaults to 12.",
    "reports.field.scatterHelp": "Choose a numeric X column and tick one or more numeric Y columns; each Y column becomes a colored scatter series.",
    "reports.field.pieHelp": "Choose one category column and one numeric column; slices show each category share of positive totals. The top 8 are shown and the rest are grouped as Other.",
    "reports.field.severityField": "Alarm severity column",
    "reports.field.messageField": "Alarm message column",
    "reports.field.alarmFields": "Alarm field mapping",
    "reports.field.alarmHelp": "Shows alarms newest first. Common severity text such as critical, warning, alarm or fault is colored automatically. Leave the severity field empty to infer it from common column names.",
    "reports.field.stateField": "State column",
    "reports.field.stateFields": "State timeline field mapping",
    "reports.field.stateHelp": "Draws consecutive states from the state column as a timeline. Common state text such as running, fault, idle or offline is colored automatically; leave it empty to infer from common column names.",
    "reports.validation.gaugeRange": "The range maximum must be greater than the minimum.",
    "reports.validation.gaugeNumber": "Range minimum, maximum and thresholds must be numbers.",
    "reports.validation.histogramBins": "The histogram bin count must be an integer from 3 to 40.",
    "reports.preview": "Run preview",
    "reports.previewing": "Querying\u2026",
    "reports.previewTitle": "Query preview",
    "reports.previewEmpty": "Run a query to preview real data here.",
    "reports.previewMeta": "{rows} rows \xB7 {ms} ms",
    "reports.previewTruncated": "Only the first {rows} rows are shown.",
    "reports.previewStale": "The SQL changed. This is the previous preview; run it again.",
    "reports.previewWarnings": "Query notes",
    "reports.suggestions.title": "AI suggestions (pending)",
    "reports.suggestions.help": "Reports suggested by the AI from the table structure and data profile; real chart previews are rendered from live query results and nothing is saved until you confirm.",
    "reports.suggestions.accept": "Save as report",
    "reports.suggestions.dismiss": "Dismiss",
    "reports.suggestions.clear": "Dismiss all",
    "reports.suggestions.clearConfirm": "Dismiss all {count} AI suggestions?",
    "reports.suggestions.previewing": "Loading chart\u2026",
    "reports.suggestions.previewError": "Could not load the chart preview: {message}",
    "reports.suggestions.pendingTag": "Pending",
    "reports.suggestions.accepted": 'Saved "{name}" as a report.',
    "reports.suggestions.dismissed": "Suggestion dismissed.",
    "reports.suggestions.cleared": "Dismissed {count} AI suggestions.",
    "reports.turnTail.title": "AI generated {count} report suggestions",
    "reports.turnTail.hint": "Review the charts and confirm them in Database Studio \u2192 Reports \u2192 AI suggestions (pending).",
    "reports.turnTail.action": "View AI suggestions",
    "reports.save": "Save report",
    "reports.savedMessage": 'Report "{name}" was saved.',
    "reports.deletedMessage": "Report deleted.",
    "reports.deletedWithWidgets": "Report deleted and removed from {count} dashboard widgets.",
    "reports.deleteUsage": "This report is used by {widgets} widgets across {dashboards} dashboards. Deleting it will also remove those widgets.",
    "reports.deleteUsageNone": "This cannot be undone.",
    "reports.validation.name": "Enter a report name.",
    "reports.validation.connection": "Choose a data connection.",
    "reports.validation.sql": "Enter SQL for the report.",
    "reports.unsavedConfirm": "Discard the unsaved report changes?",
    "reports.connectionMissing": "Data connection deleted",
    "reports.noDescription": "No description",
    "reports.sqlReadOnly": "Read-only SQL",
    "reports.usageShort": "Used in {count} dashboards",
    "reports.delete": "Delete",
    "reports.confirmDelete": "Confirm delete",
    "reports.noConnectionsTitle": "Connect a time-series database first",
    "reports.noConnectionsDesc": "Reports read from configured connections. Add one, then come back to create a report.",
    "dash.title": "Dashboards",
    "dash.subtitle": "Drag real reports from the drawer, reorder them, and resize them into an on-demand dashboard.",
    "dash.theme": "Dashboard style",
    "dash.themeClassic": "Classic light",
    "dash.themeCockpit": "Cockpit \xB7 midnight aurora",
    "dash.themeCockpitGroup": "Cockpit styles",
    "dash.themeCockpitFrost": "Cockpit \xB7 ice-blue aurora",
    "dash.themeCockpitDeep": "Cockpit \xB7 deep-sea aurora",
    "dash.themeCockpitMist": "Cockpit \xB7 misty-blue aurora",
    "dash.themeCockpitGalaxy": "Cockpit \xB7 starlit aurora",
    "dash.themePresetGroup": "Built-in styles",
    "dash.themePreset.sea": "Sea salt blue",
    "dash.themePreset.forest": "Pine green",
    "dash.themePreset.amber": "Amber glow",
    "dash.themePreset.violet": "Wisteria mist",
    "dash.themeCustomGroup": "Advanced customization",
    "dash.themeCustom": "Custom colors \xB7 light",
    "dash.themeAccent": "Accent color",
    "dash.themePalette": "Series palette",
    "dash.themePalette.balanced": "Balanced",
    "dash.themePalette.cool": "Cool",
    "dash.themePalette.warm": "Warm",
    "dash.themePalette.contrast": "High contrast",
    "dash.themePalettePreview": "Read-only preview: these 8 swatches show the selected palette\u2019s color order. Within one chart, data series (for example, a line) take colors in order: series 1 uses swatch 1, series 2 uses swatch 2, and so on. Each chart restarts at swatch 1, and swatches cannot be clicked individually.",
    "dash.themePaletteExample": "Example: a line chart with two columns, Current and Voltage, uses swatch 1 for Current and swatch 2 for Voltage.",
    "dash.themePalettePreviewAria": "Series palette color order: {colors}",
    "dash.themePaletteSwatchTitle": "Series {index} \xB7 {color}",
    "dash.themeAccentHint": "Use #RGB or #RRGGBB. The accent must be readable on the light surface and as a background for white text, with contrast of at least 4.5:1.",
    "dash.themeAccentInvalid": "Invalid color format. The default accent {color} will be used when saving.",
    "dash.themeAccentLowContrast": "Contrast is {ratio}:1, below 4.5:1. The default accent {color} will be used when saving.",
    "dash.themeAccentOk": "Contrast {ratio}:1 \u2014 passes.",
    "dash.themeCustomHelp": "Custom colors apply only to the dashboard content area. Success, warning, error, and normal state colors stay fixed. Invalid accent or palette values fall back automatically.",
    "cockpit.source": "Data source",
    "cockpit.live": "Live link active",
    "dash.new": "New dashboard",
    "dash.selectLabel": "Choose dashboard",
    "dash.namePlaceholder": "Dashboard name",
    "dash.descPlaceholder": "Dashboard description (optional)",
    "dash.edit": "Edit dashboard",
    "dash.done": "Finish and save",
    "dash.saving": "Saving\u2026",
    "dash.cancel": "Discard changes",
    "dash.delete": "Delete dashboard",
    "dash.confirmDelete": "Confirm delete dashboard",
    "dash.emptyTitle": "No dashboards yet",
    "dash.emptyDesc": "Create a dashboard, drag saved reports into it, and refresh when you need the latest data.",
    "dash.emptyCta": "Create the first dashboard",
    "dash.noReportsTitle": "No reports to drag in yet",
    "dash.noReportsDesc": "Save a chart in Reports first, then come back and drag it into the dashboard.",
    "dash.goReports": "Create a report",
    "dash.paletteTitle": "Report drawer",
    "dash.paletteHelp": "Drag a report into the canvas, or click + to add it.",
    "dash.paletteSearchPlaceholder": "Search reports\u2026",
    "dash.paletteNoMatch": "No matching reports.",
    "dash.dragHint": "Drag a report from the drawer onto an empty grid cell to place it there. Drag any widget onto empty grid space to move it, or onto another card to swap positions. Resize from the lower-right corner or with the arrow keys; focus the upper-left handle and use the arrow keys to swap with a neighbor.",
    "dash.swapShort": "Drop to swap",
    "dash.dropHint": "Drop a report here",
    "dash.dropHintEdit": "Drag a report here",
    "dash.dropAtEnd": "Release to append at the end",
    "dash.emptyView": "This dashboard is empty. Click Edit dashboard and drag a report in.",
    "dash.widgetMissingReport": "This report was deleted. Remove the widget.",
    "dash.remove": "Remove",
    "dash.dragHandle": "Drag to reorder",
    "dash.resize": "Resize",
    "dash.dragHandleA11y": "Drag to move or swap positions; you can also use the arrow keys to swap with a neighbor",
    "dash.resizeA11y": "Resize; use left/right arrows for width and down/up arrows for height",
    "dash.addReport": "Add",
    "dash.unsaved": "Unsaved",
    "dash.savedMessage": 'Dashboard "{name}" was saved.',
    "dash.deletedMessage": "Dashboard deleted.",
    "dash.advisor.action": "AI dashboard suggestions",
    "dash.advisor.hint": "Ask the AI to pick saved reports and arrange a dashboard layout, with reasons for the grouping.",
    "dash.advisor.title": "Ask the AI for dashboard suggestions",
    "dash.advisor.desc": "Each send starts a new AI conversation that uses the /db-dashboard-advisor skill to suggest dashboards from saved reports.",
    "dash.advisor.reports": "Reports to use (optional)",
    "dash.advisor.reportsHelp": "Leave empty to let the AI pick from saved reports; select reports to scope the request (up to {max}).",
    "dash.advisor.reportsSelected": "{count} selected",
    "dash.advisor.reportsClear": "Clear",
    "dash.advisor.reportsSearch": "Search report names\u2026",
    "dash.advisor.reportsNoMatch": "No matching reports.",
    "dash.advisor.noReports": "No saved reports yet. Generate or save reports on the Reports tab first, then ask the AI for dashboard suggestions.",
    "dash.advisor.note": "Extra instructions (optional)",
    "dash.advisor.notePlaceholder": "e.g. a workshop overview wall that refreshes live",
    "dash.advisor.send": "Send to AI conversation",
    "dash.advisor.sending": "Sending\u2026",
    "dash.advisor.prompt": "/{skill} Please recommend a dashboard plan from the reports saved in Database Studio, including the name, theme, refresh interval, widget list and layout reasons.",
    "dash.advisor.promptReports": "Use only these reports: {reports}.",
    "dash.advisor.reportsSeparator": ", ",
    "dash.advisor.promptNote": "Extra requirements: {note}",
    "dash.advisor.sent": "Sent the dashboard suggestion request in a new AI conversation; open that conversation if it did not switch automatically.",
    "dash.advisor.noSession": "No AI conversation session is open. Open or start a session, then try again.",
    "dash.advisor.detail": "(details: {detail})",
    "dash.advisor.unavailable": "This host cannot send conversation messages from the page; type /db-dashboard-advisor in the AI conversation instead.",
    "dash.advisor.failed": "Sending failed: {message}",
    "dash.suggestions.title": "AI dashboard suggestions (pending)",
    "dash.suggestions.help": "Dashboard plans arranged by the AI from saved reports; every report runs here for a live preview and nothing is saved until you confirm.",
    "dash.suggestions.accept": "Save as dashboard",
    "dash.suggestions.dismiss": "Dismiss",
    "dash.suggestions.clear": "Dismiss all",
    "dash.suggestions.clearConfirm": "Dismiss all {count} AI dashboard suggestions?",
    "dash.suggestions.pendingTag": "Pending",
    "dash.suggestions.widgetCount": "{count} widgets",
    "dash.suggestions.noRefresh": "No auto-refresh",
    "dash.suggestions.refreshInterval": "Auto-refresh: {interval}",
    "dash.suggestions.timeRange": "Time range: {range}",
    "dash.suggestions.previewAria": "Dashboard preview",
    "dash.suggestions.accepted": 'Saved "{name}" as a dashboard.',
    "dash.suggestions.dismissed": "Dashboard suggestion dismissed.",
    "dash.suggestions.cleared": "Dismissed {count} AI dashboard suggestions.",
    "dash.turnTail.title": "AI generated {count} dashboard suggestions",
    "dash.turnTail.hint": "Review the previews and confirm them in Database Studio \u2192 Dashboards \u2192 AI dashboard suggestions (pending).",
    "dash.turnTail.action": "View AI dashboard suggestions",
    "dash.createdMessage": 'Created dashboard "{name}". You can start editing it now.',
    "dash.validation.name": "Enter a dashboard name.",
    "dash.unsavedConfirm": "Discard the unsaved dashboard changes?",
    "dash.newNamePlaceholder": "New dashboard name",
    "dash.create": "Create",
    "dash.refreshData": "Refresh data",
    "dash.refreshInterval": "Auto-refresh",
    "dash.refreshOff": "No polling (default)",
    "dash.refreshEverySeconds": "Every {seconds} seconds",
    "dash.refreshEveryMinutes": "Every {minutes} minutes",
    "dash.refreshEveryHours": "Every {hours} hours",
    "dash.refreshHint": "After saving, rerun dashboard reports and read the latest data at this interval. Paused while editing; stops when leaving the dashboard or choosing No polling.",
    "dash.refreshActive": "Auto refresh: {interval}",
    "dash.timeRange": "Time range",
    "dash.timeRange.1h": "Last hour",
    "dash.timeRange.6h": "Last 6 hours",
    "dash.timeRange.24h": "Last 24 hours",
    "dash.timeRange.7d": "Last 7 days",
    "dash.timeRange.30d": "Last 30 days",
    "dash.timeRangeHint": "Reports whose SQL uses {{range}} (range start) and {{bucket}} (aggregation bucket) expand to this range; reports without macros still run their own SQL. Standalone report previews expand with the last 24 hours.",
    "dash.viewTimeRange": "View time range",
    "dash.loading": "Loading data\u2026",
    "dash.template.export": "Export template",
    "dash.template.exporting": "Exporting\u2026",
    "dash.template.exportHint": "Export the current dashboard as a sanitized JSON template: connection placeholders, read-only SQL, layout and theme only \u2014 no password, token, address or username.",
    "dash.template.exportUnavailable": "This environment cannot download files, so the template could not be exported.",
    "dash.template.exported": 'Exported the static read-only template "{name}" ({file}); it has no credentials and can be shared directly.',
    "dash.template.import": "Import template",
    "dash.template.importHint": "Import a shared dashboard template JSON: review it read-only and bind placeholders to existing local connections; connections are never created or modified.",
    "dash.template.importTitle": "Import dashboard template",
    "dash.template.importDesc": "Paste or choose a shared template JSON (static, read-only, no credentials). Importing only binds connection placeholders to existing local connections and creates the reports and dashboard; connections are never created or modified.",
    "dash.template.pasteLabel": "Template JSON",
    "dash.template.pastePlaceholder": "Paste the contents of a .dashboard-template.json file here\u2026",
    "dash.template.chooseFile": "Choose JSON file",
    "dash.template.preview": "Parse & preview",
    "dash.template.previewTitle": "Template preview (read-only)",
    "dash.template.summary": "{reports} reports \xB7 {widgets} widgets \xB7 theme {theme}",
    "dash.template.timeRange": "Time range after import: {range}",
    "dash.template.dashboardName": "Dashboard name after import",
    "dash.template.connectionsTitle": "Connection placeholders",
    "dash.template.connectionsHelp": "Pick an existing local connection of the same kind for each placeholder; imported reports bind to the selected connection.",
    "dash.template.noConnections": "This template needs no data connection (empty dashboard).",
    "dash.template.selectConnection": "Choose a local connection\u2026",
    "dash.template.selectConnectionAria": 'Choose a local connection for placeholder "{name}"',
    "dash.template.noConnectionKind": "No {kind} connection exists locally yet; add one on the Connections tab first.",
    "dash.template.reportsTitle": "Included reports (read-only)",
    "dash.template.noReports": "This template contains no reports.",
    "dash.template.untitledReport": "Untitled report",
    "dash.template.readOnlyNote": "The template is read-only: it carries connection placeholders, read-only SQL, layout and theme only, with no credentials or connection addresses. Importing creates independent editable copies.",
    "dash.template.unmapped": "Choose a local connection for every connection placeholder first.",
    "dash.template.importAction": "Import as dashboard",
    "dash.template.importing": "Importing\u2026",
    "dash.template.importDone": 'Imported dashboard "{name}" and {reports} reports.',
    "dash.template.errors.templateJson": "The template is not valid JSON.",
    "dash.template.errors.templateShape": "The dashboard template structure is invalid.",
    "dash.template.errors.templateFormat": "This is not a Database Studio dashboard template (format mismatch).",
    "dash.template.errors.templateVersion": "This dashboard template version is not supported; export it with the current Database Studio version.",
    "dash.template.errors.templateTooLarge": "The dashboard template exceeds the allowed size or item limits.",
    "dash.template.errors.templateConnectionMissing": "A template report references a missing connection placeholder.",
    "dash.template.errors.templateReportMissing": "A template widget references a missing report.",
    "chart.line": "Line",
    "chart.area": "Area",
    "chart.bar": "Bar",
    "chart.combo": "Combo",
    "chart.stackedBar": "Stacked bar",
    "chart.stackedArea": "Stacked area",
    "chart.dualCombo": "Dual-axis combo",
    "chart.scatter": "Scatter",
    "chart.heatmap": "Heatmap",
    "chart.histogram": "Histogram",
    "chart.stat": "Stat",
    "chart.gauge": "Gauge",
    "chart.tank": "Tank / level",
    "chart.sparkline": "Sparkline stat",
    "chart.pie": "Pie",
    "chart.donut": "Donut",
    "chart.alarmList": "Alarm list",
    "chart.stateTimeline": "State timeline",
    "chart.table": "Table",
    "chart.empty": "The query succeeded but returned no data.",
    "chart.noNumeric": "No numeric column can be plotted; showing a table instead.",
    "chart.aria": "Query result chart",
    "chart.ariaDetailed": "Chart: {series}; {points} data points.",
    "chart.dataTableCaption": "Data table for this chart",
    "chart.tooSmall": "Too small to draw \u2014 make this widget larger.",
    "chart.seriesCap": "At most 8 numeric columns are drawn.",
    "chart.gaugeEmpty": "No numeric value is available for the gauge.",
    "chart.gaugeAria": "Gauge: {name}, current value {value}{unit}",
    "chart.gaugeWarn": "Warning \u2265 {value}",
    "chart.gaugeDanger": "Danger \u2265 {value}",
    "chart.dualComboEmpty": "A dual-axis combo needs at least two numeric columns; showing a table instead.",
    "chart.dualComboAria": "Dual-axis combo: {series}; {points} data points; the first series uses the left axis and the rest use the right axis.",
    "chart.axisLeft": "Left",
    "chart.axisRight": "Right",
    "chart.tankEmpty": "No numeric value is available for the tank view.",
    "chart.tankAria": "Tank level: {name}, current value {value}{unit}, at {percent}% of range.",
    "chart.pieEmpty": "A pie chart needs a category column and a numeric column; showing a table instead.",
    "chart.pieNoPositive": "All values are zero or negative, so a share chart cannot be drawn.",
    "chart.pieAria": "{type}: {slices} categories, total {total}.",
    "chart.pieOther": "Other",
    "chart.pieShare": "Share",
    "chart.sparkEmpty": "No numeric value is available for the sparkline stat.",
    "chart.sparkAria": "Sparkline stat: {name}, latest value {value}, {points} data points.",
    "chart.scatterEmpty": "A scatter plot needs numeric X and Y columns; showing a table instead.",
    "chart.heatmapEmpty": "A heatmap needs an X/time column and a numeric value column; showing a table instead.",
    "chart.heatmapAria": "Heatmap: {series} rows, {columns} columns.",
    "chart.heatmapRange": "{min} \u2192 {max}",
    "chart.histogramEmpty": "No numeric column is available for the histogram; showing a table instead.",
    "chart.histogramAria": "Histogram: {column}, {count} samples, range {min} to {max}.",
    "chart.histogramMeta": "{count} samples \xB7 {bins} bins",
    "chart.histogramRange": "Range",
    "chart.histogramCount": "Count",
    "chart.alarmAria": "Alarm list with {count} entries.",
    "chart.alarmCount": "{count} alarms",
    "chart.alarmDanger": "Severe {count}",
    "chart.alarmWarn": "Warning {count}",
    "chart.alarmNoSeverity": "Unclassified",
    "chart.alarmNoMessage": "No alarm message",
    "chart.alarmTruncated": "Showing the newest {shown} of {total} entries.",
    "chart.alarmTime": "Time",
    "chart.stateTimelineEmpty": "No state column was found. Choose one in the report editor; showing a table instead.",
    "chart.stateTimelineAria": "State timeline: {states} states, {segments} segments.",
    "chart.stateUnknown": "Unknown",
    "chart.stateStart": "Start",
    "chart.stateEnd": "End",
    "chart.state": "State",
    "chart.duration": "Duration",
    "chart.statEmpty": "No numeric value to show.",
    "chart.loading": "Querying\u2026",
    "chart.retry": "Query again",
    "chart.error": "Query failed",
    "chart.refreshFailed": "Refresh failed; showing the previous result: {message}",
    "chart.rowMeta": "{rows} rows"
  };

  // src/client/utils.js
  function fill(text, vars) {
    if (!vars) return text;
    return String(text).replace(/\{(\w+)\}/g, (match, key) => vars[key] === void 0 || vars[key] === null ? match : String(vars[key]));
  }
  function T(t, key, vars) {
    let text;
    try {
      text = t(key);
    } catch {
      text = void 0;
    }
    if (text === void 0 || text === null || text === "" || text === key) text = en[key] || zh[key] || key;
    return fill(text, vars);
  }
  function cx(...parts) {
    return parts.filter(Boolean).join(" ");
  }
  function errorMessage(error) {
    return error && error.message ? error.message : String(error);
  }
  function nextCopyName(name, names, t) {
    const base = String(name ?? "").trim().slice(0, 100);
    const used = new Set((Array.isArray(names) ? names : []).map((item) => String(item ?? "").trim().toLowerCase()));
    let fallback = base;
    for (let index = 1; index <= 9999; index += 1) {
      const suffix = T(t, index === 1 ? "copy.suffix" : "copy.suffixNumbered", { n: index });
      const candidate = `${base.slice(0, Math.max(0, 100 - suffix.length)).trimEnd()}${suffix}`;
      fallback = candidate;
      if (!used.has(candidate.toLowerCase())) return candidate;
    }
    return fallback;
  }

  // src/client/api.js
  async function callRpc(payload, options = {}) {
    if (!hasConnectionRpc()) {
      throw new Error("\u6570\u636E\u5E93\u5DE5\u4F5C\u53F0\u5C1A\u672A\u8FDE\u63A5\u5230\u5BBF\u4E3B\u670D\u52A1\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002");
    }
    const signal = options.signal;
    let result;
    try {
      result = await callConnectionRpc(payload, signal);
    } catch (error) {
      if (error && error.name === "AbortError" || signal && signal.aborted) throw error;
      const detail = errorMessage(error);
      if (/\b(?:401|403)\b/.test(detail)) {
        throw new Error("\u5F53\u524D\u9875\u9762\u7684\u8BBF\u95EE\u51ED\u636E\u5DF2\u5931\u6548\uFF0C\u8BF7\u5237\u65B0\u6216\u91CD\u65B0\u8FDE\u63A5 DSH\u3002");
      }
      throw new Error(`\u65E0\u6CD5\u8FDE\u63A5\u5230\u6570\u636E\u5E93\u5DE5\u4F5C\u53F0\u5BBF\u4E3B\u670D\u52A1\uFF1A${detail}`);
    }
    if (!result || result.ok !== true) {
      const failure = result && result.error ? result.error : {};
      const error = new Error(failure.message || "\u6570\u636E\u5E93\u5DE5\u4F5C\u53F0\u5BBF\u4E3B\u670D\u52A1\u8BF7\u6C42\u5931\u8D25\u3002");
      error.code = failure.code || "request-failed";
      throw error;
    }
    return result.value;
  }
  async function fetchState(options) {
    return callRpc({ action: RPC_ACTIONS.STATE, payload: {} }, options);
  }
  async function callApi(action, payload, options) {
    return callRpc({ action, payload: payload || {} }, options);
  }

  // src/client/studio-navigation.js
  var STUDIO_INTENT_TTL_MS = 1e4;
  var STUDIO_INTENT_TAB_REPORTS = "reports";
  var STUDIO_INTENT_TAB_DASHBOARDS = "dashboards";
  var REPORT_SUGGESTIONS_FOCUS = "reportSuggestions";
  var DASHBOARD_SUGGESTIONS_FOCUS = "dashboardSuggestions";
  var pendingIntent = null;
  var listeners = /* @__PURE__ */ new Set();
  function requestStudioView(tab, focus, now) {
    const intent = Object.freeze({ tab, focus, at: now });
    pendingIntent = intent;
    if (!selectMainPanel(PANEL_ID)) {
      if (pendingIntent === intent) pendingIntent = null;
      return false;
    }
    for (const listener of [...listeners]) {
      try {
        listener(intent);
      } catch {
      }
    }
    return true;
  }
  function requestReportSuggestionsView(now = Date.now()) {
    return requestStudioView(STUDIO_INTENT_TAB_REPORTS, REPORT_SUGGESTIONS_FOCUS, now);
  }
  function requestDashboardSuggestionsView(now = Date.now()) {
    return requestStudioView(STUDIO_INTENT_TAB_DASHBOARDS, DASHBOARD_SUGGESTIONS_FOCUS, now);
  }
  function takePendingStudioIntent(now = Date.now()) {
    const intent = pendingIntent;
    pendingIntent = null;
    if (!intent || !Number.isFinite(intent.at) || now - intent.at > STUDIO_INTENT_TTL_MS) return null;
    return intent;
  }
  function consumeStudioIntent(intent) {
    if (pendingIntent === intent) pendingIntent = null;
  }
  function subscribeStudioIntents(listener) {
    if (typeof listener !== "function") return () => {
    };
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  // src/client/ui.js
  function useElementSize(ref) {
    const [size, setSize] = useState({ width: 0, height: 0 });
    useEffect(() => {
      const element = ref.current;
      if (!element) return void 0;
      const update = () => {
        const rect = element.getBoundingClientRect();
        const next = { width: Math.floor(rect.width), height: Math.floor(rect.height) };
        setSize((previous) => previous.width === next.width && previous.height === next.height ? previous : next);
      };
      update();
      const observer = new ResizeObserver(update);
      observer.observe(element);
      return () => observer.disconnect();
    }, [ref]);
    return size;
  }
  var ICON_PATHS = {
    plus: ["M8 3v10M3 8h10"],
    copy: ["M5.5 5.5h7v7h-7z", "M10.5 5.5V3h-7v7h2"],
    refresh: ["M13 3v4h-4", "M13 6.8a5.4 5.4 0 1 0 .4 3.1"],
    trash: ["M3 4.5h10", "M6 4.5v-2h4v2", "M4.5 4.5l.6 8.5h5.8l.6-8.5", "M6.5 7v3.8M9.5 7v3.8"],
    edit: ["M3 13l.6-3L10.4 3.1l2.5 2.5L6 12.4 3 13Z", "M9.2 4.3l2.5 2.5"],
    back: ["M10 3L5 8l5 5"],
    play: ["M5 3.5v9l7-4.5-7-4.5Z"],
    check: ["M3 8.5l3 3 7-7"],
    close: ["M4 4l8 8M12 4l-8 8"],
    database: ["M3 4.2c0-1 2.2-1.7 5-1.7s5 .7 5 1.7-2.2 1.7-5 1.7-5-.7-5-1.7Z", "M3 4.2v3.4c0 1 2.2 1.7 5 1.7s5-.7 5-1.7V4.2", "M3 7.6V11c0 1 2.2 1.7 5 1.7s5-.7 5-1.7V7.6"],
    cube: ["M8 2.2 13.5 5.3v5.4L8 13.8 2.5 10.7V5.3L8 2.2Z", "M2.5 5.3 8 8.4l5.5-3.1", "M8 8.4v5.4"],
    chart: ["M2.5 12.5h11", "M3.5 10l2.8-3 2.4 2 3.8-4.8"],
    spark: ["M8 2l1.6 4.4L14 8l-4.4 1.6L8 14l-1.6-4.4L2 8l4.4-1.6L8 2Z"],
    dashboard: ["M2.5 2.5h4.3v4.3H2.5zM9.2 2.5h4.3v7.2H9.2zM2.5 9.2h4.3v4.3H2.5zM9.2 12h4.3v1.5H9.2z"],
    lock: ["M5 7V5a3 3 0 0 1 6 0v2", "M4 7h8v6H4z"],
    chevron: ["M4 6l4 4 4-4"],
    eye: ["M1.8 8s2.3-4 6.2-4 6.2 4 6.2 4-2.3 4-6.2 4S1.8 8 1.8 8Z", "M8 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z"],
    eyeOff: ["M2 2l12 12", "M5.2 4.8C3.2 6 1.8 8 1.8 8s2.3 4 6.2 4c1.1 0 2.1-.3 3-.7", "M9 3.8c1.8.3 3.3 1.4 4.2 2.5.7.8 1 1.7 1 1.7s-2.3 4-6.2 4"],
    arrowRight: ["M3 8h10", "M9 4l4 4-4 4"],
    resize: ["M3 13L13 3", "M8 13h5V8"],
    download: ["M8 2.5v8", "M5 7.5l3 3 3-3", "M3 13.5h10"],
    upload: ["M8 13.5v-8", "M5 8.5l3-3 3 3", "M3 2.5h10"]
  };
  function useInView(ref, rootMargin = "200px") {
    const [inView, setInView] = useState(() => typeof IntersectionObserver !== "function");
    useEffect(() => {
      if (inView) return void 0;
      const element = ref.current;
      if (!element || typeof IntersectionObserver !== "function") {
        setInView(true);
        return void 0;
      }
      let observer;
      try {
        observer = new IntersectionObserver((entries) => {
          if (entries.some((entry) => entry.isIntersecting)) setInView(true);
        }, { rootMargin });
        observer.observe(element);
      } catch {
        setInView(true);
        return void 0;
      }
      return () => observer.disconnect();
    }, [inView, ref, rootMargin]);
    return inView;
  }
  function Icon({ name, size = 16, className }) {
    const paths = ICON_PATHS[name] || [];
    return h("svg", {
      className,
      width: size,
      height: size,
      viewBox: "0 0 16 16",
      fill: "none",
      "aria-hidden": true,
      focusable: "false"
    }, paths.map((d, index) => h("path", {
      key: index,
      d,
      stroke: "currentColor",
      strokeWidth: 1.5,
      strokeLinecap: "round",
      strokeLinejoin: "round"
    })));
  }
  function GripIcon() {
    const dots = [];
    for (let row = 0; row < 3; row += 1) {
      for (let column = 0; column < 2; column += 1) {
        dots.push(h("circle", { key: `${row}-${column}`, cx: 5 + column * 6, cy: 4 + row * 4, r: 1.2, fill: "currentColor" }));
      }
    }
    return h("svg", { width: 16, height: 16, viewBox: "0 0 16 16", "aria-hidden": true, focusable: "false" }, dots);
  }
  function StudioGlyph({ size = 20 }) {
    return h(
      "svg",
      { width: size, height: size, viewBox: "0 0 36 36", fill: "none", "aria-hidden": true, focusable: "false" },
      h("path", { d: "M6 27.5h24", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", opacity: 0.45 }),
      h("path", { d: "M7 23l6.4-6.3 5.2 4.2L30 9.5", stroke: "currentColor", strokeWidth: 2.6, strokeLinecap: "round", strokeLinejoin: "round" }),
      h("circle", { cx: 7, cy: 23, r: 2, fill: "currentColor" }),
      h("circle", { cx: 13.4, cy: 16.7, r: 2, fill: "currentColor" }),
      h("circle", { cx: 18.6, cy: 20.9, r: 2, fill: "currentColor" }),
      h("circle", { cx: 30, cy: 9.5, r: 2.4, fill: "currentColor" })
    );
  }
  function Spinner() {
    return h("span", { className: "ts-spinner", "aria-hidden": true });
  }
  function Banner({ variant = "error", children, onClose, closeLabel }) {
    const iconName = variant === "success" ? "check" : "close";
    return h(
      "div",
      { className: `ts-banner ts-banner-${variant}`, role: variant === "error" ? "alert" : "status" },
      h("span", { className: "ts-bannerIcon" }, h(Icon, { name: iconName, size: 15 })),
      h("span", { className: "ts-bannerText" }, children),
      onClose ? h("button", { type: "button", className: "ts-iconBtn ts-bannerClose", onClick: onClose, "aria-label": closeLabel || "Close" }, h(Icon, { name: "close", size: 14 })) : null
    );
  }
  function EmptyState({ icon = "database", title, description, action, extra }) {
    return h(
      "div",
      { className: "ts-empty" },
      h("div", { className: "ts-emptyIcon" }, h(Icon, { name: icon, size: 26 })),
      h("h3", null, title),
      description ? h("p", null, description) : null,
      action ? h("div", { className: "ts-emptyActions" }, action, extra || null) : null
    );
  }
  function Field({ label, htmlFor, help, children }) {
    return h(
      "div",
      { className: "ts-field" },
      h("label", { className: "ts-label", htmlFor }, label),
      children,
      help ? h("p", { className: "ts-help" }, help) : null
    );
  }
  function Segmented({ label, value, options, onChange, disabled }) {
    return h(
      "div",
      { className: "ts-segmented", role: "group", "aria-label": label },
      options.map((option) => h("button", {
        key: option.value,
        type: "button",
        className: cx("ts-segment", value === option.value && "ts-segmentActive"),
        "aria-pressed": value === option.value,
        disabled: Boolean(disabled),
        onClick: () => {
          if (!disabled && value !== option.value) onChange(option.value);
        }
      }, option.label))
    );
  }

  // src/client/use-leave-guard.js
  function useLeaveGuard(setLeaveGuard, active, message) {
    useEffect(() => {
      if (!setLeaveGuard) return void 0;
      setLeaveGuard(() => () => !active || confirmDialog(message));
      return () => setLeaveGuard(null);
    }, [setLeaveGuard, active, message]);
  }

  // src/client/connection-logic.js
  function isInsecureSqlAddress(raw) {
    let text = String(raw || "").trim();
    if (text === "") return false;
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(text)) text = `http://${text}`;
    let url;
    try {
      url = new URL(text);
    } catch {
      return false;
    }
    if (url.protocol !== "http:") return false;
    const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    return !(host === "localhost" || host === "::1" || host.startsWith("127."));
  }
  function newConnectionDraft(kind = "tdengine") {
    return {
      name: "",
      kind,
      url: "",
      database: "",
      superTable: "",
      username: "",
      password: "",
      token: "",
      clearSecret: false
    };
  }
  function connectionDraftFrom(connection) {
    return {
      name: connection.name,
      kind: connection.kind,
      url: connection.url,
      database: connection.database,
      superTable: connection.superTable || "",
      username: connection.username || "",
      password: "",
      token: "",
      clearSecret: false
    };
  }
  function connectionKindDraft(previous, kind) {
    return {
      ...previous,
      kind,
      username: kind === "tdengine" ? previous.username || "" : "",
      superTable: kind === "tdengine" ? previous.superTable : "",
      password: "",
      token: "",
      clearSecret: false
    };
  }
  function connectionValidationError(draft, t) {
    if (!draft.name.trim()) return T(t, "conn.validation.name");
    if (!draft.url.trim()) return T(t, "conn.validation.url");
    if (!draft.database.trim()) return T(t, "conn.validation.database");
    if (draft.kind === "tdengine" && !draft.username.trim()) return T(t, "conn.validation.username");
    return "";
  }
  function connectionPayload(draft, editingId, copyingFrom) {
    const payload = { ...draft };
    if (editingId) payload.id = editingId;
    else {
      delete payload.id;
      if (copyingFrom) payload.copySecretFrom = copyingFrom.id;
    }
    return payload;
  }

  // src/client/connections.js
  function ConnectionsView({ data, onRefresh, t, setLeaveGuard }) {
    const connections = data.connections;
    const [mode, setMode] = useState("list");
    const [editingId, setEditingId] = useState(null);
    const [copyingFrom, setCopyingFrom] = useState(null);
    const editingConnection = editingId ? connections.find((connection) => connection.id === editingId) : void 0;
    const [draft, setDraft] = useState(() => newConnectionDraft());
    const baselineRef = useRef(JSON.stringify(newConnectionDraft()));
    const [testing, setTesting] = useState(false);
    const [testResult, setTestResult] = useState(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [flash, setFlash] = useState("");
    const [confirmDeleteId, setConfirmDeleteId] = useState(null);
    const [tests, setTests] = useState({});
    const [refreshing, setRefreshing] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const dirty = mode === "form" && JSON.stringify(draft) !== baselineRef.current;
    useLeaveGuard(setLeaveGuard, dirty, T(t, "conn.unsavedConfirm"));
    useEffect(() => {
      if (!flash) return void 0;
      const timer = setTimeout(() => setFlash(""), 6e3);
      return () => clearTimeout(timer);
    }, [flash]);
    const openAdd = () => {
      const next = newConnectionDraft();
      baselineRef.current = JSON.stringify(next);
      setDraft(next);
      setEditingId(null);
      setCopyingFrom(null);
      setMode("form");
      setTestResult(null);
      setError("");
      setFlash("");
      setConfirmDeleteId(null);
      setShowPassword(false);
    };
    const openEdit = (connection) => {
      const next = connectionDraftFrom(connection);
      baselineRef.current = JSON.stringify(next);
      setDraft(next);
      setEditingId(connection.id);
      setCopyingFrom(null);
      setMode("form");
      setTestResult(null);
      setError("");
      setFlash("");
      setConfirmDeleteId(null);
      setShowPassword(false);
    };
    const openCopy = (connection) => {
      const next = {
        ...connectionDraftFrom(connection),
        name: nextCopyName(connection.name, connections.map((item) => item.name), t)
      };
      baselineRef.current = JSON.stringify(next);
      setDraft(next);
      setEditingId(null);
      setCopyingFrom({ id: connection.id, name: connection.name, hasSecret: Boolean(connection.hasSecret) });
      setMode("form");
      setTestResult(null);
      setError("");
      setFlash("");
      setConfirmDeleteId(null);
      setShowPassword(false);
    };
    const updateDraft = (patch) => {
      setDraft((previous) => ({ ...previous, ...patch }));
      setTestResult(null);
      setError("");
    };
    const changeKind = (kind) => {
      if (editingId) return;
      if (copyingFrom) setCopyingFrom(null);
      setDraft((previous) => connectionKindDraft(previous, kind));
      setTestResult(null);
      setError("");
    };
    const closeForm = () => {
      if (dirty && !confirmDialog(T(t, "conn.unsavedConfirm"))) return;
      setMode("list");
      setEditingId(null);
      setCopyingFrom(null);
      setError("");
      setTestResult(null);
    };
    const runFormTest = async () => {
      setTesting(true);
      setTestResult(null);
      setError("");
      try {
        const result = await callApi(RPC_ACTIONS.CONNECTIONS_TEST, connectionPayload(draft, editingId, copyingFrom));
        setTestResult({
          kind: "ok",
          message: T(t, "conn.testOk", { ms: result.latencyMs }),
          detail: draft.kind === "tdengine" ? draft.superTable.trim() ? T(t, "conn.testDetailTd", { table: draft.superTable.trim(), fields: result.fieldCount }) : T(t, "conn.testDetailTdDb", { database: draft.database.trim() }) : T(t, "conn.testDetailInflux", { database: draft.database.trim() })
        });
      } catch (err) {
        setTestResult({ kind: "error", message: errorMessage(err) });
      } finally {
        setTesting(false);
      }
    };
    const save = async (event) => {
      if (event && event.preventDefault) event.preventDefault();
      const validation = connectionValidationError(draft, t);
      if (validation) {
        setError(validation);
        return;
      }
      if (isInsecureSqlAddress(draft.url) && !confirmDialog(T(t, "conn.insecureConfirm"))) return;
      setSaving(true);
      setError("");
      try {
        const saved = await callApi(RPC_ACTIONS.CONNECTIONS_SAVE, connectionPayload(draft, editingId, copyingFrom));
        setMode("list");
        setEditingId(null);
        setCopyingFrom(null);
        setTestResult(null);
        setFlash(T(t, "conn.savedMessage", { name: saved.name }));
        await onRefresh().catch(() => {
        });
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setSaving(false);
      }
    };
    const removeConnection = async (id) => {
      setError("");
      try {
        await callApi(RPC_ACTIONS.CONNECTIONS_DELETE, { id });
        setConfirmDeleteId(null);
        setFlash(T(t, "conn.deletedMessage"));
        await onRefresh().catch(() => {
        });
      } catch (err) {
        setConfirmDeleteId(null);
        setError(errorMessage(err));
      }
    };
    const testExisting = async (id) => {
      setTests((previous) => ({ ...previous, [id]: { state: "pending" } }));
      try {
        const result = await callApi(RPC_ACTIONS.CONNECTIONS_TEST, { id });
        const connection = connections.find((item) => item.id === id);
        setTests((previous) => ({
          ...previous,
          [id]: {
            state: "ok",
            message: T(t, "conn.testOk", { ms: result.latencyMs }),
            detail: connection && connection.kind === "tdengine" ? connection.superTable ? T(t, "conn.testDetailTd", { table: connection.superTable, fields: result.fieldCount }) : T(t, "conn.testDetailTdDb", { database: connection.database }) : T(t, "conn.testDetailInflux", { database: connection ? connection.database : "" })
          }
        }));
      } catch (err) {
        setTests((previous) => ({ ...previous, [id]: { state: "error", message: errorMessage(err) } }));
      }
    };
    const refreshList = async () => {
      setRefreshing(true);
      setError("");
      try {
        await onRefresh();
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setRefreshing(false);
      }
    };
    if (mode === "form") {
      const isTd = draft.kind === "tdengine";
      const hasStoredSecret = Boolean(editingConnection && editingConnection.hasSecret);
      const secretField = isTd ? "password" : "token";
      const insecureAddress = isInsecureSqlAddress(draft.url);
      return h(
        "section",
        { className: "tsSection" },
        h(
          "div",
          { className: "tsSectionHead" },
          h(
            "div",
            null,
            h("button", { type: "button", className: "ts-backBtn", onClick: closeForm }, h(Icon, { name: "back", size: 15 }), T(t, "conn.back")),
            h("h2", { className: "tsSectionTitle" }, T(t, copyingFrom ? "conn.copyTitle" : editingId ? "conn.editTitle" : "conn.addTitle"))
          )
        ),
        h(
          "form",
          { className: "tsFormCard", onSubmit: save, noValidate: true },
          h(
            "div",
            { className: "tsFormNotices" },
            h("div", { className: "tsFormIntro" }, h(Icon, { name: "database", size: 17 }), h("span", null, T(t, "conn.kindHelp"))),
            copyingFrom ? h(
              "div",
              { className: "tsCopyNote", role: "status" },
              h(Icon, { name: "copy", size: 14 }),
              h("span", null, T(t, copyingFrom.hasSecret ? "conn.copyHint" : "conn.copyHintPlain", { name: copyingFrom.name }))
            ) : null
          ),
          error ? h(Banner, { variant: "error", onClose: () => setError(""), closeLabel: T(t, "common.close") }, error) : null,
          h(
            "div",
            { className: "tsFormGrid" },
            h(
              Field,
              { label: T(t, "conn.field.name") + " *", htmlFor: "ts-conn-name" },
              h("input", {
                id: "ts-conn-name",
                className: "ts-input",
                type: "text",
                value: draft.name,
                maxLength: 100,
                placeholder: T(t, "conn.field.namePlaceholder"),
                autoFocus: true,
                onChange: (event) => updateDraft({ name: event.target.value })
              })
            ),
            h(
              "div",
              { className: "ts-field" },
              h("div", { className: "ts-label" }, T(t, "conn.field.kind")),
              h(Segmented, {
                label: T(t, "conn.field.kind"),
                value: draft.kind,
                options: [
                  { value: "tdengine", label: T(t, "conn.kind.tdengine") },
                  { value: "influxdb3", label: T(t, "conn.kind.influxdb3") }
                ],
                disabled: Boolean(editingId),
                onChange: changeKind
              }),
              editingId ? h("p", { className: "ts-help" }, T(t, "conn.field.kindFixed")) : null
            ),
            h(
              "div",
              { className: "ts-span2" },
              h(
                Field,
                { label: T(t, "conn.field.url") + " *", htmlFor: "ts-conn-url", help: T(t, "conn.field.urlHelp") },
                h("input", {
                  id: "ts-conn-url",
                  className: "ts-input",
                  type: "url",
                  value: draft.url,
                  placeholder: T(t, isTd ? "conn.field.urlPlaceholderTd" : "conn.field.urlPlaceholderInflux"),
                  spellCheck: false,
                  autoComplete: "off",
                  onChange: (event) => updateDraft({ url: event.target.value })
                })
              ),
              insecureAddress ? h(
                "div",
                { className: "tsStaleNote", role: "status", style: { marginTop: "6px" } },
                h(Icon, { name: "database", size: 13 }),
                T(t, "conn.insecureWarning")
              ) : null
            ),
            h(
              Field,
              { label: T(t, "conn.field.database") + " *", htmlFor: "ts-conn-database" },
              h("input", {
                id: "ts-conn-database",
                className: "ts-input",
                type: "text",
                value: draft.database,
                maxLength: 200,
                placeholder: T(t, isTd ? "conn.field.databasePlaceholderTd" : "conn.field.databasePlaceholderInflux"),
                spellCheck: false,
                autoComplete: "off",
                onChange: (event) => updateDraft({ database: event.target.value })
              })
            ),
            isTd ? h(
              Field,
              { label: T(t, "conn.field.superTable"), htmlFor: "ts-conn-stable", help: T(t, "conn.field.superTableHelp") },
              h("input", {
                id: "ts-conn-stable",
                className: "ts-input",
                type: "text",
                value: draft.superTable,
                maxLength: 256,
                placeholder: T(t, "conn.field.superTablePlaceholder"),
                spellCheck: false,
                autoComplete: "off",
                onChange: (event) => updateDraft({ superTable: event.target.value })
              })
            ) : h("div", { className: "ts-field ts-fieldSpacer", "aria-hidden": true }),
            isTd ? h(
              Field,
              { label: T(t, "conn.field.username") + " *", htmlFor: "ts-conn-username", help: T(t, "conn.field.usernameHelp") },
              h("input", {
                id: "ts-conn-username",
                className: "ts-input",
                type: "text",
                value: draft.username,
                maxLength: 200,
                placeholder: T(t, "conn.field.usernamePlaceholder"),
                spellCheck: false,
                autoComplete: "off",
                onChange: (event) => updateDraft({ username: event.target.value })
              })
            ) : null,
            isTd ? h(
              Field,
              {
                label: T(t, "conn.field.password"),
                htmlFor: "ts-conn-password",
                help: T(t, "conn.field.secretHelp")
              },
              h(
                "div",
                { className: "ts-secretWrap" },
                h("input", {
                  id: "ts-conn-password",
                  className: "ts-input",
                  type: showPassword ? "text" : "password",
                  value: draft.password,
                  maxLength: 4e3,
                  spellCheck: false,
                  autoComplete: "new-password",
                  disabled: draft.clearSecret,
                  placeholder: hasStoredSecret && !draft.password ? T(t, "conn.field.secretKeep") : T(t, "conn.field.passwordPlaceholder"),
                  onChange: (event) => updateDraft({ password: event.target.value })
                }),
                h("button", {
                  type: "button",
                  className: "ts-iconBtn ts-secretToggle",
                  disabled: draft.clearSecret,
                  "aria-label": showPassword ? T(t, "conn.field.hidePassword") : T(t, "conn.field.showPassword"),
                  onClick: () => setShowPassword((value) => !value)
                }, h(Icon, { name: showPassword ? "eyeOff" : "eye", size: 15 }))
              )
            ) : h(
              Field,
              { label: T(t, "conn.field.token"), htmlFor: "ts-conn-token", help: T(t, "conn.field.secretHelp") },
              h(
                "div",
                { className: "ts-secretWrap" },
                h("input", {
                  id: "ts-conn-token",
                  className: "ts-input",
                  type: showPassword ? "text" : "password",
                  value: draft.token,
                  maxLength: 4e3,
                  spellCheck: false,
                  autoComplete: "new-password",
                  disabled: draft.clearSecret,
                  placeholder: hasStoredSecret && !draft.token ? T(t, "conn.field.secretKeep") : T(t, "conn.field.tokenPlaceholder"),
                  onChange: (event) => updateDraft({ token: event.target.value })
                }),
                h("button", {
                  type: "button",
                  className: "ts-iconBtn ts-secretToggle",
                  disabled: draft.clearSecret,
                  "aria-label": showPassword ? T(t, "conn.field.hidePassword") : T(t, "conn.field.showPassword"),
                  onClick: () => setShowPassword((value) => !value)
                }, h(Icon, { name: showPassword ? "eyeOff" : "eye", size: 15 }))
              )
            ),
            hasStoredSecret ? h(
              "label",
              { className: "ts-checkboxRow ts-span2" },
              h("input", {
                type: "checkbox",
                checked: draft.clearSecret,
                onChange: (event) => updateDraft({ clearSecret: event.target.checked, [secretField]: "" })
              }),
              h("span", null, T(t, "conn.field.clearSecret"))
            ) : null
          ),
          testResult ? h(
            "div",
            {
              className: cx("tsTestResult", testResult.kind === "ok" ? "tsTestResultOk" : "tsTestResultError"),
              role: testResult.kind === "ok" ? "status" : "alert"
            },
            testResult.kind === "ok" ? h(Icon, { name: "check", size: 15 }) : h(Icon, { name: "close", size: 15 }),
            h(
              "div",
              null,
              h("strong", null, testResult.message),
              testResult.detail ? h("span", { className: "tsTestDetail" }, testResult.detail) : null
            )
          ) : null,
          h(
            "div",
            { className: "tsFormActions" },
            h("button", { type: "button", className: "ts-btn", onClick: closeForm, disabled: saving }, T(t, "cancel")),
            h(
              "div",
              { className: "tsFormActionRight" },
              h("button", {
                type: "button",
                className: "ts-btn",
                disabled: testing || saving,
                onClick: runFormTest
              }, testing ? h(Spinner) : h(Icon, { name: "play", size: 14 }), T(t, testing ? "conn.testing" : "conn.test")),
              h("button", {
                type: "submit",
                className: "ts-btn ts-btnPrimary",
                disabled: saving || testing
              }, saving ? h(Spinner) : h(Icon, { name: "check", size: 14 }), T(t, saving ? "saving" : "conn.save"))
            )
          )
        )
      );
    }
    return h(
      "section",
      { className: "tsSection" },
      h(
        "div",
        { className: "tsSectionHead" },
        h(
          "div",
          null,
          h("h2", { className: "tsSectionTitle" }, T(t, "conn.title")),
          h("p", { className: "tsSectionSub" }, T(t, "conn.subtitle"))
        ),
        h(
          "div",
          { className: "tsHeadActions" },
          h(
            "button",
            { type: "button", className: "ts-btn", onClick: refreshList, disabled: refreshing },
            refreshing ? h(Spinner) : h(Icon, { name: "refresh", size: 14 }),
            T(t, refreshing ? "refreshing" : "refresh")
          ),
          h(
            "button",
            { type: "button", className: "ts-btn ts-btnPrimary", onClick: openAdd },
            h(Icon, { name: "plus", size: 14 }),
            T(t, "conn.add")
          )
        )
      ),
      flash ? h(Banner, { variant: "success", onClose: () => setFlash(""), closeLabel: T(t, "common.close") }, flash) : null,
      error ? h(Banner, { variant: "error", onClose: () => setError(""), closeLabel: T(t, "common.close") }, error) : null,
      connections.length === 0 ? h(EmptyState, {
        icon: "database",
        title: T(t, "conn.emptyTitle"),
        description: T(t, "conn.emptyDesc"),
        action: h(
          "button",
          { type: "button", className: "ts-btn ts-btnPrimary", onClick: openAdd },
          h(Icon, { name: "plus", size: 14 }),
          T(t, "conn.emptyCta")
        )
      }) : h("div", { className: "tsCardGrid tsConnectionGrid" }, connections.map((connection) => {
        const isTd = connection.kind === "tdengine";
        const state = tests[connection.id];
        return h(
          "article",
          { key: connection.id, className: "tsCard tsConnectionCard" },
          h(
            "div",
            { className: "tsCardTop" },
            h(
              "div",
              { className: "tsCardTitleWrap" },
              h(
                "div",
                { className: "tsCardTitleRow" },
                h("h3", { className: "tsCardTitle", title: connection.name }, connection.name),
                h("span", { className: cx("tsBadge", isTd ? "tsBadgeTd" : "tsBadgeInflux") }, T(t, isTd ? "conn.kind.tdengine" : "conn.kind.influxdb3"))
              ),
              h("p", { className: "tsCardUrl", title: connection.url }, connection.url)
            ),
            h(
              "div",
              { className: "tsCardActions" },
              confirmDeleteId === connection.id ? h(
                React.Fragment,
                null,
                h("button", { type: "button", className: "ts-btn ts-btnDanger", onClick: () => removeConnection(connection.id) }, T(t, "conn.confirmDelete")),
                h("button", { type: "button", className: "ts-btn", onClick: () => setConfirmDeleteId(null) }, T(t, "cancel"))
              ) : h(
                React.Fragment,
                null,
                h(
                  "button",
                  { type: "button", className: "ts-btn", onClick: () => testExisting(connection.id), disabled: state && state.state === "pending" },
                  state && state.state === "pending" ? h(Spinner) : h(Icon, { name: "play", size: 13 }),
                  T(t, "conn.test")
                ),
                h(
                  "button",
                  { type: "button", className: "ts-iconBtn", onClick: () => openCopy(connection), "aria-label": T(t, "conn.copy"), title: T(t, "conn.copy") },
                  h(Icon, { name: "copy", size: 15 })
                ),
                h(
                  "button",
                  { type: "button", className: "ts-iconBtn", onClick: () => openEdit(connection), "aria-label": T(t, "edit"), title: T(t, "edit") },
                  h(Icon, { name: "edit", size: 15 })
                ),
                h(
                  "button",
                  { type: "button", className: "ts-iconBtn ts-iconBtnDanger", onClick: () => setConfirmDeleteId(connection.id), "aria-label": T(t, "delete"), title: T(t, "delete") },
                  h(Icon, { name: "trash", size: 15 })
                )
              )
            )
          ),
          h(
            "dl",
            { className: "tsMetaGrid" },
            h("div", null, h("dt", null, T(t, "conn.meta.database")), h("dd", null, connection.database)),
            isTd && connection.superTable ? h("div", null, h("dt", null, T(t, "conn.meta.superTable")), h("dd", null, connection.superTable)) : null,
            isTd ? h("div", null, h("dt", null, T(t, "conn.meta.username")), h("dd", null, connection.username)) : null,
            h(
              "div",
              null,
              h("dt", null, isTd ? T(t, "conn.field.password") : T(t, "conn.field.token")),
              h(
                "dd",
                { className: connection.hasSecret ? "tsCredentialSaved" : "tsCredentialEmpty" },
                connection.hasSecret ? T(t, "conn.meta.secretSaved") : T(t, "conn.meta.noSecret")
              )
            )
          ),
          state ? h(
            "div",
            {
              className: cx("tsTestResult", state.state === "pending" ? "" : state.state === "ok" ? "tsTestResultOk" : "tsTestResultError"),
              role: state.state === "error" ? "alert" : "status"
            },
            state.state === "pending" ? h(Spinner) : h(Icon, { name: state.state === "ok" ? "check" : "close", size: 15 }),
            state.state === "pending" ? h("div", null, T(t, "conn.testing")) : h(
              "div",
              null,
              h("strong", null, state.state === "ok" ? state.message : T(t, "conn.testFailed")),
              state.state === "ok" && state.detail ? h("span", { className: "tsTestDetail" }, state.detail) : null,
              state.state === "error" ? h("span", { className: "tsTestDetail" }, state.message) : null
            )
          ) : null
        );
      }))
    );
  }

  // shared/dictionary-entries.js
  function mergeDictionaryEntries(dictionary) {
    const syncedModels = Array.isArray(dictionary?.models) ? dictionary.models : [];
    const syncedProperties = Array.isArray(dictionary?.properties) ? dictionary.properties : [];
    const manual = dictionary?.manual && typeof dictionary.manual === "object" ? dictionary.manual : {};
    const manualModels = Array.isArray(manual.models) ? manual.models : [];
    const manualProperties = Array.isArray(manual.properties) ? manual.properties : [];
    const models = [];
    const modelIndex = /* @__PURE__ */ new Map();
    for (const model of syncedModels) {
      if (!model || typeof model.code !== "string") continue;
      modelIndex.set(model.code, models.length);
      models.push({ ...model, origin: "sync", overridesSync: false });
    }
    for (const model of manualModels) {
      if (!model || typeof model.code !== "string") continue;
      const index = modelIndex.get(model.code);
      if (index !== void 0) {
        models[index] = { ...models[index], ...model, origin: "manual", overridesSync: true };
      } else {
        modelIndex.set(model.code, models.length);
        models.push({ ...model, origin: "manual", overridesSync: false });
      }
    }
    const propertyKey = (property) => JSON.stringify([String(property.modelCode ?? ""), String(property.propertyCode ?? "")]);
    const properties = [];
    const propertyIndex = /* @__PURE__ */ new Map();
    for (const property of syncedProperties) {
      if (!property || typeof property.modelCode !== "string" || typeof property.propertyCode !== "string") continue;
      propertyIndex.set(propertyKey(property), properties.length);
      properties.push({ ...property, origin: "sync", overridesSync: false });
    }
    for (const property of manualProperties) {
      if (!property || typeof property.modelCode !== "string" || typeof property.propertyCode !== "string") continue;
      const key = propertyKey(property);
      const index = propertyIndex.get(key);
      if (index !== void 0) {
        properties[index] = { ...properties[index], ...property, origin: "manual", overridesSync: true };
      } else {
        propertyIndex.set(key, properties.length);
        properties.push({ ...property, origin: "manual", overridesSync: false });
      }
    }
    return { models, properties };
  }

  // src/client/thing-model-logic.js
  var THING_MODEL_SCRIPT_EXAMPLE = [
    "{",
    '  "thingModels": [ $map(data.items, function($m) {',
    "    {",
    '      "thingModelCode": $m.code,',
    '      "thingModelName": $m.name,',
    '      "properties": [ $map($m.properties, function($p) {',
    "        {",
    '          "propertyCode": $p.code,',
    '          "propertyName": $p.name,',
    '          "unit": $p.unit,',
    '          "dataType": $p.dataType,',
    '          "accessMode": $p.accessMode,',
    '          "description": $p.description',
    "        }",
    "      }) ]",
    "    }",
    "  }) ]",
    "}"
  ].join("\n");
  var THING_MODEL_MAPPING_FIELDS = [
    { key: "modelCode", labelKey: "tm.field.map.modelCode" },
    { key: "modelName", labelKey: "tm.field.map.modelName" },
    { key: "properties", labelKey: "tm.field.map.properties" },
    { key: "propertyCode", labelKey: "tm.field.map.propertyCode" },
    { key: "propertyName", labelKey: "tm.field.map.propertyName" },
    { key: "unit", labelKey: "tm.field.map.unit", optional: true },
    { key: "dataType", labelKey: "tm.field.map.dataType", optional: true },
    { key: "accessMode", labelKey: "tm.field.map.accessMode", optional: true },
    { key: "description", labelKey: "tm.field.map.description", optional: true }
  ];
  function thingSourceDraft() {
    return {
      name: "",
      baseUrl: "",
      authType: "apiKeyHeader",
      apiKey: "",
      hasApiKey: false,
      clearApiKey: false,
      authHeaderName: "X-API-Key",
      authQueryName: "api_key",
      method: "GET",
      path: "",
      headersText: "",
      queryText: "",
      body: "",
      timeoutMs: "10000",
      paginationMode: "none",
      itemsPath: "data.items",
      pageParam: "page",
      pageSizeParam: "pageSize",
      pageStart: "1",
      pageSize: "100",
      totalPath: "",
      cursorParam: "cursor",
      cursorPath: "",
      hasMorePath: "",
      maxPages: "20",
      transformMode: "mapping",
      script: "",
      mapping: {
        modelCode: "code",
        modelName: "name",
        properties: "properties",
        propertyCode: "code",
        propertyName: "name",
        unit: "unit",
        dataType: "dataType",
        description: "description"
      }
    };
  }
  function thingSourceDraftFrom(source) {
    const base = thingSourceDraft();
    const pagination = source.pagination || {};
    const transform = source.transform || {};
    const entriesText = (entries) => (Array.isArray(entries) ? entries : []).map((entry) => `${entry.name}=${entry.value}`).join("\n");
    return {
      ...base,
      name: source.name || "",
      baseUrl: source.baseUrl || "",
      authType: source.authType || "none",
      apiKey: "",
      hasApiKey: Boolean(source.hasApiKey),
      clearApiKey: false,
      authHeaderName: source.authConfig?.headerName || "X-API-Key",
      authQueryName: source.authConfig?.queryName || "api_key",
      method: source.method || "GET",
      path: source.path || "",
      headersText: entriesText(source.headers),
      queryText: entriesText(source.query),
      body: source.body || "",
      timeoutMs: String(source.timeoutMs ?? 1e4),
      paginationMode: pagination.mode || "none",
      itemsPath: pagination.itemsPath || "",
      pageParam: pagination.pageParam || "page",
      pageSizeParam: pagination.pageSizeParam || "pageSize",
      pageStart: String(pagination.pageStart ?? 1),
      pageSize: String(pagination.pageSize ?? 100),
      totalPath: pagination.totalPath || "",
      cursorParam: pagination.cursorParam || "cursor",
      cursorPath: pagination.cursorPath || "",
      hasMorePath: pagination.hasMorePath || "",
      maxPages: String(pagination.maxPages ?? 20),
      transformMode: transform.mode || "mapping",
      script: transform.script || "",
      mapping: { ...base.mapping, ...transform.mapping || {} }
    };
  }
  function thingSourcePayload(draft, editingId, t, copyFromId) {
    const parseEntries = (text) => {
      const entries = [];
      const lines = String(text || "").split(/\r?\n/);
      for (let index = 0; index < lines.length; index += 1) {
        const line = lines[index].trim();
        if (!line) continue;
        const eq = line.indexOf("=");
        if (eq < 1) throw new Error(T(t, "tm.field.entryError", { line: index + 1 }));
        entries.push({ name: line.slice(0, eq).trim(), value: line.slice(eq + 1).trim() });
      }
      return entries;
    };
    const payload = {
      name: draft.name,
      baseUrl: draft.baseUrl,
      authType: draft.authType,
      authConfig: { headerName: draft.authHeaderName, queryName: draft.authQueryName },
      apiKey: draft.authType === "none" ? "" : draft.apiKey,
      clearApiKey: draft.authType === "none" && draft.clearApiKey === true,
      method: draft.method,
      path: draft.path,
      headers: parseEntries(draft.headersText),
      query: parseEntries(draft.queryText),
      body: draft.method === "POST" ? draft.body : "",
      timeoutMs: draft.timeoutMs,
      pagination: {
        mode: draft.paginationMode,
        itemsPath: draft.itemsPath,
        pageParam: draft.pageParam,
        pageSizeParam: draft.pageSizeParam,
        pageStart: draft.pageStart,
        pageSize: draft.pageSize,
        totalPath: draft.totalPath,
        cursorParam: draft.cursorParam,
        cursorPath: draft.cursorPath,
        hasMorePath: draft.hasMorePath,
        maxPages: draft.maxPages
      },
      transform: { mode: draft.transformMode, mapping: draft.mapping, script: draft.script }
    };
    if (editingId) payload.id = editingId;
    else if (copyFromId) payload.copyApiKeyFrom = copyFromId;
    return payload;
  }
  function thingModelPreviewRows(thingModels, limit = 60) {
    const rows = [];
    let total = 0;
    for (const model of thingModels || []) {
      const properties = Array.isArray(model.properties) ? model.properties : [];
      total += properties.length > 0 ? properties.length : 1;
    }
    for (const model of thingModels || []) {
      const properties = Array.isArray(model.properties) ? model.properties : [];
      if (properties.length === 0) {
        if (rows.length < limit) rows.push({ model, property: null });
        continue;
      }
      for (const property of properties) {
        if (rows.length >= limit) break;
        rows.push({ model, property });
      }
      if (rows.length >= limit) break;
    }
    return { rows, total };
  }
  var DICTIONARY_DEFAULT_COLUMNS = Object.freeze({
    model: "thing_model_code",
    property: "property_code"
  });
  function dictionaryColumnsText(dictionary) {
    const columns = dictionary && dictionary.columns && typeof dictionary.columns === "object" ? dictionary.columns : {};
    const text = (value, fallback) => Array.isArray(value) ? value.join(", ") : fallback;
    return {
      model: text(columns.model, DICTIONARY_DEFAULT_COLUMNS.model),
      property: text(columns.property, DICTIONARY_DEFAULT_COLUMNS.property)
    };
  }
  function parseDictionaryColumnNames(text) {
    const names = [];
    const seen = /* @__PURE__ */ new Set();
    for (const part of String(text || "").split(/[\r\n,，]+/)) {
      const name = part.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      names.push(name);
    }
    return names;
  }
  function dictionaryColumnsPayload(text) {
    const source = text && typeof text === "object" ? text : {};
    return {
      model: parseDictionaryColumnNames(source.model),
      property: parseDictionaryColumnNames(source.property)
    };
  }
  function manualModelDraft(entry) {
    return {
      code: entry && typeof entry.code === "string" ? entry.code : "",
      name: entry && typeof entry.name === "string" ? entry.name : ""
    };
  }
  function manualPropertyDraft(entry, modelCode = "") {
    return {
      modelCode: entry && typeof entry.modelCode === "string" ? entry.modelCode : modelCode,
      propertyCode: entry && typeof entry.propertyCode === "string" ? entry.propertyCode : "",
      name: entry && typeof entry.name === "string" ? entry.name : "",
      unit: entry && typeof entry.unit === "string" ? entry.unit : "",
      dataType: entry && typeof entry.dataType === "string" ? entry.dataType : "",
      accessMode: entry && typeof entry.accessMode === "string" ? entry.accessMode : "",
      description: entry && typeof entry.description === "string" ? entry.description : ""
    };
  }
  function manualModelPayload(draft) {
    const source = draft && typeof draft === "object" ? draft : {};
    return { code: String(source.code || ""), name: String(source.name || "") };
  }
  function manualPropertyPayload(draft) {
    const source = draft && typeof draft === "object" ? draft : {};
    const text = (value) => value === void 0 || value === null ? "" : String(value);
    return {
      modelCode: text(source.modelCode),
      propertyCode: text(source.propertyCode),
      name: text(source.name),
      unit: text(source.unit),
      dataType: text(source.dataType),
      accessMode: text(source.accessMode),
      description: text(source.description)
    };
  }
  function dictionaryPreviewRows(dictionary, limit = 240) {
    const merged = mergeDictionaryEntries(dictionary);
    const byModel = /* @__PURE__ */ new Map();
    for (const property of merged.properties) {
      if (!byModel.has(property.modelCode)) byModel.set(property.modelCode, []);
      byModel.get(property.modelCode).push(property);
    }
    const rows = [];
    let truncated = false;
    for (const model of merged.models) {
      const properties = byModel.get(model.code) || [];
      const added = properties.length > 0 ? properties : [null];
      for (const property of added) {
        if (rows.length >= limit) {
          truncated = true;
          break;
        }
        rows.push({ model, property });
      }
      if (truncated) break;
    }
    return { rows, truncated };
  }

  // src/client/thing-models.js
  var MANUAL_MODEL_PAGE = 40;
  function manualPropertyKey(entry) {
    return JSON.stringify([String(entry?.modelCode ?? ""), String(entry?.propertyCode ?? "")]);
  }
  var mergedCache = /* @__PURE__ */ new WeakMap();
  var previewCache = /* @__PURE__ */ new WeakMap();
  function cachedMerged(dictionary) {
    if (!dictionary || typeof dictionary !== "object") return mergeDictionaryEntries(dictionary);
    let merged = mergedCache.get(dictionary);
    if (!merged) {
      merged = mergeDictionaryEntries(dictionary);
      mergedCache.set(dictionary, merged);
    }
    return merged;
  }
  function cachedPreview(dictionary) {
    if (!dictionary || typeof dictionary !== "object") return { rows: [], truncated: false };
    let preview = previewCache.get(dictionary);
    if (!preview) {
      preview = dictionaryPreviewRows(dictionary, 240);
      previewCache.set(dictionary, preview);
    }
    return preview;
  }
  function ManualEntryForm({ connection, editor, models, savingManual, onSubmit, onCancel, t }) {
    const [draft, setDraft] = useState(() => editor.draft);
    const updateDraft = (key, value) => setDraft((previous) => ({ ...previous, [key]: value }));
    return h(
      "form",
      {
        className: "tsModelManualForm",
        onSubmit: (event) => onSubmit(event, draft),
        noValidate: true
      },
      h(
        "h6",
        { className: "tsModelManualFormTitle" },
        T(t, editor.kind === "model" ? editor.original ? "tm.dict.manualEditModelTitle" : "tm.dict.manualAddModelTitle" : editor.original ? "tm.dict.manualEditPropertyTitle" : "tm.dict.manualAddPropertyTitle")
      ),
      editor.kind === "model" ? h(
        "div",
        { className: "tsModelColumnGrid" },
        h(Field, {
          label: T(t, "tm.dict.manualModelCode") + " *",
          htmlFor: `ts-tm-manual-model-code-${connection.id}`
        }, h("input", {
          id: `ts-tm-manual-model-code-${connection.id}`,
          className: "ts-input",
          type: "text",
          value: draft.code,
          maxLength: 256,
          spellCheck: false,
          autoComplete: "off",
          onChange: (event) => updateDraft("code", event.target.value)
        })),
        h(Field, {
          label: T(t, "tm.dict.manualModelName") + " *",
          htmlFor: `ts-tm-manual-model-name-${connection.id}`
        }, h("input", {
          id: `ts-tm-manual-model-name-${connection.id}`,
          className: "ts-input",
          type: "text",
          value: draft.name,
          maxLength: 500,
          spellCheck: false,
          autoComplete: "off",
          onChange: (event) => updateDraft("name", event.target.value)
        }))
      ) : h(
        "div",
        { className: "tsModelMapGrid" },
        h(Field, {
          label: T(t, "tm.dict.manualPropertyModel") + " *",
          htmlFor: `ts-tm-manual-prop-model-${connection.id}`
        }, h("select", {
          id: `ts-tm-manual-prop-model-${connection.id}`,
          className: "ts-input ts-select",
          value: draft.modelCode,
          onChange: (event) => updateDraft("modelCode", event.target.value)
        }, models.map((model) => h(
          "option",
          { key: model.code, value: model.code },
          `${model.name} (${model.code})`
        )))),
        h(Field, {
          label: T(t, "tm.dict.manualPropertyCode") + " *",
          htmlFor: `ts-tm-manual-prop-code-${connection.id}`
        }, h("input", {
          id: `ts-tm-manual-prop-code-${connection.id}`,
          className: "ts-input",
          type: "text",
          value: draft.propertyCode,
          maxLength: 256,
          spellCheck: false,
          autoComplete: "off",
          onChange: (event) => updateDraft("propertyCode", event.target.value)
        })),
        h(Field, {
          label: T(t, "tm.dict.manualPropertyName") + " *",
          htmlFor: `ts-tm-manual-prop-name-${connection.id}`
        }, h("input", {
          id: `ts-tm-manual-prop-name-${connection.id}`,
          className: "ts-input",
          type: "text",
          value: draft.name,
          maxLength: 500,
          onChange: (event) => updateDraft("name", event.target.value)
        })),
        h(Field, {
          label: T(t, "tm.dict.manualUnit"),
          htmlFor: `ts-tm-manual-prop-unit-${connection.id}`
        }, h("input", {
          id: `ts-tm-manual-prop-unit-${connection.id}`,
          className: "ts-input",
          type: "text",
          value: draft.unit,
          maxLength: 100,
          spellCheck: false,
          autoComplete: "off",
          onChange: (event) => updateDraft("unit", event.target.value)
        })),
        h(Field, {
          label: T(t, "tm.dict.manualDataType"),
          htmlFor: `ts-tm-manual-prop-datatype-${connection.id}`
        }, h("input", {
          id: `ts-tm-manual-prop-datatype-${connection.id}`,
          className: "ts-input",
          type: "text",
          value: draft.dataType,
          maxLength: 100,
          spellCheck: false,
          autoComplete: "off",
          onChange: (event) => updateDraft("dataType", event.target.value)
        })),
        h(Field, {
          label: T(t, "tm.dict.manualAccessMode"),
          htmlFor: `ts-tm-manual-prop-access-${connection.id}`
        }, h("input", {
          id: `ts-tm-manual-prop-access-${connection.id}`,
          className: "ts-input",
          type: "text",
          value: draft.accessMode,
          maxLength: 100,
          spellCheck: false,
          autoComplete: "off",
          onChange: (event) => updateDraft("accessMode", event.target.value)
        })),
        h(Field, {
          label: T(t, "tm.dict.manualDescription"),
          htmlFor: `ts-tm-manual-prop-desc-${connection.id}`
        }, h("input", {
          id: `ts-tm-manual-prop-desc-${connection.id}`,
          className: "ts-input",
          type: "text",
          value: draft.description,
          maxLength: 1e3,
          onChange: (event) => updateDraft("description", event.target.value)
        }))
      ),
      h(
        "div",
        { className: "tsModelManualFormActions" },
        h(
          "button",
          {
            type: "submit",
            className: "ts-btn ts-btnPrimary ts-btnSmall",
            disabled: savingManual
          },
          savingManual ? h(Spinner) : h(Icon, { name: "check", size: 14 }),
          T(t, savingManual ? "tm.dict.savingManual" : "save")
        ),
        h("button", {
          type: "button",
          className: "ts-btn ts-btnSmall",
          onClick: onCancel
        }, T(t, "cancel"))
      )
    );
  }
  function ThingModelsView({ data, onRefresh, t, setLeaveGuard }) {
    const sources = Array.isArray(data.thingSources) ? data.thingSources : [];
    const connections = Array.isArray(data.connections) ? data.connections : [];
    const dictionaries = Array.isArray(data.dictionaries) ? data.dictionaries : [];
    const [mode, setMode] = useState("list");
    const [editingId, setEditingId] = useState(null);
    const [copyingFrom, setCopyingFrom] = useState(null);
    const [draft, setDraft] = useState(() => thingSourceDraft());
    const baselineRef = useRef(JSON.stringify(thingSourceDraft()));
    const [testing, setTesting] = useState(false);
    const [saving, setSaving] = useState(false);
    const [testResult, setTestResult] = useState(null);
    const [error, setError] = useState("");
    const [flash, setFlash] = useState("");
    const [confirmDeleteId, setConfirmDeleteId] = useState(null);
    const [refreshing, setRefreshing] = useState(false);
    const [showKey, setShowKey] = useState(false);
    const [syncChoices, setSyncChoices] = useState({});
    const [syncingId, setSyncingId] = useState(null);
    const [columnDrafts, setColumnDrafts] = useState({});
    const [savingColumnsId, setSavingColumnsId] = useState(null);
    const [manualEditor, setManualEditor] = useState(null);
    const [savingManual, setSavingManual] = useState(false);
    const [deletingManual, setDeletingManual] = useState(null);
    const [manualModelLimits, setManualModelLimits] = useState({});
    const [expandedDicts, setExpandedDicts] = useState({});
    const dirty = mode === "form" && JSON.stringify(draft) !== baselineRef.current;
    useLeaveGuard(setLeaveGuard, dirty, T(t, "tm.unsavedConfirm"));
    useEffect(() => {
      if (!flash) return void 0;
      const timer = setTimeout(() => setFlash(""), 6e3);
      return () => clearTimeout(timer);
    }, [flash]);
    const openAdd = () => {
      const next = thingSourceDraft();
      baselineRef.current = JSON.stringify(next);
      setDraft(next);
      setEditingId(null);
      setCopyingFrom(null);
      setMode("form");
      setTestResult(null);
      setError("");
      setFlash("");
      setConfirmDeleteId(null);
      setShowKey(false);
    };
    const openEdit = (source) => {
      const next = thingSourceDraftFrom(source);
      baselineRef.current = JSON.stringify(next);
      setDraft(next);
      setEditingId(source.id);
      setCopyingFrom(null);
      setMode("form");
      setTestResult(null);
      setError("");
      setFlash("");
      setConfirmDeleteId(null);
      setShowKey(false);
    };
    const openCopy = (source) => {
      const next = {
        ...thingSourceDraftFrom(source),
        name: nextCopyName(source.name, sources.map((item) => item.name), t),
        apiKey: "",
        hasApiKey: false,
        clearApiKey: false
      };
      baselineRef.current = JSON.stringify(next);
      setDraft(next);
      setEditingId(null);
      setCopyingFrom({ id: source.id, name: source.name, hasApiKey: Boolean(source.hasApiKey) });
      setMode("form");
      setTestResult(null);
      setError("");
      setFlash("");
      setConfirmDeleteId(null);
      setShowKey(false);
    };
    const updateDraft = (patch) => {
      setDraft((previous) => ({ ...previous, ...patch }));
      setTestResult(null);
      setError("");
    };
    const updateMapping = (key, value) => {
      setDraft((previous) => ({ ...previous, mapping: { ...previous.mapping, [key]: value } }));
      setTestResult(null);
      setError("");
    };
    const changeAuthType = (authType) => {
      setDraft((previous) => ({
        ...previous,
        authType,
        clearApiKey: authType === "none" ? previous.clearApiKey : false
      }));
      setTestResult(null);
      setError("");
    };
    const closeForm = () => {
      if (dirty && !confirmDialog(T(t, "tm.unsavedConfirm"))) return;
      setMode("list");
      setEditingId(null);
      setCopyingFrom(null);
      setError("");
      setTestResult(null);
    };
    const buildPayload = () => thingSourcePayload(draft, editingId, t, copyingFrom ? copyingFrom.id : "");
    const runFormTest = async () => {
      setError("");
      setTestResult(null);
      let payload;
      try {
        payload = buildPayload();
      } catch (err) {
        setError(errorMessage(err));
        return;
      }
      setTesting(true);
      try {
        const result = await callApi(RPC_ACTIONS.THING_SOURCES_TEST, payload);
        setTestResult({ kind: "ok", data: result });
      } catch (err) {
        setTestResult({ kind: "error", message: errorMessage(err) });
      } finally {
        setTesting(false);
      }
    };
    const save = async (event) => {
      if (event && event.preventDefault) event.preventDefault();
      setError("");
      let payload;
      try {
        payload = buildPayload();
      } catch (err) {
        setError(errorMessage(err));
        return;
      }
      setSaving(true);
      try {
        const saved = await callApi(RPC_ACTIONS.THING_SOURCES_SAVE, payload);
        setMode("list");
        setEditingId(null);
        setCopyingFrom(null);
        setTestResult(null);
        setFlash(T(t, "tm.savedMessage", { name: saved.name }));
        await onRefresh().catch(() => {
        });
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setSaving(false);
      }
    };
    const removeSource = async (source) => {
      setError("");
      try {
        await callApi(RPC_ACTIONS.THING_SOURCES_DELETE, { id: source.id });
        setConfirmDeleteId(null);
        setFlash(T(t, "tm.deletedMessage"));
        await onRefresh().catch(() => {
        });
      } catch (err) {
        setConfirmDeleteId(null);
        setError(errorMessage(err));
      }
    };
    const refreshList = async () => {
      setRefreshing(true);
      setError("");
      try {
        await onRefresh();
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setRefreshing(false);
      }
    };
    const columnChoiceFor = (connection, dictionary) => columnDrafts[connection.id] || dictionaryColumnsText(dictionary);
    const updateColumnDraft = (connection, dictionary, key, value) => {
      setColumnDrafts((previous) => ({
        ...previous,
        [connection.id]: {
          ...columnChoiceFor(connection, dictionary),
          ...previous[connection.id] || {},
          [key]: value
        }
      }));
    };
    const clearColumnDraft = (connectionId) => {
      setColumnDrafts((previous) => {
        if (!(connectionId in previous)) return previous;
        const next = { ...previous };
        delete next[connectionId];
        return next;
      });
    };
    const syncDictionary = async (connection) => {
      const dictionary = dictionaries.find((item) => item.connectionId === connection.id);
      const sourceId = syncChoices[connection.id] || (dictionary && sources.some((source2) => source2.id === dictionary.sourceId) ? dictionary.sourceId : "") || (sources[0] ? sources[0].id : "");
      if (!sourceId) {
        setError(T(t, "tm.dict.noSources"));
        return;
      }
      const source = sources.find((item) => item.id === sourceId);
      if (!source) {
        setError(T(t, "tm.dict.noSources"));
        return;
      }
      const confirmKey = dictionary ? "tm.dict.syncConfirm" : "tm.dict.syncConfirmNew";
      if (!confirmDialog(T(t, confirmKey, { source: source.name, connection: connection.name }))) return;
      setSyncingId(connection.id);
      setError("");
      setFlash("");
      try {
        const result = await callApi(RPC_ACTIONS.THING_SOURCES_SYNC, {
          sourceId,
          connectionId: connection.id,
          columns: dictionaryColumnsPayload(columnChoiceFor(connection, dictionary))
        });
        clearColumnDraft(connection.id);
        setFlash(T(t, "tm.dict.syncDone", {
          models: result.modelCount,
          properties: result.propertyCount,
          connection: connection.name
        }));
        await onRefresh().catch(() => {
        });
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setSyncingId(null);
      }
    };
    const saveDictionaryColumns = async (connection, dictionary) => {
      setSavingColumnsId(connection.id);
      setError("");
      setFlash("");
      try {
        await callApi(RPC_ACTIONS.DICTIONARIES_SAVE, {
          connectionId: connection.id,
          columns: dictionaryColumnsPayload(columnChoiceFor(connection, dictionary))
        });
        clearColumnDraft(connection.id);
        setFlash(T(t, "tm.dict.columnsSaved", { connection: connection.name }));
        await onRefresh().catch(() => {
        });
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setSavingColumnsId(null);
      }
    };
    const clearDictionary = async (connection) => {
      if (!confirmDialog(T(t, "tm.dict.confirmClear", { connection: connection.name }))) return;
      setError("");
      try {
        await callApi(RPC_ACTIONS.DICTIONARIES_DELETE, { connectionId: connection.id });
        if (manualEditor && manualEditor.connectionId === connection.id) setManualEditor(null);
        setFlash(T(t, "tm.dict.cleared", { connection: connection.name }));
        await onRefresh().catch(() => {
        });
      } catch (err) {
        setError(errorMessage(err));
      }
    };
    const openManualModel = (connection, entry) => {
      setError("");
      setManualEditor({
        connectionId: connection.id,
        kind: "model",
        original: entry ? { code: entry.code } : null,
        draft: manualModelDraft(entry)
      });
    };
    const openManualProperty = (connection, entry, modelCode) => {
      setError("");
      setManualEditor({
        connectionId: connection.id,
        kind: "property",
        original: entry ? { modelCode: entry.modelCode, propertyCode: entry.propertyCode } : null,
        draft: manualPropertyDraft(entry, modelCode || "")
      });
    };
    const closeManualEditor = () => setManualEditor(null);
    const saveManualEntry = async (event, connection, editor, draft2) => {
      if (event && event.preventDefault) event.preventDefault();
      if (!editor) return;
      setSavingManual(true);
      setError("");
      setFlash("");
      try {
        const kind = editor.kind;
        await callApi(RPC_ACTIONS.DICTIONARIES_MANUAL_SAVE, {
          connectionId: connection.id,
          kind,
          entry: kind === "model" ? manualModelPayload(draft2) : manualPropertyPayload(draft2),
          ...editor.original ? { original: editor.original } : {}
        });
        setManualEditor(null);
        setFlash(T(t, "tm.dict.manualSaved", { connection: connection.name }));
        await onRefresh().catch(() => {
        });
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setSavingManual(false);
      }
    };
    const deleteManualEntry = async (connection, kind, payload, label) => {
      if (!confirmDialog(T(t, "tm.dict.manualDeleteConfirm", { connection: connection.name, name: label }))) return;
      const key = `${connection.id}:${kind}:${JSON.stringify(payload)}`;
      setDeletingManual(key);
      setError("");
      setFlash("");
      try {
        await callApi(RPC_ACTIONS.DICTIONARIES_MANUAL_DELETE, { connectionId: connection.id, kind, ...payload });
        if (manualEditor && manualEditor.connectionId === connection.id) setManualEditor(null);
        setFlash(T(t, "tm.dict.manualDeleted", { connection: connection.name }));
        await onRefresh().catch(() => {
        });
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setDeletingManual(null);
      }
    };
    if (mode === "form") {
      const hasStoredSecret = Boolean(draft.hasApiKey);
      const preview = testResult && testResult.kind === "ok" ? thingModelPreviewRows(testResult.data.thingModels, 60) : null;
      const authOptions = ["none", "bearer", "apiKeyHeader", "apiKeyQuery"];
      const paginationOptions = ["none", "page", "cursor"];
      return h(
        "section",
        { className: "tsSection" },
        h(
          "div",
          { className: "tsSectionHead" },
          h(
            "div",
            null,
            h(
              "button",
              { type: "button", className: "ts-backBtn", onClick: closeForm },
              h(Icon, { name: "back", size: 15 }),
              T(t, "tm.back")
            ),
            h("h2", { className: "tsSectionTitle" }, T(t, copyingFrom ? "tm.copyTitle" : editingId ? "tm.editTitle" : "tm.addTitle")),
            h("p", { className: "tsSectionSub" }, T(t, "tm.editorSubtitle"))
          )
        ),
        h(
          "form",
          { className: "tsFormCard", onSubmit: save, noValidate: true },
          h(
            "div",
            { className: "tsFormNotices" },
            h("div", { className: "tsFormIntro" }, h(Icon, { name: "lock", size: 17 }), h("span", null, T(t, "tm.formIntro"))),
            copyingFrom ? h(
              "div",
              { className: "tsCopyNote", role: "status" },
              h(Icon, { name: "copy", size: 14 }),
              h("span", null, T(t, copyingFrom.hasApiKey && draft.authType !== "none" ? "tm.copyHintSecret" : "tm.copyHint", { name: copyingFrom.name }))
            ) : null
          ),
          error ? h(Banner, { variant: "error", onClose: () => setError(""), closeLabel: T(t, "common.close") }, error) : null,
          h(
            "div",
            { className: "tsFormGrid" },
            h(
              Field,
              { label: T(t, "tm.field.name") + " *", htmlFor: "ts-tm-name" },
              h("input", {
                id: "ts-tm-name",
                className: "ts-input",
                type: "text",
                value: draft.name,
                maxLength: 100,
                placeholder: T(t, "tm.field.namePlaceholder"),
                autoFocus: true,
                onChange: (event) => updateDraft({ name: event.target.value })
              })
            ),
            h(
              Field,
              { label: T(t, "tm.field.authType"), htmlFor: "ts-tm-auth-type" },
              h("select", {
                id: "ts-tm-auth-type",
                className: "ts-input ts-select",
                value: draft.authType,
                onChange: (event) => changeAuthType(event.target.value)
              }, authOptions.map((value) => h("option", { key: value, value }, T(t, `tm.field.auth.${value}`))))
            ),
            h(
              "div",
              { className: "ts-span2" },
              h(
                Field,
                { label: T(t, "tm.field.baseUrl") + " *", htmlFor: "ts-tm-base-url", help: T(t, "tm.field.baseUrlHelp") },
                h("input", {
                  id: "ts-tm-base-url",
                  className: "ts-input",
                  type: "url",
                  value: draft.baseUrl,
                  placeholder: T(t, "tm.field.baseUrlPlaceholder"),
                  spellCheck: false,
                  autoComplete: "off",
                  onChange: (event) => updateDraft({ baseUrl: event.target.value })
                })
              )
            ),
            draft.authType === "apiKeyHeader" ? h(
              Field,
              { label: T(t, "tm.field.headerName"), htmlFor: "ts-tm-header-name", help: T(t, "tm.field.headerNameHelp") },
              h("input", {
                id: "ts-tm-header-name",
                className: "ts-input",
                type: "text",
                value: draft.authHeaderName,
                maxLength: 200,
                spellCheck: false,
                autoComplete: "off",
                onChange: (event) => updateDraft({ authHeaderName: event.target.value })
              })
            ) : null,
            draft.authType === "apiKeyQuery" ? h(
              Field,
              { label: T(t, "tm.field.queryName"), htmlFor: "ts-tm-query-name", help: T(t, "tm.field.queryNameHelp") },
              h("input", {
                id: "ts-tm-query-name",
                className: "ts-input",
                type: "text",
                value: draft.authQueryName,
                maxLength: 200,
                spellCheck: false,
                autoComplete: "off",
                onChange: (event) => updateDraft({ authQueryName: event.target.value })
              })
            ) : null,
            draft.authType !== "none" ? h(
              "div",
              { className: "ts-span2" },
              h(
                Field,
                {
                  label: T(t, "tm.field.apiKey") + " *",
                  htmlFor: "ts-tm-api-key",
                  help: T(t, "tm.field.apiKeyHelp")
                },
                h(
                  "div",
                  { className: "ts-secretWrap" },
                  h("input", {
                    id: "ts-tm-api-key",
                    className: "ts-input",
                    type: showKey ? "text" : "password",
                    value: draft.apiKey,
                    maxLength: 4e3,
                    spellCheck: false,
                    autoComplete: "new-password",
                    placeholder: hasStoredSecret && !draft.apiKey ? T(t, "tm.field.apiKeyKeep") : T(t, "tm.field.apiKeyPlaceholder"),
                    onChange: (event) => updateDraft({ apiKey: event.target.value })
                  }),
                  h("button", {
                    type: "button",
                    className: "ts-iconBtn ts-secretToggle",
                    "aria-label": T(t, showKey ? "tm.field.hideKey" : "tm.field.showKey"),
                    onClick: () => setShowKey((value) => !value)
                  }, h(Icon, { name: showKey ? "eyeOff" : "eye", size: 15 }))
                )
              ),
              hasStoredSecret ? h("p", { className: "ts-help" }, T(t, "tm.field.secretSaved")) : null
            ) : hasStoredSecret ? h(
              "label",
              { className: "ts-checkboxRow ts-span2" },
              h("input", {
                type: "checkbox",
                checked: draft.clearApiKey,
                onChange: (event) => updateDraft({ clearApiKey: event.target.checked, apiKey: "" })
              }),
              h("span", null, T(t, "tm.field.clearApiKey"))
            ) : null
          ),
          h(
            "div",
            { className: "tsModelSubsection" },
            h("h3", { className: "tsModelSubTitle" }, T(t, "tm.section.request")),
            h(
              "div",
              { className: "tsFormGrid" },
              h(
                Field,
                { label: T(t, "tm.field.method"), htmlFor: "ts-tm-method" },
                h("select", {
                  id: "ts-tm-method",
                  className: "ts-input ts-select",
                  value: draft.method,
                  onChange: (event) => updateDraft({ method: event.target.value })
                }, ["GET", "POST"].map((value) => h("option", { key: value, value }, value)))
              ),
              h("div", null),
              h(
                "div",
                { className: "ts-span2" },
                h(
                  Field,
                  { label: T(t, "tm.field.path"), htmlFor: "ts-tm-path", help: T(t, "tm.field.pathHelp") },
                  h("input", {
                    id: "ts-tm-path",
                    className: "ts-input",
                    type: "text",
                    value: draft.path,
                    maxLength: 2e3,
                    placeholder: T(t, "tm.field.pathPlaceholder"),
                    spellCheck: false,
                    autoComplete: "off",
                    onChange: (event) => updateDraft({ path: event.target.value })
                  })
                )
              ),
              h(
                Field,
                { label: T(t, "tm.field.headers"), htmlFor: "ts-tm-headers", help: T(t, "tm.field.headersHelp") },
                h("textarea", {
                  id: "ts-tm-headers",
                  className: "ts-textarea tsModelLines",
                  value: draft.headersText,
                  placeholder: T(t, "tm.field.headersPlaceholder"),
                  spellCheck: false,
                  rows: 3,
                  onChange: (event) => updateDraft({ headersText: event.target.value })
                })
              ),
              h(
                Field,
                { label: T(t, "tm.field.query"), htmlFor: "ts-tm-query", help: T(t, "tm.field.queryHelp") },
                h("textarea", {
                  id: "ts-tm-query",
                  className: "ts-textarea tsModelLines",
                  value: draft.queryText,
                  placeholder: T(t, "tm.field.queryPlaceholder"),
                  spellCheck: false,
                  rows: 3,
                  onChange: (event) => updateDraft({ queryText: event.target.value })
                })
              ),
              h(
                Field,
                { label: T(t, "tm.field.timeoutMs"), htmlFor: "ts-tm-timeout", help: T(t, "tm.field.timeoutHelp") },
                h("input", {
                  id: "ts-tm-timeout",
                  className: "ts-input",
                  type: "number",
                  min: 1e3,
                  max: 3e4,
                  step: 1e3,
                  value: draft.timeoutMs,
                  onChange: (event) => updateDraft({ timeoutMs: event.target.value })
                })
              ),
              draft.method === "POST" ? h(
                "div",
                { className: "ts-span2" },
                h(
                  Field,
                  { label: T(t, "tm.field.body"), htmlFor: "ts-tm-body", help: T(t, "tm.field.bodyHelp") },
                  h("textarea", {
                    id: "ts-tm-body",
                    className: "ts-textarea tsModelLines",
                    value: draft.body,
                    placeholder: T(t, "tm.field.bodyPlaceholder"),
                    spellCheck: false,
                    rows: 4,
                    onChange: (event) => updateDraft({ body: event.target.value })
                  })
                )
              ) : null
            )
          ),
          h(
            "div",
            { className: "tsModelSubsection" },
            h("h3", { className: "tsModelSubTitle" }, T(t, "tm.section.pagination")),
            h(
              "div",
              { className: "tsFormGrid" },
              h(
                "div",
                { className: "ts-span2 tsPaginationGuide" },
                h("p", { className: "ts-help" }, T(t, "tm.field.paginationIntro")),
                draft.paginationMode === "page" ? h("p", { className: "tsPaginationExample" }, T(t, "tm.field.paginationPageExample")) : draft.paginationMode === "cursor" ? h("p", { className: "tsPaginationExample" }, T(t, "tm.field.paginationCursorExample")) : null
              ),
              h(
                Field,
                { label: T(t, "tm.field.paginationMode"), htmlFor: "ts-tm-pagination-mode" },
                h("select", {
                  id: "ts-tm-pagination-mode",
                  className: "ts-input ts-select",
                  value: draft.paginationMode,
                  onChange: (event) => updateDraft({ paginationMode: event.target.value })
                }, paginationOptions.map((value) => h("option", { key: value, value }, T(t, `tm.field.pagination.${value}`))))
              ),
              h("div", null),
              h(
                Field,
                { label: T(t, "tm.field.itemsPath") + " *", htmlFor: "ts-tm-items-path", help: T(t, "tm.field.itemsPathHelp") },
                h("input", {
                  id: "ts-tm-items-path",
                  className: "ts-input",
                  type: "text",
                  value: draft.itemsPath,
                  maxLength: 500,
                  placeholder: "data.items",
                  spellCheck: false,
                  autoComplete: "off",
                  onChange: (event) => updateDraft({ itemsPath: event.target.value })
                })
              ),
              draft.paginationMode !== "none" ? h(
                Field,
                { label: T(t, "tm.field.maxPages"), htmlFor: "ts-tm-max-pages", help: T(t, "tm.field.maxPagesHelp") },
                h("input", {
                  id: "ts-tm-max-pages",
                  className: "ts-input",
                  type: "number",
                  min: 1,
                  max: 50,
                  value: draft.maxPages,
                  onChange: (event) => updateDraft({ maxPages: event.target.value })
                })
              ) : null,
              draft.paginationMode === "page" ? h(
                Field,
                { label: T(t, "tm.field.pageParam"), htmlFor: "ts-tm-page-param", help: T(t, "tm.field.pageParamHelp") },
                h("input", {
                  id: "ts-tm-page-param",
                  className: "ts-input",
                  type: "text",
                  value: draft.pageParam,
                  maxLength: 200,
                  placeholder: "page",
                  spellCheck: false,
                  autoComplete: "off",
                  onChange: (event) => updateDraft({ pageParam: event.target.value })
                })
              ) : null,
              draft.paginationMode !== "none" ? h(
                Field,
                { label: T(t, "tm.field.pageSizeParam"), htmlFor: "ts-tm-page-size-param", help: T(t, "tm.field.pageSizeParamHelp") },
                h("input", {
                  id: "ts-tm-page-size-param",
                  className: "ts-input",
                  type: "text",
                  value: draft.pageSizeParam,
                  maxLength: 200,
                  placeholder: "pageSize",
                  spellCheck: false,
                  autoComplete: "off",
                  onChange: (event) => updateDraft({ pageSizeParam: event.target.value })
                })
              ) : null,
              draft.paginationMode === "page" ? h(
                Field,
                { label: T(t, "tm.field.pageStart"), htmlFor: "ts-tm-page-start", help: T(t, "tm.field.pageStartHelp") },
                h("input", {
                  id: "ts-tm-page-start",
                  className: "ts-input",
                  type: "number",
                  min: 0,
                  value: draft.pageStart,
                  onChange: (event) => updateDraft({ pageStart: event.target.value })
                })
              ) : null,
              draft.paginationMode !== "none" ? h(
                Field,
                { label: T(t, "tm.field.pageSize"), htmlFor: "ts-tm-page-size", help: T(t, "tm.field.pageSizeHelp") },
                h("input", {
                  id: "ts-tm-page-size",
                  className: "ts-input",
                  type: "number",
                  min: 1,
                  max: 1e3,
                  value: draft.pageSize,
                  onChange: (event) => updateDraft({ pageSize: event.target.value })
                })
              ) : null,
              draft.paginationMode === "page" ? h(
                "div",
                { className: "ts-span2" },
                h(
                  Field,
                  { label: T(t, "tm.field.totalPath"), htmlFor: "ts-tm-total-path", help: T(t, "tm.field.totalPathHelp") },
                  h("input", {
                    id: "ts-tm-total-path",
                    className: "ts-input",
                    type: "text",
                    value: draft.totalPath,
                    maxLength: 500,
                    placeholder: "data.total",
                    spellCheck: false,
                    autoComplete: "off",
                    onChange: (event) => updateDraft({ totalPath: event.target.value })
                  })
                )
              ) : null,
              draft.paginationMode === "cursor" ? h(
                Field,
                { label: T(t, "tm.field.cursorParam"), htmlFor: "ts-tm-cursor-param", help: T(t, "tm.field.cursorParamHelp") },
                h("input", {
                  id: "ts-tm-cursor-param",
                  className: "ts-input",
                  type: "text",
                  value: draft.cursorParam,
                  maxLength: 200,
                  placeholder: "cursor",
                  spellCheck: false,
                  autoComplete: "off",
                  onChange: (event) => updateDraft({ cursorParam: event.target.value })
                })
              ) : null,
              draft.paginationMode === "cursor" ? h(
                Field,
                { label: T(t, "tm.field.cursorPath") + " *", htmlFor: "ts-tm-cursor-path", help: T(t, "tm.field.cursorPathHelp") },
                h("input", {
                  id: "ts-tm-cursor-path",
                  className: "ts-input",
                  type: "text",
                  value: draft.cursorPath,
                  maxLength: 500,
                  placeholder: "data.nextCursor",
                  spellCheck: false,
                  autoComplete: "off",
                  onChange: (event) => updateDraft({ cursorPath: event.target.value })
                })
              ) : null,
              draft.paginationMode === "cursor" ? h(
                "div",
                { className: "ts-span2" },
                h(
                  Field,
                  { label: T(t, "tm.field.hasMorePath"), htmlFor: "ts-tm-has-more-path", help: T(t, "tm.field.hasMorePathHelp") },
                  h("input", {
                    id: "ts-tm-has-more-path",
                    className: "ts-input",
                    type: "text",
                    value: draft.hasMorePath,
                    maxLength: 500,
                    placeholder: "data.hasMore",
                    spellCheck: false,
                    autoComplete: "off",
                    onChange: (event) => updateDraft({ hasMorePath: event.target.value })
                  })
                )
              ) : null
            )
          ),
          h(
            "div",
            { className: "tsModelSubsection" },
            h("h3", { className: "tsModelSubTitle" }, T(t, "tm.section.transform")),
            h(
              "div",
              { className: "tsFormGrid" },
              h(
                Field,
                { label: T(t, "tm.field.transformMode"), htmlFor: "ts-tm-transform-mode" },
                h("select", {
                  id: "ts-tm-transform-mode",
                  className: "ts-input ts-select",
                  value: draft.transformMode,
                  onChange: (event) => updateDraft({ transformMode: event.target.value })
                }, ["mapping", "jsonata"].map((value) => h("option", { key: value, value }, T(t, `tm.field.transform.${value}`))))
              )
            ),
            draft.transformMode === "mapping" ? h(
              React.Fragment,
              null,
              h("p", { className: "ts-help" }, T(t, "tm.field.mappingHelp")),
              h("div", { className: "tsModelMapGrid" }, THING_MODEL_MAPPING_FIELDS.map((field) => h(Field, {
                key: field.key,
                label: `${T(t, field.labelKey)}${field.optional ? ` (${T(t, "tm.field.map.optional")})` : ""}`,
                htmlFor: `ts-tm-map-${field.key}`
              }, h("input", {
                id: `ts-tm-map-${field.key}`,
                className: "ts-input",
                type: "text",
                value: draft.mapping[field.key] || "",
                maxLength: 500,
                placeholder: field.optional ? T(t, "tm.field.map.optionalPlaceholder") : T(t, "tm.field.map.pathPlaceholder"),
                spellCheck: false,
                autoComplete: "off",
                onChange: (event) => updateMapping(field.key, event.target.value)
              }))))
            ) : h(
              React.Fragment,
              null,
              h(
                Field,
                { label: T(t, "tm.field.script"), htmlFor: "ts-tm-script", help: T(t, "tm.field.scriptHelp") },
                h("textarea", {
                  id: "ts-tm-script",
                  className: "ts-textarea",
                  value: draft.script,
                  placeholder: T(t, "tm.field.scriptPlaceholder"),
                  spellCheck: false,
                  rows: 12,
                  onChange: (event) => updateDraft({ script: event.target.value })
                })
              ),
              h(
                "div",
                { className: "tsSqlActions" },
                h("button", {
                  type: "button",
                  className: "ts-btn ts-btnSmall",
                  onClick: () => updateDraft({ script: THING_MODEL_SCRIPT_EXAMPLE })
                }, T(t, "tm.field.scriptExample"))
              )
            )
          ),
          testResult && testResult.kind === "error" ? h(
            "div",
            { className: "tsTestResult tsTestResultError", role: "alert" },
            h(Icon, { name: "close", size: 15 }),
            h("div", null, h("strong", null, T(t, "tm.testFailed")), h("span", { className: "tsTestDetail" }, testResult.message))
          ) : null,
          testResult && testResult.kind === "ok" ? h(
            "div",
            { className: "tsModelPreviewBlock" },
            h(
              "div",
              { className: "tsTestResult tsTestResultOk", role: "status" },
              h(Icon, { name: "check", size: 15 }),
              h(
                "div",
                null,
                h("strong", null, T(t, "tm.testOk", {
                  ms: Math.round(testResult.data.elapsedMs),
                  pages: testResult.data.pageCount
                })),
                h(
                  "span",
                  { className: "tsTestDetail" },
                  testResult.data.modelCount === 0 ? T(t, "tm.testEmpty") : T(t, "tm.testDetail", {
                    models: testResult.data.modelCount,
                    properties: testResult.data.propertyCount
                  })
                )
              )
            ),
            preview && preview.rows.length > 0 ? h(
              React.Fragment,
              null,
              h("h4", { className: "tsModelPreviewTitle" }, T(t, "tm.previewTitle")),
              h(
                "div",
                { className: "ts-tableScroll tsModelTableScroll" },
                h(
                  "table",
                  { className: "ts-table" },
                  h("thead", null, h(
                    "tr",
                    null,
                    ["tm.previewModel", "tm.previewCode", "tm.previewProperty", "tm.previewCode", "tm.previewUnit", "tm.previewDataType", "tm.previewAccessMode"].map((key, index) => h("th", { key: index, scope: "col" }, T(t, key)))
                  )),
                  h("tbody", null, preview.rows.map((row, index) => h(
                    "tr",
                    { key: index },
                    h("td", null, row.model.thingModelName),
                    h("td", { className: "tsModelCode" }, row.model.thingModelCode),
                    h("td", null, row.property ? row.property.propertyName : "\u2014"),
                    h("td", { className: "tsModelCode" }, row.property ? row.property.propertyCode : "\u2014"),
                    h("td", null, row.property && row.property.unit ? row.property.unit : "\u2014"),
                    h("td", null, row.property && row.property.dataType ? row.property.dataType : "\u2014"),
                    h("td", null, row.property && row.property.accessMode ? row.property.accessMode : "\u2014")
                  )))
                )
              ),
              preview.rows.length < preview.total ? h("p", { className: "ts-help" }, T(t, "tm.previewCap", { shown: preview.rows.length })) : null
            ) : null
          ) : null,
          h(
            "div",
            { className: "tsFormActions" },
            h("button", { type: "button", className: "ts-btn", onClick: closeForm, disabled: saving }, T(t, "cancel")),
            h(
              "div",
              { className: "tsFormActionRight" },
              h("button", {
                type: "button",
                className: "ts-btn",
                disabled: testing || saving,
                onClick: runFormTest
              }, testing ? h(Spinner) : h(Icon, { name: "play", size: 14 }), T(t, testing ? "tm.testing" : "tm.test")),
              h("button", {
                type: "submit",
                className: "ts-btn ts-btnPrimary",
                disabled: saving || testing
              }, saving ? h(Spinner) : h(Icon, { name: "check", size: 14 }), T(t, saving ? "saving" : "tm.save"))
            )
          )
        )
      );
    }
    return h(
      "section",
      { className: "tsSection" },
      h(
        "div",
        { className: "tsSectionHead" },
        h(
          "div",
          null,
          h("h2", { className: "tsSectionTitle" }, T(t, "tm.title")),
          h("p", { className: "tsSectionSub" }, T(t, "tm.subtitle"))
        ),
        h(
          "div",
          { className: "tsHeadActions" },
          h(
            "button",
            { type: "button", className: "ts-btn", onClick: refreshList, disabled: refreshing },
            refreshing ? h(Spinner) : h(Icon, { name: "refresh", size: 14 }),
            T(t, refreshing ? "refreshing" : "refresh")
          ),
          h(
            "button",
            { type: "button", className: "ts-btn ts-btnPrimary", onClick: openAdd },
            h(Icon, { name: "plus", size: 14 }),
            T(t, "tm.add")
          )
        )
      ),
      flash ? h(Banner, { variant: "success", onClose: () => setFlash(""), closeLabel: T(t, "common.close") }, flash) : null,
      error ? h(Banner, { variant: "error", onClose: () => setError(""), closeLabel: T(t, "common.close") }, error) : null,
      h(
        "div",
        { className: "tsModelBlock" },
        h(
          "div",
          { className: "tsModelBlockHead" },
          h(
            "div",
            null,
            h("h3", { className: "tsModelBlockTitle" }, T(t, "tm.sourcesTitle")),
            h("p", { className: "ts-help" }, T(t, "tm.sourcesSubtitle"))
          )
        ),
        sources.length === 0 ? h(EmptyState, {
          icon: "database",
          title: T(t, "tm.emptyTitle"),
          description: T(t, "tm.emptyDesc"),
          action: h(
            "button",
            { type: "button", className: "ts-btn ts-btnPrimary", onClick: openAdd },
            h(Icon, { name: "plus", size: 14 }),
            T(t, "tm.emptyCta")
          )
        }) : h("div", { className: "tsCardGrid tsModelSourceGrid" }, sources.map((source) => h(
          "article",
          {
            key: source.id,
            className: "tsCard tsModelSourceCard"
          },
          h(
            "div",
            { className: "tsCardTop" },
            h(
              "div",
              { className: "tsCardTitleWrap" },
              h(
                "div",
                { className: "tsCardTitleRow" },
                h("h4", { className: "tsCardTitle", title: source.name }, source.name),
                h("span", { className: "tsBadge" }, T(t, `tm.field.auth.${source.authType || "none"}`))
              ),
              h("p", { className: "tsCardUrl", title: `${source.baseUrl}${source.path}` }, `${source.baseUrl}${source.path || ""}`)
            ),
            h(
              "div",
              { className: "tsCardActions" },
              confirmDeleteId === source.id ? h(
                React.Fragment,
                null,
                h(
                  "button",
                  { type: "button", className: "ts-btn ts-btnDanger", onClick: () => removeSource(source) },
                  T(t, "tm.confirmDeleteYes")
                ),
                h(
                  "button",
                  { type: "button", className: "ts-btn", onClick: () => setConfirmDeleteId(null) },
                  T(t, "cancel")
                )
              ) : h(
                React.Fragment,
                null,
                h("button", {
                  type: "button",
                  className: "ts-iconBtn",
                  title: T(t, "tm.copy"),
                  "aria-label": T(t, "tm.copy"),
                  onClick: () => openCopy(source)
                }, h(Icon, { name: "copy", size: 15 })),
                h("button", {
                  type: "button",
                  className: "ts-iconBtn",
                  title: T(t, "edit"),
                  "aria-label": T(t, "edit"),
                  onClick: () => openEdit(source)
                }, h(Icon, { name: "edit", size: 15 })),
                h("button", {
                  type: "button",
                  className: "ts-iconBtn ts-iconBtnDanger",
                  title: T(t, "delete"),
                  "aria-label": T(t, "delete"),
                  onClick: () => setConfirmDeleteId(source.id)
                }, h(Icon, { name: "trash", size: 15 }))
              )
            )
          ),
          h(
            "dl",
            { className: "tsMetaGrid" },
            h(
              "div",
              null,
              h("dt", null, T(t, "tm.sourceMeta.request")),
              h("dd", null, `${source.method || "GET"} ${source.path || "/"}`)
            ),
            h(
              "div",
              null,
              h("dt", null, T(t, "tm.sourceMeta.pagination")),
              h("dd", null, T(t, `tm.field.pagination.${source.pagination?.mode || "none"}`))
            ),
            h(
              "div",
              null,
              h("dt", null, T(t, "tm.sourceMeta.mapping")),
              h("dd", null, T(t, `tm.field.transform.${source.transform?.mode || "mapping"}`))
            ),
            h(
              "div",
              null,
              h("dt", null, T(t, "tm.sourceMeta.secret")),
              h(
                "dd",
                { className: source.hasApiKey ? "tsCredentialSaved" : "tsCredentialEmpty" },
                source.hasApiKey ? T(t, "tm.secretSaved") : T(t, "tm.secretMissing")
              )
            )
          ),
          h("p", { className: "ts-help" }, `${T(t, "tm.sourceMeta.updated")} ${new Date(source.updatedAt).toLocaleString()}`)
        )))
      ),
      h(
        "div",
        { className: "tsModelBlock tsModelDictSection" },
        h(
          "div",
          { className: "tsModelBlockHead" },
          h(
            "div",
            null,
            h("h3", { className: "tsModelBlockTitle" }, T(t, "tm.dict.title")),
            h("p", { className: "ts-help" }, T(t, "tm.dict.subtitle"))
          )
        ),
        connections.length === 0 ? h(
          "div",
          { className: "tsStaleNote", role: "status" },
          h(Icon, { name: "database", size: 13 }),
          T(t, "tm.dict.connectionEmpty")
        ) : null,
        connections.length > 0 ? h("div", { className: "tsModelDictGrid" }, connections.map((connection) => {
          const dictionary = dictionaries.find((item) => item.connectionId === connection.id);
          const merged = cachedMerged(dictionary);
          const manual = dictionary && dictionary.manual && typeof dictionary.manual === "object" ? dictionary.manual : {};
          const manualProperties = Array.isArray(manual.properties) ? manual.properties : [];
          const syncedPropertyKeys = new Set((dictionary?.properties || []).map((property) => manualPropertyKey(property)));
          const manualEditorHere = manualEditor && manualEditor.connectionId === connection.id ? manualEditor : null;
          const expanded = Boolean(expandedDicts[connection.id]);
          const sourceExists = dictionary && dictionary.sourceId && sources.some((source) => source.id === dictionary.sourceId);
          const choice = syncChoices[connection.id] || (dictionary && sources.some((source) => source.id === dictionary.sourceId) ? dictionary.sourceId : "") || (sources[0] ? sources[0].id : "");
          const preview = expanded && dictionary ? cachedPreview(dictionary) : null;
          const columnChoice = columnChoiceFor(connection, dictionary);
          const manualPropertiesByModel = /* @__PURE__ */ new Map();
          for (const property of manualProperties) {
            if (!manualPropertiesByModel.has(property.modelCode)) manualPropertiesByModel.set(property.modelCode, []);
            manualPropertiesByModel.get(property.modelCode).push(property);
          }
          const mergedModelCodes = new Set(merged.models.map((model) => model.code));
          const orphanManualProperties = manualProperties.filter((property) => !mergedModelCodes.has(property.modelCode));
          const manualModelLimit = manualModelLimits[connection.id] || MANUAL_MODEL_PAGE;
          const manualModels = merged.models.length > manualModelLimit ? merged.models.filter((model, index) => index < manualModelLimit || model.origin === "manual" || manualPropertiesByModel.has(model.code)) : merged.models;
          const hiddenModelCount = merged.models.length - manualModels.length;
          return h(
            "article",
            { key: connection.id, className: "tsCard tsModelDictCard" },
            h(
              "div",
              { className: "tsCardTop" },
              h(
                "div",
                { className: "tsCardTitleWrap" },
                h(
                  "div",
                  { className: "tsCardTitleRow" },
                  h("h4", { className: "tsCardTitle", title: connection.name }, connection.name),
                  h("span", { className: "tsBadge" }, connection.database)
                ),
                dictionary ? h(
                  "p",
                  { className: "tsCardDesc" },
                  dictionary.sourceId || dictionary.sourceName ? T(t, "tm.dict.sourceValue", {
                    source: dictionary.sourceName || T(t, "unknown"),
                    status: sourceExists ? "" : ` \xB7 ${T(t, "tm.dict.sourceMissing")}`
                  }) : T(t, "tm.dict.manualOnly")
                ) : h("p", { className: "tsCardDesc" }, T(t, "tm.dict.empty"))
              ),
              dictionary ? h(
                "div",
                { className: "tsCardActions" },
                h("button", {
                  type: "button",
                  className: "ts-btn ts-btnSmall",
                  onClick: () => setExpandedDicts((previous) => ({ ...previous, [connection.id]: !previous[connection.id] }))
                }, T(t, expanded ? "tm.dict.hide" : "tm.dict.view")),
                h("button", {
                  type: "button",
                  className: "ts-btn ts-btnSmall ts-btnDanger",
                  onClick: () => clearDictionary(connection)
                }, T(t, "tm.dict.clear"))
              ) : null
            ),
            dictionary ? h(
              "dl",
              { className: "tsMetaGrid" },
              h("div", null, h("dt", null, T(t, "tm.dict.modelCount")), h("dd", null, merged.models.length)),
              h("div", null, h("dt", null, T(t, "tm.dict.propertyCount")), h("dd", null, merged.properties.length)),
              dictionary.syncedAt ? h(
                "div",
                null,
                h("dt", null, T(t, "tm.dict.syncedAt")),
                h("dd", null, new Date(dictionary.syncedAt).toLocaleString())
              ) : null
            ) : null,
            sources.length > 0 ? h(
              "div",
              { className: "tsModelSyncRow" },
              h(
                Field,
                { label: T(t, "tm.dict.syncSource"), htmlFor: `ts-tm-sync-${connection.id}` },
                h("select", {
                  id: `ts-tm-sync-${connection.id}`,
                  className: "ts-input ts-select",
                  value: choice,
                  onChange: (event) => setSyncChoices((previous) => ({ ...previous, [connection.id]: event.target.value }))
                }, sources.map((source) => h("option", { key: source.id, value: source.id }, source.name)))
              ),
              h(
                "button",
                {
                  type: "button",
                  className: "ts-btn ts-btnPrimary",
                  disabled: syncingId === connection.id,
                  onClick: () => syncDictionary(connection)
                },
                syncingId === connection.id ? h(Spinner) : h(Icon, { name: "refresh", size: 14 }),
                T(t, syncingId === connection.id ? "tm.dict.syncing" : "tm.dict.sync")
              )
            ) : null,
            h(
              "div",
              { className: "tsModelColumnEditor" },
              h(
                "div",
                { className: "tsModelColumnGrid" },
                h(Field, {
                  label: T(t, "tm.dict.modelColumns"),
                  htmlFor: `ts-tm-dict-model-${connection.id}`
                }, h("input", {
                  id: `ts-tm-dict-model-${connection.id}`,
                  className: "ts-input",
                  type: "text",
                  value: columnChoice.model,
                  placeholder: "thing_model_code",
                  spellCheck: false,
                  autoComplete: "off",
                  onChange: (event) => updateColumnDraft(connection, dictionary, "model", event.target.value)
                })),
                h(Field, {
                  label: T(t, "tm.dict.propertyColumns"),
                  htmlFor: `ts-tm-dict-property-${connection.id}`
                }, h("input", {
                  id: `ts-tm-dict-property-${connection.id}`,
                  className: "ts-input",
                  type: "text",
                  value: columnChoice.property,
                  placeholder: "property_code",
                  spellCheck: false,
                  autoComplete: "off",
                  onChange: (event) => updateColumnDraft(connection, dictionary, "property", event.target.value)
                }))
              ),
              h(
                "div",
                { className: "tsModelColumnActions" },
                h("p", { className: "ts-help" }, T(t, "tm.dict.columnsHelp")),
                dictionary ? h(
                  "button",
                  {
                    type: "button",
                    className: "ts-btn ts-btnSmall",
                    disabled: savingColumnsId === connection.id,
                    onClick: () => saveDictionaryColumns(connection, dictionary)
                  },
                  savingColumnsId === connection.id ? h(Spinner) : h(Icon, { name: "check", size: 14 }),
                  T(t, savingColumnsId === connection.id ? "tm.dict.savingColumns" : "tm.dict.saveColumns")
                ) : null
              )
            ),
            h(
              "div",
              { className: "tsModelManualBlock" },
              h(
                "div",
                { className: "tsModelManualHead" },
                h("h5", { className: "tsModelPreviewTitle" }, T(t, "tm.dict.manualTitle")),
                h(
                  "div",
                  { className: "tsModelManualButtons" },
                  h("button", {
                    type: "button",
                    className: "ts-btn ts-btnSmall",
                    onClick: () => openManualModel(connection, null)
                  }, h(Icon, { name: "plus", size: 13 }), T(t, "tm.dict.addManualModel"))
                )
              ),
              manualEditorHere ? h(ManualEntryForm, {
                key: `${connection.id}:${manualEditorHere.kind}:${manualEditorHere.original ? JSON.stringify(manualEditorHere.original) : "new"}`,
                connection,
                editor: manualEditorHere,
                models: merged.models,
                savingManual,
                onSubmit: (event, draft2) => saveManualEntry(event, connection, manualEditorHere, draft2),
                onCancel: closeManualEditor,
                t
              }) : null,
              merged.models.length === 0 && manualProperties.length === 0 ? h("p", { className: "ts-help" }, T(t, "tm.dict.manualEmpty")) : h(
                "div",
                { className: "tsModelManualList" },
                manualModels.map((model) => {
                  const modelProperties = manualPropertiesByModel.get(model.code) || [];
                  return h(
                    "div",
                    { key: `model:${model.code}`, className: "tsModelManualGroup" },
                    h(
                      "div",
                      { className: "tsModelManualItem tsModelManualModelRow" },
                      h(
                        "div",
                        { className: "tsModelManualInfo" },
                        h("strong", null, model.name),
                        h("span", { className: "tsModelCode" }, model.code),
                        model.origin === "manual" ? h(
                          "span",
                          { className: "tsBadge" },
                          T(t, model.overridesSync ? "tm.dict.originOverride" : "tm.dict.originManual")
                        ) : null
                      ),
                      h(
                        "div",
                        { className: "tsModelManualItemActions" },
                        h("button", {
                          type: "button",
                          className: "ts-btn ts-btnSmall",
                          onClick: () => openManualProperty(connection, null, model.code)
                        }, h(Icon, { name: "plus", size: 13 }), T(t, "tm.dict.addManualProperty")),
                        model.origin === "manual" ? h(
                          React.Fragment,
                          null,
                          h("button", {
                            type: "button",
                            className: "ts-btn ts-btnSmall",
                            onClick: () => openManualModel(connection, model)
                          }, T(t, "edit")),
                          h("button", {
                            type: "button",
                            className: "ts-btn ts-btnSmall ts-btnDanger",
                            disabled: deletingManual === `${connection.id}:model:${JSON.stringify({ code: model.code })}`,
                            onClick: () => deleteManualEntry(connection, "model", { code: model.code }, model.name)
                          }, T(t, "delete"))
                        ) : null
                      )
                    ),
                    modelProperties.length > 0 ? h("div", { className: "tsModelManualChildren" }, modelProperties.map((property) => h(
                      "div",
                      {
                        key: `property:${manualPropertyKey(property)}`,
                        className: "tsModelManualItem tsModelManualChild"
                      },
                      h(
                        "div",
                        { className: "tsModelManualInfo" },
                        h("strong", null, property.name),
                        h("span", { className: "tsModelCode" }, property.propertyCode),
                        h(
                          "span",
                          { className: "tsBadge" },
                          T(t, syncedPropertyKeys.has(manualPropertyKey(property)) ? "tm.dict.originOverride" : "tm.dict.originManual")
                        )
                      ),
                      h(
                        "div",
                        { className: "tsModelManualItemActions" },
                        h("button", {
                          type: "button",
                          className: "ts-btn ts-btnSmall",
                          onClick: () => openManualProperty(connection, property, property.modelCode)
                        }, T(t, "edit")),
                        h("button", {
                          type: "button",
                          className: "ts-btn ts-btnSmall ts-btnDanger",
                          disabled: deletingManual === `${connection.id}:property:${JSON.stringify({
                            modelCode: property.modelCode,
                            propertyCode: property.propertyCode
                          })}`,
                          onClick: () => deleteManualEntry(connection, "property", {
                            modelCode: property.modelCode,
                            propertyCode: property.propertyCode
                          }, property.name)
                        }, T(t, "delete"))
                      )
                    ))) : null
                  );
                }),
                orphanManualProperties.map((property) => h(
                  "div",
                  {
                    key: `property:${manualPropertyKey(property)}`,
                    className: "tsModelManualItem"
                  },
                  h(
                    "div",
                    { className: "tsModelManualInfo" },
                    h("strong", null, property.name),
                    h("span", { className: "tsModelCode" }, `${property.modelCode} / ${property.propertyCode}`),
                    h(
                      "span",
                      { className: "tsBadge" },
                      T(t, syncedPropertyKeys.has(manualPropertyKey(property)) ? "tm.dict.originOverride" : "tm.dict.originManual")
                    )
                  ),
                  h(
                    "div",
                    { className: "tsModelManualItemActions" },
                    h("button", {
                      type: "button",
                      className: "ts-btn ts-btnSmall",
                      onClick: () => openManualProperty(connection, property, property.modelCode)
                    }, T(t, "edit")),
                    h("button", {
                      type: "button",
                      className: "ts-btn ts-btnSmall ts-btnDanger",
                      disabled: deletingManual === `${connection.id}:property:${JSON.stringify({
                        modelCode: property.modelCode,
                        propertyCode: property.propertyCode
                      })}`,
                      onClick: () => deleteManualEntry(connection, "property", {
                        modelCode: property.modelCode,
                        propertyCode: property.propertyCode
                      }, property.name)
                    }, T(t, "delete"))
                  )
                ))
              )
            ),
            hiddenModelCount > 0 ? h("button", {
              type: "button",
              className: "ts-btn ts-btnSmall",
              onClick: () => setManualModelLimits((previous) => ({
                ...previous,
                [connection.id]: (previous[connection.id] || MANUAL_MODEL_PAGE) + MANUAL_MODEL_PAGE
              }))
            }, T(t, "tm.dict.showMoreModels", { count: hiddenModelCount })) : null,
            preview && preview.rows.length > 0 ? h(
              "div",
              null,
              h("h5", { className: "tsModelPreviewTitle" }, T(t, "tm.dict.detailTitle")),
              h(
                "div",
                { className: "ts-tableScroll tsModelTableScroll" },
                h(
                  "table",
                  { className: "ts-table" },
                  h("thead", null, h(
                    "tr",
                    null,
                    ["tm.dict.modelName", "tm.dict.propertyName", "tm.dict.unit", "tm.dict.dataType", "tm.dict.accessMode"].map((key, index) => h("th", { key: index }, T(t, key)))
                  )),
                  h("tbody", null, preview.rows.map((row, index) => h(
                    "tr",
                    { key: index },
                    h(
                      "td",
                      null,
                      h(
                        "span",
                        null,
                        row.model.name,
                        row.model.origin === "manual" ? h(
                          "span",
                          { className: "tsBadge tsModelOriginBadge" },
                          T(t, row.model.overridesSync ? "tm.dict.originOverride" : "tm.dict.originManual")
                        ) : null
                      ),
                      h("span", { className: "tsModelCode" }, row.model.code)
                    ),
                    row.property ? h(
                      "td",
                      null,
                      row.property.name,
                      row.property.origin === "manual" ? h(
                        "span",
                        { className: "tsBadge tsModelOriginBadge" },
                        T(t, row.property.overridesSync ? "tm.dict.originOverride" : "tm.dict.originManual")
                      ) : null,
                      h("span", { className: "tsModelCode" }, row.property.propertyCode)
                    ) : h("td", null, "\u2014"),
                    h("td", null, row.property && row.property.unit ? row.property.unit : "\u2014"),
                    h("td", null, row.property && row.property.dataType ? row.property.dataType : "\u2014"),
                    h("td", null, row.property && row.property.accessMode ? row.property.accessMode : "\u2014")
                  )))
                )
              ),
              preview.truncated ? h("p", { className: "ts-help" }, T(t, "tm.dict.truncated")) : null
            ) : null
          );
        })) : null
      )
    );
  }

  // shared/report-search.js
  var REPORT_SORT_MODES = Object.freeze(["recent", "name"]);
  function searchTokens(query) {
    if (typeof query !== "string") return [];
    return query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  }
  function reportSearchText(report, connection) {
    return [
      report.name,
      report.description,
      report.sql,
      report.chartType,
      connection && connection.name,
      connection && connection.database
    ].filter((part) => typeof part === "string" && part).join("\n").toLowerCase();
  }
  function matchesReport(report, options = {}) {
    if (!report || typeof report !== "object") return false;
    const { query = "", connectionId = "", chartType = "", connection } = options;
    if (connectionId && report.connectionId !== connectionId) return false;
    if (chartType && (report.chartType || "line") !== chartType) return false;
    const tokens = searchTokens(query);
    if (tokens.length === 0) return true;
    const haystack = reportSearchText(report, connection);
    return tokens.every((token) => haystack.includes(token));
  }
  function filterReports(reports, options = {}) {
    if (!Array.isArray(reports)) return [];
    const { connectionById } = options;
    return reports.filter((report) => matchesReport(report, {
      ...options,
      connection: connectionById && typeof connectionById.get === "function" ? connectionById.get(report.connectionId) : options.connection
    }));
  }
  function sortReports(reports, mode = "recent") {
    if (!Array.isArray(reports)) return [];
    if (!REPORT_SORT_MODES.includes(mode)) return [...reports];
    if (mode === "name") {
      return [...reports].sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
    }
    return [...reports].sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
  }

  // src/client/chart-model.js
  function isNumericType(type) {
    return /(int|uint|float|double|decimal|numeric|real|number)/i.test(String(type || ""));
  }
  function looksLikeTimeName(name) {
    return /^(time|ts|timestamp|datetime|date|time_bucket|bucket|_time)$/i.test(String(name || "")) || /(_time|_ts|_timestamp|_at)$/i.test(String(name || ""));
  }
  function isNumericColumn(column, rows, index) {
    if (!column) return false;
    if (isNumericType(column.type)) return true;
    if (column.type && /(bool|boolean|time|date|string|varchar|char|text|json|binary|geometry)/i.test(column.type)) return false;
    let seen = 0;
    for (let i = 0; i < Math.min(rows.length, 40); i += 1) {
      const value = rows[i][index];
      if (value === null || value === void 0) continue;
      if (typeof value !== "number" || !Number.isFinite(value)) return false;
      seen += 1;
    }
    return seen > 0;
  }
  function isTimeColumn(column, rows, index) {
    if (!column) return false;
    if (/time|date|timestamp/i.test(column.type || "")) return true;
    if (looksLikeTimeName(column.name)) return true;
    for (let i = 0; i < Math.min(rows.length, 8); i += 1) {
      const value = rows[i][index];
      if (typeof value === "string" && /[-:T]/.test(value) && Number.isFinite(Date.parse(value))) return true;
    }
    return false;
  }
  function inferFields(columns, rows) {
    const cols = Array.isArray(columns) ? columns : [];
    const data = Array.isArray(rows) ? rows : [];
    let xIndex = cols.findIndex((column, index) => isTimeColumn(column, data, index));
    if (xIndex < 0) xIndex = 0;
    const yFields = [];
    for (let index = 0; index < cols.length; index += 1) {
      if (index === xIndex) continue;
      if (isNumericColumn(cols[index], data, index)) yFields.push(cols[index].name);
    }
    return { xField: cols[xIndex] ? cols[xIndex].name : "", yFields };
  }
  function resolveFields(columns, rows, xField, yFields) {
    const cols = Array.isArray(columns) ? columns : [];
    const data = Array.isArray(rows) ? rows : [];
    const auto = inferFields(cols, data);
    const indexByName = new Map(cols.map((column, index) => [column.name, index]));
    let xIndex = typeof xField === "string" && indexByName.has(xField) ? indexByName.get(xField) : indexByName.get(auto.xField);
    if (xIndex === void 0 || xIndex < 0) xIndex = cols.length > 0 ? 0 : -1;
    let yNames = Array.isArray(yFields) ? yFields.filter((name) => indexByName.has(name)) : [];
    if (yNames.length === 0) yNames = auto.yFields.filter((name) => indexByName.get(name) !== xIndex);
    let yIndices = yNames.map((name) => indexByName.get(name)).filter((index) => index !== void 0 && index !== xIndex);
    if (yIndices.length === 0) {
      yIndices = auto.yFields.map((name) => indexByName.get(name)).filter((index) => index !== void 0 && index !== xIndex);
    }
    return {
      xIndex: xIndex >= 0 ? xIndex : -1,
      yIndices,
      yNames: yIndices.map((index) => cols[index].name),
      auto
    };
  }
  function numericValue(value) {
    if (typeof value === "number") return Number.isFinite(value) ? value : null;
    if (typeof value === "string" && value.trim() !== "") {
      const number = Number(value);
      return Number.isFinite(number) ? number : null;
    }
    return null;
  }
  function resolveScatterFields(columns, rows, xField, yFields) {
    const cols = Array.isArray(columns) ? columns : [];
    const data = Array.isArray(rows) ? rows : [];
    const indexByName = new Map(cols.map((column, index) => [column.name, index]));
    const numeric = (index) => index !== void 0 && index >= 0 && index < cols.length && isNumericColumn(cols[index], data, index);
    let xIndex = typeof xField === "string" && indexByName.has(xField) ? indexByName.get(xField) : -1;
    if (!numeric(xIndex)) xIndex = cols.findIndex((column, index) => numeric(index));
    const yIndices = [];
    if (Array.isArray(yFields)) {
      for (const name of yFields) {
        const index = indexByName.get(name);
        if (index !== void 0 && index !== xIndex && numeric(index) && !yIndices.includes(index)) yIndices.push(index);
      }
    }
    if (yIndices.length === 0) {
      for (let index = 0; index < cols.length; index += 1) {
        if (index !== xIndex && numeric(index)) yIndices.push(index);
      }
    }
    return { xIndex: numeric(xIndex) ? xIndex : -1, yIndices, yNames: yIndices.map((index) => cols[index].name) };
  }
  function resolveHeatmapFields(columns, rows, xField, yFields, seriesField) {
    const cols = Array.isArray(columns) ? columns : [];
    const data = Array.isArray(rows) ? rows : [];
    const auto = inferFields(cols, data);
    const indexByName = new Map(cols.map((column, index) => [column.name, index]));
    let xIndex = typeof xField === "string" && indexByName.has(xField) ? indexByName.get(xField) : indexByName.get(auto.xField);
    if (xIndex === void 0) xIndex = cols.length > 0 ? 0 : -1;
    const numeric = (index) => index >= 0 && index < cols.length && isNumericColumn(cols[index], data, index);
    let valueIndex = -1;
    if (Array.isArray(yFields)) {
      for (const name of yFields) {
        const index = indexByName.get(name);
        if (index !== void 0 && index !== xIndex && numeric(index)) {
          valueIndex = index;
          break;
        }
      }
    }
    if (valueIndex < 0) {
      for (let index = 0; index < cols.length; index += 1) {
        if (index !== xIndex && numeric(index)) {
          valueIndex = index;
          break;
        }
      }
    }
    const reserved = /* @__PURE__ */ new Set([xIndex, valueIndex]);
    let seriesIndex = typeof seriesField === "string" && indexByName.has(seriesField) ? indexByName.get(seriesField) : -1;
    if (seriesIndex < 0 || reserved.has(seriesIndex)) {
      seriesIndex = cols.findIndex((column, index) => !reserved.has(index) && !isTimeColumn(column, data, index) && !numeric(index));
    }
    if (seriesIndex < 0) {
      seriesIndex = cols.findIndex((column, index) => !reserved.has(index) && !isTimeColumn(column, data, index));
    }
    return { xIndex, seriesIndex, valueIndex };
  }
  function resolveHistogramField(columns, rows, yFields) {
    const cols = Array.isArray(columns) ? columns : [];
    const data = Array.isArray(rows) ? rows : [];
    const indexByName = new Map(cols.map((column, index) => [column.name, index]));
    if (Array.isArray(yFields)) {
      for (const name of yFields) {
        const index = indexByName.get(name);
        if (index !== void 0 && isNumericColumn(cols[index], data, index)) return index;
      }
    }
    return cols.findIndex((column, index) => isNumericColumn(column, data, index));
  }
  function resolveAlarmFields(columns, rows, xField, severityField, messageField) {
    const cols = Array.isArray(columns) ? columns : [];
    const data = Array.isArray(rows) ? rows : [];
    const auto = inferFields(cols, data);
    const indexByName = new Map(cols.map((column, index) => [column.name, index]));
    let xIndex = typeof xField === "string" && indexByName.has(xField) ? indexByName.get(xField) : indexByName.get(auto.xField);
    if (xIndex === void 0) xIndex = cols.length > 0 ? 0 : -1;
    let severityIndex = typeof severityField === "string" && indexByName.has(severityField) ? indexByName.get(severityField) : -1;
    if (severityIndex === xIndex) severityIndex = -1;
    if (severityIndex < 0) {
      severityIndex = cols.findIndex((column, index) => index !== xIndex && /(severity|level|priority|级别|等级|告警级别)/i.test(column.name || ""));
    }
    let messageIndex = typeof messageField === "string" && indexByName.has(messageField) ? indexByName.get(messageField) : -1;
    if (messageIndex === xIndex || messageIndex === severityIndex) messageIndex = -1;
    if (messageIndex < 0) {
      messageIndex = cols.findIndex((column, index) => index !== xIndex && index !== severityIndex && /(message|msg|description|desc|event|content|alarm.?name|告警内容|告警名称|消息|内容|描述)/i.test(column.name || ""));
    }
    if (messageIndex < 0) {
      messageIndex = cols.findIndex((column, index) => index !== xIndex && index !== severityIndex && !isNumericColumn(column, data, index) && !isTimeColumn(column, data, index));
    }
    return { xIndex, severityIndex, messageIndex };
  }
  function resolveStateFields(columns, rows, xField, stateField) {
    const cols = Array.isArray(columns) ? columns : [];
    const data = Array.isArray(rows) ? rows : [];
    const auto = inferFields(cols, data);
    const indexByName = new Map(cols.map((column, index) => [column.name, index]));
    let xIndex = typeof xField === "string" && indexByName.has(xField) ? indexByName.get(xField) : indexByName.get(auto.xField);
    if (xIndex === void 0) xIndex = cols.length > 0 ? 0 : -1;
    let stateIndex = typeof stateField === "string" && indexByName.has(stateField) ? indexByName.get(stateField) : -1;
    if (stateIndex === xIndex) stateIndex = -1;
    if (stateIndex < 0) {
      stateIndex = cols.findIndex((column, index) => index !== xIndex && /(state|status|状态|工况)/i.test(column.name || ""));
    }
    if (stateIndex < 0) {
      stateIndex = cols.findIndex((column, index) => index !== xIndex && !isNumericColumn(column, data, index) && !isTimeColumn(column, data, index));
    }
    return { xIndex, stateIndex };
  }
  function resolvePieFields(columns, rows, xField, yFields) {
    const cols = Array.isArray(columns) ? columns : [];
    const data = Array.isArray(rows) ? rows : [];
    const auto = inferFields(cols, data);
    const indexByName = new Map(cols.map((column, index) => [column.name, index]));
    let xIndex = typeof xField === "string" && indexByName.has(xField) ? indexByName.get(xField) : -1;
    if (xIndex < 0) {
      xIndex = cols.findIndex((column, index) => !isNumericColumn(column, data, index) && !isTimeColumn(column, data, index));
    }
    if (xIndex < 0) xIndex = indexByName.has(auto.xField) ? indexByName.get(auto.xField) : cols.length > 0 ? 0 : -1;
    let valueIndex = -1;
    if (Array.isArray(yFields)) {
      for (const name of yFields) {
        const index = indexByName.get(name);
        if (index !== void 0 && index !== xIndex && isNumericColumn(cols[index], data, index)) {
          valueIndex = index;
          break;
        }
      }
    }
    if (valueIndex < 0) {
      valueIndex = cols.findIndex((column, index) => index !== xIndex && isNumericColumn(column, data, index));
    }
    return { xIndex, valueIndex };
  }
  var VALUE_FORMAT = new Intl.NumberFormat(void 0, { maximumFractionDigits: 4 });
  var COMPACT_FORMAT = new Intl.NumberFormat(void 0, { notation: "compact", maximumFractionDigits: 1 });
  function formatValue(value) {
    if (value === null || value === void 0) return "\u2014";
    if (typeof value === "number") {
      if (!Number.isFinite(value)) return String(value);
      return VALUE_FORMAT.format(value);
    }
    if (typeof value === "boolean") return value ? "true" : "false";
    return String(value);
  }
  function formatAxisNumber(value) {
    if (!Number.isFinite(value)) return "";
    if (Math.abs(value) < 1e-12) return "0";
    if (Math.abs(value) >= 1e4 || Math.abs(value) > 0 && Math.abs(value) < 0.01) return COMPACT_FORMAT.format(value);
    return VALUE_FORMAT.format(value);
  }
  function shortText(value, max = 14) {
    const text = String(value === null || value === void 0 ? "\u2014" : value);
    return text.length > max ? `${text.slice(0, max - 1)}\u2026` : text;
  }
  function makeXContext(column, rows, index) {
    const raw = rows.map((row) => row[index]);
    const timeLike = isTimeColumn(column, rows, index);
    if (timeLike) {
      const parsed = raw.map((value) => {
        if (typeof value === "string") return Date.parse(value);
        if (typeof value === "number") return Number.isFinite(value) ? value : NaN;
        return NaN;
      });
      if (parsed.length > 0 && parsed.every((value) => Number.isFinite(value))) {
        const span = Math.max(...parsed) - Math.min(...parsed);
        return { kind: "time", values: parsed, raw, span };
      }
    }
    const numeric = raw.every((value) => value === null || value === void 0 || typeof value === "number" && Number.isFinite(value));
    if (numeric && raw.some((value) => typeof value === "number")) {
      return { kind: "number", values: raw.map((value) => typeof value === "number" ? value : null), raw };
    }
    return { kind: "category", values: raw.map((_, rowIndex) => rowIndex), raw };
  }
  function formatXValue(value, context) {
    if (value === null || value === void 0) return "\u2014";
    if (context && context.kind === "time") {
      const date = new Date(value);
      if (!Number.isFinite(date.getTime())) return "\u2014";
      const span = context.span || 0;
      if (span >= 2 * 24 * 3600 * 1e3) return date.toLocaleDateString(void 0, { month: "2-digit", day: "2-digit" });
      if (span >= 12 * 3600 * 1e3) return date.toLocaleTimeString(void 0, { hour: "2-digit", minute: "2-digit" });
      return date.toLocaleTimeString(void 0, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    }
    if (typeof value === "number") return formatAxisNumber(value);
    return shortText(value, 16);
  }
  function formatFullX(value, context) {
    if (context && context.kind === "time" && Number.isFinite(Number(value))) {
      return new Date(Number(value)).toLocaleString();
    }
    return formatValue(value);
  }
  var GAUGE_ARC_PATH = "M 27.48 92.53 A 46 46 0 1 1 92.53 92.53";
  function alarmTone(value) {
    const text = String(value === null || value === void 0 ? "" : value).trim().toLowerCase();
    if (/(critical|fatal|emergency|severe|alarm|error|danger|high|严重|紧急|告警|报警|故障|异常)/i.test(text)) return "danger";
    if (/(warn|warning|medium|minor|caution|预警|警告|提醒|一般)/i.test(text)) return "warn";
    if (/(info|notice|normal|ok|good|resolved|clear|low|提示|信息|正常|恢复|已处理|低)/i.test(text)) return "info";
    return "neutral";
  }
  function stateTone(value) {
    const text = String(value === null || value === void 0 ? "" : value).trim().toLowerCase();
    if (/(fault|fail|error|alarm|critical|danger|紧急|故障|异常|告警|报警)/i.test(text)) return "danger";
    if (/(warn|alert|maintenance|检修|维护|预警|警告|离线|offline|暂停)/i.test(text)) return "warn";
    if (/(run|normal|active|online|ok|good|运行|正常|在线|生产|开启|启动)/i.test(text)) return "success";
    if (/(idle|standby|ready|wait|待机|空闲|就绪|stop|停机|停止|off)/i.test(text)) return "info";
    return "neutral";
  }
  function formatDurationText(ms) {
    if (!Number.isFinite(ms) || ms < 0) return "\u2014";
    const seconds = ms / 1e3;
    if (seconds < 60) return `${formatAxisNumber(seconds)} s`;
    const minutes = seconds / 60;
    if (minutes < 60) return `${Math.floor(minutes)}m ${Math.round((minutes - Math.floor(minutes)) * 60)}s`;
    const hours = minutes / 60;
    if (hours < 24) return `${Math.floor(hours)}h ${Math.round((hours - Math.floor(hours)) * 60)}m`;
    const days = hours / 24;
    return `${Math.floor(days)}d ${Math.round((days - Math.floor(days)) * 24)}h`;
  }
  function histogramStep(maxCount) {
    const raw = Math.max(1, maxCount / 4);
    const magnitude = 10 ** Math.floor(Math.log10(raw));
    for (const factor of [1, 2, 5, 10]) {
      const candidate = factor * magnitude;
      if (candidate >= raw) return candidate;
    }
    return raw;
  }
  function pieSlicePath(cx2, cy, outerRadius, innerRadius, startAngle, endAngle) {
    const point = (radius, angle) => `${(cx2 + radius * Math.cos(angle)).toFixed(2)} ${(cy + radius * Math.sin(angle)).toFixed(2)}`;
    const sweep = endAngle - startAngle;
    const largeArc = sweep > Math.PI ? 1 : 0;
    if (innerRadius <= 0) {
      return `M ${cx2.toFixed(2)} ${cy.toFixed(2)} L ${point(outerRadius, startAngle)} A ${outerRadius.toFixed(2)} ${outerRadius.toFixed(2)} 0 ${largeArc} 1 ${point(outerRadius, endAngle)} Z`;
    }
    return `M ${point(outerRadius, startAngle)} A ${outerRadius.toFixed(2)} ${outerRadius.toFixed(2)} 0 ${largeArc} 1 ${point(outerRadius, endAngle)} L ${point(innerRadius, endAngle)} A ${innerRadius.toFixed(2)} ${innerRadius.toFixed(2)} 0 ${largeArc} 0 ${point(innerRadius, startAngle)} Z`;
  }
  function nearestModelIndex(modelIndexes, propertyIndex) {
    let best = -1;
    let bestDistance = Infinity;
    for (const modelIndex of modelIndexes) {
      const distance = Math.abs(modelIndex - propertyIndex);
      if (distance < bestDistance) {
        best = modelIndex;
        bestDistance = distance;
      }
    }
    return best;
  }
  function labelColumnIndexes(label, columns) {
    const configured = label && label.columns && typeof label.columns === "object" ? label.columns : null;
    const valid = (value) => Array.isArray(value) ? value.filter((index) => Number.isInteger(index) && index >= 0 && index < columns.length) : null;
    let modelIndexes = configured ? valid(configured.model) : null;
    let propertyIndexes = configured ? valid(configured.property) : null;
    if (modelIndexes === null && propertyIndexes === null) {
      modelIndexes = [];
      propertyIndexes = [];
      columns.forEach((column, index) => {
        const name = String(column?.name || "").toLowerCase();
        if (name === "thing_model_code") modelIndexes.push(index);
        else if (name === "property_code") propertyIndexes.push(index);
      });
    }
    return { modelIndexes: modelIndexes || [], propertyIndexes: propertyIndexes || [] };
  }
  function applyDictionaryLabels(result) {
    if (!result || !Array.isArray(result.columns) || !Array.isArray(result.rows) || !result.labels) return result;
    const label = result.labels;
    const { modelIndexes, propertyIndexes } = labelColumnIndexes(label, result.columns);
    if (modelIndexes.length === 0 && propertyIndexes.length === 0) return result;
    const modelNames = new Map(Array.isArray(label.models) ? label.models : []);
    const propertyNames = new Map((Array.isArray(label.properties) ? label.properties : []).map((entry) => [`${entry[0]}\0${entry[1]}`, entry[2]]));
    const globalProperties = new Map(Array.isArray(label.globalProperties) ? label.globalProperties : []);
    let changed = false;
    const rows = result.rows.map((row) => {
      if (!Array.isArray(row)) return row;
      let next = row;
      const copy = () => {
        if (next === row) next = row.slice();
      };
      for (const modelIndex of modelIndexes) {
        const rawModel = row[modelIndex];
        if (typeof rawModel === "string" && modelNames.has(rawModel)) {
          copy();
          next[modelIndex] = modelNames.get(rawModel);
          changed = true;
        }
      }
      for (const propertyIndex of propertyIndexes) {
        const rawProperty = row[propertyIndex];
        if (typeof rawProperty !== "string") continue;
        const modelIndex = nearestModelIndex(modelIndexes, propertyIndex);
        const rawModel = modelIndex >= 0 ? row[modelIndex] : void 0;
        let name;
        if (typeof rawModel === "string") name = propertyNames.get(`${rawModel}\0${rawProperty}`);
        if (name === void 0) name = globalProperties.get(rawProperty);
        if (name !== void 0) {
          copy();
          next[propertyIndex] = name;
          changed = true;
        }
      }
      return next;
    });
    return changed ? { ...result, rows, rawRows: result.rows } : result;
  }

  // src/client/charts.js
  function ResultTable({ columns, rows, rawRows, t }) {
    if (!rows || rows.length === 0) {
      return h("div", { className: "ts-dataEmpty" }, h(Icon, { name: "chart", size: 22 }), h("span", null, T(t, "chart.empty")));
    }
    const cols = Array.isArray(columns) ? columns : [];
    return h(
      "div",
      { className: "ts-tableScroll" },
      h(
        "table",
        { className: "ts-table" },
        h("thead", null, h("tr", null, cols.map((column, index) => h("th", { key: index, scope: "col", title: column.name }, column.name || `#${index + 1}`)))),
        h("tbody", null, rows.map((row, rowIndex) => h("tr", { key: rowIndex }, row.map((value, columnIndex) => {
          const text = formatValue(value);
          const rawValue = Array.isArray(rawRows) && Array.isArray(rawRows[rowIndex]) ? rawRows[rowIndex][columnIndex] : void 0;
          const showsRaw = rawRows && rawValue !== void 0 && rawValue !== value && !(typeof rawValue === "number" && Number.isNaN(rawValue) && typeof value === "number" && Number.isNaN(value));
          const title = showsRaw ? `${formatValue(rawValue)} \u2192 ${text}` : text && text.length > 60 ? text : void 0;
          return h("td", { key: columnIndex, title }, text);
        }))))
      )
    );
  }
  function StatView({ columns, rows, xIndex, yIndex, t }) {
    if (!rows || rows.length === 0) {
      return h("div", { className: "ts-dataEmpty" }, h(Icon, { name: "chart", size: 22 }), h("span", null, T(t, "chart.empty")));
    }
    const last = rows[rows.length - 1];
    const value = last[yIndex];
    if (value === null || value === void 0 || typeof value === "number" && !Number.isFinite(value)) {
      return h("div", { className: "ts-dataEmpty" }, h(Icon, { name: "chart", size: 22 }), h("span", null, T(t, "chart.statEmpty")));
    }
    const label = columns[yIndex] ? columns[yIndex].name : "";
    const xText = xIndex >= 0 ? formatValue(last[xIndex]) : "";
    return h(
      "div",
      { className: "ts-stat" },
      h("div", { className: "ts-statValue", title: formatValue(value) }, formatValue(value)),
      label ? h("div", { className: "ts-statLabel" }, label) : null,
      xText ? h("div", { className: "ts-statMeta", title: xText }, xText) : null
    );
  }
  function TimeChart({ columns, rows, chartType, xIndex, yIndices, t, cockpit = false }) {
    const canvasRef = useRef(null);
    const tableIdRef = useRef(null);
    if (tableIdRef.current === null) tableIdRef.current = `ts-chart-data-${Math.random().toString(36).slice(2, 9)}`;
    const gradientIdRef = useRef(null);
    if (gradientIdRef.current === null) gradientIdRef.current = `ts-chart-grad-${Math.random().toString(36).slice(2, 9)}`;
    const size = useElementSize(canvasRef);
    const yCols = yIndices.slice(0, MAX_SERIES);
    const xContext = makeXContext(columns[xIndex], rows, xIndex);
    const isDualCombo = chartType === "dualCombo";
    const isBarLike = chartType === "bar" || chartType === "stackedBar" || chartType === "combo" || isDualCombo;
    const isStacked = chartType === "stackedBar" || chartType === "stackedArea";
    const isScatter = chartType === "scatter";
    const barSeriesCount = chartType === "combo" || isDualCombo ? 1 : yCols.length;
    const points = [];
    for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
      let xValue;
      if (xContext.kind === "category") xValue = rowIndex;
      else if (xContext.kind === "time" || xContext.kind === "number") xValue = xContext.values[rowIndex];
      else xValue = rowIndex;
      if (xValue === null || xValue === void 0) continue;
      if ((xContext.kind === "time" || xContext.kind === "number") && !Number.isFinite(Number(xValue))) continue;
      points.push({ rowIndex, x: Number(xValue), row: rows[rowIndex] });
    }
    if (!isBarLike) points.sort((left2, right2) => left2.x - right2.x || left2.rowIndex - right2.rowIndex);
    const stacks = isStacked ? points.map((point) => {
      const complete = yCols.every((yIndex) => typeof point.row[yIndex] === "number" && Number.isFinite(point.row[yIndex]));
      if (!complete) return null;
      const entries = /* @__PURE__ */ new Map();
      let positive = 0;
      let negative = 0;
      for (const yIndex of yCols) {
        const raw = point.row[yIndex];
        const value = typeof raw === "number" && Number.isFinite(raw) ? raw : 0;
        if (value >= 0) {
          entries.set(yIndex, { base: positive, value, top: positive + value });
          positive += value;
        } else {
          entries.set(yIndex, { base: negative, value, top: negative + value });
          negative += value;
        }
      }
      return entries;
    }) : [];
    const buildAxis = (indices, includeZero) => {
      let low = Infinity;
      let high = -Infinity;
      let hasValues = false;
      for (let pointIndex = 0; pointIndex < points.length; pointIndex += 1) {
        const point = points[pointIndex];
        for (const yIndex of indices) {
          const raw = point.row[yIndex];
          if (isStacked) {
            const stack = stacks[pointIndex];
            if (!stack) continue;
            const entry = stack.get(yIndex);
            if (!entry) continue;
            hasValues = true;
            if (entry.base < low) low = entry.base;
            if (entry.base > high) high = entry.base;
            if (entry.top < low) low = entry.top;
            if (entry.top > high) high = entry.top;
          } else if (typeof raw === "number" && Number.isFinite(raw)) {
            hasValues = true;
            if (raw < low) low = raw;
            if (raw > high) high = raw;
          }
        }
      }
      if (!hasValues) return null;
      if (includeZero) {
        low = Math.min(low, 0);
        high = Math.max(high, 0);
      }
      if (low === high) {
        const delta = Math.max(Math.abs(low) * 0.25, 1);
        low -= delta;
        high += delta;
      }
      const coarseStep = (high - low) / 4;
      const magnitude = 10 ** Math.floor(Math.log10(coarseStep));
      let step = coarseStep;
      let bestScore = Infinity;
      for (const factor of [1, 2, 2.5, 5, 10]) {
        const candidate = factor * magnitude;
        const bottomValue = Math.floor(low / candidate) * candidate;
        const topValue = Math.ceil(high / candidate) * candidate;
        const tickCount = Math.round((topValue - bottomValue) / candidate);
        const score = Math.abs(tickCount - 5);
        if (tickCount >= 2 && tickCount <= 8 && score < bestScore) {
          bestScore = score;
          step = candidate;
        }
      }
      low = Math.floor(low / step) * step;
      high = Math.ceil(high / step) * step;
      if (low === high) high = low + step;
      return { lo: low, hi: high, step };
    };
    const leftYCols = isDualCombo ? yCols.slice(0, 1) : yCols;
    const rightYCols = isDualCombo ? yCols.slice(1) : [];
    let leftAxis = buildAxis(leftYCols, isBarLike);
    const rightAxis = isDualCombo ? buildAxis(rightYCols, false) : null;
    if (!leftAxis) leftAxis = rightAxis;
    if (!leftAxis) {
      return h(
        "div",
        { className: "ts-chartFrame" },
        h("div", { className: "ts-dataEmpty" }, h(Icon, { name: "chart", size: 22 }), h("span", null, T(t, "chart.noNumeric")))
      );
    }
    const { lo, hi, step: yStep } = leftAxis;
    const hasDualAxes = isDualCombo && Boolean(rightAxis);
    const width = size.width;
    const height = size.height;
    const left = width < 320 ? 40 : 50;
    const right = hasDualAxes ? width < 320 ? 30 : 42 : width < 320 ? 18 : 26;
    const top = 8;
    const bottom = height < 150 ? 22 : 28;
    const innerW = Math.max(1, width - left - right);
    const innerH = Math.max(1, height - top - bottom);
    const yOf = (value) => top + (hi - value) / (hi - lo) * innerH;
    const yOfRight = hasDualAxes ? (value) => top + (rightAxis.hi - value) / (rightAxis.hi - rightAxis.lo) * innerH : yOf;
    const xMin = points.length ? Math.min(...points.map((point) => point.x)) : 0;
    const xMax = points.length ? Math.max(...points.map((point) => point.x)) : 1;
    const bandMode = isBarLike || xContext.kind === "category" || xMin === xMax;
    const xOfPoint = (point, index) => {
      if (bandMode) return left + (index + 0.5) / Math.max(points.length, 1) * innerW;
      return left + (point.x - xMin) / (xMax - xMin) * innerW;
    };
    const xOfValue = (value) => left + (value - xMin) / (xMax - xMin) * innerW;
    const axisLabelForPoint = (point) => {
      if (xContext.kind === "category") return formatXValue(xContext.raw[point.rowIndex], xContext);
      if (xContext.kind === "time") return formatXValue(point.x, xContext);
      return formatXValue(point.x, xContext);
    };
    const fullXForPoint = (point) => {
      if (xContext.kind === "category") return formatValue(xContext.raw[point.rowIndex]);
      if (xContext.kind === "time") return new Date(point.x).toLocaleString();
      return formatValue(point.x);
    };
    const yTickCount = Math.max(2, Math.round((hi - lo) / yStep));
    const yTicks = Array.from({ length: yTickCount + 1 }, (_, index) => Number((lo + yStep * index).toPrecision(12)));
    const leftAxisInk = hasDualAxes ? SERIES_COLORS[0] : void 0;
    const rightAxisInk = hasDualAxes ? SERIES_COLORS[1 % SERIES_COLORS.length] : void 0;
    const grid = [];
    for (let index = 0; index < yTicks.length; index += 1) {
      const value = yTicks[index];
      const y = yOf(value);
      grid.push(h(
        "g",
        { key: `grid-${index}` },
        h("line", { x1: left, x2: left + innerW, y1: y, y2: y, className: index === 0 ? "tsAxisBase" : "tsGridLine" }),
        h("text", {
          x: left - 6,
          y: y + 3.5,
          textAnchor: "end",
          className: "tsAxisText",
          style: leftAxisInk ? { fill: leftAxisInk } : void 0
        }, formatAxisNumber(value))
      ));
    }
    const rightAxisEls = [];
    if (hasDualAxes) {
      const rightTickCount = Math.max(2, Math.round((rightAxis.hi - rightAxis.lo) / rightAxis.step));
      rightAxisEls.push(h("line", {
        key: "right-axis-line",
        x1: left + innerW,
        x2: left + innerW,
        y1: top,
        y2: top + innerH,
        className: "tsAxisBase"
      }));
      for (let index = 0; index <= rightTickCount; index += 1) {
        const value = Number((rightAxis.lo + rightAxis.step * index).toPrecision(12));
        const y = yOfRight(value);
        rightAxisEls.push(h("text", {
          key: `right-tick-${index}`,
          x: left + innerW + 6,
          y: y + 3.5,
          textAnchor: "start",
          className: "tsAxisText",
          style: { fill: rightAxisInk }
        }, formatAxisNumber(value)));
      }
    }
    const xTickEls = [];
    if (points.length > 0) {
      if (bandMode) {
        const maxLabels = Math.max(2, Math.min(6, Math.floor(innerW / 70)));
        const count = Math.min(points.length, maxLabels);
        const indexes = /* @__PURE__ */ new Set();
        for (let index = 0; index < count; index += 1) {
          indexes.add(count === 1 ? 0 : Math.round(index * (points.length - 1) / (count - 1)));
        }
        for (const index of indexes) {
          const point = points[index];
          const x = xOfPoint(point, index);
          xTickEls.push(h("text", { key: `xt-${index}`, x, y: height - 8, textAnchor: "middle", className: "tsAxisText" }, axisLabelForPoint(point)));
        }
      } else {
        const count = Math.max(2, Math.min(5, Math.floor(innerW / 70)));
        for (let index = 0; index < count; index += 1) {
          const value = xMin + (xMax - xMin) * index / Math.max(count - 1, 1);
          xTickEls.push(h("text", { key: `xt-${index}`, x: xOfValue(value), y: height - 8, textAnchor: "middle", className: "tsAxisText" }, formatXValue(value, xContext)));
        }
      }
    }
    const series = yCols.map((yIndex, seriesIndex) => {
      const color = SERIES_COLORS[seriesIndex % SERIES_COLORS.length];
      const name = columns[yIndex] ? columns[yIndex].name : `#${yIndex + 1}`;
      const isComboBar = (chartType === "combo" || isDualCombo) && seriesIndex === 0;
      const valueYOf = hasDualAxes && seriesIndex > 0 ? yOfRight : yOf;
      if (isScatter) {
        const dots = [];
        for (let index = 0; index < points.length; index += 1) {
          const point = points[index];
          const value = point.row[yIndex];
          if (typeof value !== "number" || !Number.isFinite(value)) continue;
          dots.push(h("circle", {
            key: `dot-${index}`,
            className: "tsScatterDot",
            cx: xOfPoint(point, index),
            cy: valueYOf(value),
            r: cockpit ? 3.8 : 3.2,
            style: { fill: color, fillOpacity: 0.8, stroke: "var(--ts-ui-bg-layer-1)", strokeWidth: 0.8 }
          }, h("title", null, `${fullXForPoint(point)}
${name}: ${formatValue(value)}`)));
        }
        return h("g", { key: `series-${seriesIndex}`, className: "tsScatterSeries" }, dots);
      }
      if (chartType === "bar" || chartType === "stackedBar" || isComboBar) {
        const groupW = innerW / Math.max(points.length, 1);
        const innerBand = groupW * (cockpit ? 0.4 : 0.72);
        const barW = innerBand / Math.max(barSeriesCount, 1);
        const bars = [];
        for (let index = 0; index < points.length; index += 1) {
          const point = points[index];
          const value = point.row[yIndex];
          if (typeof value !== "number" || !Number.isFinite(value)) continue;
          const center = xOfPoint(point, index);
          let rectX;
          let rectY;
          let rectW;
          let rectH;
          if (chartType === "stackedBar") {
            const stack = stacks[index];
            if (!stack) continue;
            const entry = stack.get(yIndex);
            if (!entry) continue;
            const topY = yOf(entry.top);
            const baseY = yOf(entry.base);
            rectX = center - innerBand / 2;
            rectY = Math.min(topY, baseY);
            rectW = Math.max(1, innerBand);
            rectH = Math.max(Math.abs(topY - baseY), 0.5);
          } else {
            const barIndex = isComboBar ? 0 : seriesIndex;
            const groupLeft = center - innerBand / 2;
            const yValue = yOf(value);
            const yZero = yOf(0);
            rectX = groupLeft + barIndex * barW + 0.6;
            rectY = Math.min(yValue, yZero);
            rectW = Math.max(1, barW - 1.2);
            rectH = Math.max(Math.abs(yValue - yZero), 0.5);
          }
          bars.push(h("rect", {
            key: `${seriesIndex}-${index}`,
            className: "tsBarRect",
            x: rectX,
            y: rectY,
            width: rectW,
            height: rectH,
            rx: cockpit ? chartType === "stackedBar" ? 2 : 4 : chartType === "stackedBar" ? 0.8 : 1.5,
            style: { fill: cockpit ? `url(#${gradientIdRef.current}-bar-${seriesIndex})` : color }
          }, h("title", null, `${fullXForPoint(point)}
${name}: ${formatValue(value)}`)));
        }
        return h("g", { key: `series-${seriesIndex}` }, bars);
      }
      if (chartType === "stackedArea") {
        const runs = [];
        let run = [];
        for (let index = 0; index < points.length; index += 1) {
          const stack = stacks[index];
          if (!stack) {
            if (run.length > 0) {
              runs.push(run);
              run = [];
            }
            continue;
          }
          const entry = stack.get(yIndex);
          if (!entry) continue;
          run.push({
            index,
            x: xOfPoint(points[index], index),
            top: yOf(entry.top),
            base: yOf(entry.base),
            raw: points[index].row[yIndex]
          });
        }
        if (run.length > 0) runs.push(run);
        const children2 = [];
        let pathIndex = 0;
        for (const runPoints of runs) {
          if (runPoints.length === 0) continue;
          const topD = runPoints.map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)} ${point.top.toFixed(1)}`).join(" ");
          if (runPoints.length >= 2) {
            const baseD = [...runPoints].reverse().map((point) => `L${point.x.toFixed(1)} ${point.base.toFixed(1)}`).join(" ");
            children2.push(h("path", {
              key: `area-${pathIndex}`,
              className: "tsAreaPath",
              d: `${topD} ${baseD} Z`,
              style: cockpit ? { fill: `url(#${gradientIdRef.current}-area-${seriesIndex})` } : { fill: color, opacity: 0.16 }
            }));
            children2.push(h("path", {
              key: `line-${pathIndex}`,
              className: "tsLinePath",
              d: topD,
              fill: "none",
              style: { stroke: color, strokeWidth: cockpit ? 2.2 : 2 },
              strokeLinejoin: "round",
              strokeLinecap: "round"
            }));
          }
          pathIndex += 1;
        }
        if (!cockpit && points.length <= 60) {
          for (const runPoints of runs) {
            for (const point of runPoints) {
              children2.push(h("circle", {
                key: `pt-${point.index}`,
                className: "tsPoint",
                cx: point.x,
                cy: point.top,
                r: 2.3,
                style: { fill: "var(--ts-ui-bg-layer-1)", stroke: color, strokeWidth: 1.5 }
              }, h("title", null, `${fullXForPoint(points[point.index])}
${name}: ${formatValue(point.raw)}`)));
            }
          }
        }
        return h("g", { key: `series-${seriesIndex}` }, children2);
      }
      let lineD = "";
      let pen = false;
      const segments = [];
      let segment = [];
      for (let index = 0; index < points.length; index += 1) {
        const point = points[index];
        const value = point.row[yIndex];
        if (typeof value !== "number" || !Number.isFinite(value)) {
          pen = false;
          if (segment.length > 0) {
            segments.push(segment);
            segment = [];
          }
          continue;
        }
        const x = xOfPoint(point, index);
        const y = valueYOf(value);
        lineD += `${pen ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)} `;
        segment.push({ x, y });
        pen = true;
      }
      if (segment.length > 0) segments.push(segment);
      const children = [];
      if (chartType === "area" || cockpit && chartType === "line") {
        for (let segmentIndex = 0; segmentIndex < segments.length; segmentIndex += 1) {
          const run = segments[segmentIndex];
          if (run.length < 2) continue;
          const firstPoint = run[0];
          const lastPoint = run[run.length - 1];
          const outline = run.map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ");
          const areaD = `${outline} L${lastPoint.x.toFixed(1)} ${(top + innerH).toFixed(1)} L${firstPoint.x.toFixed(1)} ${(top + innerH).toFixed(1)} Z`;
          children.push(h("path", {
            key: `area-${segmentIndex}`,
            className: "tsAreaPath",
            d: areaD,
            style: cockpit ? { fill: `url(#${gradientIdRef.current}-area-${seriesIndex})` } : { fill: color, opacity: 0.14 }
          }));
        }
      }
      children.push(h("path", {
        key: "line",
        className: "tsLinePath",
        d: lineD,
        fill: "none",
        style: { stroke: color, strokeWidth: cockpit ? 2.2 : 2 },
        strokeLinejoin: "round",
        strokeLinecap: "round"
      }));
      if (cockpit || points.length <= 60) {
        let lastValidIndex = -1;
        if (cockpit) {
          for (let index = points.length - 1; index >= 0; index -= 1) {
            const value = points[index].row[yIndex];
            if (typeof value === "number" && Number.isFinite(value)) {
              lastValidIndex = index;
              break;
            }
          }
        }
        for (let index = 0; index < points.length; index += 1) {
          const point = points[index];
          const value = point.row[yIndex];
          if (typeof value !== "number" || !Number.isFinite(value)) continue;
          if (cockpit && index !== lastValidIndex) continue;
          children.push(h("circle", {
            key: `pt-${index}`,
            className: cx("tsPoint", cockpit && "tsPointLast"),
            cx: xOfPoint(point, index),
            cy: valueYOf(value),
            r: cockpit ? 4 : 2.3,
            style: cockpit ? { fill: color, stroke: "rgba(8, 12, 18, 0.95)", strokeWidth: 2 } : { fill: "var(--ts-ui-bg-layer-1)", stroke: color, strokeWidth: 1.5 }
          }, h("title", null, `${fullXForPoint(point)}
${name}: ${formatValue(value)}`)));
        }
      }
      return h("g", { key: `series-${seriesIndex}` }, children);
    });
    const ready = width > 0 && height > 0;
    const seriesNames = yCols.map((yIndex) => columns[yIndex] ? columns[yIndex].name : `#${yIndex + 1}`);
    const chartLabel = isDualCombo ? T(t, "chart.dualComboAria", { series: seriesNames.join(", "), points: points.length }) : T(t, "chart.ariaDetailed", { series: seriesNames.join(", "), points: points.length });
    const gradientDefs = [];
    if (cockpit && (isBarLike || chartType === "line" || chartType === "area" || chartType === "stackedArea")) {
      const fillKind = isBarLike ? "bar" : "area";
      yCols.forEach((yIndex, seriesIndex) => {
        const color = SERIES_COLORS[seriesIndex % SERIES_COLORS.length];
        const id = `${gradientIdRef.current}-${fillKind}-${seriesIndex}`;
        gradientDefs.push(h(
          "linearGradient",
          { key: id, id, x1: 0, y1: 0, x2: 0, y2: 1 },
          h("stop", { offset: "0%", style: { stopColor: color, stopOpacity: fillKind === "bar" ? 0.96 : 0.24 } }),
          h("stop", { offset: "100%", style: { stopColor: color, stopOpacity: fillKind === "bar" ? 0.12 : 0 } })
        ));
      });
    }
    return h(
      "div",
      { className: "ts-chartFrame" },
      h("div", { className: "tsLegend" }, yCols.map((yIndex, index) => h(
        "span",
        { key: yIndex, className: "tsLegendItem" },
        h("span", { className: "tsLegendSwatch", style: { background: SERIES_COLORS[index % SERIES_COLORS.length] } }),
        h("span", { className: "tsLegendLabel", title: columns[yIndex] ? columns[yIndex].name : "" }, shortText(columns[yIndex] ? columns[yIndex].name : "", 22)),
        isDualCombo ? h("span", { className: "tsLegendAxis" }, T(t, index === 0 ? "chart.axisLeft" : "chart.axisRight")) : null
      )), yIndices.length > MAX_SERIES ? h("span", { className: "tsLegendMore" }, T(t, "chart.seriesCap")) : null),
      h(
        "div",
        {
          className: "ts-chartCanvas",
          ref: canvasRef,
          role: "img",
          "aria-label": chartLabel,
          "aria-describedby": tableIdRef.current
        },
        ready && width >= 180 && height >= 96 ? h(
          "svg",
          { width, height, viewBox: `0 0 ${width} ${height}`, "aria-hidden": true },
          gradientDefs.length > 0 ? h("defs", { key: "defs" }, gradientDefs) : null,
          grid,
          isBarLike ? null : h("line", { x1: left, x2: left + innerW, y1: top + innerH, y2: top + innerH, className: "tsAxisBase" }),
          series,
          rightAxisEls,
          xTickEls
        ) : h("div", { className: "ts-inlineEmpty" }, T(t, "chart.tooSmall"))
      ),
      h(
        "table",
        { className: "ts-srOnly", id: tableIdRef.current },
        h("caption", null, T(t, "chart.dataTableCaption")),
        h("thead", null, h(
          "tr",
          null,
          h("th", { scope: "col" }, columns[xIndex] ? columns[xIndex].name : ""),
          yCols.map((yIndex) => h("th", { key: yIndex, scope: "col" }, columns[yIndex] ? columns[yIndex].name : ""))
        )),
        h("tbody", null, points.map((point, index) => h(
          "tr",
          { key: index },
          h("th", { scope: "row" }, fullXForPoint(point)),
          yCols.map((yIndex) => h("td", { key: yIndex }, formatValue(point.row[yIndex])))
        )))
      )
    );
  }
  function GaugeView({
    columns,
    rows,
    xIndex,
    yIndex,
    t,
    gaugeMin,
    gaugeMax,
    gaugeWarn,
    gaugeDanger,
    unit
  }) {
    const last = rows[rows.length - 1];
    const rawValue = last ? last[yIndex] : void 0;
    const value = typeof rawValue === "number" ? rawValue : typeof rawValue === "string" && rawValue.trim() !== "" ? Number(rawValue) : NaN;
    if (!Number.isFinite(value)) {
      return h(
        "div",
        { className: "ts-dataEmpty" },
        h(Icon, { name: "chart", size: 22 }),
        h("span", null, T(t, "chart.gaugeEmpty"))
      );
    }
    const parsedMin = Number(gaugeMin);
    const min = Number.isFinite(parsedMin) ? parsedMin : 0;
    const parsedMax = Number(gaugeMax);
    const max = Number.isFinite(parsedMax) && parsedMax > min ? parsedMax : min + 1;
    const parsedWarn = Number(gaugeWarn);
    const warn = gaugeWarn !== "" && gaugeWarn !== null && gaugeWarn !== void 0 && Number.isFinite(parsedWarn) ? parsedWarn : null;
    const parsedDanger = Number(gaugeDanger);
    const danger = gaugeDanger !== "" && gaugeDanger !== null && gaugeDanger !== void 0 && Number.isFinite(parsedDanger) ? parsedDanger : null;
    const ratio = Math.max(0, Math.min(1, (value - min) / (max - min)));
    const status = danger !== null && value >= danger ? "danger" : warn !== null && value >= warn ? "warn" : "normal";
    const label = columns[yIndex] ? columns[yIndex].name : "";
    const unitText = typeof unit === "string" ? unit.trim() : "";
    const aria = T(t, "chart.gaugeAria", {
      name: label,
      value: formatValue(value),
      unit: unitText ? ` ${unitText}` : ""
    });
    const chips = [];
    if (warn !== null) chips.push(h(
      "span",
      { key: "warn", className: "tsGaugeChip tsGaugeChipWarn" },
      h("span", { className: "tsGaugeChipDot", "aria-hidden": true }),
      T(t, "chart.gaugeWarn", { value: formatAxisNumber(warn) })
    ));
    if (danger !== null) chips.push(h(
      "span",
      { key: "danger", className: "tsGaugeChip tsGaugeChipDanger" },
      h("span", { className: "tsGaugeChipDot", "aria-hidden": true }),
      T(t, "chart.gaugeDanger", { value: formatAxisNumber(danger) })
    ));
    return h(
      "div",
      { className: "tsGaugeWrap" },
      h(
        "div",
        { className: cx("tsGauge", `tsGauge-${status}`), role: "img", "aria-label": aria },
        h(
          "svg",
          { viewBox: "0 0 120 120", "aria-hidden": true, focusable: "false" },
          h("path", { className: "tsGaugeTrack", d: GAUGE_ARC_PATH, pathLength: 100 }),
          h("path", {
            className: "tsGaugeArc",
            d: GAUGE_ARC_PATH,
            pathLength: 100,
            strokeDasharray: `${(ratio * 100).toFixed(2)} 100`
          })
        ),
        h(
          "div",
          { className: "tsGaugeCenter" },
          h(
            "div",
            { className: "tsGaugeValueRow" },
            h("span", { className: "tsGaugeValue" }, formatValue(value)),
            unitText ? h("span", { className: "tsGaugeUnit" }, unitText) : null
          ),
          h("span", { className: "tsGaugeLabel", title: label }, shortText(label, 24))
        )
      ),
      h(
        "div",
        { className: "tsGaugeRange" },
        h("span", null, formatAxisNumber(min)),
        h("span", null, formatAxisNumber(max))
      ),
      chips.length > 0 ? h("div", { className: "tsGaugeChips" }, chips) : null
    );
  }
  function AlarmListView({ columns, rows, xIndex, severityIndex, messageIndex, t }) {
    const xContext = xIndex >= 0 ? makeXContext(columns[xIndex], rows, xIndex) : null;
    const indexed = rows.map((row, index) => ({ row, index }));
    if (xContext && (xContext.kind === "time" || xContext.kind === "number")) {
      indexed.sort((left, right) => {
        const leftX = numericValue(xContext.values[left.index]);
        const rightX = numericValue(xContext.values[right.index]);
        const a = leftX === null ? -Infinity : leftX;
        const b = rightX === null ? -Infinity : rightX;
        return b - a || right.index - left.index;
      });
    }
    const total = indexed.length;
    const visible = indexed.slice(0, 150);
    const dangerous = indexed.filter(({ row }) => alarmTone(severityIndex >= 0 ? row[severityIndex] : "") === "danger").length;
    const warned = indexed.filter(({ row }) => alarmTone(severityIndex >= 0 ? row[severityIndex] : "") === "warn").length;
    return h(
      "div",
      { className: "tsAlarmWrap" },
      h(
        "div",
        { className: "tsAlarmSummary" },
        h("span", { className: "tsAlarmTotal" }, T(t, "chart.alarmCount", { count: total })),
        dangerous > 0 ? h(
          "span",
          { className: "tsAlarmSummaryTag tsAlarmTone-danger" },
          T(t, "chart.alarmDanger", { count: dangerous })
        ) : null,
        warned > 0 ? h(
          "span",
          { className: "tsAlarmSummaryTag tsAlarmTone-warn" },
          T(t, "chart.alarmWarn", { count: warned })
        ) : null
      ),
      h(
        "ol",
        { className: "tsAlarmList", "aria-label": T(t, "chart.alarmAria", { count: total }) },
        visible.map(({ row, index }) => {
          const severity = severityIndex >= 0 ? row[severityIndex] : null;
          const hasSeverity = severity !== null && severity !== void 0 && String(severity).trim() !== "";
          const tone = alarmTone(severity);
          const rawMessage = messageIndex >= 0 ? row[messageIndex] : null;
          const hasMessage = rawMessage !== null && rawMessage !== void 0 && String(rawMessage).trim() !== "";
          const messageText = hasMessage ? formatValue(rawMessage) : T(t, "chart.alarmNoMessage");
          let timeText = "";
          if (xContext) {
            const value = xContext.kind === "time" ? xContext.values[index] : xContext.raw[index];
            timeText = formatFullX(xContext.kind === "category" ? xContext.raw[index] : value, xContext);
          }
          return h(
            "li",
            { key: index, className: cx("tsAlarmItem", `tsAlarmTone-${tone}`) },
            h("span", { className: "tsAlarmDot", "aria-hidden": true }),
            h(
              "div",
              { className: "tsAlarmBody" },
              h(
                "div",
                { className: "tsAlarmTop" },
                h(
                  "span",
                  { className: cx("tsAlarmBadge", `tsAlarmTone-${tone}`) },
                  hasSeverity ? formatValue(severity) : T(t, "chart.alarmNoSeverity")
                ),
                timeText ? h("span", { className: "tsAlarmTime", title: timeText }, timeText) : null
              ),
              h("p", { className: "tsAlarmMessage", title: messageText }, messageText)
            )
          );
        })
      ),
      total > visible.length ? h("p", { className: "tsAlarmMore" }, T(t, "chart.alarmTruncated", { shown: visible.length, total })) : null
    );
  }
  function HistogramView({ columns, rows, valueIndex, histogramBins, t }) {
    const canvasRef = useRef(null);
    const tableIdRef = useRef(null);
    if (tableIdRef.current === null) tableIdRef.current = `ts-hist-data-${Math.random().toString(36).slice(2, 9)}`;
    const size = useElementSize(canvasRef);
    const values = [];
    for (const row of rows) {
      const value = numericValue(row[valueIndex]);
      if (value !== null) values.push(value);
    }
    if (values.length === 0) {
      return h(
        "div",
        { className: "ts-chartFrame" },
        h(
          "div",
          { className: "ts-dataEmpty" },
          h(Icon, { name: "chart", size: 22 }),
          h("span", null, T(t, "chart.histogramEmpty"))
        )
      );
    }
    const requestedBins = Number(histogramBins);
    const binCount = Number.isInteger(requestedBins) && requestedBins >= 3 && requestedBins <= 40 ? requestedBins : 12;
    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);
    const same = rawMin === rawMax;
    const delta = same ? Math.max(Math.abs(rawMin) * 0.1, 0.5) : 0;
    const min = same ? rawMin - delta : rawMin;
    const max = same ? rawMax + delta : rawMax;
    const span = max - min;
    const counts = Array.from({ length: binCount }, () => 0);
    for (const value of values) {
      const index = Math.min(binCount - 1, Math.max(0, Math.floor((value - min) / span * binCount)));
      counts[index] += 1;
    }
    const maxCount = Math.max(...counts);
    const step = histogramStep(maxCount);
    const yMax = Math.max(step, Math.ceil(maxCount / step) * step);
    const tickCount = Math.round(yMax / step);
    const columnName = columns[valueIndex] ? columns[valueIndex].name : "";
    const width = size.width;
    const height = size.height;
    const left = width < 320 ? 38 : 46;
    const right = 14;
    const top = 8;
    const bottom = height < 150 ? 22 : 28;
    const innerW = Math.max(1, width - left - right);
    const innerH = Math.max(1, height - top - bottom);
    const yOf = (value) => top + (yMax - value) / yMax * innerH;
    const grid = [];
    for (let index = 0; index <= tickCount; index += 1) {
      const value = step * index;
      const y = yOf(value);
      grid.push(h(
        "g",
        { key: `hg-${index}` },
        h("line", { x1: left, x2: left + innerW, y1: y, y2: y, className: index === 0 ? "tsAxisBase" : "tsGridLine" }),
        h("text", { x: left - 6, y: y + 3.5, textAnchor: "end", className: "tsAxisText" }, formatAxisNumber(value))
      ));
    }
    const binWidth = innerW / binCount;
    const gap = binWidth >= 10 ? 2 : 1;
    const bars = counts.map((count, index) => {
      const x = left + index * binWidth + gap / 2;
      const y = yOf(count);
      const low = min + span * index / binCount;
      const high = min + span * (index + 1) / binCount;
      return h("rect", {
        key: `hb-${index}`,
        x,
        y,
        width: Math.max(1, binWidth - gap),
        height: Math.max(0.5, yOf(0) - y),
        rx: Math.min(2, binWidth / 4),
        className: "tsHistBar"
      }, h("title", null, `${formatAxisNumber(low)} \u2013 ${formatAxisNumber(high)}
${T(t, "chart.histogramCount")}: ${count}`));
    });
    const tickEls = [];
    if (width > 0) {
      const tickValues = innerW >= 220 ? [min, min + span / 2, max] : [min, max];
      tickValues.forEach((value, index) => {
        const anchor = index === 0 ? "start" : index === tickValues.length - 1 ? "end" : "middle";
        tickEls.push(h("text", {
          key: `hx-${index}`,
          x: left + (value - min) / span * innerW,
          y: height - 8,
          textAnchor: anchor,
          className: "tsAxisText"
        }, formatAxisNumber(value)));
      });
    }
    const ready = width > 0 && height > 0;
    return h(
      "div",
      { className: "ts-chartFrame tsHistogramFrame" },
      h("div", { className: "tsHistMeta" }, T(t, "chart.histogramMeta", { count: values.length, bins: binCount })),
      h(
        "div",
        {
          className: "ts-chartCanvas",
          ref: canvasRef,
          role: "img",
          "aria-label": T(t, "chart.histogramAria", {
            column: columnName,
            count: values.length,
            min: formatAxisNumber(rawMin),
            max: formatAxisNumber(rawMax)
          }),
          "aria-describedby": tableIdRef.current
        },
        ready && width >= 180 && height >= 96 ? h(
          "svg",
          { width, height, viewBox: `0 0 ${width} ${height}`, "aria-hidden": true },
          grid,
          bars,
          tickEls
        ) : h("div", { className: "ts-inlineEmpty" }, T(t, "chart.tooSmall"))
      ),
      h(
        "table",
        { className: "ts-srOnly", id: tableIdRef.current },
        h("caption", null, T(t, "chart.dataTableCaption")),
        h("thead", null, h(
          "tr",
          null,
          h("th", { scope: "col" }, T(t, "chart.histogramRange")),
          h("th", { scope: "col" }, T(t, "chart.histogramCount"))
        )),
        h("tbody", null, counts.map((count, index) => {
          const low = min + span * index / binCount;
          const high = min + span * (index + 1) / binCount;
          return h(
            "tr",
            { key: index },
            h("th", { scope: "row" }, `${formatAxisNumber(low)} \u2013 ${formatAxisNumber(high)}`),
            h("td", null, formatValue(count))
          );
        }))
      )
    );
  }
  function HeatmapView({ columns, rows, xIndex, seriesIndex, valueIndex, t }) {
    const canvasRef = useRef(null);
    const tableIdRef = useRef(null);
    if (tableIdRef.current === null) tableIdRef.current = `ts-heat-data-${Math.random().toString(36).slice(2, 9)}`;
    const size = useElementSize(canvasRef);
    const xContext = makeXContext(columns[xIndex], rows, xIndex);
    const xMap = /* @__PURE__ */ new Map();
    const seriesMap = /* @__PURE__ */ new Map();
    const accum = /* @__PURE__ */ new Map();
    for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
      const row = rows[rowIndex];
      let xKey;
      let numericX;
      if (xContext.kind === "category") {
        xKey = formatValue(xContext.raw[rowIndex]);
        numericX = rowIndex;
      } else {
        numericX = numericValue(xContext.values[rowIndex]);
        if (numericX === null) continue;
        xKey = String(numericX);
      }
      const value = numericValue(row[valueIndex]);
      if (value === null) continue;
      if (!xMap.has(xKey)) {
        xMap.set(xKey, {
          key: xKey,
          value: numericX,
          raw: xContext.raw[rowIndex],
          order: xMap.size,
          label: xContext.kind === "category" ? formatValue(xContext.raw[rowIndex]) : formatFullX(numericX, xContext)
        });
      }
      let seriesKey;
      if (seriesIndex >= 0) {
        const rawSeries = row[seriesIndex];
        seriesKey = rawSeries === null || rawSeries === void 0 || String(rawSeries).trim() === "" ? T(t, "chart.stateUnknown") : formatValue(rawSeries);
      } else {
        seriesKey = columns[valueIndex] ? columns[valueIndex].name : T(t, "unknown");
      }
      if (!seriesMap.has(seriesKey)) seriesMap.set(seriesKey, { key: seriesKey, order: seriesMap.size });
      const cellKey = `${seriesKey}\0${xKey}`;
      const entry = accum.get(cellKey) || { sum: 0, count: 0 };
      entry.sum += value;
      entry.count += 1;
      accum.set(cellKey, entry);
    }
    const xValues = [...xMap.values()].sort((left2, right2) => xContext.kind === "category" ? left2.order - right2.order : left2.value - right2.value);
    const seriesValues = [...seriesMap.values()].sort((left2, right2) => left2.order - right2.order);
    const cellValues = [...accum.values()].map((entry) => entry.sum / entry.count);
    const min = cellValues.length ? Math.min(...cellValues) : 0;
    const max = cellValues.length ? Math.max(...cellValues) : 0;
    const span = max - min;
    const width = size.width;
    const height = size.height;
    const rowCount = seriesValues.length;
    const colCount = xValues.length;
    const left = Math.min(132, Math.max(52, Math.round(width * 0.24)));
    const right = 12;
    const top = 6;
    const bottom = height < 150 ? 22 : 28;
    const innerW = Math.max(1, width - left - right);
    const innerH = Math.max(1, height - top - bottom);
    const cellW = innerW / Math.max(1, colCount);
    const cellH = innerH / Math.max(1, rowCount);
    const gap = Math.min(3, Math.max(0.75, Math.min(cellW, cellH) * 0.08));
    const yLabels = [];
    if (width > 0 && cellH >= 11) {
      seriesValues.forEach((series, index) => {
        yLabels.push(h("text", {
          key: `hy-${index}`,
          x: left - 6,
          y: top + index * cellH + cellH / 2 + 3.5,
          textAnchor: "end",
          className: "tsAxisText"
        }, shortText(series.key, Math.max(5, Math.floor((left - 10) / 6)))));
      });
    }
    const xTickEls = [];
    if (width > 0 && colCount > 0) {
      const labelCount = Math.max(1, Math.min(colCount, Math.floor(innerW / 54), 6));
      const indexes = /* @__PURE__ */ new Set();
      for (let index = 0; index < labelCount; index += 1) {
        indexes.add(labelCount === 1 ? 0 : Math.round(index * (colCount - 1) / (labelCount - 1)));
      }
      for (const index of indexes) {
        const item = xValues[index];
        const label = xContext.kind === "category" ? formatXValue(item.raw, xContext) : formatXValue(item.value, xContext);
        xTickEls.push(h("text", {
          key: `hx-${index}`,
          x: left + (index + 0.5) * cellW,
          y: height - 8,
          textAnchor: "middle",
          className: "tsAxisText"
        }, label));
      }
    }
    const cells = [];
    for (let seriesIndexValue = 0; seriesIndexValue < seriesValues.length; seriesIndexValue += 1) {
      for (let columnIndex = 0; columnIndex < xValues.length; columnIndex += 1) {
        const seriesKey = seriesValues[seriesIndexValue].key;
        const xKey = xValues[columnIndex].key;
        const entry = accum.get(`${seriesKey}\0${xKey}`);
        if (!entry) continue;
        const value = entry.sum / entry.count;
        const ratio = span === 0 ? 0.58 : (value - min) / span;
        const percentage = Math.round(12 + ratio * 78);
        const x = left + columnIndex * cellW + gap / 2;
        const y = top + seriesIndexValue * cellH + gap / 2;
        const rectW = Math.max(1, cellW - gap);
        const rectH = Math.max(1, cellH - gap);
        const title = `${seriesValues[seriesIndexValue].key} \xB7 ${xValues[columnIndex].label}
${formatValue(value)}`;
        cells.push(h(
          "g",
          { key: `${seriesIndexValue}-${columnIndex}`, className: "tsHeatCell" },
          h("rect", {
            x,
            y,
            width: rectW,
            height: rectH,
            rx: Math.min(3, Math.min(rectW, rectH) / 4),
            style: { fill: `color-mix(in srgb, var(--ts-ui-brand-primary) ${percentage}%, var(--ts-ui-bg-layer-2))` }
          }, h("title", null, title)),
          cellW >= 46 && cellH >= 22 ? h("text", {
            x: x + rectW / 2,
            y: y + rectH / 2 + 3.5,
            textAnchor: "middle",
            className: "tsHeatValue"
          }, formatAxisNumber(value)) : null
        ));
      }
    }
    const ready = width > 0 && height > 0;
    const fieldName = columns[valueIndex] ? columns[valueIndex].name : "";
    const tableRows = [];
    for (const series of seriesValues) {
      for (const xItem of xValues) {
        const entry = accum.get(`${series.key}\0${xItem.key}`);
        if (!entry) continue;
        tableRows.push({ series: series.key, xLabel: xItem.label, value: entry.sum / entry.count });
      }
    }
    return h(
      "div",
      { className: "ts-chartFrame tsHeatmapFrame" },
      h(
        "div",
        { className: "tsHeatLegend" },
        h("span", { className: "tsHeatLegendTitle", title: fieldName }, shortText(fieldName || T(t, "chart.aria"), 24)),
        h("span", { className: "tsHeatLegendMin" }, formatAxisNumber(min)),
        h("span", { className: "tsHeatLegendScale", "aria-hidden": true }),
        h("span", { className: "tsHeatLegendMax" }, formatAxisNumber(max))
      ),
      h(
        "div",
        {
          className: "ts-chartCanvas",
          ref: canvasRef,
          role: "img",
          "aria-label": T(t, "chart.heatmapAria", { series: rowCount, columns: colCount }),
          "aria-describedby": tableIdRef.current
        },
        !cellValues.length ? h("div", { className: "ts-inlineEmpty" }, T(t, "chart.heatmapEmpty")) : ready && width >= 180 && height >= 96 ? h(
          "svg",
          { width, height, viewBox: `0 0 ${width} ${height}`, "aria-hidden": true },
          yLabels,
          xTickEls,
          cells
        ) : h("div", { className: "ts-inlineEmpty" }, T(t, "chart.tooSmall"))
      ),
      h(
        "table",
        { className: "ts-srOnly", id: tableIdRef.current },
        h("caption", null, T(t, "chart.dataTableCaption")),
        h("thead", null, h(
          "tr",
          null,
          h("th", { scope: "col" }, columns[xIndex] ? columns[xIndex].name : ""),
          h("th", { scope: "col" }, seriesIndex >= 0 && columns[seriesIndex] ? columns[seriesIndex].name : ""),
          h("th", { scope: "col" }, fieldName)
        )),
        h("tbody", null, tableRows.map((item, index) => h(
          "tr",
          { key: index },
          h("th", { scope: "row" }, item.xLabel),
          h("td", null, item.series),
          h("td", null, formatValue(item.value))
        )))
      )
    );
  }
  function StateTimelineView({ columns, rows, xIndex, stateIndex, t }) {
    const canvasRef = useRef(null);
    const tableIdRef = useRef(null);
    if (tableIdRef.current === null) tableIdRef.current = `ts-state-data-${Math.random().toString(36).slice(2, 9)}`;
    const size = useElementSize(canvasRef);
    const xContext = makeXContext(columns[xIndex], rows, xIndex);
    const entries = [];
    for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
      let x;
      if (xContext.kind === "category") x = rowIndex;
      else {
        x = numericValue(xContext.values[rowIndex]);
        if (x === null) continue;
      }
      const rawState = rows[rowIndex][stateIndex];
      entries.push({
        x,
        state: rawState === null || rawState === void 0 || String(rawState).trim() === "" ? "" : String(rawState),
        rowIndex
      });
    }
    if (xContext.kind !== "category") entries.sort((left2, right2) => left2.x - right2.x || left2.rowIndex - right2.rowIndex);
    const ordered = [];
    for (const entry of entries) {
      if (ordered.length > 0 && ordered[ordered.length - 1].x === entry.x) ordered[ordered.length - 1] = entry;
      else ordered.push(entry);
    }
    const gaps = [];
    for (let index = 1; index < ordered.length; index += 1) {
      const gap = ordered[index].x - ordered[index - 1].x;
      if (gap > 0) gaps.push(gap);
    }
    gaps.sort((left2, right2) => left2 - right2);
    const step = xContext.kind === "category" ? 1 : gaps.length > 0 ? gaps[Math.floor(gaps.length / 2)] : 1;
    const start = ordered.length > 0 ? ordered[0].x : 0;
    const end = ordered.length > 0 ? ordered[ordered.length - 1].x + step : 1;
    const segments = [];
    for (let index = 0; index < ordered.length; index += 1) {
      const segmentStart = ordered[index].x;
      const segmentEnd = index + 1 < ordered.length ? ordered[index + 1].x : end;
      if (!(segmentEnd > segmentStart)) continue;
      const previous = segments[segments.length - 1];
      if (previous && previous.state === ordered[index].state && previous.end === segmentStart) {
        previous.end = segmentEnd;
      } else {
        segments.push({ start: segmentStart, end: segmentEnd, state: ordered[index].state });
      }
    }
    const states = [];
    const stateMap = /* @__PURE__ */ new Map();
    for (const segment of segments) {
      let entry = stateMap.get(segment.state);
      if (!entry) {
        const tone = stateTone(segment.state);
        entry = {
          key: segment.state,
          label: segment.state === "" ? T(t, "chart.stateUnknown") : segment.state,
          tone,
          duration: 0,
          order: states.length
        };
        stateMap.set(segment.state, entry);
        states.push(entry);
      }
      entry.duration += segment.end - segment.start;
    }
    states.forEach((entry, index) => {
      entry.color = entry.tone === "neutral" ? SERIES_COLORS[index % SERIES_COLORS.length] : `var(--ts-ui-state-${entry.tone}-primary)`;
    });
    const width = size.width;
    const height = size.height;
    const left = width < 320 ? 38 : 48;
    const right = 12;
    const top = 8;
    const bottom = height < 150 ? 22 : 28;
    const innerW = Math.max(1, width - left - right);
    const innerH = Math.max(1, height - top - bottom);
    const span = Math.max(1e-9, end - start);
    const xOf = (value) => left + (value - start) / span * innerW;
    const bandH = Math.min(48, Math.max(18, innerH * 0.54));
    const bandY = top + (innerH - bandH) / 2;
    const stateLabel = (value) => value === "" ? T(t, "chart.stateUnknown") : value;
    const pointLabel = (value) => {
      if (xContext.kind === "category") {
        const index = Math.max(0, Math.min(xContext.raw.length - 1, Math.round(value)));
        return formatValue(xContext.raw[index]);
      }
      return formatFullX(value, xContext);
    };
    const grid = [];
    const tickEls = [];
    if (width > 0) {
      const tickCount = Math.max(2, Math.min(6, Math.floor(innerW / 64)));
      for (let index = 0; index < tickCount; index += 1) {
        const value = start + span * index / (tickCount - 1);
        const x = xOf(value);
        grid.push(h("line", {
          key: `sg-${index}`,
          x1: x,
          x2: x,
          y1: top,
          y2: top + innerH,
          className: "tsGridLine"
        }));
        tickEls.push(h("text", {
          key: `sx-${index}`,
          x,
          y: height - 8,
          textAnchor: index === 0 ? "start" : index === tickCount - 1 ? "end" : "middle",
          className: "tsAxisText"
        }, xContext.kind === "category" ? shortText(pointLabel(value), 16) : formatXValue(value, xContext)));
      }
    }
    const rects = segments.map((segment, index) => {
      const stateEntry = stateMap.get(segment.state);
      const x1 = xOf(segment.start);
      const x2 = xOf(segment.end);
      const segmentWidth = Math.max(1, x2 - x1);
      const title = [
        `${pointLabel(segment.start)} \u2013 ${pointLabel(segment.end)}`,
        `${T(t, "chart.state")}: ${stateLabel(segment.state)}`,
        xContext.kind === "time" ? `${T(t, "chart.duration")}: ${formatDurationText(segment.end - segment.start)}` : ""
      ].filter(Boolean).join("\n");
      const canLabel = segmentWidth >= Math.max(40, stateLabel(segment.state).length * 6 + 16) && bandH >= 20;
      return h(
        "g",
        { key: `seg-${index}` },
        h("rect", {
          x: x1,
          y: bandY,
          width: segmentWidth,
          height: bandH,
          rx: Math.min(4, segmentWidth / 3),
          className: "tsTimelineSegment",
          style: { fill: stateEntry.color, stroke: "var(--ts-ui-bg-layer-1)", strokeWidth: 0.8 }
        }, h("title", null, title)),
        canLabel ? h("text", {
          x: x1 + segmentWidth / 2,
          y: bandY + bandH / 2 + 3.5,
          textAnchor: "middle",
          className: "tsTimelineLabel"
        }, shortText(stateLabel(segment.state), Math.max(4, Math.floor((segmentWidth - 8) / 6)))) : null
      );
    });
    const ready = width > 0 && height > 0;
    return h(
      "div",
      { className: "ts-chartFrame tsTimelineFrame" },
      h(
        "div",
        { className: "tsLegend tsTimelineLegend" },
        states.map((entry, index) => h(
          "span",
          { key: `${entry.key}-${index}`, className: "tsLegendItem" },
          h("span", { className: "tsLegendSwatch", style: { background: entry.color } }),
          h("span", { className: "tsLegendLabel", title: entry.label }, shortText(entry.label, 22)),
          xContext.kind === "time" ? h("span", { className: "tsTimelineDuration" }, formatDurationText(entry.duration)) : null
        ))
      ),
      h(
        "div",
        {
          className: "ts-chartCanvas",
          ref: canvasRef,
          role: "img",
          "aria-label": T(t, "chart.stateTimelineAria", { states: states.length, segments: segments.length }),
          "aria-describedby": tableIdRef.current
        },
        segments.length === 0 ? h("div", { className: "ts-inlineEmpty" }, T(t, "chart.stateTimelineEmpty")) : ready && width >= 180 && height >= 96 ? h(
          "svg",
          { width, height, viewBox: `0 0 ${width} ${height}`, "aria-hidden": true },
          grid,
          rects,
          tickEls
        ) : h("div", { className: "ts-inlineEmpty" }, T(t, "chart.tooSmall"))
      ),
      h(
        "table",
        { className: "ts-srOnly", id: tableIdRef.current },
        h("caption", null, T(t, "chart.dataTableCaption")),
        h("thead", null, h(
          "tr",
          null,
          h("th", { scope: "col" }, T(t, "chart.stateStart")),
          h("th", { scope: "col" }, T(t, "chart.stateEnd")),
          h("th", { scope: "col" }, T(t, "chart.state")),
          h("th", { scope: "col" }, T(t, "chart.duration"))
        )),
        h("tbody", null, segments.map((segment, index) => h(
          "tr",
          { key: index },
          h("th", { scope: "row" }, pointLabel(segment.start)),
          h("td", null, xContext.kind === "category" && Math.round(segment.end) >= xContext.raw.length ? "\u2014" : pointLabel(segment.end)),
          h("td", null, stateLabel(segment.state)),
          h("td", null, xContext.kind === "time" ? formatDurationText(segment.end - segment.start) : "\u2014")
        )))
      )
    );
  }
  function PieView({ columns, rows, xIndex, valueIndex, chartType, t }) {
    const canvasRef = useRef(null);
    const tableIdRef = useRef(null);
    if (tableIdRef.current === null) tableIdRef.current = `ts-pie-data-${Math.random().toString(36).slice(2, 9)}`;
    const size = useElementSize(canvasRef);
    const xContext = makeXContext(columns[xIndex], rows, xIndex);
    const grouped = /* @__PURE__ */ new Map();
    for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
      const value = numericValue(rows[rowIndex][valueIndex]);
      if (value === null || value <= 0) continue;
      let label;
      if (xContext.kind === "category") label = formatValue(xContext.raw[rowIndex]);
      else if (xContext.kind === "time") label = formatFullX(xContext.values[rowIndex], xContext);
      else label = formatValue(xContext.raw[rowIndex]);
      if (label === "") label = "\u2014";
      grouped.set(label, (grouped.get(label) || 0) + value);
    }
    const entries = [...grouped.entries()].map(([label, value]) => ({ label, value }));
    entries.sort((left, right) => right.value - left.value || left.label.localeCompare(right.label));
    if (entries.length === 0) {
      return h(
        "div",
        { className: "ts-chartFrame" },
        h(
          "div",
          { className: "ts-dataEmpty" },
          h(Icon, { name: "chart", size: 22 }),
          h("span", null, T(t, "chart.pieNoPositive"))
        )
      );
    }
    const display = entries.slice(0, 8);
    const rest = entries.slice(8);
    if (rest.length > 0) {
      display.push({
        label: T(t, "chart.pieOther"),
        value: rest.reduce((sum, entry) => sum + entry.value, 0),
        other: true
      });
    }
    const total = display.reduce((sum, entry) => sum + entry.value, 0);
    let cursor = -Math.PI / 2;
    const arcs = display.map((entry, index) => {
      const ratio = entry.value / total;
      const start = cursor;
      const end = start + ratio * Math.PI * 2;
      cursor = end;
      return {
        ...entry,
        ratio,
        start,
        end,
        color: entry.other ? "var(--ts-ui-label-secondary)" : SERIES_COLORS[index % SERIES_COLORS.length]
      };
    });
    const width = size.width;
    const height = size.height;
    const ready = width > 0 && height > 0;
    const cx2 = width / 2;
    const cy = height / 2;
    const outerRadius = Math.max(8, Math.min(width, height) / 2 - 8);
    const innerRadius = chartType === "donut" ? outerRadius * 0.58 : 0;
    const fieldName = columns[valueIndex] ? columns[valueIndex].name : "";
    const categoryName = columns[xIndex] ? columns[xIndex].name : "";
    const shareText = (ratio) => `${(ratio * 100).toFixed(ratio < 0.1 ? 1 : 0)}%`;
    const typeLabel = T(t, chartType === "donut" ? "chart.donut" : "chart.pie");
    const ariaLabel = T(t, "chart.pieAria", {
      type: typeLabel,
      slices: arcs.length,
      total: formatAxisNumber(total)
    });
    const slices = arcs.map((arc, index) => {
      const title = `${arc.label}: ${formatValue(arc.value)} \xB7 ${shareText(arc.ratio)}`;
      if (arc.ratio >= 0.999999) {
        if (innerRadius > 0) {
          return h("circle", {
            key: `slice-${index}`,
            className: "tsPieSlice",
            cx: cx2,
            cy,
            r: (outerRadius + innerRadius) / 2,
            style: { fill: "none", stroke: arc.color, strokeWidth: outerRadius - innerRadius }
          }, h("title", null, title));
        }
        return h("circle", {
          key: `slice-${index}`,
          className: "tsPieSlice",
          cx: cx2,
          cy,
          r: outerRadius,
          style: { fill: arc.color }
        }, h("title", null, title));
      }
      return h("path", {
        key: `slice-${index}`,
        className: "tsPieSlice",
        d: pieSlicePath(cx2, cy, outerRadius, innerRadius, arc.start, arc.end),
        style: { fill: arc.color }
      }, h("title", null, title));
    });
    const percentLabels = arcs.map((arc, index) => {
      if (arc.ratio < 0.07) return null;
      const mid = (arc.start + arc.end) / 2;
      const labelRadius = innerRadius > 0 ? (innerRadius + outerRadius) / 2 : outerRadius * 0.62;
      return h("text", {
        key: `percent-${index}`,
        className: "tsPiePercent",
        textAnchor: "middle",
        x: cx2 + labelRadius * Math.cos(mid),
        y: cy + labelRadius * Math.sin(mid) + 3.4
      }, shareText(arc.ratio));
    });
    return h(
      "div",
      { className: "tsPieFrame" },
      h(
        "div",
        { className: "tsPieBody" },
        h(
          "div",
          {
            className: "tsPieCanvas",
            ref: canvasRef,
            role: "img",
            "aria-label": ariaLabel,
            "aria-describedby": tableIdRef.current
          },
          ready && width >= 100 && height >= 90 ? h(
            React.Fragment,
            null,
            h(
              "svg",
              { width, height, viewBox: `0 0 ${width} ${height}`, "aria-hidden": true },
              slices,
              percentLabels
            ),
            chartType === "donut" && innerRadius > 0 ? h(
              "div",
              { className: "tsPieCenter" },
              h("span", { className: "tsPieCenterValue" }, formatAxisNumber(total)),
              h("span", { className: "tsPieCenterLabel", title: fieldName }, shortText(fieldName, 16))
            ) : null
          ) : h("div", { className: "ts-inlineEmpty" }, T(t, "chart.tooSmall"))
        ),
        h(
          "ul",
          { className: "tsPieLegend", "aria-label": typeLabel },
          arcs.map((arc, index) => h(
            "li",
            { key: `${arc.label}-${index}`, className: "tsPieLegendItem" },
            h("span", { className: "tsPieLegendSwatch", style: { background: arc.color } }),
            h("span", { className: "tsPieLegendLabel", title: arc.label }, shortText(arc.label, 22)),
            h("span", { className: "tsPieLegendValue" }, formatAxisNumber(arc.value)),
            h("span", { className: "tsPieLegendPercent" }, shareText(arc.ratio))
          ))
        )
      ),
      h(
        "table",
        { className: "ts-srOnly", id: tableIdRef.current },
        h("caption", null, T(t, "chart.dataTableCaption")),
        h("thead", null, h(
          "tr",
          null,
          h("th", { scope: "col" }, categoryName),
          h("th", { scope: "col" }, fieldName),
          h("th", { scope: "col" }, T(t, "chart.pieShare"))
        )),
        h("tbody", null, arcs.map((arc, index) => h(
          "tr",
          { key: index },
          h("th", { scope: "row" }, arc.label),
          h("td", null, formatValue(arc.value)),
          h("td", null, shareText(arc.ratio))
        )))
      )
    );
  }
  function TankView({
    columns,
    rows,
    yIndex,
    t,
    gaugeMin,
    gaugeMax,
    gaugeWarn,
    gaugeDanger,
    unit
  }) {
    const value = rows.length > 0 ? numericValue(rows[rows.length - 1][yIndex]) : null;
    if (value === null) {
      return h(
        "div",
        { className: "ts-dataEmpty" },
        h(Icon, { name: "chart", size: 22 }),
        h("span", null, T(t, "chart.tankEmpty"))
      );
    }
    const parsedMin = Number(gaugeMin);
    const min = Number.isFinite(parsedMin) ? parsedMin : 0;
    const parsedMax = Number(gaugeMax);
    const max = Number.isFinite(parsedMax) && parsedMax > min ? parsedMax : min + 1;
    const readThreshold = (raw) => {
      if (raw === "" || raw === null || raw === void 0) return null;
      const number = Number(raw);
      return Number.isFinite(number) ? number : null;
    };
    const warn = readThreshold(gaugeWarn);
    const danger = readThreshold(gaugeDanger);
    const ratio = Math.max(0, Math.min(1, (value - min) / (max - min)));
    const status = danger !== null && value >= danger ? "danger" : warn !== null && value >= warn ? "warn" : "normal";
    const label = columns[yIndex] ? columns[yIndex].name : "";
    const unitText = typeof unit === "string" ? unit.trim() : "";
    const percent = Math.round(ratio * 100);
    const aria = T(t, "chart.tankAria", {
      name: label,
      value: formatValue(value),
      unit: unitText ? ` ${unitText}` : "",
      percent
    });
    const marks = [];
    if (warn !== null && warn >= min && warn <= max) {
      marks.push(h("span", {
        key: "warn",
        className: "tsTankMark tsTankMarkWarn",
        "aria-hidden": true,
        style: { bottom: `${(warn - min) / (max - min) * 100}%` },
        title: T(t, "chart.gaugeWarn", { value: formatAxisNumber(warn) })
      }));
    }
    if (danger !== null && danger >= min && danger <= max) {
      marks.push(h("span", {
        key: "danger",
        className: "tsTankMark tsTankMarkDanger",
        "aria-hidden": true,
        style: { bottom: `${(danger - min) / (max - min) * 100}%` },
        title: T(t, "chart.gaugeDanger", { value: formatAxisNumber(danger) })
      }));
    }
    const chips = [];
    if (warn !== null) chips.push(h(
      "span",
      { key: "warn", className: "tsGaugeChip tsGaugeChipWarn" },
      h("span", { className: "tsGaugeChipDot", "aria-hidden": true }),
      T(t, "chart.gaugeWarn", { value: formatAxisNumber(warn) })
    ));
    if (danger !== null) chips.push(h(
      "span",
      { key: "danger", className: "tsGaugeChip tsGaugeChipDanger" },
      h("span", { className: "tsGaugeChipDot", "aria-hidden": true }),
      T(t, "chart.gaugeDanger", { value: formatAxisNumber(danger) })
    ));
    return h(
      "div",
      { className: "tsTankWrap", role: "img", "aria-label": aria },
      h(
        "div",
        { className: cx("tsTank", `tsTank-${status}`) },
        h(
          "div",
          { className: "tsTankVessel" },
          h("div", { className: "tsTankFill", style: { height: `${(ratio * 100).toFixed(2)}%` } }),
          marks
        ),
        h(
          "div",
          { className: "tsTankSide" },
          h("div", { className: "tsTankLabel", title: label }, shortText(label, 26)),
          h(
            "div",
            { className: "tsTankValueRow" },
            h("span", { className: "tsTankValue" }, formatValue(value)),
            unitText ? h("span", { className: "tsTankUnit" }, unitText) : null
          ),
          h("div", { className: "tsTankPercent" }, `${percent}%`),
          h(
            "div",
            { className: "tsTankRange" },
            h("span", null, formatAxisNumber(min)),
            h("span", null, formatAxisNumber(max))
          ),
          chips.length > 0 ? h("div", { className: "tsGaugeChips tsTankChips" }, chips) : null
        )
      )
    );
  }
  function SparkStatView({ columns, rows, xIndex, yIndex, t }) {
    const tableIdRef = useRef(null);
    if (tableIdRef.current === null) tableIdRef.current = `ts-spark-data-${Math.random().toString(36).slice(2, 9)}`;
    const xContext = xIndex >= 0 ? makeXContext(columns[xIndex], rows, xIndex) : null;
    const points = [];
    for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
      let x = rowIndex;
      if (xContext && (xContext.kind === "time" || xContext.kind === "number")) {
        const numericX = numericValue(xContext.values[rowIndex]);
        if (numericX === null) continue;
        x = numericX;
      }
      points.push({ rowIndex, x, value: numericValue(rows[rowIndex][yIndex]) });
    }
    if (xContext && xContext.kind !== "category") points.sort((left, right) => left.x - right.x || left.rowIndex - right.rowIndex);
    const finite = points.filter((point) => point.value !== null);
    if (finite.length === 0) {
      return h(
        "div",
        { className: "ts-dataEmpty" },
        h(Icon, { name: "chart", size: 22 }),
        h("span", null, T(t, "chart.sparkEmpty"))
      );
    }
    const latest = finite[finite.length - 1];
    let low = Math.min(...finite.map((point) => point.value));
    let high = Math.max(...finite.map((point) => point.value));
    if (low === high) {
      const delta = Math.max(Math.abs(low) * 0.1, 1);
      low -= delta;
      high += delta;
    }
    const xMin = Math.min(...points.map((point) => point.x));
    const xMax = Math.max(...points.map((point) => point.x));
    const xRatio = (point, index) => {
      if (points.length <= 1) return 0.5;
      if (xMax === xMin) return index / (points.length - 1);
      return (point.x - xMin) / (xMax - xMin);
    };
    const yOf = (value) => 3 + (high - value) / (high - low) * 30;
    const runs = [];
    let run = [];
    for (let index = 0; index < points.length; index += 1) {
      const point = points[index];
      if (point.value === null) {
        if (run.length > 0) {
          runs.push(run);
          run = [];
        }
        continue;
      }
      run.push({ ...point, px: 2 + xRatio(point, index) * 96, py: yOf(point.value) });
    }
    if (run.length > 0) runs.push(run);
    const sparkPaths = [];
    runs.forEach((pointsInRun, index) => {
      if (pointsInRun.length === 1) {
        const only = pointsInRun[0];
        sparkPaths.push(h("path", {
          key: `spark-point-${index}`,
          className: "tsSparkLine",
          d: `M ${(only.px - 2).toFixed(2)} ${only.py.toFixed(2)} L ${(only.px + 2).toFixed(2)} ${only.py.toFixed(2)}`,
          fill: "none",
          vectorEffect: "non-scaling-stroke"
        }));
        return;
      }
      const line = pointsInRun.map((point, pointIndex) => `${pointIndex === 0 ? "M" : "L"}${point.px.toFixed(2)} ${point.py.toFixed(2)}`).join(" ");
      const first = pointsInRun[0];
      const last = pointsInRun[pointsInRun.length - 1];
      sparkPaths.push(h("path", {
        key: `spark-area-${index}`,
        className: "tsSparkArea",
        d: `${line} L ${last.px.toFixed(2)} 36 L ${first.px.toFixed(2)} 36 Z`
      }));
      sparkPaths.push(h("path", {
        key: `spark-line-${index}`,
        className: "tsSparkLine",
        d: line,
        fill: "none",
        vectorEffect: "non-scaling-stroke",
        strokeLinejoin: "round",
        strokeLinecap: "round"
      }));
    });
    const columnName = columns[yIndex] ? columns[yIndex].name : "";
    const ariaLabel = T(t, "chart.sparkAria", {
      name: columnName,
      value: formatValue(latest.value),
      points: finite.length
    });
    let xText = "";
    if (xContext && xIndex >= 0) {
      const rawValue = xContext.kind === "time" ? xContext.values[latest.rowIndex] : xContext.raw[latest.rowIndex];
      xText = xContext.kind === "category" ? formatValue(rawValue) : formatXValue(rawValue, xContext);
    }
    return h(
      "div",
      { className: "tsSparkWrap", role: "img", "aria-label": ariaLabel, "aria-describedby": tableIdRef.current },
      h(
        "div",
        { className: "tsSparkHead" },
        h("div", { className: "tsSparkValue", title: formatValue(latest.value) }, formatValue(latest.value)),
        columnName ? h("div", { className: "tsSparkLabel", title: columnName }, shortText(columnName, 24)) : null,
        xText ? h("div", { className: "tsSparkMeta", title: xText }, xText) : null
      ),
      h(
        "div",
        { className: "tsSparkChart", "aria-hidden": true },
        h("svg", { viewBox: "0 0 100 36", preserveAspectRatio: "none", "aria-hidden": true }, sparkPaths)
      ),
      h(
        "table",
        { className: "ts-srOnly", id: tableIdRef.current },
        h("caption", null, T(t, "chart.dataTableCaption")),
        h("thead", null, h(
          "tr",
          null,
          h("th", { scope: "col" }, columns[xIndex] ? columns[xIndex].name : ""),
          h("th", { scope: "col" }, columnName)
        )),
        h("tbody", null, points.map((point, index) => {
          const rawX = xContext && xContext.kind === "time" ? formatFullX(xContext.values[point.rowIndex], xContext) : formatValue(xContext ? xContext.raw[point.rowIndex] : point.rowIndex);
          return h(
            "tr",
            { key: index },
            h("th", { scope: "row" }, rawX),
            h("td", null, formatValue(point.value))
          );
        }))
      )
    );
  }
  var CHART_VIEW_RESOLVERS = /* @__PURE__ */ Object.create(null);
  function registerChartView(chartType, resolver) {
    if (typeof resolver !== "function") throw new TypeError("chart view resolver must be a function");
    CHART_VIEW_RESOLVERS[chartType] = resolver;
  }
  function chartFallback(context, key) {
    const { columns, rows, rawRows, t } = context;
    return h(
      "div",
      { className: "ts-fallback" },
      h(ResultTable, { columns, rows, rawRows, t }),
      h("p", { className: "ts-fallbackNote" }, T(t, key))
    );
  }
  registerChartView("table", (context) => ({ component: ResultTable, props: {
    columns: context.columns,
    rows: context.rows,
    rawRows: context.rawRows,
    t: context.t
  } }));
  registerChartView("stat", (context) => context.resolved.yIndices.length === 0 ? { fallback: "chart.statEmpty" } : { component: StatView, props: {
    columns: context.columns,
    rows: context.rows,
    xIndex: context.resolved.xIndex,
    yIndex: context.resolved.yIndices[0],
    t: context.t
  } });
  registerChartView("gauge", (context) => context.resolved.yIndices.length === 0 ? { fallback: "chart.gaugeEmpty" } : { component: GaugeView, props: {
    columns: context.columns,
    rows: context.rows,
    xIndex: context.resolved.xIndex,
    yIndex: context.resolved.yIndices[0],
    t: context.t,
    gaugeMin: context.gaugeMin,
    gaugeMax: context.gaugeMax,
    gaugeWarn: context.gaugeWarn,
    gaugeDanger: context.gaugeDanger,
    unit: context.unit
  } });
  registerChartView("tank", (context) => context.resolved.yIndices.length === 0 ? { fallback: "chart.tankEmpty" } : { component: TankView, props: {
    columns: context.columns,
    rows: context.rows,
    yIndex: context.resolved.yIndices[0],
    t: context.t,
    gaugeMin: context.gaugeMin,
    gaugeMax: context.gaugeMax,
    gaugeWarn: context.gaugeWarn,
    gaugeDanger: context.gaugeDanger,
    unit: context.unit
  } });
  registerChartView("sparkline", (context) => context.resolved.yIndices.length === 0 ? { fallback: "chart.sparkEmpty" } : { component: SparkStatView, props: {
    columns: context.columns,
    rows: context.rows,
    xIndex: context.resolved.xIndex,
    yIndex: context.resolved.yIndices[0],
    t: context.t
  } });
  var resolvePieChart = (context) => {
    const fields = resolvePieFields(context.columns, context.rows, context.xField, context.yFields);
    return fields.xIndex < 0 || fields.valueIndex < 0 ? { fallback: "chart.pieEmpty" } : { component: PieView, props: {
      columns: context.columns,
      rows: context.rows,
      xIndex: fields.xIndex,
      valueIndex: fields.valueIndex,
      chartType: context.chartType,
      t: context.t
    } };
  };
  registerChartView("pie", resolvePieChart);
  registerChartView("donut", resolvePieChart);
  registerChartView("alarmList", (context) => {
    const fields = resolveAlarmFields(context.columns, context.rows, context.xField, context.severityField, context.messageField);
    return { component: AlarmListView, props: {
      columns: context.columns,
      rows: context.rows,
      xIndex: fields.xIndex,
      severityIndex: fields.severityIndex,
      messageIndex: fields.messageIndex,
      t: context.t
    } };
  });
  registerChartView("stateTimeline", (context) => {
    const fields = resolveStateFields(context.columns, context.rows, context.xField, context.stateField);
    return fields.stateIndex < 0 ? { fallback: "chart.stateTimelineEmpty" } : { component: StateTimelineView, props: {
      columns: context.columns,
      rows: context.rows,
      xIndex: fields.xIndex,
      stateIndex: fields.stateIndex,
      t: context.t
    } };
  });
  registerChartView("histogram", (context) => {
    const valueIndex = resolveHistogramField(context.columns, context.rows, context.yFields);
    return valueIndex < 0 ? { fallback: "chart.histogramEmpty" } : { component: HistogramView, props: {
      columns: context.columns,
      rows: context.rows,
      valueIndex,
      histogramBins: context.histogramBins,
      t: context.t
    } };
  });
  registerChartView("heatmap", (context) => {
    const fields = resolveHeatmapFields(context.columns, context.rows, context.xField, context.yFields, context.seriesField);
    return fields.xIndex < 0 || fields.valueIndex < 0 ? { fallback: "chart.heatmapEmpty" } : { component: HeatmapView, props: {
      columns: context.columns,
      rows: context.rows,
      xIndex: fields.xIndex,
      seriesIndex: fields.seriesIndex,
      valueIndex: fields.valueIndex,
      t: context.t
    } };
  });
  registerChartView("scatter", (context) => {
    const fields = resolveScatterFields(context.columns, context.rows, context.xField, context.yFields);
    return fields.xIndex < 0 || fields.yIndices.length === 0 ? { fallback: "chart.scatterEmpty" } : { component: TimeChart, props: {
      columns: context.columns,
      rows: context.rows,
      chartType: context.chartType,
      xIndex: fields.xIndex,
      yIndices: fields.yIndices,
      t: context.t,
      cockpit: context.cockpit
    } };
  });
  registerChartView("dualCombo", (context) => context.resolved.yIndices.length < 2 ? { fallback: "chart.dualComboEmpty" } : { component: TimeChart, props: {
    columns: context.columns,
    rows: context.rows,
    chartType: context.chartType,
    xIndex: context.resolved.xIndex,
    yIndices: context.resolved.yIndices,
    t: context.t,
    cockpit: context.cockpit
  } });
  var STANDARD_CHART_VIEW = (context) => context.resolved.xIndex < 0 || context.resolved.yIndices.length === 0 ? { fallback: "chart.noNumeric" } : { component: TimeChart, props: {
    columns: context.columns,
    rows: context.rows,
    chartType: context.chartType,
    xIndex: context.resolved.xIndex,
    yIndices: context.resolved.yIndices,
    t: context.t,
    cockpit: context.cockpit
  } };
  var EMPTY_FIELDS = Object.freeze([]);
  function DataView(props) {
    const yFieldKey = Array.isArray(props.yFields) ? props.yFields.join("\0") : "";
    const rendered = useMemo(() => {
      const result = applyDictionaryLabels(props.result);
      const columns = result && Array.isArray(result.columns) ? result.columns : [];
      const rows = result && Array.isArray(result.rows) ? result.rows : [];
      const rawRows = result && Array.isArray(result.rawRows) ? result.rawRows : rows;
      if (rows.length === 0) {
        return h("div", { className: "ts-dataEmpty" }, h(Icon, { name: "chart", size: 22 }), h("span", null, T(props.t, "chart.empty")));
      }
      const yFields = Array.isArray(props.yFields) ? props.yFields : EMPTY_FIELDS;
      const context = {
        ...props,
        yFields,
        columns,
        rows,
        rawRows,
        resolved: resolveFields(columns, rows, props.xField, yFields)
      };
      const resolver = CHART_VIEW_RESOLVERS[props.chartType] || STANDARD_CHART_VIEW;
      const view = resolver(context);
      if (view.fallback) return chartFallback(context, view.fallback);
      return h(view.component, view.props);
    }, [
      props.result,
      props.chartType,
      props.xField,
      yFieldKey,
      props.gaugeMin,
      props.gaugeMax,
      props.gaugeWarn,
      props.gaugeDanger,
      props.unit,
      props.seriesField,
      props.severityField,
      props.messageField,
      props.stateField,
      props.histogramBins,
      props.cockpit,
      props.t
    ]);
    return rendered;
  }

  // shared/report-advisor.js
  var REPORT_ADVISOR_SKILL_NAME = "db-report-advisor";
  var REPORT_ADVISOR_MAX_TABLES = 8;

  // src/client/report-logic.js
  var SINGLE_VALUE_CHART_TYPES = Object.freeze([
    "stat",
    "gauge",
    "tank",
    "sparkline",
    "histogram",
    "heatmap",
    "pie",
    "donut"
  ]);
  function chartTypeLabel(t, type) {
    return T(t, `chart.${type}`);
  }
  function advisorTableScope(tables) {
    if (!Array.isArray(tables)) return [];
    const seen = /* @__PURE__ */ new Set();
    const scope = [];
    for (const table of tables) {
      if (typeof table !== "string") continue;
      const name = table.trim();
      if (name === "" || seen.has(name)) continue;
      seen.add(name);
      scope.push(name);
      if (scope.length >= REPORT_ADVISOR_MAX_TABLES) break;
    }
    return scope;
  }
  function advisorPrompt(connection, tables, note, t) {
    const kind = connection?.kind ? T(t, `conn.kind.${connection.kind}`) : "";
    const base = T(t, "reports.advisor.prompt", {
      skill: REPORT_ADVISOR_SKILL_NAME,
      name: connection?.name || "",
      connectionId: connection?.id || "",
      kind,
      database: connection?.database || ""
    });
    const scope = advisorTableScope(tables);
    const scoped = scope.length > 0 ? ` ${T(t, "reports.advisor.promptTables", { tables: scope.join(T(t, "reports.advisor.tablesSeparator")) })}` : "";
    const trimmed = typeof note === "string" ? note.trim() : "";
    const noted = trimmed ? ` ${T(t, "reports.advisor.promptNote", { note: trimmed })}` : "";
    return `${base}${scoped}${noted}`;
  }
  function newReportDraft(connections) {
    return {
      name: "",
      description: "",
      connectionId: connections[0].id,
      sql: "",
      chartType: "line",
      xField: "",
      yFields: [],
      gaugeMin: "0",
      gaugeMax: "100",
      gaugeWarn: "",
      gaugeDanger: "",
      unit: "",
      seriesField: "",
      severityField: "",
      messageField: "",
      stateField: "",
      histogramBins: "12"
    };
  }
  function reportDraftFrom(report) {
    return {
      id: report.id,
      name: report.name,
      description: report.description || "",
      connectionId: report.connectionId,
      sql: report.sql,
      chartType: report.chartType || "line",
      xField: report.xField || "",
      yFields: Array.isArray(report.yFields) ? [...report.yFields] : [],
      gaugeMin: String(report.gaugeMin ?? 0),
      gaugeMax: String(report.gaugeMax ?? 100),
      gaugeWarn: report.gaugeWarn === null || report.gaugeWarn === void 0 ? "" : String(report.gaugeWarn),
      gaugeDanger: report.gaugeDanger === null || report.gaugeDanger === void 0 ? "" : String(report.gaugeDanger),
      unit: report.unit || "",
      seriesField: report.seriesField || "",
      severityField: report.severityField || "",
      messageField: report.messageField || "",
      stateField: report.stateField || "",
      histogramBins: String(report.histogramBins ?? 12)
    };
  }
  function reportSavePayload(editor, t) {
    if (!editor.name.trim()) return { error: T(t, "reports.validation.name") };
    if (!editor.connectionId) return { error: T(t, "reports.validation.connection") };
    if (!editor.sql.trim()) return { error: T(t, "reports.validation.sql") };
    const payload = { ...editor };
    if (SINGLE_VALUE_CHART_TYPES.includes(payload.chartType)) {
      payload.yFields = payload.yFields.slice(0, 1);
    }
    if (payload.chartType === "gauge" || payload.chartType === "tank") {
      const min = Number(payload.gaugeMin);
      const max = Number(payload.gaugeMax);
      if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) {
        return { error: T(t, "reports.validation.gaugeRange") };
      }
      const warn = payload.gaugeWarn === "" || payload.gaugeWarn === null || payload.gaugeWarn === void 0 ? null : Number(payload.gaugeWarn);
      const danger = payload.gaugeDanger === "" || payload.gaugeDanger === null || payload.gaugeDanger === void 0 ? null : Number(payload.gaugeDanger);
      if (warn !== null && !Number.isFinite(warn) || danger !== null && !Number.isFinite(danger)) {
        return { error: T(t, "reports.validation.gaugeNumber") };
      }
      payload.gaugeMin = min;
      payload.gaugeMax = max;
      payload.gaugeWarn = warn;
      payload.gaugeDanger = danger;
      payload.unit = typeof payload.unit === "string" ? payload.unit.trim() : "";
    }
    if (payload.chartType === "histogram") {
      const bins = Number(payload.histogramBins);
      if (!Number.isInteger(bins) || bins < 3 || bins > 40) {
        return { error: T(t, "reports.validation.histogramBins") };
      }
      payload.histogramBins = bins;
    }
    return { payload };
  }
  function toggleYFieldSelection(currentFields, columnNames, resolvedNames, name) {
    const validSelected = currentFields.filter((field) => columnNames.includes(field));
    let next = validSelected.length > 0 ? [...validSelected] : [...resolvedNames];
    if (next.includes(name)) next = next.filter((field) => field !== name);
    else next = [...next, name];
    return next.length === 0 ? null : next;
  }

  // src/client/report-glyph.js
  function ReportTypeGlyph({ type }) {
    const svg = (children) => h("svg", {
      width: 22,
      height: 22,
      viewBox: "0 0 24 24",
      fill: "none",
      "aria-hidden": true,
      focusable: "false"
    }, children);
    if (type === "bar") {
      return svg([
        h("rect", { key: "a", x: 4, y: 12, width: 3.5, height: 8, rx: 1.2, fill: "currentColor" }),
        h("rect", { key: "b", x: 10.25, y: 7, width: 3.5, height: 13, rx: 1.2, fill: "currentColor" }),
        h("rect", { key: "c", x: 16.5, y: 10, width: 3.5, height: 10, rx: 1.2, fill: "currentColor", opacity: 0.62 })
      ]);
    }
    if (type === "area") {
      return svg([
        h("path", { key: "fill", d: "M3 17.5l4.5-5 4 3 4.5-6 5 2.5v8H3z", fill: "currentColor", opacity: 0.16 }),
        h("path", { key: "line", d: "M3 17.5l4.5-5 4 3 4.5-6 5 2.5", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" }),
        h("circle", { key: "dot", cx: 21, cy: 12, r: 1.8, fill: "currentColor" })
      ]);
    }
    if (type === "combo") {
      return svg([
        h("rect", { key: "bar-a", x: 4, y: 13, width: 3, height: 7, rx: 1, fill: "currentColor", opacity: 0.42 }),
        h("rect", { key: "bar-b", x: 9, y: 11, width: 3, height: 9, rx: 1, fill: "currentColor", opacity: 0.42 }),
        h("rect", { key: "bar-c", x: 14, y: 14, width: 3, height: 6, rx: 1, fill: "currentColor", opacity: 0.42 }),
        h("path", { key: "line", d: "M4 11l4.5-5 4.5 3 6-5", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" }),
        h("circle", { key: "dot", cx: 19, cy: 4, r: 1.8, fill: "currentColor" })
      ]);
    }
    if (type === "stackedBar") {
      return svg([
        h("rect", { key: "s1", x: 5, y: 15, width: 5, height: 5, rx: 1, fill: "currentColor", opacity: 0.5 }),
        h("rect", { key: "s2", x: 5, y: 10, width: 5, height: 5, rx: 1, fill: "currentColor", opacity: 0.76 }),
        h("rect", { key: "s3", x: 5, y: 6, width: 5, height: 4, rx: 1, fill: "currentColor" }),
        h("rect", { key: "t1", x: 14, y: 16, width: 5, height: 4, rx: 1, fill: "currentColor", opacity: 0.5 }),
        h("rect", { key: "t2", x: 14, y: 10, width: 5, height: 6, rx: 1, fill: "currentColor", opacity: 0.76 })
      ]);
    }
    if (type === "stackedArea") {
      return svg([
        h("path", { key: "low", d: "M3 19l4-3 4 2 4-3 6 2v3H3z", fill: "currentColor", opacity: 0.18 }),
        h("path", { key: "high", d: "M3 15l4-4 4 2 4-3 6 2v3l-6-2-4 3-4-2-4 3z", fill: "currentColor", opacity: 0.28 }),
        h("path", { key: "top", d: "M3 15l4-4 4 2 4-3 6 2", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" }),
        h("path", { key: "lowline", d: "M3 19l4-3 4 2 4-3 6 2", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round", strokeLinejoin: "round", opacity: 0.65 })
      ]);
    }
    if (type === "scatter") {
      return svg([
        h("path", { key: "axes", d: "M4 3.5v16h16", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round", opacity: 0.45 }),
        h("circle", { key: "a", cx: 7.2, cy: 15.2, r: 1.8, fill: "currentColor" }),
        h("circle", { key: "b", cx: 10.8, cy: 10.5, r: 1.8, fill: "currentColor", opacity: 0.72 }),
        h("circle", { key: "c", cx: 14.6, cy: 13.4, r: 1.8, fill: "currentColor", opacity: 0.88 }),
        h("circle", { key: "d", cx: 18.1, cy: 6.2, r: 1.8, fill: "currentColor" })
      ]);
    }
    if (type === "heatmap") {
      return svg([
        h("rect", { key: "a", x: 4, y: 4, width: 4.7, height: 4.7, rx: 1, fill: "currentColor", opacity: 0.24 }),
        h("rect", { key: "b", x: 9.65, y: 4, width: 4.7, height: 4.7, rx: 1, fill: "currentColor", opacity: 0.58 }),
        h("rect", { key: "c", x: 15.3, y: 4, width: 4.7, height: 4.7, rx: 1, fill: "currentColor", opacity: 0.9 }),
        h("rect", { key: "d", x: 4, y: 9.65, width: 4.7, height: 4.7, rx: 1, fill: "currentColor", opacity: 0.68 }),
        h("rect", { key: "e", x: 9.65, y: 9.65, width: 4.7, height: 4.7, rx: 1, fill: "currentColor", opacity: 0.38 }),
        h("rect", { key: "f", x: 15.3, y: 9.65, width: 4.7, height: 4.7, rx: 1, fill: "currentColor", opacity: 0.54 }),
        h("rect", { key: "g", x: 4, y: 15.3, width: 4.7, height: 4.7, rx: 1, fill: "currentColor", opacity: 0.44 }),
        h("rect", { key: "h", x: 9.65, y: 15.3, width: 4.7, height: 4.7, rx: 1, fill: "currentColor", opacity: 0.84 }),
        h("rect", { key: "i", x: 15.3, y: 15.3, width: 4.7, height: 4.7, rx: 1, fill: "currentColor", opacity: 0.26 })
      ]);
    }
    if (type === "histogram") {
      return svg([
        h("path", { key: "axes", d: "M4 4v15.5h16", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round", opacity: 0.45 }),
        h("rect", { key: "a", x: 5.4, y: 12, width: 3.4, height: 7.5, rx: 0.8, fill: "currentColor", opacity: 0.48 }),
        h("rect", { key: "b", x: 8.8, y: 7.4, width: 3.4, height: 12.1, rx: 0.8, fill: "currentColor", opacity: 0.82 }),
        h("rect", { key: "c", x: 12.2, y: 9.5, width: 3.4, height: 10, rx: 0.8, fill: "currentColor", opacity: 0.7 }),
        h("rect", { key: "d", x: 15.6, y: 14.2, width: 3.4, height: 5.3, rx: 0.8, fill: "currentColor", opacity: 0.4 })
      ]);
    }
    if (type === "alarmList") {
      return svg([
        h("path", { key: "bell", d: "M6.2 16.5h11.6l-1.5-2.1V10a4.3 4.3 0 0 0-8.6 0v4.4l-1.5 2.1Z", stroke: "currentColor", strokeWidth: 1.6, strokeLinejoin: "round" }),
        h("path", { key: "clapper", d: "M9.7 18.2a2.4 2.4 0 0 0 4.6 0", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" }),
        h("path", { key: "stem", d: "M12 4V2.5", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" }),
        h("circle", { key: "alert", cx: 18.3, cy: 5.2, r: 2.2, fill: "currentColor" })
      ]);
    }
    if (type === "stateTimeline") {
      return svg([
        h("rect", { key: "a", x: 3.5, y: 7.2, width: 6.2, height: 8.6, rx: 1.5, fill: "currentColor" }),
        h("rect", { key: "b", x: 9.7, y: 7.2, width: 4.5, height: 8.6, rx: 0.6, fill: "currentColor", opacity: 0.58 }),
        h("rect", { key: "c", x: 14.2, y: 7.2, width: 2.7, height: 8.6, rx: 0.6, fill: "currentColor", opacity: 0.32 }),
        h("rect", { key: "d", x: 16.9, y: 7.2, width: 4.1, height: 8.6, rx: 1.5, fill: "currentColor", opacity: 0.76 }),
        h("path", { key: "axis", d: "M3.5 19h17", stroke: "currentColor", strokeWidth: 1.2, strokeLinecap: "round", opacity: 0.36 })
      ]);
    }
    if (type === "dualCombo") {
      return svg([
        h("path", { key: "axes", d: "M4 4v15h15M20 5v12", stroke: "currentColor", strokeWidth: 1.2, strokeLinecap: "round", opacity: 0.36 }),
        h("rect", { key: "bar-a", x: 5, y: 13, width: 2.7, height: 6, rx: 0.9, fill: "currentColor", opacity: 0.42 }),
        h("rect", { key: "bar-b", x: 8.4, y: 11, width: 2.7, height: 8, rx: 0.9, fill: "currentColor", opacity: 0.42 }),
        h("rect", { key: "bar-c", x: 11.8, y: 14, width: 2.7, height: 5, rx: 0.9, fill: "currentColor", opacity: 0.42 }),
        h("path", { key: "line", d: "M5 10l4-4 4.2 3 5.2-5", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" }),
        h("circle", { key: "dot", cx: 18.4, cy: 4, r: 1.7, fill: "currentColor" }),
        h("path", { key: "ticks", d: "M20.2 8.2h1.5M20.2 13h1.5", stroke: "currentColor", strokeWidth: 1.2, strokeLinecap: "round", opacity: 0.7 })
      ]);
    }
    if (type === "tank") {
      return svg([
        h("path", { key: "wall", d: "M5 5h14v11a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 16z", stroke: "currentColor", strokeWidth: 1.5, opacity: 0.58 }),
        h("path", { key: "liquid", d: "M6.2 13.2c1.8-1.2 3.6-1.2 5.4 0s3.6 1.2 6.2 0v2.7a1.6 1.6 0 0 1-1.6 1.6H7.8a1.6 1.6 0 0 1-1.6-1.6z", fill: "currentColor", opacity: 0.76 }),
        h("path", { key: "cap", d: "M8 5V3.5h8V5", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round", opacity: 0.45 })
      ]);
    }
    if (type === "sparkline") {
      return svg([
        h("path", { key: "head", d: "M3.5 5.5h17", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", opacity: 0.38 }),
        h("path", { key: "spark", d: "M3.5 17l4-4 3.3 2.5 4.1-5.8 3.3 3 2.3-2", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" }),
        h("circle", { key: "dot", cx: 20.5, cy: 10.7, r: 1.8, fill: "currentColor" }),
        h("path", { key: "base", d: "M3.5 20.5h17", stroke: "currentColor", strokeWidth: 1.1, strokeLinecap: "round", opacity: 0.25 })
      ]);
    }
    if (type === "pie") {
      return svg([
        h("circle", { key: "outline", cx: 12, cy: 12, r: 8.2, stroke: "currentColor", strokeWidth: 1.5, opacity: 0.35 }),
        h("path", { key: "slice", d: "M12 12V3.8A8.2 8.2 0 0 1 19.3 8Z", fill: "currentColor", opacity: 0.82 }),
        h("path", { key: "cut", d: "M12 12l7.3-4M12 12l-2.4 7.7", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round", opacity: 0.5 })
      ]);
    }
    if (type === "donut") {
      return svg([
        h("circle", { key: "track", cx: 12, cy: 12, r: 7.8, stroke: "currentColor", strokeWidth: 3.1, opacity: 0.22 }),
        h("circle", { key: "ring", cx: 12, cy: 12, r: 7.8, stroke: "currentColor", strokeWidth: 3.1, strokeDasharray: "28 49", strokeLinecap: "round", transform: "rotate(-90 12 12)" }),
        h("circle", { key: "hole", cx: 12, cy: 12, r: 3.2, fill: "none" })
      ]);
    }
    if (type === "gauge") {
      return svg([
        h("path", { key: "arc", d: "M5 17a8 8 0 1 1 14 0", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", opacity: 0.42 }),
        h("path", { key: "arc-fill", d: "M12 18a8 8 0 0 1-7-10", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round" }),
        h("circle", { key: "needle", cx: 12, cy: 17, r: 1.7, fill: "currentColor" }),
        h("path", { key: "pin", d: "M12 17l4-6", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" })
      ]);
    }
    if (type === "stat") {
      return svg(h("path", {
        d: "M3 12h3.2l2.1-6 4.1 12 2.4-6H21",
        stroke: "currentColor",
        strokeWidth: 1.8,
        strokeLinecap: "round",
        strokeLinejoin: "round"
      }));
    }
    if (type === "table") {
      return svg([
        h("rect", { key: "frame", x: 3.5, y: 4.5, width: 17, height: 15, rx: 2.5, stroke: "currentColor", strokeWidth: 1.5 }),
        h("path", { key: "grid", d: "M3.5 9.5h17M9.5 9.5v10", stroke: "currentColor", strokeWidth: 1.5 }),
        h("path", { key: "rows", d: "M12.5 13h5M12.5 16h3.5", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" })
      ]);
    }
    return svg([
      h("path", { key: "line", d: "M3 17.5l4.5-5 4 3 4.5-6 5 2.5", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" }),
      h("circle", { key: "dot", cx: 21, cy: 12, r: 1.8, fill: "currentColor" })
    ]);
  }

  // src/client/report-suggestions.js
  function SuggestionPreview({ suggestion, t }) {
    const [preview, setPreview] = useState({ loading: true, result: null, error: "" });
    const rootRef = useRef(null);
    const visible = useInView(rootRef);
    useEffect(() => {
      if (!visible) return void 0;
      let cancelled = false;
      const controller = new AbortController();
      setPreview({ loading: true, result: null, error: "" });
      callApi(
        RPC_ACTIONS.REPORTS_PREVIEW,
        { connectionId: suggestion.connectionId, sql: suggestion.sql },
        { signal: controller.signal }
      ).then((result) => {
        if (cancelled || controller.signal.aborted) return;
        setPreview({ loading: false, result, error: "" });
      }).catch((error) => {
        if (cancelled || controller.signal.aborted || error && error.name === "AbortError") return;
        setPreview({ loading: false, result: null, error: errorMessage(error) });
      });
      return () => {
        cancelled = true;
        controller.abort();
      };
    }, [visible, suggestion.connectionId, suggestion.sql]);
    if (!visible || preview.loading) {
      return h(
        "div",
        { ref: rootRef, className: "tsSuggestionPreview ts-dataEmpty", role: "status" },
        h(Spinner),
        h("span", null, T(t, "reports.suggestions.previewing"))
      );
    }
    if (preview.error) {
      return h(
        "div",
        { ref: rootRef, className: "tsSuggestionPreview ts-dataEmpty" },
        h(
          "span",
          { className: "tsDangerText" },
          T(t, "reports.suggestions.previewError", { message: preview.error })
        )
      );
    }
    return h("div", { ref: rootRef, className: "tsSuggestionPreview" }, h(DataView, {
      result: preview.result,
      chartType: suggestion.chartType || "line",
      xField: suggestion.xField || "",
      yFields: Array.isArray(suggestion.yFields) ? suggestion.yFields : [],
      gaugeMin: suggestion.gaugeMin,
      gaugeMax: suggestion.gaugeMax,
      gaugeWarn: suggestion.gaugeWarn,
      gaugeDanger: suggestion.gaugeDanger,
      unit: suggestion.unit || "",
      seriesField: suggestion.seriesField || "",
      severityField: suggestion.severityField || "",
      messageField: suggestion.messageField || "",
      stateField: suggestion.stateField || "",
      histogramBins: suggestion.histogramBins,
      t
    }));
  }
  function ReportSuggestionCard({ suggestion, connection, t, busy, onAccept, onDismiss }) {
    const chartType = suggestion.chartType || "line";
    const description = suggestion.description || "";
    return h(
      "article",
      { className: "tsCard tsReportCard tsSuggestionCard", "data-chart-type": chartType },
      h(
        "div",
        { className: "tsReportHead" },
        h(
          "div",
          { className: "tsReportLead" },
          h("div", { className: "tsReportGlyph", "aria-hidden": true }, h(ReportTypeGlyph, { type: chartType })),
          h(
            "div",
            { className: "tsReportHeading" },
            h(
              "div",
              { className: "tsCardTitleRow" },
              h("h3", { className: "tsCardTitle tsReportTitle", title: suggestion.name }, suggestion.name),
              h("span", { className: "tsBadge tsReportBadge" }, chartTypeLabel(t, chartType))
            ),
            h("p", {
              className: cx("tsReportDesc", !description && "tsReportDescEmpty"),
              title: description || void 0
            }, description || T(t, "reports.noDescription"))
          )
        ),
        h(
          "div",
          { className: "tsCardActions tsReportActions" },
          h("button", {
            type: "button",
            className: "ts-btn ts-btnPrimary ts-btnSmall",
            disabled: busy,
            onClick: () => onAccept(suggestion)
          }, h(Icon, { name: "check", size: 13 }), T(t, "reports.suggestions.accept")),
          h("button", {
            type: "button",
            className: "ts-btn ts-btnSmall",
            disabled: busy,
            onClick: () => onDismiss(suggestion)
          }, T(t, "reports.suggestions.dismiss"))
        )
      ),
      h(
        "div",
        { className: "tsReportMeta" },
        h(
          "span",
          { className: cx("tsReportSource", !connection && "tsDangerText") },
          h(Icon, { name: "database", size: 13 }),
          h("span", { className: "tsConnectionName" }, connection ? connection.name : T(t, "reports.connectionMissing"))
        ),
        h("span", { className: "tsDot", "aria-hidden": true }, "\xB7"),
        h("span", { className: "tsReportDb" }, connection ? connection.database : "\u2014"),
        h("span", { className: "tsBadge tsSuggestionTag" }, T(t, "reports.suggestions.pendingTag"))
      ),
      h(SuggestionPreview, { suggestion, t }),
      h(
        "div",
        { className: "tsSqlBlock" },
        h(
          "div",
          { className: "tsSqlBlockHead" },
          h(Icon, { name: "lock", size: 11 }),
          h("span", null, T(t, "reports.sqlReadOnly")),
          h("span", { className: "tsSqlBlockType", "aria-hidden": true }, "SQL")
        ),
        h("pre", { className: "tsSqlSnippet", tabIndex: 0, title: suggestion.sql }, suggestion.sql)
      )
    );
  }
  function ReportSuggestionsSection({
    suggestions,
    connectionById,
    t,
    busy,
    onAccept,
    onDismiss,
    onClear,
    focusTick = 0
  }) {
    if (!Array.isArray(suggestions) || suggestions.length === 0) return null;
    return h(ReportSuggestionsContent, {
      suggestions,
      connectionById,
      t,
      busy,
      onAccept,
      onDismiss,
      onClear,
      focusTick
    });
  }
  function ReportSuggestionsContent({
    suggestions,
    connectionById,
    t,
    busy,
    onAccept,
    onDismiss,
    onClear,
    focusTick
  }) {
    const sectionRef = useRef(null);
    const [highlighted, setHighlighted] = useState(false);
    useEffect(() => {
      if (!focusTick) return void 0;
      let cancelled = false;
      let highlightTimer;
      requestFrame(() => {
        if (cancelled) return;
        const element = sectionRef.current;
        if (!element) return;
        if (typeof element.scrollIntoView === "function") {
          try {
            element.scrollIntoView({ block: "start", behavior: "smooth" });
          } catch {
            element.scrollIntoView();
          }
        }
        if (typeof element.focus === "function") {
          try {
            element.focus({ preventScroll: true });
          } catch {
            element.focus();
          }
        }
        setHighlighted(true);
        highlightTimer = setTimeout(() => {
          if (!cancelled) setHighlighted(false);
        }, 1800);
      });
      return () => {
        cancelled = true;
        if (highlightTimer) clearTimeout(highlightTimer);
      };
    }, [focusTick]);
    return h(
      "section",
      {
        id: "ts-report-suggestions",
        ref: sectionRef,
        tabIndex: -1,
        className: cx("tsSuggestionSection", highlighted && "tsSuggestionSectionFocus"),
        "aria-label": T(t, "reports.suggestions.title")
      },
      h(
        "div",
        { className: "tsSuggestionHead" },
        h(
          "div",
          { className: "tsSuggestionHeading" },
          h(
            "h3",
            { className: "tsSuggestionTitle" },
            h(Icon, { name: "spark", size: 15 }),
            T(t, "reports.suggestions.title"),
            h("span", { className: "tsBadge tsSuggestionCount" }, suggestions.length)
          ),
          h("p", { className: "tsSuggestionHelp" }, T(t, "reports.suggestions.help"))
        ),
        h("button", {
          type: "button",
          className: "ts-btn ts-btnSmall",
          onClick: onClear,
          disabled: busy
        }, h(Icon, { name: "trash", size: 13 }), T(t, "reports.suggestions.clear"))
      ),
      h("div", { className: "tsCardGrid tsReportGrid tsSuggestionGrid" }, suggestions.map((suggestion) => h(ReportSuggestionCard, {
        key: suggestion.id,
        suggestion,
        connection: connectionById.get(suggestion.connectionId),
        t,
        busy,
        onAccept,
        onDismiss
      })))
    );
  }

  // shared/chart-types.js
  var definitions = {
    line: { defaultSize: { w: 6, h: 4 }, minHeight: 4, options: ["fields"] },
    area: { defaultSize: { w: 6, h: 4 }, minHeight: 4, options: ["fields"] },
    bar: { defaultSize: { w: 6, h: 4 }, minHeight: 4, options: ["fields"] },
    combo: { defaultSize: { w: 6, h: 4 }, minHeight: 4, options: ["fields"] },
    stackedBar: { defaultSize: { w: 6, h: 4 }, minHeight: 4, options: ["fields"] },
    stackedArea: { defaultSize: { w: 6, h: 4 }, minHeight: 4, options: ["fields"] },
    dualCombo: { defaultSize: { w: 6, h: 4 }, minHeight: 4, options: ["fields"] },
    scatter: { defaultSize: { w: 6, h: 4 }, minHeight: 4, options: ["fields"] },
    heatmap: { defaultSize: { w: 6, h: 5 }, minHeight: 4, options: ["fields", "seriesField"] },
    histogram: { defaultSize: { w: 6, h: 4 }, minHeight: 4, options: ["fields", "histogramBins"] },
    stat: { defaultSize: { w: 4, h: 2 }, minHeight: 2, options: ["fields"] },
    gauge: { defaultSize: { w: 4, h: 5 }, minHeight: 4, options: ["fields", "gaugeRange"] },
    tank: { defaultSize: { w: 4, h: 5 }, minHeight: 4, options: ["fields", "gaugeRange"] },
    sparkline: { defaultSize: { w: 4, h: 4 }, minHeight: 4, options: ["fields"] },
    pie: { defaultSize: { w: 5, h: 4 }, minHeight: 4, options: ["fields"] },
    donut: { defaultSize: { w: 5, h: 4 }, minHeight: 4, options: ["fields"] },
    alarmList: { defaultSize: { w: 6, h: 5 }, minHeight: 4, options: ["fields", "alarmFields"] },
    stateTimeline: { defaultSize: { w: 8, h: 4 }, minHeight: 4, options: ["fields", "stateField"] },
    table: { defaultSize: { w: 12, h: 4 }, minHeight: 4, options: [] }
  };
  var CHART_DEFINITIONS = Object.freeze(Object.fromEntries(
    Object.entries(definitions).map(([id, definition]) => [
      id,
      Object.freeze({
        id,
        ...definition,
        defaultSize: Object.freeze({ ...definition.defaultSize }),
        options: Object.freeze([...definition.options])
      })
    ])
  ));
  var CHART_TYPES = Object.freeze(Object.keys(CHART_DEFINITIONS));
  function isChartType(value) {
    return typeof value === "string" && Object.prototype.hasOwnProperty.call(CHART_DEFINITIONS, value);
  }
  function chartDefinition(value) {
    return isChartType(value) ? CHART_DEFINITIONS[value] : null;
  }

  // src/client/reports.js
  var EMPTY_ADVISOR_TABLES = { loading: false, error: "", tables: [], tableCount: 0, truncated: false };
  var NO_USAGE = Object.freeze({ dashboards: 0, widgets: 0 });
  function ReportsView({ data, onRefresh, t, setLeaveGuard, setActiveTab, focusSuggestionsTick }) {
    const connections = data.connections;
    const reports = data.reports;
    const dashboards = data.dashboards;
    const suggestions = Array.isArray(data.suggestions) ? data.suggestions : [];
    const connectionById = useMemo(() => new Map(connections.map((connection) => [connection.id, connection])), [connections]);
    const [editor, setEditor] = useState(null);
    const baselineRef = useRef("");
    const previewSeqRef = useRef(0);
    const previewAbortRef = useRef(null);
    const [previewLoading, setPreviewLoading] = useState(false);
    const [previewResult, setPreviewResult] = useState(null);
    const [previewError, setPreviewError] = useState("");
    const [previewSql, setPreviewSql] = useState("");
    const [previewConnectionId, setPreviewConnectionId] = useState("");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [listError, setListError] = useState("");
    const [flash, setFlash] = useState("");
    const [advisorOpen, setAdvisorOpen] = useState(false);
    const [advisorConnectionId, setAdvisorConnectionId] = useState("");
    const [advisorTables, setAdvisorTables] = useState([]);
    const [advisorTablesState, setAdvisorTablesState] = useState(EMPTY_ADVISOR_TABLES);
    const [advisorTableSearch, setAdvisorTableSearch] = useState("");
    const [advisorNote, setAdvisorNote] = useState("");
    const [advisorSending, setAdvisorSending] = useState(false);
    const [advisorError, setAdvisorError] = useState("");
    const advisorTablesSeqRef = useRef(0);
    const advisorTablesAbortRef = useRef(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState(null);
    const [suggestionBusy, setSuggestionBusy] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [search, setSearch] = useState("");
    const [filterConnectionId, setFilterConnectionId] = useState("");
    const [filterChartType, setFilterChartType] = useState("");
    const [sortMode, setSortMode] = useState("recent");
    const visibleReports = useMemo(() => sortReports(filterReports(reports, {
      query: search,
      connectionId: filterConnectionId,
      chartType: filterChartType,
      connectionById
    }), sortMode), [reports, search, filterConnectionId, filterChartType, connectionById, sortMode]);
    const reportUsageById = useMemo(() => {
      const usage = /* @__PURE__ */ new Map();
      for (const dashboard of dashboards) {
        const widgets = Array.isArray(dashboard.widgets) ? dashboard.widgets : [];
        const perReport = /* @__PURE__ */ new Map();
        for (const widget of widgets) {
          const id = widget && widget.reportId;
          if (typeof id !== "string") continue;
          perReport.set(id, (perReport.get(id) || 0) + 1);
        }
        for (const [id, count] of perReport) {
          const current = usage.get(id) || { dashboards: 0, widgets: 0 };
          current.dashboards += 1;
          current.widgets += count;
          usage.set(id, current);
        }
      }
      return usage;
    }, [dashboards]);
    const filtersActive = Boolean(search.trim() || filterConnectionId || filterChartType);
    const clearFilters = () => {
      setSearch("");
      setFilterConnectionId("");
      setFilterChartType("");
    };
    const dirty = editor !== null && JSON.stringify(editor) !== baselineRef.current;
    useLeaveGuard(setLeaveGuard, dirty, T(t, "reports.unsavedConfirm"));
    useEffect(() => {
      if (!flash) return void 0;
      const timer = setTimeout(() => setFlash(""), 6e3);
      return () => clearTimeout(timer);
    }, [flash]);
    useEffect(() => () => {
      if (previewAbortRef.current) previewAbortRef.current.abort();
      if (advisorTablesAbortRef.current) advisorTablesAbortRef.current.abort();
    }, []);
    const resetPreview = () => {
      if (previewAbortRef.current) {
        previewAbortRef.current.abort();
        previewAbortRef.current = null;
      }
      previewSeqRef.current += 1;
      setPreviewLoading(false);
      setPreviewResult(null);
      setPreviewError("");
      setPreviewSql("");
      setPreviewConnectionId("");
    };
    const openEditor = (draft) => {
      baselineRef.current = JSON.stringify(draft);
      setEditor(draft);
      resetPreview();
      setError("");
      setListError("");
      setFlash("");
    };
    const openNew = () => {
      if (connections.length === 0) {
        setListError(T(t, "reports.emptyNoConn"));
        return;
      }
      openEditor(newReportDraft(connections));
    };
    const openEdit = (report) => {
      openEditor(reportDraftFrom(report));
    };
    const closeEditor = () => {
      if (dirty && !confirmDialog(T(t, "reports.unsavedConfirm"))) return;
      setEditor(null);
      resetPreview();
      setError("");
    };
    const updateEditor = (patch) => {
      if (Object.prototype.hasOwnProperty.call(patch, "sql") && previewAbortRef.current) {
        previewAbortRef.current.abort();
        previewAbortRef.current = null;
        previewSeqRef.current += 1;
        setPreviewLoading(false);
      }
      setEditor((previous) => previous ? { ...previous, ...patch } : previous);
      setError("");
    };
    const changeConnection = (connectionId) => {
      resetPreview();
      setEditor((previous) => previous ? { ...previous, connectionId, xField: "", yFields: [] } : previous);
      setError("");
    };
    const runPreview = async () => {
      setError("");
      if (!editor.connectionId) {
        setError(T(t, "reports.validation.connection"));
        return;
      }
      if (!editor.sql.trim()) {
        setError(T(t, "reports.validation.sql"));
        return;
      }
      if (previewAbortRef.current) previewAbortRef.current.abort();
      const controller = new AbortController();
      previewAbortRef.current = controller;
      const seq = ++previewSeqRef.current;
      setPreviewLoading(true);
      setPreviewError("");
      try {
        const result = await callApi(
          RPC_ACTIONS.REPORTS_PREVIEW,
          { connectionId: editor.connectionId, sql: editor.sql },
          { signal: controller.signal }
        );
        if (seq !== previewSeqRef.current || controller.signal.aborted) return;
        setPreviewResult(result);
        setPreviewSql(editor.sql);
        setPreviewConnectionId(editor.connectionId);
      } catch (err) {
        if (seq !== previewSeqRef.current || controller.signal.aborted) return;
        setPreviewResult(null);
        setPreviewError(errorMessage(err));
        setPreviewSql(editor.sql);
        setPreviewConnectionId(editor.connectionId);
      } finally {
        if (seq === previewSeqRef.current) {
          if (previewAbortRef.current === controller) previewAbortRef.current = null;
          setPreviewLoading(false);
        }
      }
    };
    const saveReport = async (event) => {
      if (event && event.preventDefault) event.preventDefault();
      if (!editor) return;
      const validation = reportSavePayload(editor, t);
      if (validation.error) {
        setError(validation.error);
        return;
      }
      setSaving(true);
      setError("");
      try {
        const saved = await callApi(RPC_ACTIONS.REPORTS_SAVE, validation.payload);
        setEditor(null);
        resetPreview();
        setFlash(T(t, "reports.savedMessage", { name: saved.name }));
        await onRefresh().catch(() => {
        });
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setSaving(false);
      }
    };
    const removeReport = async (id) => {
      setListError("");
      try {
        const removed = await callApi(RPC_ACTIONS.REPORTS_DELETE, { id });
        setConfirmDeleteId(null);
        setFlash(T(
          t,
          removed && removed.removedWidgets > 0 ? "reports.deletedWithWidgets" : "reports.deletedMessage",
          { count: removed ? removed.removedWidgets : 0 }
        ));
        await onRefresh().catch(() => {
        });
      } catch (err) {
        setConfirmDeleteId(null);
        setListError(errorMessage(err));
      }
    };
    const refreshList = async () => {
      setRefreshing(true);
      setListError("");
      try {
        await onRefresh();
      } catch (err) {
        setListError(errorMessage(err));
      } finally {
        setRefreshing(false);
      }
    };
    const acceptSuggestion = async (suggestion) => {
      if (suggestionBusy) return;
      setSuggestionBusy(true);
      setListError("");
      setFlash("");
      try {
        const saved = await callApi(RPC_ACTIONS.SUGGESTIONS_ACCEPT, { id: suggestion.id });
        await onRefresh().catch(() => {
        });
        setFlash(T(t, "reports.suggestions.accepted", { name: saved ? saved.name : suggestion.name }));
      } catch (err) {
        setListError(errorMessage(err));
      } finally {
        setSuggestionBusy(false);
      }
    };
    const dismissSuggestion = async (suggestion) => {
      if (suggestionBusy) return;
      setSuggestionBusy(true);
      setListError("");
      setFlash("");
      try {
        await callApi(RPC_ACTIONS.SUGGESTIONS_DISMISS, { id: suggestion.id });
        await onRefresh().catch(() => {
        });
        setFlash(T(t, "reports.suggestions.dismissed"));
      } catch (err) {
        setListError(errorMessage(err));
      } finally {
        setSuggestionBusy(false);
      }
    };
    const clearSuggestions = async () => {
      if (suggestionBusy) return;
      if (!confirmDialog(T(t, "reports.suggestions.clearConfirm", { count: suggestions.length }))) return;
      setSuggestionBusy(true);
      setListError("");
      setFlash("");
      try {
        const result = await callApi(RPC_ACTIONS.SUGGESTIONS_CLEAR, {});
        await onRefresh().catch(() => {
        });
        setFlash(T(t, "reports.suggestions.cleared", { count: result ? result.removed : suggestions.length }));
      } catch (err) {
        setListError(errorMessage(err));
      } finally {
        setSuggestionBusy(false);
      }
    };
    const cancelAdvisorTables = () => {
      if (advisorTablesAbortRef.current) {
        advisorTablesAbortRef.current.abort();
        advisorTablesAbortRef.current = null;
      }
      advisorTablesSeqRef.current += 1;
    };
    const resetAdvisorTables = () => {
      cancelAdvisorTables();
      setAdvisorTables([]);
      setAdvisorTablesState(EMPTY_ADVISOR_TABLES);
      setAdvisorTableSearch("");
    };
    const loadAdvisorTables = (connectionId) => {
      cancelAdvisorTables();
      const seq = advisorTablesSeqRef.current;
      const connection = connectionById.get(connectionId);
      setAdvisorTables([]);
      setAdvisorTableSearch("");
      if (!connection) {
        setAdvisorTablesState(EMPTY_ADVISOR_TABLES);
        return;
      }
      const controller = new AbortController();
      advisorTablesAbortRef.current = controller;
      setAdvisorTablesState({ ...EMPTY_ADVISOR_TABLES, loading: true });
      callApi(RPC_ACTIONS.CONNECTIONS_TABLES, { connectionId }, { signal: controller.signal }).then((result) => {
        if (seq !== advisorTablesSeqRef.current || controller.signal.aborted) return;
        const tables = Array.isArray(result && result.tables) ? result.tables.filter((name) => typeof name === "string" && name !== "") : [];
        const tableCount = result && Number.isFinite(result.tableCount) ? result.tableCount : tables.length;
        setAdvisorTablesState({
          loading: false,
          error: "",
          tables,
          tableCount,
          truncated: Boolean(result && result.truncated)
        });
        const defaultTable = connection.kind === "tdengine" ? connection.superTable || "" : "";
        if (defaultTable) {
          const match = tables.find((name) => name.toLowerCase() === defaultTable.toLowerCase());
          if (match) setAdvisorTables([match]);
        }
      }).catch((err) => {
        if (seq !== advisorTablesSeqRef.current || controller.signal.aborted || err && err.name === "AbortError") return;
        setAdvisorTablesState({ ...EMPTY_ADVISOR_TABLES, error: errorMessage(err) });
      }).finally(() => {
        if (seq === advisorTablesSeqRef.current && advisorTablesAbortRef.current === controller) {
          advisorTablesAbortRef.current = null;
        }
      });
    };
    const changeAdvisorConnection = (connectionId) => {
      setAdvisorConnectionId(connectionId);
      setAdvisorError("");
      loadAdvisorTables(connectionId);
    };
    const toggleAdvisorTable = (name) => {
      setAdvisorTables((previous) => {
        if (previous.includes(name)) return previous.filter((item) => item !== name);
        if (previous.length >= REPORT_ADVISOR_MAX_TABLES) return previous;
        return [...previous, name];
      });
    };
    const openAdvisor = () => {
      const connectionId = filterConnectionId || (connections[0] ? connections[0].id : "");
      setAdvisorConnectionId(connectionId);
      setAdvisorNote("");
      setAdvisorError("");
      setFlash("");
      setListError("");
      setAdvisorOpen(true);
      loadAdvisorTables(connectionId);
    };
    const closeAdvisor = () => {
      if (advisorSending) return;
      setAdvisorOpen(false);
      setAdvisorError("");
      resetAdvisorTables();
    };
    const submitAdvisor = async (event) => {
      if (event && event.preventDefault) event.preventDefault();
      if (advisorSending) return;
      const connection = connectionById.get(advisorConnectionId) || connections[0];
      if (!connection) {
        setAdvisorError(T(t, "reports.emptyNoConn"));
        return;
      }
      setAdvisorSending(true);
      setAdvisorError("");
      const tableScope = advisorTableScope(advisorTables);
      try {
        const result = await sendPromptToCurrentSession(advisorPrompt(connection, tableScope, advisorNote, t));
        if (result.ok) {
          setAdvisorOpen(false);
          setAdvisorNote("");
          resetAdvisorTables();
          setFlash(T(t, "reports.advisor.sent", { name: connection.name }));
        } else if (result.reason === "no-session") {
          const detail = typeof result.detail === "string" && result.detail !== "" ? ` ${T(t, "reports.advisor.detail", { detail: result.detail })}` : "";
          setAdvisorError(`${T(t, "reports.advisor.noSession")}${detail}`);
        } else if (result.reason === "failed") {
          setAdvisorError(T(t, "reports.advisor.failed", { message: result.message || "" }));
        } else {
          setAdvisorError(T(t, "reports.advisor.unavailable"));
        }
      } finally {
        setAdvisorSending(false);
      }
    };
    if (editor) {
      const selectedConnection = connectionById.get(editor.connectionId);
      const connectionKind = selectedConnection ? selectedConnection.kind : "tdengine";
      const columns = previewResult ? previewResult.columns : [];
      const rows = previewResult ? previewResult.rows : [];
      const colNames = columns.map((column) => column.name);
      const scatterFields = editor.chartType === "scatter" ? resolveScatterFields(columns, rows, editor.xField, editor.yFields) : null;
      const baseResolved = resolveFields(columns, rows, editor.xField, editor.yFields);
      const resolved = scatterFields ? { ...baseResolved, xIndex: scatterFields.xIndex, yIndices: scatterFields.yIndices, yNames: scatterFields.yNames } : baseResolved;
      const effectiveYNames = resolved.yNames;
      const autoXName = resolved.xIndex >= 0 ? colNames[resolved.xIndex] : "";
      const selectedX = colNames.includes(editor.xField) ? editor.xField : "";
      const numericCandidates = columns.map((column, index) => ({ column, index })).filter(({ column, index }) => isNumericColumn(column, rows, index) || effectiveYNames.includes(column.name));
      const yCandidates = numericCandidates.filter(({ index }) => index !== resolved.xIndex);
      const heatmapFields = editor.chartType === "heatmap" ? resolveHeatmapFields(columns, rows, editor.xField, editor.yFields, editor.seriesField) : null;
      const histogramValueIndex = editor.chartType === "histogram" ? resolveHistogramField(columns, rows, editor.yFields) : -1;
      const alarmFields = editor.chartType === "alarmList" ? resolveAlarmFields(columns, rows, editor.xField, editor.severityField, editor.messageField) : null;
      const stateFields = editor.chartType === "stateTimeline" ? resolveStateFields(columns, rows, editor.xField, editor.stateField) : null;
      const pieFields = editor.chartType === "pie" || editor.chartType === "donut" ? resolvePieFields(columns, rows, editor.xField, editor.yFields) : null;
      const pieAutoXName = pieFields && pieFields.xIndex >= 0 ? colNames[pieFields.xIndex] : "";
      const singleValueName = editor.chartType === "heatmap" ? heatmapFields.valueIndex >= 0 ? colNames[heatmapFields.valueIndex] : "" : editor.chartType === "histogram" ? histogramValueIndex >= 0 ? colNames[histogramValueIndex] : "" : pieFields ? pieFields.valueIndex >= 0 ? colNames[pieFields.valueIndex] : "" : resolved.yIndices.length > 0 ? colNames[resolved.yIndices[0]] : "";
      const singleValueKey = editor.chartType === "gauge" ? "reports.field.gaugeValue" : editor.chartType === "tank" ? "reports.field.tankValue" : editor.chartType === "sparkline" ? "reports.field.sparkValue" : editor.chartType === "histogram" ? "reports.field.histogramValue" : editor.chartType === "heatmap" ? "reports.field.heatmapValue" : "reports.field.statValue";
      const yHelpText = editor.chartType === "combo" ? `${T(t, "reports.field.yHelp")} ${T(t, "reports.field.comboHelp")}` : editor.chartType === "dualCombo" ? `${T(t, "reports.field.yHelp")} ${T(t, "reports.field.dualComboHelp")}` : editor.chartType === "scatter" ? T(t, "reports.field.scatterHelp") : T(t, "reports.field.yHelp");
      const selectedSingleValue = colNames.includes(editor.yFields[0]) ? editor.yFields[0] : "";
      const numericNames = numericCandidates.map(({ column }) => column.name);
      const yOptionNames = yCandidates.map(({ column }) => column.name);
      const columnSelect = ({ id, value, onChange, autoName, names = colNames }) => h(
        "select",
        {
          id,
          className: "ts-input ts-select",
          value,
          onChange
        },
        h("option", { value: "" }, T(t, "reports.field.auto") + (autoName ? ` \xB7 ${autoName}` : "")),
        names.map((name) => h("option", { key: name, value: name }, name))
      );
      const stale = previewResult !== null && (previewSql !== editor.sql || previewConnectionId !== editor.connectionId);
      const previewWarnings = previewResult && Array.isArray(previewResult.warnings) ? previewResult.warnings.filter((warning) => warning && typeof warning.message === "string" && warning.message) : [];
      const toggleY = (name) => {
        const next = toggleYFieldSelection(editor.yFields, colNames, effectiveYNames, name);
        if (next) updateEditor({ yFields: next });
      };
      return h(
        "section",
        { className: "tsSection" },
        h(
          "div",
          { className: "tsSectionHead" },
          h(
            "div",
            null,
            h("button", { type: "button", className: "ts-backBtn", onClick: closeEditor }, h(Icon, { name: "back", size: 15 }), T(t, "reports.back")),
            h("h2", { className: "tsSectionTitle" }, T(t, editor.id ? "reports.editTitle" : "reports.newTitle"))
          )
        ),
        error ? h(Banner, { variant: "error", onClose: () => setError(""), closeLabel: T(t, "common.close") }, error) : null,
        h(
          "div",
          { className: "tsEditorLayout" },
          h(
            "form",
            { className: "tsFormCard tsReportForm", onSubmit: saveReport, noValidate: true },
            h(
              "div",
              { className: "tsFormGrid" },
              h(
                "div",
                { className: "ts-span2" },
                h(
                  Field,
                  { label: T(t, "reports.field.name") + " *", htmlFor: "ts-report-name" },
                  h("input", {
                    id: "ts-report-name",
                    className: "ts-input",
                    type: "text",
                    value: editor.name,
                    maxLength: 100,
                    placeholder: T(t, "reports.field.namePlaceholder"),
                    autoFocus: true,
                    onChange: (event) => updateEditor({ name: event.target.value })
                  })
                )
              ),
              h(
                "div",
                { className: "ts-span2" },
                h(
                  Field,
                  { label: T(t, "reports.field.description"), htmlFor: "ts-report-desc" },
                  h("input", {
                    id: "ts-report-desc",
                    className: "ts-input",
                    type: "text",
                    value: editor.description,
                    maxLength: 500,
                    placeholder: T(t, "reports.field.descriptionPlaceholder"),
                    onChange: (event) => updateEditor({ description: event.target.value })
                  })
                )
              ),
              h(
                "div",
                { className: "ts-span2" },
                h(
                  Field,
                  { label: T(t, "reports.field.connection") + " *", htmlFor: "ts-report-connection" },
                  h(
                    "select",
                    {
                      id: "ts-report-connection",
                      className: "ts-input ts-select",
                      value: editor.connectionId,
                      onChange: (event) => changeConnection(event.target.value)
                    },
                    h("option", { value: "" }, T(t, "reports.field.connectionPlaceholder")),
                    connections.map((connection) => h(
                      "option",
                      { key: connection.id, value: connection.id },
                      `${connection.name} \xB7 ${T(t, connection.kind === "tdengine" ? "conn.kind.tdengine" : "conn.kind.influxdb3")} \xB7 ${connection.database}`
                    ))
                  )
                )
              ),
              h(
                "div",
                { className: "ts-span2" },
                h("div", { className: "ts-label" }, T(t, "reports.field.chartType")),
                h(Segmented, {
                  label: T(t, "reports.field.chartType"),
                  value: editor.chartType,
                  options: CHART_TYPES.map((type) => ({ value: type, label: T(t, `chart.${type}`) })),
                  onChange: (chartType) => updateEditor({ chartType })
                })
              ),
              editor.chartType === "gauge" || editor.chartType === "tank" ? h(
                "div",
                { className: "ts-span2 ts-gaugeConfig" },
                h("div", { className: "ts-label" }, T(t, "reports.field.gaugeRange")),
                h(
                  "div",
                  { className: "ts-fieldGrid ts-gaugeFields" },
                  h(
                    Field,
                    { label: T(t, "reports.field.gaugeMin"), htmlFor: "ts-gauge-min" },
                    h("input", {
                      id: "ts-gauge-min",
                      className: "ts-input",
                      type: "number",
                      step: "any",
                      value: editor.gaugeMin,
                      onChange: (event) => updateEditor({ gaugeMin: event.target.value })
                    })
                  ),
                  h(
                    Field,
                    { label: T(t, "reports.field.gaugeMax"), htmlFor: "ts-gauge-max" },
                    h("input", {
                      id: "ts-gauge-max",
                      className: "ts-input",
                      type: "number",
                      step: "any",
                      value: editor.gaugeMax,
                      onChange: (event) => updateEditor({ gaugeMax: event.target.value })
                    })
                  ),
                  h(
                    Field,
                    { label: T(t, "reports.field.gaugeWarn"), htmlFor: "ts-gauge-warn" },
                    h("input", {
                      id: "ts-gauge-warn",
                      className: "ts-input",
                      type: "number",
                      step: "any",
                      value: editor.gaugeWarn,
                      placeholder: "\u2014",
                      onChange: (event) => updateEditor({ gaugeWarn: event.target.value })
                    })
                  ),
                  h(
                    Field,
                    { label: T(t, "reports.field.gaugeDanger"), htmlFor: "ts-gauge-danger" },
                    h("input", {
                      id: "ts-gauge-danger",
                      className: "ts-input",
                      type: "number",
                      step: "any",
                      value: editor.gaugeDanger,
                      placeholder: "\u2014",
                      onChange: (event) => updateEditor({ gaugeDanger: event.target.value })
                    })
                  ),
                  h(
                    Field,
                    { label: T(t, "reports.field.gaugeUnit"), htmlFor: "ts-gauge-unit" },
                    h("input", {
                      id: "ts-gauge-unit",
                      className: "ts-input",
                      type: "text",
                      value: editor.unit,
                      maxLength: 20,
                      placeholder: "\xB0C / MPa / kWh",
                      onChange: (event) => updateEditor({ unit: event.target.value })
                    })
                  )
                ),
                h("p", { className: "ts-help" }, T(t, "reports.field.gaugeHelp"))
              ) : null,
              h(
                "div",
                { className: "ts-span2" },
                h(
                  Field,
                  { label: T(t, "reports.field.sql") + " *", htmlFor: "ts-report-sql", help: T(t, "reports.field.sqlHelp") },
                  h("textarea", {
                    id: "ts-report-sql",
                    className: "ts-input ts-textarea",
                    value: editor.sql,
                    rows: 10,
                    spellCheck: false,
                    autoCapitalize: "off",
                    autoCorrect: "off",
                    placeholder: T(t, connectionKind === "tdengine" ? "reports.field.sqlPlaceholderTd" : "reports.field.sqlPlaceholderInflux"),
                    onChange: (event) => updateEditor({ sql: event.target.value })
                  })
                ),
                h(
                  "div",
                  { className: "tsSqlActions" },
                  h(
                    "button",
                    {
                      type: "button",
                      className: "ts-btn ts-btnSmall",
                      onClick: runPreview,
                      disabled: previewLoading || saving
                    },
                    previewLoading ? h(Spinner) : h(Icon, { name: "play", size: 13 }),
                    T(t, previewLoading ? "reports.previewing" : RPC_ACTIONS.REPORTS_PREVIEW)
                  )
                )
              ),
              editor.chartType === "table" ? null : editor.chartType === "alarmList" ? h(
                "div",
                { className: "ts-span2 ts-fieldSection" },
                h("div", { className: "ts-label" }, T(t, "reports.field.alarmFields")),
                h(
                  "div",
                  { className: "ts-fieldGrid" },
                  h(
                    Field,
                    { label: T(t, "reports.field.xField"), htmlFor: "ts-report-x" },
                    columnSelect({
                      id: "ts-report-x",
                      value: selectedX,
                      autoName: autoXName,
                      onChange: (event) => updateEditor({ xField: event.target.value })
                    })
                  ),
                  h(
                    Field,
                    { label: T(t, "reports.field.severityField"), htmlFor: "ts-report-severity" },
                    columnSelect({
                      id: "ts-report-severity",
                      value: colNames.includes(editor.severityField) ? editor.severityField : "",
                      autoName: alarmFields.severityIndex >= 0 ? colNames[alarmFields.severityIndex] : "",
                      onChange: (event) => updateEditor({ severityField: event.target.value })
                    })
                  ),
                  h(
                    Field,
                    { label: T(t, "reports.field.messageField"), htmlFor: "ts-report-message" },
                    columnSelect({
                      id: "ts-report-message",
                      value: colNames.includes(editor.messageField) ? editor.messageField : "",
                      autoName: alarmFields.messageIndex >= 0 ? colNames[alarmFields.messageIndex] : "",
                      onChange: (event) => updateEditor({ messageField: event.target.value })
                    })
                  )
                ),
                h("p", { className: "ts-help" }, T(t, "reports.field.alarmHelp"))
              ) : editor.chartType === "stateTimeline" ? h(
                "div",
                { className: "ts-span2 ts-fieldSection" },
                h("div", { className: "ts-label" }, T(t, "reports.field.stateFields")),
                h(
                  "div",
                  { className: "ts-fieldGrid" },
                  h(
                    Field,
                    { label: T(t, "reports.field.xField"), htmlFor: "ts-report-x" },
                    columnSelect({
                      id: "ts-report-x",
                      value: selectedX,
                      autoName: autoXName,
                      onChange: (event) => updateEditor({ xField: event.target.value })
                    })
                  ),
                  h(
                    Field,
                    { label: T(t, "reports.field.stateField"), htmlFor: "ts-report-state" },
                    columnSelect({
                      id: "ts-report-state",
                      value: colNames.includes(editor.stateField) ? editor.stateField : "",
                      autoName: stateFields.stateIndex >= 0 ? colNames[stateFields.stateIndex] : "",
                      onChange: (event) => updateEditor({ stateField: event.target.value })
                    })
                  )
                ),
                h("p", { className: "ts-help" }, T(t, "reports.field.stateHelp"))
              ) : editor.chartType === "histogram" ? h(
                "div",
                { className: "ts-span2 ts-fieldSection" },
                h("div", { className: "ts-label" }, T(t, "reports.field.histogramFields")),
                h(
                  "div",
                  { className: "ts-fieldGrid" },
                  h(
                    Field,
                    { label: T(t, "reports.field.histogramValue"), htmlFor: "ts-report-stat-y" },
                    columnSelect({
                      id: "ts-report-stat-y",
                      value: selectedSingleValue,
                      autoName: singleValueName,
                      names: yOptionNames,
                      onChange: (event) => updateEditor({ yFields: event.target.value ? [event.target.value] : [] })
                    })
                  ),
                  h(
                    Field,
                    { label: T(t, "reports.field.histogramBins"), htmlFor: "ts-report-bin-count" },
                    h("input", {
                      id: "ts-report-bin-count",
                      className: "ts-input",
                      type: "number",
                      min: 3,
                      max: 40,
                      step: 1,
                      value: editor.histogramBins,
                      onChange: (event) => updateEditor({ histogramBins: event.target.value })
                    })
                  )
                ),
                h("p", { className: "ts-help" }, T(t, "reports.field.histogramHelp"))
              ) : editor.chartType === "heatmap" ? h(
                "div",
                { className: "ts-span2 ts-fieldSection" },
                h("div", { className: "ts-label" }, T(t, "reports.field.heatmapFields")),
                h(
                  "div",
                  { className: "ts-fieldGrid" },
                  h(
                    Field,
                    { label: T(t, "reports.field.xField"), htmlFor: "ts-report-x" },
                    columnSelect({
                      id: "ts-report-x",
                      value: selectedX,
                      autoName: autoXName,
                      onChange: (event) => updateEditor({ xField: event.target.value })
                    })
                  ),
                  h(
                    Field,
                    { label: T(t, "reports.field.seriesField"), htmlFor: "ts-report-series" },
                    columnSelect({
                      id: "ts-report-series",
                      value: colNames.includes(editor.seriesField) ? editor.seriesField : "",
                      autoName: heatmapFields.seriesIndex >= 0 ? colNames[heatmapFields.seriesIndex] : "",
                      onChange: (event) => updateEditor({ seriesField: event.target.value })
                    })
                  ),
                  h(
                    Field,
                    { label: T(t, "reports.field.heatmapValue"), htmlFor: "ts-report-stat-y" },
                    columnSelect({
                      id: "ts-report-stat-y",
                      value: selectedSingleValue,
                      autoName: singleValueName,
                      names: yOptionNames,
                      onChange: (event) => updateEditor({ yFields: event.target.value ? [event.target.value] : [] })
                    })
                  )
                ),
                h("p", { className: "ts-help" }, T(t, "reports.field.heatmapHelp"))
              ) : editor.chartType === "sparkline" ? h(
                "div",
                { className: "ts-span2 ts-fieldSection" },
                h(
                  "div",
                  { className: "ts-fieldGrid" },
                  h(
                    Field,
                    { label: T(t, "reports.field.xField"), htmlFor: "ts-report-x" },
                    columnSelect({
                      id: "ts-report-x",
                      value: selectedX,
                      autoName: autoXName,
                      onChange: (event) => updateEditor({ xField: event.target.value })
                    })
                  ),
                  h(
                    Field,
                    { label: T(t, "reports.field.sparkValue"), htmlFor: "ts-report-stat-y" },
                    columnSelect({
                      id: "ts-report-stat-y",
                      value: selectedSingleValue,
                      autoName: singleValueName,
                      names: yOptionNames,
                      onChange: (event) => updateEditor({ yFields: event.target.value ? [event.target.value] : [] })
                    })
                  )
                ),
                h("p", { className: "ts-help" }, T(t, "reports.field.sparkHelp"))
              ) : editor.chartType === "pie" || editor.chartType === "donut" ? h(
                "div",
                { className: "ts-span2 ts-fieldSection" },
                h(
                  "div",
                  { className: "ts-fieldGrid" },
                  h(
                    Field,
                    { label: T(t, "reports.field.pieCategory"), htmlFor: "ts-report-x" },
                    columnSelect({
                      id: "ts-report-x",
                      value: selectedX,
                      autoName: pieAutoXName,
                      onChange: (event) => updateEditor({ xField: event.target.value })
                    })
                  ),
                  h(
                    Field,
                    { label: T(t, "reports.field.pieValue"), htmlFor: "ts-report-stat-y" },
                    columnSelect({
                      id: "ts-report-stat-y",
                      value: selectedSingleValue,
                      autoName: singleValueName,
                      names: yOptionNames,
                      onChange: (event) => updateEditor({ yFields: event.target.value ? [event.target.value] : [] })
                    })
                  )
                ),
                h("p", { className: "ts-help" }, T(t, "reports.field.pieHelp"))
              ) : editor.chartType === "stat" || editor.chartType === "gauge" || editor.chartType === "tank" ? h(
                "div",
                { className: "ts-span2 ts-fieldSection" },
                h(
                  "div",
                  { className: "ts-field" },
                  h("label", { className: "ts-sublabel", htmlFor: "ts-report-stat-y" }, T(t, singleValueKey)),
                  columnSelect({
                    id: "ts-report-stat-y",
                    value: selectedSingleValue,
                    autoName: singleValueName,
                    names: yOptionNames,
                    onChange: (event) => updateEditor({ yFields: event.target.value ? [event.target.value] : [] })
                  })
                ),
                h("p", { className: "ts-help" }, T(t, "reports.field.yHelp"))
              ) : h(
                "div",
                { className: "ts-span2 ts-fieldSection" },
                h(
                  "div",
                  { className: "ts-fieldGrid" },
                  h(
                    "div",
                    null,
                    h(
                      "label",
                      { className: "ts-sublabel", htmlFor: "ts-report-x" },
                      T(t, editor.chartType === "scatter" ? "reports.field.scatterX" : "reports.field.xField")
                    ),
                    columnSelect({
                      id: "ts-report-x",
                      value: selectedX,
                      autoName: autoXName,
                      names: editor.chartType === "scatter" ? numericNames : colNames,
                      onChange: (event) => updateEditor({ xField: event.target.value })
                    })
                  ),
                  h(
                    "div",
                    null,
                    h("div", { className: "ts-sublabel" }, T(t, "reports.field.yFields")),
                    yCandidates.length === 0 ? h("p", { className: "ts-help" }, T(t, "reports.field.yNoPreview")) : h(
                      "div",
                      { className: "ts-checkGrid", role: "group", "aria-label": T(t, "reports.field.yFields") },
                      yCandidates.map(({ column }) => {
                        const checked = effectiveYNames.includes(column.name);
                        return h(
                          "label",
                          { key: column.name, className: cx("ts-checkPill", checked && "ts-checkPillOn") },
                          h("input", { type: "checkbox", checked, onChange: () => toggleY(column.name) }),
                          h("span", null, column.name)
                        );
                      })
                    )
                  )
                ),
                h("p", { className: "ts-help" }, yHelpText)
              )
            ),
            h(
              "div",
              { className: "tsFormActions tsReportFormActions" },
              h("button", { type: "button", className: "ts-btn", onClick: closeEditor, disabled: saving }, T(t, "cancel")),
              h(
                "div",
                { className: "tsFormActionRight" },
                h(
                  "button",
                  { type: "submit", className: "ts-btn ts-btnPrimary", disabled: saving || previewLoading },
                  saving ? h(Spinner) : h(Icon, { name: "check", size: 14 }),
                  T(t, saving ? "saving" : RPC_ACTIONS.REPORTS_SAVE)
                )
              )
            )
          ),
          h(
            "aside",
            { className: "tsPreviewPanel", "aria-label": T(t, "reports.previewTitle") },
            h(
              "div",
              { className: "tsPreviewHead" },
              h(
                "div",
                null,
                h("h3", { className: "tsPreviewTitle" }, T(t, "reports.previewTitle")),
                previewResult ? h(
                  "p",
                  { className: "tsPreviewMeta" },
                  T(t, "reports.previewMeta", { rows: previewResult.rowCount, ms: Math.round(previewResult.elapsedMs) }),
                  previewResult.truncated ? ` \xB7 ${T(t, "reports.previewTruncated", { rows: previewResult.rowCount })}` : ""
                ) : null
              ),
              h(
                "button",
                { type: "button", className: "ts-btn ts-btnPrimary", onClick: runPreview, disabled: previewLoading || saving },
                previewLoading ? h(Spinner) : h(Icon, { name: "play", size: 14 }),
                T(t, previewLoading ? "reports.previewing" : RPC_ACTIONS.REPORTS_PREVIEW)
              )
            ),
            stale ? h("div", { className: "tsStaleNote", role: "status" }, h(Icon, { name: "refresh", size: 13 }), T(t, "reports.previewStale")) : null,
            previewError ? h(Banner, { variant: "error" }, previewError) : null,
            !stale && previewWarnings.length > 0 ? h(
              "div",
              { className: "tsStaleNote", role: "status", "aria-label": T(t, "reports.previewWarnings") },
              h(Icon, { name: "spark", size: 13 }),
              h("div", null, previewWarnings.map((warning, index) => h("div", { key: warning.code || index }, warning.message)))
            ) : null,
            h(
              "div",
              { className: "tsPreviewBody" },
              previewLoading ? h("div", { className: "ts-dataEmpty" }, h(Spinner), h("span", null, T(t, "reports.previewing"))) : previewResult ? h(DataView, {
                result: previewResult,
                chartType: editor.chartType,
                xField: editor.xField,
                yFields: editor.yFields,
                gaugeMin: editor.gaugeMin,
                gaugeMax: editor.gaugeMax,
                gaugeWarn: editor.gaugeWarn,
                gaugeDanger: editor.gaugeDanger,
                unit: editor.unit,
                seriesField: editor.seriesField,
                severityField: editor.severityField,
                messageField: editor.messageField,
                stateField: editor.stateField,
                histogramBins: editor.histogramBins,
                t
              }) : !previewError ? h("div", { className: "ts-dataEmpty" }, h(Icon, { name: "play", size: 24 }), h("span", null, T(t, "reports.previewEmpty"))) : null
            )
          )
        )
      );
    }
    const advisorConnection = connectionById.get(advisorConnectionId) || null;
    const advisorIsTdengine = advisorConnection ? advisorConnection.kind === "tdengine" : false;
    const advisorDefaultTable = advisorIsTdengine && advisorConnection ? advisorConnection.superTable || "" : "";
    const advisorTablesLabel = T(t, advisorIsTdengine ? "reports.advisor.tablesTd" : "reports.advisor.tables");
    const advisorTableQuery = advisorTableSearch.trim().toLowerCase();
    const visibleAdvisorTables = advisorTableQuery === "" ? advisorTablesState.tables : advisorTablesState.tables.filter((name) => name.toLowerCase().includes(advisorTableQuery));
    const advisorTableLimitReached = advisorTables.length >= REPORT_ADVISOR_MAX_TABLES;
    const advisorTablePicker = h(
      "div",
      { className: "tsAdvisorTables" },
      h(
        "div",
        { className: "tsAdvisorTablesHead" },
        h("div", { className: "ts-label" }, advisorTablesLabel),
        advisorTables.length > 0 ? h("span", { className: "tsAdvisorTablesCount" }, T(t, "reports.advisor.tablesSelected", { count: advisorTables.length })) : null,
        advisorTables.length > 0 ? h("button", {
          type: "button",
          className: "ts-btn ts-btnSmall",
          onClick: () => setAdvisorTables([]),
          disabled: advisorSending
        }, T(t, "reports.advisor.tablesClear")) : null
      ),
      advisorDefaultTable && !advisorTablesState.error ? h("p", { className: "ts-help" }, T(t, "reports.advisor.superTableHint", { name: advisorDefaultTable })) : null,
      h("p", { className: "ts-help" }, T(t, advisorIsTdengine ? "reports.advisor.tablesHelpTd" : "reports.advisor.tablesHelp", { max: REPORT_ADVISOR_MAX_TABLES })),
      advisorTablesState.loading ? h(
        "div",
        { className: "tsAdvisorTablesState", role: "status" },
        h(Spinner),
        h("span", null, T(t, "reports.advisor.tablesLoading"))
      ) : advisorTablesState.error ? h("p", { className: "ts-help tsDangerText" }, T(t, "reports.advisor.tablesError", { message: advisorTablesState.error })) : advisorTablesState.tables.length === 0 ? h("p", { className: "ts-help" }, T(t, advisorIsTdengine ? "reports.advisor.tablesEmptyTd" : "reports.advisor.tablesEmpty")) : [
        advisorTablesState.tables.length > REPORT_ADVISOR_MAX_TABLES ? h("input", {
          key: "search",
          type: "search",
          className: "ts-input tsAdvisorTablesSearch",
          value: advisorTableSearch,
          disabled: advisorSending,
          placeholder: T(t, "reports.advisor.tablesSearch"),
          "aria-label": T(t, "reports.advisor.tablesSearch"),
          onChange: (event) => setAdvisorTableSearch(event.target.value)
        }) : null,
        h(
          "div",
          {
            key: "grid",
            className: "ts-checkGrid tsAdvisorTablesGrid",
            role: "group",
            "aria-label": advisorTablesLabel
          },
          visibleAdvisorTables.length === 0 ? h("p", { className: "ts-help" }, T(t, "reports.advisor.tablesNoMatch")) : visibleAdvisorTables.map((name) => {
            const checked = advisorTables.includes(name);
            const disabled = advisorSending || !checked && advisorTableLimitReached;
            return h(
              "label",
              {
                key: name,
                className: cx("ts-checkPill", checked && "ts-checkPillOn", !checked && advisorTableLimitReached && "ts-checkPillDisabled")
              },
              h("input", { type: "checkbox", checked, disabled, onChange: () => toggleAdvisorTable(name) }),
              h("span", null, name)
            );
          })
        ),
        advisorTablesState.truncated ? h("p", { key: "truncated", className: "ts-help" }, T(t, "reports.advisor.tablesTruncated", { count: advisorTablesState.tableCount })) : null
      ]
    );
    return h(
      "section",
      { className: "tsSection" },
      h(
        "div",
        { className: "tsSectionHead" },
        h(
          "div",
          null,
          h("h2", { className: "tsSectionTitle" }, T(t, "reports.title")),
          h("p", { className: "tsSectionSub" }, T(t, "reports.subtitle"))
        ),
        h(
          "div",
          { className: "tsHeadActions" },
          h("button", {
            type: "button",
            className: "ts-btn",
            onClick: openAdvisor,
            disabled: connections.length === 0 || advisorSending,
            title: T(t, "reports.advisor.hint"),
            "aria-expanded": advisorOpen
          }, h(Icon, { name: "spark", size: 14 }), T(t, "reports.advisor.action")),
          h(
            "button",
            { type: "button", className: "ts-btn", onClick: refreshList, disabled: refreshing },
            refreshing ? h(Spinner) : h(Icon, { name: "refresh", size: 14 }),
            T(t, refreshing ? "refreshing" : "refresh")
          ),
          h("button", {
            type: "button",
            className: "ts-btn ts-btnPrimary",
            onClick: openNew,
            disabled: connections.length === 0
          }, h(Icon, { name: "plus", size: 14 }), T(t, "reports.new"))
        )
      ),
      flash ? h(Banner, { variant: "success", onClose: () => setFlash(""), closeLabel: T(t, "common.close") }, flash) : null,
      listError ? h(Banner, { variant: "error", onClose: () => setListError(""), closeLabel: T(t, "common.close") }, listError) : null,
      advisorOpen ? h(
        "form",
        { className: "tsAdvisorBar", onSubmit: submitAdvisor },
        h(
          "div",
          { className: "tsAdvisorHead" },
          h("strong", null, T(t, "reports.advisor.title")),
          h("span", { className: "ts-help" }, T(t, "reports.advisor.desc"))
        ),
        advisorError ? h(Banner, { variant: "error", onClose: () => setAdvisorError(""), closeLabel: T(t, "common.close") }, advisorError) : null,
        h(
          "div",
          { className: "tsAdvisorFields" },
          h(
            Field,
            { label: T(t, "reports.advisor.connection"), htmlFor: "ts-advisor-connection" },
            h(
              "select",
              {
                id: "ts-advisor-connection",
                className: "ts-input ts-select",
                value: advisorConnectionId,
                disabled: advisorSending,
                onChange: (event) => changeAdvisorConnection(event.target.value)
              },
              connections.map((connection) => h(
                "option",
                { key: connection.id, value: connection.id },
                `${connection.name} \xB7 ${T(t, connection.kind === "tdengine" ? "conn.kind.tdengine" : "conn.kind.influxdb3")} \xB7 ${connection.database}`
              ))
            )
          ),
          h(
            Field,
            { label: T(t, "reports.advisor.note"), htmlFor: "ts-advisor-note" },
            h("input", {
              id: "ts-advisor-note",
              className: "ts-input",
              type: "text",
              value: advisorNote,
              maxLength: 200,
              disabled: advisorSending,
              placeholder: T(t, "reports.advisor.notePlaceholder"),
              onChange: (event) => setAdvisorNote(event.target.value)
            })
          )
        ),
        advisorTablePicker,
        h(
          "div",
          { className: "tsAdvisorActions" },
          h(
            "button",
            { type: "button", className: "ts-btn", onClick: closeAdvisor, disabled: advisorSending },
            T(t, "cancel")
          ),
          h(
            "button",
            { type: "submit", className: "ts-btn ts-btnPrimary", disabled: advisorSending },
            advisorSending ? h(Spinner) : h(Icon, { name: "spark", size: 14 }),
            T(t, advisorSending ? "reports.advisor.sending" : "reports.advisor.send")
          )
        )
      ) : null,
      h(ReportSuggestionsSection, {
        suggestions,
        connectionById,
        t,
        busy: suggestionBusy,
        onAccept: acceptSuggestion,
        onDismiss: dismissSuggestion,
        onClear: clearSuggestions,
        focusTick: focusSuggestionsTick
      }),
      connections.length > 0 && reports.length > 0 ? h(
        "div",
        { className: "tsFilterBar", role: "search" },
        h("input", {
          type: "search",
          className: "ts-input tsFilterSearch",
          value: search,
          placeholder: T(t, "reports.searchPlaceholder"),
          "aria-label": T(t, "reports.searchPlaceholder"),
          onChange: (event) => setSearch(event.target.value)
        }),
        h(
          "select",
          {
            className: "ts-input ts-select tsFilterSelect",
            value: filterConnectionId,
            "aria-label": T(t, "reports.filter.allConnections"),
            onChange: (event) => setFilterConnectionId(event.target.value)
          },
          h("option", { value: "" }, T(t, "reports.filter.allConnections")),
          connections.map((connection) => h("option", { key: connection.id, value: connection.id }, connection.name))
        ),
        h(
          "select",
          {
            className: "ts-input ts-select tsFilterSelect",
            value: filterChartType,
            "aria-label": T(t, "reports.filter.allChartTypes"),
            onChange: (event) => setFilterChartType(event.target.value)
          },
          h("option", { value: "" }, T(t, "reports.filter.allChartTypes")),
          CHART_TYPES.map((type) => h("option", { key: type, value: type }, T(t, `chart.${type}`)))
        ),
        h(
          "select",
          {
            className: "ts-input ts-select tsFilterSelect",
            value: sortMode,
            "aria-label": T(t, "reports.sort.label"),
            onChange: (event) => setSortMode(event.target.value)
          },
          h("option", { value: "recent" }, T(t, "reports.sort.recent")),
          h("option", { value: "name" }, T(t, "reports.sort.name"))
        ),
        h(
          "span",
          { className: "tsFilterCount", role: "status" },
          T(t, "reports.filter.count", { shown: visibleReports.length, total: reports.length })
        ),
        filtersActive ? h(
          "button",
          { type: "button", className: "ts-btn ts-btnSmall", onClick: clearFilters },
          T(t, "reports.filter.clear")
        ) : null
      ) : null,
      connections.length === 0 ? h(EmptyState, {
        icon: "database",
        title: T(t, "reports.noConnectionsTitle"),
        description: T(t, "reports.noConnectionsDesc"),
        action: h(
          "button",
          { type: "button", className: "ts-btn ts-btnPrimary", onClick: () => setActiveTab("connections") },
          h(Icon, { name: "arrowRight", size: 14 }),
          T(t, "reports.goConnections")
        )
      }) : reports.length === 0 ? h(EmptyState, {
        icon: "chart",
        title: T(t, "reports.emptyTitle"),
        description: T(t, "reports.emptyDesc"),
        action: h(
          "button",
          { type: "button", className: "ts-btn ts-btnPrimary", onClick: openNew },
          h(Icon, { name: "plus", size: 14 }),
          T(t, "reports.emptyCta")
        )
      }) : visibleReports.length === 0 ? h(EmptyState, {
        icon: "chart",
        title: T(t, "reports.filter.emptyTitle"),
        description: T(t, "reports.filter.emptyDesc"),
        action: h(
          "button",
          { type: "button", className: "ts-btn ts-btnPrimary", onClick: clearFilters },
          T(t, "reports.filter.clear")
        )
      }) : h("div", { className: "tsCardGrid tsReportGrid" }, visibleReports.map((report) => {
        const connection = connectionById.get(report.connectionId);
        const usage = reportUsageById.get(report.id) || NO_USAGE;
        const chartType = report.chartType || "line";
        const hasDescription = Boolean(report.description);
        return h(
          "article",
          {
            key: report.id,
            className: "tsCard tsReportCard",
            "data-chart-type": chartType
          },
          h(
            "div",
            { className: "tsReportHead" },
            h(
              "div",
              { className: "tsReportLead" },
              h("div", { className: "tsReportGlyph", "aria-hidden": true }, h(ReportTypeGlyph, { type: chartType })),
              h(
                "div",
                { className: "tsReportHeading" },
                h(
                  "div",
                  { className: "tsCardTitleRow" },
                  h("h3", { className: "tsCardTitle tsReportTitle", title: report.name }, report.name),
                  h("span", { className: "tsBadge tsReportBadge" }, chartTypeLabel(t, chartType))
                ),
                h("p", {
                  className: cx("tsReportDesc", !hasDescription && "tsReportDescEmpty"),
                  title: hasDescription ? report.description : void 0
                }, hasDescription ? report.description : T(t, "reports.noDescription"))
              )
            ),
            h(
              "div",
              { className: "tsCardActions tsReportActions" },
              confirmDeleteId === report.id ? h(
                React.Fragment,
                null,
                h("button", { type: "button", className: "ts-btn ts-btnDanger ts-btnSmall", onClick: () => removeReport(report.id) }, T(t, "reports.confirmDelete")),
                h("button", { type: "button", className: "ts-btn ts-btnSmall", onClick: () => setConfirmDeleteId(null) }, T(t, "cancel"))
              ) : h(
                React.Fragment,
                null,
                h(
                  "button",
                  { type: "button", className: "ts-btn ts-btnSmall tsReportEdit", onClick: () => openEdit(report) },
                  h(Icon, { name: "edit", size: 13 }),
                  T(t, "edit")
                ),
                h("button", {
                  type: "button",
                  className: "ts-iconBtn ts-iconBtnDanger tsReportDelete",
                  onClick: () => setConfirmDeleteId(report.id),
                  "aria-label": T(t, "delete"),
                  title: T(t, "delete")
                }, h(Icon, { name: "trash", size: 15 }))
              )
            )
          ),
          confirmDeleteId === report.id ? h(
            "div",
            { className: "tsDeleteNotice", role: "status" },
            usage.widgets > 0 ? T(t, "reports.deleteUsage", { dashboards: usage.dashboards, widgets: usage.widgets }) : T(t, "reports.deleteUsageNone")
          ) : null,
          h(
            "div",
            { className: "tsReportMeta" },
            h(
              "span",
              { className: cx("tsReportSource", !connection && "tsDangerText") },
              h(Icon, { name: "database", size: 13 }),
              h("span", { className: "tsConnectionName" }, connection ? connection.name : T(t, "reports.connectionMissing"))
            ),
            h("span", { className: "tsDot", "aria-hidden": true }, "\xB7"),
            h("span", { className: cx("tsReportDb", !connection && "tsDangerText") }, connection ? connection.database : "\u2014"),
            usage.dashboards > 0 ? h(
              "span",
              { className: "tsReportUsage", title: T(t, "reports.usageShort", { count: usage.dashboards }) },
              h(Icon, { name: "dashboard", size: 12 }),
              T(t, "reports.usageShort", { count: usage.dashboards })
            ) : null
          ),
          h(
            "div",
            { className: "tsSqlBlock" },
            h(
              "div",
              { className: "tsSqlBlockHead" },
              h(Icon, { name: "lock", size: 11 }),
              h("span", null, T(t, "reports.sqlReadOnly")),
              h("span", { className: "tsSqlBlockType", "aria-hidden": true }, "SQL")
            ),
            h("pre", { className: "tsSqlSnippet", tabIndex: 0, title: report.sql }, report.sql)
          )
        );
      }))
    );
  }

  // shared/dashboard-grid.js
  var GRID_COLUMNS = 12;
  var GRID_MIN_WIDTH = 3;
  var GRID_MAX_HEIGHT = 8;
  var GRID_MAX_ROWS = 1e3;
  function clampWidgetDimensions(width, height, chartType) {
    const definition = chartDefinition(chartType);
    const fallback = definition?.defaultSize || { w: 6, h: 4 };
    const requestedWidth = Number(width);
    const requestedHeight = Number(height);
    const minHeight = definition?.minHeight ?? 4;
    return {
      w: Number.isFinite(requestedWidth) ? Math.max(GRID_MIN_WIDTH, Math.min(GRID_COLUMNS, Math.floor(requestedWidth))) : fallback.w,
      h: Number.isFinite(requestedHeight) ? Math.max(minHeight, Math.min(GRID_MAX_HEIGHT, Math.floor(requestedHeight))) : fallback.h
    };
  }
  function rectanglesOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }
  function layoutHasCollision(widgets) {
    for (let left = 0; left < widgets.length; left += 1) {
      for (let right = left + 1; right < widgets.length; right += 1) {
        if (rectanglesOverlap(widgets[left], widgets[right])) return true;
      }
    }
    return false;
  }
  function sortWidgetsByPosition(widgets) {
    return [...widgets].sort((left, right) => (Number(left.y) || 0) - (Number(right.y) || 0) || (Number(left.x) || 0) - (Number(right.x) || 0));
  }
  function findFreeSlot(widgets, width, height, preferred) {
    const w = Math.max(1, Math.min(GRID_COLUMNS, Math.floor(Number(width))));
    const h2 = Math.max(1, Math.floor(Number(height)));
    if (!Number.isFinite(w) || !Number.isFinite(h2) || w < 1 || h2 < 1) return null;
    let startX = Number.isFinite(Number(preferred?.x)) ? Math.floor(Number(preferred.x)) : 0;
    let startY = Number.isFinite(Number(preferred?.y)) ? Math.max(0, Math.floor(Number(preferred.y))) : 0;
    startX = Math.max(0, Math.min(GRID_COLUMNS - w, startX));
    const fits = (x, y) => x >= 0 && x + w <= GRID_COLUMNS && y >= 0 && y + h2 <= GRID_MAX_ROWS && !widgets.some((widget) => rectanglesOverlap(widget, { x, y, w, h: h2 }));
    if (fits(startX, startY)) return { x: startX, y: startY };
    for (let y = startY; y + h2 <= GRID_MAX_ROWS; y += 1) {
      for (let x = 0; x + w <= GRID_COLUMNS; x += 1) {
        if (fits(x, y)) return { x, y };
      }
    }
    for (let y = 0; y < startY && y + h2 <= GRID_MAX_ROWS; y += 1) {
      for (let x = 0; x + w <= GRID_COLUMNS; x += 1) {
        if (fits(x, y)) return { x, y };
      }
    }
    return null;
  }
  function insertWidgetInLayout(widgets, widget, preferred) {
    const spot = findFreeSlot(widgets, widget.w, widget.h, preferred);
    if (!spot) return widgets;
    return sortWidgetsByPosition([...widgets, { ...widget, ...spot }]);
  }
  function widgetPlacementForCell(widgets, id, preferred) {
    const widget = widgets.find((item) => item.id === id);
    if (!widget || !preferred) return null;
    const others = widgets.filter((item) => item.id !== id);
    const spot = findFreeSlot(others, widget.w, widget.h, preferred);
    if (!spot || spot.x === widget.x && spot.y === widget.y) return null;
    return { x: spot.x, y: spot.y, w: widget.w, h: widget.h };
  }
  function resizeWidgetInLayout(widgets, id, width, height) {
    const target = widgets.find((widget) => widget.id === id);
    if (!target) return widgets;
    const resized = {
      ...target,
      x: Math.max(0, Math.min(GRID_COLUMNS - width, Number(target.x) || 0)),
      w: width,
      h: height
    };
    const placed = [resized];
    const byId = /* @__PURE__ */ new Map([[id, resized]]);
    const others = sortWidgetsByPosition(widgets.filter((widget) => widget.id !== id));
    for (const other of others) {
      if (placed.some((item) => rectanglesOverlap(item, other))) {
        const spot = findFreeSlot(placed, other.w, other.h, { x: other.x, y: other.y });
        const moved = spot ? { ...other, ...spot } : other;
        placed.push(moved);
        byId.set(other.id, moved);
      } else {
        placed.push(other);
        byId.set(other.id, other);
      }
    }
    return sortWidgetsByPosition(widgets.map((widget) => byId.get(widget.id) || widget));
  }
  function swapWidgetsInLayout(widgets, sourceId, targetId) {
    if (!sourceId || !targetId || sourceId === targetId) return widgets;
    const source = widgets.find((widget) => widget.id === sourceId);
    const target = widgets.find((widget) => widget.id === targetId);
    if (!source || !target) return widgets;
    const sameShape = source.w === target.w && source.h === target.h;
    let next = null;
    if (sameShape) {
      next = widgets.map((widget) => {
        if (widget.id === sourceId) return { ...widget, x: target.x, y: target.y };
        if (widget.id === targetId) return { ...widget, x: source.x, y: source.y };
        return widget;
      });
    } else if (source.h === target.h && source.y === target.y) {
      const candidate = widgets.map((widget) => {
        if (widget.id === sourceId) return { ...widget, x: target.x };
        if (widget.id === targetId) return { ...widget, x: source.x };
        return widget;
      });
      const inside = candidate.every((widget) => widget.x >= 0 && widget.x + widget.w <= GRID_COLUMNS);
      if (inside && !layoutHasCollision(candidate)) next = candidate;
    }
    if (!next) {
      next = widgets.map((widget) => {
        if (widget.id === sourceId) return { ...widget, reportId: target.reportId };
        if (widget.id === targetId) return { ...widget, reportId: source.reportId };
        return widget;
      });
    }
    return sortWidgetsByPosition(next);
  }
  function moveWidgetInLayout(widgets, id, delta) {
    const ordered = sortWidgetsByPosition(widgets);
    const index = ordered.findIndex((widget) => widget.id === id);
    const target = ordered[index + delta];
    if (index < 0 || !target) return widgets;
    return swapWidgetsInLayout(widgets, id, target.id);
  }
  function moveWidgetToCellInLayout(widgets, id, preferred) {
    const placement = widgetPlacementForCell(widgets, id, preferred);
    if (!placement) return widgets;
    return sortWidgetsByPosition(widgets.map((widget) => widget.id === id ? { ...widget, x: placement.x, y: placement.y } : widget));
  }

  // shared/dashboard-advisor.js
  var DASHBOARD_ADVISOR_SKILL_NAME = "db-dashboard-advisor";
  var DASHBOARD_ADVISOR_MAX_REPORTS = 12;

  // shared/time-range.js
  var DASHBOARD_TIME_RANGE_OPTIONS = Object.freeze(["1h", "6h", "24h", "7d", "30d"]);
  var DASHBOARD_DEFAULT_TIME_RANGE = "24h";
  var DASHBOARD_TIME_RANGE_MACROS = Object.freeze(["range", "bucket"]);
  var RANGE_SPECS = Object.freeze({
    "1h": Object.freeze({
      tdengine: "1h",
      tdengineBucket: "1m",
      influxdb3: "INTERVAL '1 hour'",
      influxdb3Bucket: "INTERVAL '1 minute'"
    }),
    "6h": Object.freeze({
      tdengine: "6h",
      tdengineBucket: "5m",
      influxdb3: "INTERVAL '6 hours'",
      influxdb3Bucket: "INTERVAL '5 minutes'"
    }),
    "24h": Object.freeze({
      tdengine: "24h",
      tdengineBucket: "1h",
      influxdb3: "INTERVAL '24 hours'",
      influxdb3Bucket: "INTERVAL '1 hour'"
    }),
    "7d": Object.freeze({
      tdengine: "7d",
      tdengineBucket: "6h",
      influxdb3: "INTERVAL '7 days'",
      influxdb3Bucket: "INTERVAL '6 hours'"
    }),
    "30d": Object.freeze({
      tdengine: "30d",
      tdengineBucket: "1d",
      influxdb3: "INTERVAL '30 days'",
      influxdb3Bucket: "INTERVAL '1 day'"
    })
  });
  function normalizeDashboardTimeRange(value, fallback = DASHBOARD_DEFAULT_TIME_RANGE) {
    const key = typeof value === "string" ? value.trim().toLowerCase() : "";
    return Object.prototype.hasOwnProperty.call(RANGE_SPECS, key) ? key : fallback;
  }

  // src/client/dashboard-logic.js
  function cloneDashboard(dashboard) {
    return JSON.parse(JSON.stringify(dashboard));
  }
  function dashboardRefreshLabel(t, seconds) {
    if (seconds >= 3600) return T(t, "dash.refreshEveryHours", { hours: seconds / 3600 });
    if (seconds >= 60) return T(t, "dash.refreshEveryMinutes", { minutes: seconds / 60 });
    return T(t, "dash.refreshEverySeconds", { seconds });
  }
  function dashboardTimeRangeLabel(t, range) {
    return T(t, `dash.timeRange.${normalizeDashboardTimeRange(range)}`);
  }
  function startDashboardPolling({
    intervalMs,
    refresh,
    onError,
    setTimer = setTimeout,
    clearTimer = clearTimeout
  }) {
    if (!Number.isFinite(intervalMs) || intervalMs <= 0 || typeof refresh !== "function") {
      return () => {
      };
    }
    let stopped = false;
    let timer = null;
    const schedule = () => {
      if (stopped) return;
      timer = setTimer(run, intervalMs);
    };
    const run = async () => {
      if (stopped) return;
      timer = null;
      try {
        await refresh();
      } catch (error) {
        if (!stopped && typeof onError === "function") {
          try {
            onError(error);
          } catch {
          }
        }
      } finally {
        schedule();
      }
    };
    schedule();
    return () => {
      stopped = true;
      if (timer !== null) {
        clearTimer(timer);
        timer = null;
      }
    };
  }
  function dashboardRefreshMode(sourceChanged, hasResult) {
    return !sourceChanged && hasResult ? "refresh" : "loading";
  }
  function newWidgetId() {
    return randomId("w");
  }
  function newWidgetForReport(report) {
    const { w, h: h2 } = clampWidgetDimensions(void 0, void 0, report.chartType);
    return { id: newWidgetId(), reportId: report.id, x: 0, y: 0, w, h: h2 };
  }
  function advisorReportScope(reportIds) {
    if (!Array.isArray(reportIds)) return [];
    const seen = /* @__PURE__ */ new Set();
    const scope = [];
    for (const value of reportIds) {
      if (typeof value !== "string") continue;
      const id = value.trim();
      if (id === "" || seen.has(id)) continue;
      seen.add(id);
      scope.push(id);
      if (scope.length >= DASHBOARD_ADVISOR_MAX_REPORTS) break;
    }
    return scope;
  }
  function dashboardAdvisorPrompt(reports, reportIds, note, t) {
    const base = T(t, "dash.advisor.prompt", { skill: DASHBOARD_ADVISOR_SKILL_NAME });
    const byId = new Map((Array.isArray(reports) ? reports : []).map((report) => [report.id, report]));
    const scope = advisorReportScope(reportIds).map((id) => {
      const report = byId.get(id);
      return report ? `\u300C${report.name}\u300D(id ${id})` : id;
    });
    const scoped = scope.length > 0 ? ` ${T(t, "dash.advisor.promptReports", { reports: scope.join(T(t, "dash.advisor.reportsSeparator")) })}` : "";
    const trimmed = typeof note === "string" ? note.trim() : "";
    const noted = trimmed ? ` ${T(t, "dash.advisor.promptNote", { note: trimmed })}` : "";
    return `${base}${scoped}${noted}`;
  }

  // shared/dashboard-template.js
  var DASHBOARD_TEMPLATE_FORMAT = "dsh-database-studio.dashboard-template";
  var DASHBOARD_TEMPLATE_VERSION = 1;
  var DASHBOARD_TEMPLATE_MAX_CONNECTIONS = 20;
  var DASHBOARD_TEMPLATE_MAX_REPORTS = 50;
  var DASHBOARD_TEMPLATE_MAX_WIDGETS = 50;
  var DASHBOARD_TEMPLATE_MAX_TEXT = 1e6;
  var REPORT_TEXT_FIELDS = Object.freeze([
    ["description", 500],
    ["xField", 256],
    ["unit", 20],
    ["seriesField", 256],
    ["severityField", 256],
    ["messageField", 256],
    ["stateField", 256]
  ]);
  var REPORT_NUMBER_FIELDS = Object.freeze([
    "gaugeMin",
    "gaugeMax",
    "gaugeWarn",
    "gaugeDanger",
    "histogramBins"
  ]);
  function isRecord(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }
  function optionalText(value, max) {
    return typeof value === "string" ? value.trim().slice(0, max) : "";
  }
  function normalized(value) {
    return typeof value === "string" ? value.trim().toLowerCase() : "";
  }
  function readDashboardTemplate(input) {
    let value = input;
    if (typeof input === "string") {
      if (input.length > DASHBOARD_TEMPLATE_MAX_TEXT) return { ok: false, code: "template-too-large" };
      try {
        value = JSON.parse(input);
      } catch {
        return { ok: false, code: "template-json" };
      }
    }
    if (!isRecord(value)) return { ok: false, code: "template-shape" };
    if (value.format !== DASHBOARD_TEMPLATE_FORMAT) return { ok: false, code: "template-format" };
    if (value.version !== DASHBOARD_TEMPLATE_VERSION) return { ok: false, code: "template-version" };
    if (!Array.isArray(value.connections) || !Array.isArray(value.reports) || !isRecord(value.dashboard)) {
      return { ok: false, code: "template-shape" };
    }
    const rawWidgets = value.dashboard.widgets;
    if (!Array.isArray(rawWidgets)) return { ok: false, code: "template-shape" };
    if (value.connections.length > DASHBOARD_TEMPLATE_MAX_CONNECTIONS || value.reports.length > DASHBOARD_TEMPLATE_MAX_REPORTS || rawWidgets.length > DASHBOARD_TEMPLATE_MAX_WIDGETS) {
      return { ok: false, code: "template-too-large" };
    }
    const connections = [];
    const connectionIds = /* @__PURE__ */ new Set();
    for (const raw of value.connections) {
      if (!isRecord(raw) || typeof raw.id !== "string" || raw.id.trim() === "") {
        return { ok: false, code: "template-shape" };
      }
      const id = raw.id.trim();
      if (id.length > 100 || connectionIds.has(id)) return { ok: false, code: "template-shape", ref: id };
      const kind = optionalText(raw.kind, 40);
      const database = optionalText(raw.database, 200);
      if (kind === "" || database === "") return { ok: false, code: "template-shape", ref: id };
      connectionIds.add(id);
      connections.push({
        id,
        name: optionalText(raw.name, 100),
        kind,
        database,
        superTable: optionalText(raw.superTable, 256)
      });
    }
    const reports = [];
    const reportIds = /* @__PURE__ */ new Set();
    for (const raw of value.reports) {
      if (!isRecord(raw) || typeof raw.id !== "string" || raw.id.trim() === "") {
        return { ok: false, code: "template-shape" };
      }
      const id = raw.id.trim();
      if (id.length > 100 || reportIds.has(id)) return { ok: false, code: "template-shape", ref: id };
      const connectionId = optionalText(raw.connectionId, 100);
      if (!connectionIds.has(connectionId)) {
        return { ok: false, code: "template-connection-missing", ref: connectionId || id };
      }
      if (typeof raw.name !== "string" || typeof raw.sql !== "string") {
        return { ok: false, code: "template-shape", ref: id };
      }
      if (raw.chartType !== void 0 && typeof raw.chartType !== "string") {
        return { ok: false, code: "template-shape", ref: id };
      }
      if (raw.yFields !== void 0 && (!Array.isArray(raw.yFields) || raw.yFields.some((field) => typeof field !== "string"))) {
        return { ok: false, code: "template-shape", ref: id };
      }
      reportIds.add(id);
      const report = {
        id,
        name: raw.name.trim().slice(0, 100),
        connectionId,
        sql: raw.sql.slice(0, 2e4),
        chartType: raw.chartType === void 0 ? "line" : raw.chartType,
        yFields: raw.yFields === void 0 ? [] : raw.yFields.map((field) => field.slice(0, 256))
      };
      for (const [field, max] of REPORT_TEXT_FIELDS) report[field] = optionalText(raw[field], max);
      for (const field of REPORT_NUMBER_FIELDS) {
        if (raw[field] === void 0) {
          report[field] = void 0;
        } else if (raw[field] === null || typeof raw[field] === "number" || typeof raw[field] === "string") {
          report[field] = raw[field];
        } else {
          return { ok: false, code: "template-shape", ref: id };
        }
      }
      reports.push(report);
    }
    const widgets = [];
    const widgetIds = /* @__PURE__ */ new Set();
    for (const raw of rawWidgets) {
      if (!isRecord(raw) || typeof raw.reportId !== "string") return { ok: false, code: "template-shape" };
      const reportId = raw.reportId.trim();
      if (!reportIds.has(reportId)) return { ok: false, code: "template-report-missing", ref: reportId };
      let id = optionalText(raw.id, 100);
      if (id === "" || widgetIds.has(id)) id = "";
      else widgetIds.add(id);
      const widget = { id, reportId };
      for (const field of ["x", "y", "w", "h"]) {
        if (raw[field] === void 0) continue;
        if (raw[field] === null) continue;
        if (!Number.isFinite(Number(raw[field]))) {
          return { ok: false, code: "template-shape", ref: reportId };
        }
        widget[field] = Number(raw[field]);
      }
      widgets.push(widget);
    }
    const refreshIntervalSec = value.dashboard.refreshIntervalSec;
    if (refreshIntervalSec !== void 0 && refreshIntervalSec !== null && typeof refreshIntervalSec !== "number" && typeof refreshIntervalSec !== "string") {
      return { ok: false, code: "template-shape" };
    }
    const timeRange = value.dashboard.timeRange;
    if (timeRange !== void 0 && timeRange !== null && typeof timeRange !== "string") {
      return { ok: false, code: "template-shape" };
    }
    return {
      ok: true,
      template: {
        format: DASHBOARD_TEMPLATE_FORMAT,
        version: DASHBOARD_TEMPLATE_VERSION,
        readOnly: true,
        connections,
        reports,
        dashboard: {
          name: optionalText(value.dashboard.name, 100),
          description: optionalText(value.dashboard.description, 500),
          theme: optionalText(value.dashboard.theme, 40) || "classic",
          themeAccent: optionalText(value.dashboard.themeAccent, 40),
          themePalette: optionalText(value.dashboard.themePalette, 40),
          refreshIntervalSec: refreshIntervalSec ?? void 0,
          timeRange: timeRange ?? void 0,
          widgets
        }
      }
    };
  }
  function suggestConnectionMapping(placeholders, connections) {
    const mapping = {};
    const list = Array.isArray(placeholders) ? placeholders : [];
    const locals = (Array.isArray(connections) ? connections : []).filter((connection) => connection && typeof connection.id === "string");
    for (const placeholder of list) {
      if (!placeholder || typeof placeholder.id !== "string") continue;
      const id = placeholder.id.trim();
      if (id === "") continue;
      const kind = normalized(placeholder.kind);
      const database = normalized(placeholder.database);
      const superTable = normalized(placeholder.superTable);
      const name = normalized(placeholder.name);
      const sameKind = locals.filter((connection) => normalized(connection.kind) === kind);
      const suggestion = sameKind.find((connection) => normalized(connection.database) === database && normalized(connection.superTable) === superTable) || sameKind.find((connection) => normalized(connection.database) === database) || (name === "" ? void 0 : sameKind.find((connection) => normalized(connection.name) === name)) || (sameKind.length === 1 ? sameKind[0] : void 0);
      mapping[id] = suggestion ? suggestion.id : "";
    }
    return mapping;
  }

  // src/client/dashboard-template-logic.js
  var TEMPLATE_ERROR_KEYS = Object.freeze({
    "template-json": "dash.template.errors.templateJson",
    "template-shape": "dash.template.errors.templateShape",
    "template-format": "dash.template.errors.templateFormat",
    "template-version": "dash.template.errors.templateVersion",
    "template-too-large": "dash.template.errors.templateTooLarge",
    "template-connection-missing": "dash.template.errors.templateConnectionMissing",
    "template-report-missing": "dash.template.errors.templateReportMissing"
  });
  var THEME_KEYS = Object.freeze({
    classic: "dash.themeClassic",
    custom: "dash.themeCustom",
    cockpit: "dash.themeCockpit",
    "cockpit-frost": "dash.themeCockpitFrost",
    "cockpit-deep": "dash.themeCockpitDeep",
    "cockpit-mist": "dash.themeCockpitMist",
    "cockpit-galaxy": "dash.themeCockpitGalaxy",
    sea: "dash.themePreset.sea",
    forest: "dash.themePreset.forest",
    amber: "dash.themePreset.amber",
    violet: "dash.themePreset.violet"
  });
  var ILLEGAL_FILENAME_CHARS = /* @__PURE__ */ new Set([
    "/",
    ":",
    "*",
    "?",
    '"',
    "<",
    ">",
    "|",
    String.fromCharCode(92)
  ]);
  function templateFileName(name) {
    const raw = typeof name === "string" ? name.trim() : "";
    let safe = "";
    for (const char of raw) {
      const code = char.charCodeAt(0);
      safe += code < 32 || code === 127 || ILLEGAL_FILENAME_CHARS.has(char) ? "-" : char;
    }
    safe = safe.replace(/-+/g, "-").replace(/^[\s.-]+|[\s.-]+$/g, "").slice(0, 80);
    return `${safe || "dashboard"}.dashboard-template.json`;
  }
  function templateChartLabel(t, chartType) {
    return CHART_TYPES.includes(chartType) ? T(t, `chart.${chartType}`) : String(chartType || "");
  }
  function templateThemeLabel(t, theme) {
    const key = THEME_KEYS[theme];
    return key ? T(t, key) : String(theme || "");
  }
  function templateErrorMessage(t, code) {
    return T(t, TEMPLATE_ERROR_KEYS[code] || "dash.template.errors.templateShape");
  }
  function templateMappingReady(template, mapping) {
    if (!template || !Array.isArray(template.connections)) return false;
    const values = mapping && typeof mapping === "object" ? mapping : {};
    return template.connections.every((placeholder) => typeof placeholder?.id === "string" && typeof values[placeholder.id] === "string" && values[placeholder.id] !== "");
  }

  // src/client/dashboard-widget.js
  function WidgetData({ report, refreshNonce, refreshIntervalMs = 0, timeRange, t, theme }) {
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [retryNonce, setRetryNonce] = useState(0);
    const [pollNonce, setPollNonce] = useState(0);
    const yKey = Array.isArray(report.yFields) ? report.yFields.join("\0") : "";
    const activeTimeRange = normalizeDashboardTimeRange(timeRange);
    const sourceKey = JSON.stringify([
      report.id,
      report.sql,
      report.connectionId,
      report.chartType,
      report.xField,
      yKey,
      activeTimeRange
    ]);
    const sourceKeyRef = useRef(null);
    useEffect(() => {
      let alive = true;
      const controller = new AbortController();
      const sourceChanged = sourceKeyRef.current !== sourceKey;
      sourceKeyRef.current = sourceKey;
      if (sourceChanged) {
        setResult(null);
        setRefreshing(false);
      }
      if (dashboardRefreshMode(sourceChanged, result !== null) === "loading") {
        setLoading(true);
        setError("");
      } else {
        setRefreshing(true);
      }
      callApi(RPC_ACTIONS.REPORTS_RUN, { id: report.id, timeRange: activeTimeRange }, { signal: controller.signal }).then((value) => {
        if (!alive || controller.signal.aborted) return;
        setResult(value);
        setError("");
      }).catch((err) => {
        if (!alive || controller.signal.aborted) return;
        setError(errorMessage(err));
      }).finally(() => {
        if (alive && !controller.signal.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      });
      return () => {
        alive = false;
        controller.abort();
      };
    }, [sourceKey, refreshNonce, retryNonce, pollNonce]);
    useEffect(() => {
      if (!refreshIntervalMs || refreshIntervalMs <= 0 || loading || refreshing) return void 0;
      return startDashboardPolling({
        intervalMs: refreshIntervalMs,
        refresh: async () => {
          setPollNonce((value) => value + 1);
        }
      });
    }, [
      refreshIntervalMs,
      loading,
      refreshing,
      report.id,
      report.sql,
      report.connectionId,
      report.chartType,
      report.xField,
      yKey,
      activeTimeRange,
      refreshNonce,
      retryNonce
    ]);
    if (result === null) {
      if (error) {
        return h(
          "div",
          { className: "tsWidgetError", role: "alert" },
          h(Icon, { name: "close", size: 16 }),
          h("p", null, error),
          h(
            "button",
            { type: "button", className: "ts-btn ts-btnSmall", onClick: () => setRetryNonce((value) => value + 1) },
            h(Icon, { name: "refresh", size: 13 }),
            T(t, "chart.retry")
          )
        );
      }
      return h("div", { className: "ts-dataEmpty" }, h(Spinner), h("span", null, T(t, "chart.loading")));
    }
    return h(
      "div",
      { className: "tsWidgetData", "aria-busy": refreshing ? "true" : void 0 },
      error ? h(
        "div",
        { className: "tsWidgetRefreshError", role: "alert", title: error },
        h(Icon, { name: "close", size: 12 }),
        h("span", { className: "tsWidgetRefreshErrorText" }, T(t, "chart.refreshFailed", { message: error })),
        h("button", {
          type: "button",
          className: "ts-iconBtn tsWidgetRefreshRetry",
          "aria-label": T(t, "chart.retry"),
          title: T(t, "chart.retry"),
          onClick: () => setRetryNonce((value) => value + 1)
        }, h(Icon, { name: "refresh", size: 12 }))
      ) : null,
      h(DataView, {
        result,
        chartType: report.chartType || "line",
        xField: report.xField || "",
        yFields: Array.isArray(report.yFields) ? report.yFields : [],
        t,
        cockpit: theme === "cockpit",
        gaugeMin: report.gaugeMin,
        gaugeMax: report.gaugeMax,
        gaugeWarn: report.gaugeWarn,
        gaugeDanger: report.gaugeDanger,
        unit: report.unit,
        seriesField: report.seriesField || "",
        severityField: report.severityField || "",
        messageField: report.messageField || "",
        stateField: report.stateField || "",
        histogramBins: report.histogramBins
      })
    );
  }
  function DashboardWidgetCard({
    widget,
    report,
    editing,
    t,
    canvasRef,
    refreshNonce,
    refreshIntervalMs,
    timeRange,
    theme,
    onResize,
    onRemove,
    onMove,
    onWidgetPointerDown,
    dragging,
    dropTarget
  }) {
    const resizeRef = useRef(null);
    const minHeight = report && report.chartType === "stat" ? 2 : 4;
    const widgetBody = useMemo(
      () => report ? h(WidgetData, { report, refreshNonce, refreshIntervalMs, timeRange, t, theme }) : null,
      [report, refreshNonce, refreshIntervalMs, timeRange, t, theme]
    );
    if (!report) {
      return h(
        "article",
        {
          className: cx("tsWidget", "tsWidgetMissing"),
          "data-widget-id": widget.id,
          style: {
            gridColumn: `${(Number(widget.x) || 0) + 1} / span ${widget.w}`,
            gridRow: `${(Number(widget.y) || 0) + 1} / span ${widget.h}`
          }
        },
        h(
          "header",
          { className: "tsWidgetHead" },
          h("div", { className: "tsWidgetTitle tsDangerText" }, T(t, "dash.widgetMissingReport")),
          editing ? h("button", {
            type: "button",
            className: "ts-iconBtn ts-iconBtnDanger",
            "aria-label": T(t, "dash.remove"),
            title: T(t, "dash.remove"),
            onClick: () => onRemove(widget.id)
          }, h(Icon, { name: "trash", size: 15 })) : null
        )
      );
    }
    const beginResize = (event) => {
      if (!editing || event.pointerType === "mouse" && event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.currentTarget && typeof event.currentTarget.focus === "function") {
        try {
          event.currentTarget.focus({ preventScroll: true });
        } catch {
        }
      }
      if (event.currentTarget.setPointerCapture) {
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
        }
      }
      resizeRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startW: widget.w,
        startH: widget.h,
        lastW: widget.w,
        lastH: widget.h
      };
    };
    const moveResize = (event) => {
      const state = resizeRef.current;
      if (!state || state.pointerId !== event.pointerId) return;
      event.preventDefault();
      const grid = canvasRef.current ? canvasRef.current.querySelector(".tsDashGrid") : null;
      const gridWidth = grid ? grid.clientWidth : 600;
      const columnWidth = Math.max(1, gridWidth / 12);
      const nextW = Math.max(3, Math.min(12, Math.round(state.startW + (event.clientX - state.startX) / columnWidth)));
      const nextH = Math.max(minHeight, Math.min(8, Math.round(state.startH + (event.clientY - state.startY) / (DASH_ROW_HEIGHT + DASH_GAP))));
      if (nextW === state.lastW && nextH === state.lastH) return;
      state.lastW = nextW;
      state.lastH = nextH;
      onResize(widget.id, nextW, nextH);
    };
    const finishResize = (event) => {
      const state = resizeRef.current;
      if (!state || state.pointerId !== event.pointerId) return;
      resizeRef.current = null;
      if (event.currentTarget.releasePointerCapture) {
        try {
          event.currentTarget.releasePointerCapture(event.pointerId);
        } catch {
        }
      }
    };
    const resizeByKey = (event) => {
      if (!editing) return;
      let nextW = widget.w;
      let nextH = widget.h;
      if (event.key === "ArrowLeft") nextW = Math.max(3, widget.w - 1);
      else if (event.key === "ArrowRight") nextW = Math.min(12, widget.w + 1);
      else if (event.key === "ArrowDown") nextH = Math.min(8, widget.h + 1);
      else if (event.key === "ArrowUp") nextH = Math.max(minHeight, widget.h - 1);
      else return;
      event.preventDefault();
      if (nextW !== widget.w || nextH !== widget.h) onResize(widget.id, nextW, nextH);
    };
    const handleHandleKeyDown = (event) => {
      if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        onMove(widget.id, -1);
      } else if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault();
        onMove(widget.id, 1);
      }
    };
    return h(
      "article",
      {
        className: cx(
          "tsWidget",
          editing && "tsWidgetEditing",
          dragging && "tsWidgetDragging",
          dropTarget && "tsWidgetDropTarget"
        ),
        "data-widget-id": widget.id,
        "data-chart-type": report.chartType || "line",
        onPointerDown: editing ? (event) => onWidgetPointerDown(widget.id, event) : void 0,
        style: {
          gridColumn: `${(Number(widget.x) || 0) + 1} / span ${widget.w}`,
          gridRow: `${(Number(widget.y) || 0) + 1} / span ${widget.h}`
        }
      },
      dropTarget ? h("span", { className: "tsWidgetDropBadge" }, T(t, "dash.swapShort")) : null,
      h(
        "header",
        { className: "tsWidgetHead" },
        editing ? h("span", {
          className: "tsDragHandle",
          role: "button",
          tabIndex: 0,
          "aria-label": T(t, "dash.dragHandleA11y"),
          "aria-keyshortcuts": "ArrowLeft ArrowRight ArrowUp ArrowDown",
          title: T(t, "dash.dragHandleA11y"),
          onKeyDown: handleHandleKeyDown
        }, h(GripIcon)) : null,
        h("div", { className: "tsWidgetTitle", title: report.name }, report.name),
        editing ? h("button", {
          type: "button",
          className: "ts-iconBtn ts-iconBtnDanger",
          "aria-label": T(t, "dash.remove"),
          title: T(t, "dash.remove"),
          onClick: () => onRemove(widget.id)
        }, h(Icon, { name: "trash", size: 15 })) : null
      ),
      h("div", { className: "tsWidgetBody" }, widgetBody),
      editing ? h("button", {
        type: "button",
        className: "tsResizeHandle",
        "aria-label": T(t, "dash.resizeA11y"),
        "aria-keyshortcuts": "ArrowLeft ArrowRight ArrowUp ArrowDown",
        title: T(t, "dash.resizeA11y"),
        onPointerDown: beginResize,
        onPointerMove: moveResize,
        onPointerUp: finishResize,
        onPointerCancel: finishResize,
        onKeyDown: resizeByKey
      }, h(Icon, { name: "resize", size: 15 })) : null
    );
  }

  // src/client/dashboard-suggestions.js
  function suggestionThemeLabel(t, theme) {
    if (theme === "classic" || !theme) return T(t, "dash.themeClassic");
    if (theme === "custom") return T(t, "dash.themeCustom");
    if (DASHBOARD_COCKPIT_LABEL_KEYS[theme]) return T(t, DASHBOARD_COCKPIT_LABEL_KEYS[theme]);
    if (["sea", "forest", "amber", "violet"].includes(theme)) return T(t, `dash.themePreset.${theme}`);
    return theme;
  }
  function SuggestionWidgetPreview({ widget, report, timeRange, t, theme }) {
    const span = Math.max(3, Math.min(12, Number(widget.w) || 6));
    if (!report) {
      return h("div", {
        className: "tsDashSuggestWidget tsWidgetMissing",
        style: { gridColumn: `span ${span}` }
      }, h(
        "div",
        { className: "tsDashSuggestWidgetHead" },
        h("span", { className: "tsDashSuggestWidgetTitle tsDangerText" }, T(t, "dash.widgetMissingReport"))
      ));
    }
    const chartType = report.chartType || "line";
    return h(
      "div",
      {
        className: "tsDashSuggestWidget",
        "data-chart-type": chartType,
        style: { gridColumn: `span ${span}` }
      },
      h(
        "div",
        { className: "tsDashSuggestWidgetHead" },
        h("span", { className: "tsDashSuggestWidgetTitle", title: report.name }, report.name),
        h("span", { className: "tsBadge" }, chartTypeLabel(t, chartType))
      ),
      h(
        "div",
        { className: "tsDashSuggestWidgetBody" },
        h(WidgetData, { report, refreshNonce: 0, refreshIntervalMs: 0, timeRange, t, theme })
      )
    );
  }
  function DashboardSuggestionCard({ suggestion, reportById, t, busy, onAccept, onDismiss }) {
    const widgets = sortWidgetsByPosition(Array.isArray(suggestion.widgets) ? suggestion.widgets : []);
    const theme = suggestion.theme || "classic";
    const refreshSeconds = normalizeDashboardRefreshInterval(suggestion.refreshIntervalSec);
    const timeRange = normalizeDashboardTimeRange(suggestion.timeRange);
    const description = suggestion.description || "";
    const cardRef = useRef(null);
    const visible = useInView(cardRef);
    return h(
      "article",
      { ref: cardRef, className: "tsCard tsReportCard tsSuggestionCard tsDashSuggestionCard", "data-chart-type": theme },
      h(
        "div",
        { className: "tsReportHead" },
        h(
          "div",
          { className: "tsReportLead" },
          h("div", { className: "tsReportGlyph", "aria-hidden": true }, h(Icon, { name: "dashboard", size: 18 })),
          h(
            "div",
            { className: "tsReportHeading" },
            h(
              "div",
              { className: "tsCardTitleRow" },
              h("h3", { className: "tsCardTitle tsReportTitle", title: suggestion.name }, suggestion.name),
              h("span", { className: "tsBadge tsReportBadge" }, suggestionThemeLabel(t, theme))
            ),
            h("p", {
              className: cx("tsReportDesc", !description && "tsReportDescEmpty"),
              title: description || void 0
            }, description || T(t, "reports.noDescription"))
          )
        ),
        h(
          "div",
          { className: "tsCardActions tsReportActions" },
          h("button", {
            type: "button",
            className: "ts-btn ts-btnPrimary ts-btnSmall",
            disabled: busy,
            onClick: () => onAccept(suggestion)
          }, h(Icon, { name: "check", size: 13 }), T(t, "dash.suggestions.accept")),
          h("button", {
            type: "button",
            className: "ts-btn ts-btnSmall",
            disabled: busy,
            onClick: () => onDismiss(suggestion)
          }, T(t, "dash.suggestions.dismiss"))
        )
      ),
      h(
        "div",
        { className: "tsReportMeta" },
        h("span", { className: "tsReportDb" }, T(t, "dash.suggestions.widgetCount", { count: widgets.length })),
        h("span", { className: "tsDot", "aria-hidden": true }, "\xB7"),
        h("span", { className: "tsReportDb" }, refreshSeconds > 0 ? T(t, "dash.suggestions.refreshInterval", { interval: dashboardRefreshLabel(t, refreshSeconds) }) : T(t, "dash.suggestions.noRefresh")),
        h("span", { className: "tsDot", "aria-hidden": true }, "\xB7"),
        h("span", { className: "tsReportDb" }, T(t, "dash.suggestions.timeRange", {
          range: dashboardTimeRangeLabel(t, timeRange)
        })),
        h("span", { className: "tsBadge tsSuggestionTag" }, T(t, "dash.suggestions.pendingTag"))
      ),
      h(
        "div",
        { className: "tsDashSuggestPreview", "aria-label": T(t, "dash.suggestions.previewAria") },
        visible ? widgets.map((widget) => h(SuggestionWidgetPreview, {
          key: widget.id || widget.reportId,
          widget,
          report: reportById.get(widget.reportId),
          timeRange,
          t,
          theme
        })) : h(
          "div",
          { className: "tsDashSuggestWidgetPlaceholder ts-dataEmpty", role: "status" },
          h(Spinner),
          h("span", null, T(t, "chart.loading"))
        )
      )
    );
  }
  function DashboardSuggestionsSection({
    suggestions,
    reportById,
    t,
    busy,
    onAccept,
    onDismiss,
    onClear,
    focusTick = 0
  }) {
    if (!Array.isArray(suggestions) || suggestions.length === 0) return null;
    return h(DashboardSuggestionsContent, {
      suggestions,
      reportById,
      t,
      busy,
      onAccept,
      onDismiss,
      onClear,
      focusTick
    });
  }
  function DashboardSuggestionsContent({
    suggestions,
    reportById,
    t,
    busy,
    onAccept,
    onDismiss,
    onClear,
    focusTick
  }) {
    const sectionRef = useRef(null);
    const [highlighted, setHighlighted] = useState(false);
    useEffect(() => {
      if (!focusTick) return void 0;
      let cancelled = false;
      let highlightTimer;
      requestFrame(() => {
        if (cancelled) return;
        const element = sectionRef.current;
        if (!element) return;
        if (typeof element.scrollIntoView === "function") {
          try {
            element.scrollIntoView({ block: "start", behavior: "smooth" });
          } catch {
            element.scrollIntoView();
          }
        }
        if (typeof element.focus === "function") {
          try {
            element.focus({ preventScroll: true });
          } catch {
            element.focus();
          }
        }
        setHighlighted(true);
        highlightTimer = setTimeout(() => {
          if (!cancelled) setHighlighted(false);
        }, 1800);
      });
      return () => {
        cancelled = true;
        if (highlightTimer) clearTimeout(highlightTimer);
      };
    }, [focusTick]);
    return h(
      "section",
      {
        id: "ts-dashboard-suggestions",
        ref: sectionRef,
        tabIndex: -1,
        className: cx("tsSuggestionSection", highlighted && "tsSuggestionSectionFocus"),
        "aria-label": T(t, "dash.suggestions.title")
      },
      h(
        "div",
        { className: "tsSuggestionHead" },
        h(
          "div",
          { className: "tsSuggestionHeading" },
          h(
            "h3",
            { className: "tsSuggestionTitle" },
            h(Icon, { name: "spark", size: 15 }),
            T(t, "dash.suggestions.title"),
            h("span", { className: "tsBadge tsSuggestionCount" }, suggestions.length)
          ),
          h("p", { className: "tsSuggestionHelp" }, T(t, "dash.suggestions.help"))
        ),
        h("button", {
          type: "button",
          className: "ts-btn ts-btnSmall",
          onClick: onClear,
          disabled: busy
        }, h(Icon, { name: "trash", size: 13 }), T(t, "dash.suggestions.clear"))
      ),
      h("div", { className: "tsSuggestionList" }, suggestions.map((suggestion) => h(DashboardSuggestionCard, {
        key: suggestion.id,
        suggestion,
        reportById,
        t,
        busy,
        onAccept,
        onDismiss
      })))
    );
  }

  // src/client/dashboard.js
  function CockpitHero({ name, description, connections, t }) {
    const [now, setNow] = useState(() => /* @__PURE__ */ new Date());
    useEffect(() => {
      const timer = setInterval(() => setNow(/* @__PURE__ */ new Date()), 1e3);
      return () => clearInterval(timer);
    }, []);
    const source = connections.find((connection) => connection.kind === "tdengine") || connections[0];
    const sourceLabel = source ? `${source.kind === "tdengine" ? "TDengine" : source.kind === "influxdb3" ? "InfluxDB 3" : source.kind} \xB7 ${source.database || "\u2014"}` : "";
    const timeText = now.toLocaleTimeString(void 0, { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" });
    const dateText = now.toLocaleDateString(void 0, { year: "numeric", month: "2-digit", day: "2-digit", weekday: "short" });
    return h(
      "section",
      { className: "tsCockpitHero" },
      h(
        "div",
        { className: "tsCockpitHeroMain" },
        h("div", { className: "tsCockpitKicker" }, "IOT \xB7 COMMAND CENTER"),
        h("h2", { className: "tsCockpitTitle" }, name),
        description ? h("p", { className: "tsCockpitSubtitle" }, description) : null
      ),
      h(
        "div",
        { className: "tsCockpitTelemetry" },
        source ? h(
          "div",
          { className: "tsCockpitMeta" },
          h("span", { className: "tsCockpitMetaLabel" }, T(t, "cockpit.source")),
          h("strong", { className: "tsCockpitMetaValue" }, sourceLabel)
        ) : null,
        h(
          "div",
          { className: "tsCockpitClockWrap" },
          h("span", { className: "tsCockpitClock" }, timeText),
          h("span", { className: "tsCockpitDate" }, dateText)
        ),
        h(
          "div",
          { className: "tsCockpitLive" },
          h("span", { className: "tsCockpitPulse", "aria-hidden": true }),
          h("span", null, T(t, "cockpit.live"))
        )
      )
    );
  }
  function DashboardsView({
    data,
    onRefresh,
    t,
    setLeaveGuard,
    setActiveTab,
    setPageCockpit,
    focusDashboardSuggestionsTick
  }) {
    const dashboards = data.dashboards;
    const reports = data.reports;
    const connections = data.connections;
    const dashboardSuggestions = Array.isArray(data.dashboardSuggestions) ? data.dashboardSuggestions : [];
    const reportById = useMemo(() => new Map(reports.map((report) => [report.id, report])), [reports]);
    const connectionById = useMemo(() => new Map(connections.map((connection) => [connection.id, connection])), [connections]);
    const [paletteQuery, setPaletteQuery] = useState("");
    const paletteReports = useMemo(
      () => filterReports(reports, { query: paletteQuery, connectionById }),
      [reports, paletteQuery, connectionById]
    );
    const [selectedId, setSelectedId] = useState(dashboards.length > 0 ? dashboards[0].id : null);
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(null);
    const baselineRef = useRef("");
    const [error, setError] = useState("");
    const [flash, setFlash] = useState("");
    const [saving, setSaving] = useState(false);
    const [newOpen, setNewOpen] = useState(false);
    const [newName, setNewName] = useState("");
    const [newError, setNewError] = useState("");
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [dragInfo, setDragInfo] = useState(null);
    const [dropActive, setDropActive] = useState(false);
    const [dropPreview, setDropPreview] = useState(null);
    const [dropTargetId, setDropTargetId] = useState(null);
    const [refreshNonce, setRefreshNonce] = useState(0);
    const [refreshing, setRefreshing] = useState(false);
    const [viewTimeRange, setViewTimeRange] = useState(null);
    const [advisorOpen, setAdvisorOpen] = useState(false);
    const [advisorReportIds, setAdvisorReportIds] = useState([]);
    const [advisorReportSearch, setAdvisorReportSearch] = useState("");
    const [advisorNote, setAdvisorNote] = useState("");
    const [advisorSending, setAdvisorSending] = useState(false);
    const [advisorError, setAdvisorError] = useState("");
    const [suggestionBusy, setSuggestionBusy] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [templateOpen, setTemplateOpen] = useState(false);
    const [templateText, setTemplateText] = useState("");
    const [templateParsed, setTemplateParsed] = useState(null);
    const [templateMapping, setTemplateMapping] = useState({});
    const [templateName, setTemplateName] = useState("");
    const [templateError, setTemplateError] = useState("");
    const [templateImporting, setTemplateImporting] = useState(false);
    const canvasRef = useRef(null);
    const pointerDragRef = useRef(null);
    const refreshInFlightRef = useRef(false);
    const current = dashboards.find((dashboard) => dashboard.id === selectedId) || null;
    const currentRefreshInterval = current ? normalizeDashboardRefreshInterval(current.refreshIntervalSec) : 0;
    const configuredTimeRange = current ? normalizeDashboardTimeRange(current.timeRange) : DASHBOARD_DEFAULT_TIME_RANGE;
    const activeTimeRange = editing && draft ? normalizeDashboardTimeRange(draft.timeRange) : normalizeDashboardTimeRange(viewTimeRange ?? configuredTimeRange);
    const themeSource = editing && draft ? draft : current;
    const activeTheme = themeSource && themeSource.theme ? themeSource.theme : "classic";
    const customTheme = activeTheme === "custom";
    const themeOptions = data.themeOptions && typeof data.themeOptions === "object" ? data.themeOptions : {};
    const cockpitThemeIds = Array.isArray(themeOptions.cockpitThemes) ? themeOptions.cockpitThemes : ["cockpit"];
    const cockpitTheme = cockpitThemeIds.includes(activeTheme);
    const themePaletteOptions = themeOptions.palettes && typeof themeOptions.palettes === "object" ? themeOptions.palettes : {};
    const themePresetOptions = themeOptions.presets && typeof themeOptions.presets === "object" ? themeOptions.presets : {};
    const themePresetIds = Object.keys(themePresetOptions);
    const presetCandidate = Object.prototype.hasOwnProperty.call(themePresetOptions, activeTheme) ? themePresetOptions[activeTheme] : null;
    const activeThemePreset = presetCandidate && typeof presetCandidate === "object" && !Array.isArray(presetCandidate) ? presetCandidate : null;
    const tintedTheme = customTheme || Boolean(activeThemePreset);
    const themeAccentFallback = typeof themeOptions.defaultAccent === "string" ? themeOptions.defaultAccent : DASHBOARD_DEFAULT_ACCENT;
    const activePaletteId = DASHBOARD_PALETTE_IDS.includes(themeSource && themeSource.themePalette) ? themeSource.themePalette : "balanced";
    const activePaletteColors = Array.isArray(themePaletteOptions[activePaletteId]) ? themePaletteOptions[activePaletteId] : [];
    const activeAccentInfo = dashboardAccentInfo(themeSource && themeSource.themeAccent, themeAccentFallback);
    const styledPaletteColors = activeThemePreset && Array.isArray(themePaletteOptions[activeThemePreset.palette]) ? themePaletteOptions[activeThemePreset.palette] : activePaletteColors;
    const styledAccentColor = activeThemePreset && typeof activeThemePreset.accent === "string" ? dashboardAccentInfo(activeThemePreset.accent, themeAccentFallback).color : activeAccentInfo.color;
    const themeCanvasStyle = tintedTheme ? {
      "--ts-ui-brand-primary": styledAccentColor,
      ...styledPaletteColors.slice(0, 8).reduce((style, color, index) => {
        style[`--ts-series-${index + 1}`] = color;
        return style;
      }, {})
    } : void 0;
    const dirty = useMemo(
      () => editing && draft !== null && JSON.stringify(draft) !== baselineRef.current,
      [editing, draft]
    );
    const renderedWidgets = sortWidgetsByPosition(
      editing ? draft ? draft.widgets : [] : current ? current.widgets : []
    );
    useLeaveGuard(setLeaveGuard, editing && dirty, T(t, "dash.unsavedConfirm"));
    useEffect(() => {
      setPageCockpit(cockpitTheme ? activeTheme : false);
    }, [activeTheme, cockpitTheme, setPageCockpit]);
    useEffect(() => () => {
      setPageCockpit(false);
    }, [setPageCockpit]);
    useEffect(() => {
      if (selectedId && dashboards.some((dashboard) => dashboard.id === selectedId)) return;
      setSelectedId(dashboards.length > 0 ? dashboards[0].id : null);
      setEditing(false);
      setDraft(null);
      setConfirmDelete(false);
      setError("");
    }, [dashboards, selectedId]);
    useEffect(() => {
      if (editing) return;
      const next = current ? cloneDashboard(current) : null;
      baselineRef.current = next ? JSON.stringify(next) : "";
      setDraft(next);
    }, [editing, current ? current.id : "", current ? current.updatedAt : ""]);
    useEffect(() => {
      setViewTimeRange(null);
    }, [current ? current.id : "", current ? current.updatedAt : ""]);
    useEffect(() => {
      if (!editing || !dirty) return void 0;
      return onBeforeUnload((event) => {
        event.preventDefault();
        event.returnValue = "";
      });
    }, [editing, dirty]);
    useEffect(() => {
      if (!flash) return void 0;
      const timer = setTimeout(() => setFlash(""), 6e3);
      return () => clearTimeout(timer);
    }, [flash]);
    const clearDrag = useCallback(() => {
      setDragInfo(null);
      setDropActive(false);
      setDropPreview(null);
      setDropTargetId(null);
    }, []);
    const startEdit = () => {
      if (!current) return;
      const next = cloneDashboard(current);
      baselineRef.current = JSON.stringify(next);
      setDraft(next);
      setEditing(true);
      setConfirmDelete(false);
      setError("");
      setFlash("");
    };
    const cancelEdit = () => {
      if (dirty && !confirmDialog(T(t, "dash.unsavedConfirm"))) return;
      setEditing(false);
      setError("");
      setConfirmDelete(false);
      clearDrag();
    };
    const selectDashboard = (id) => {
      if (id === selectedId) return;
      if (editing && dirty && !confirmDialog(T(t, "dash.unsavedConfirm"))) return;
      clearDrag();
      setEditing(false);
      setError("");
      setConfirmDelete(false);
      setFlash("");
      setSelectedId(id);
    };
    const saveEdit = async () => {
      if (!draft) return;
      if (!draft.name.trim()) {
        setError(T(t, "dash.validation.name"));
        return;
      }
      setSaving(true);
      setError("");
      try {
        const saved = await callApi(RPC_ACTIONS.DASHBOARDS_SAVE, {
          id: draft.id,
          name: draft.name.trim(),
          description: draft.description || "",
          theme: draft.theme || "classic",
          themeAccent: draft.themeAccent || themeAccentFallback,
          themePalette: activePaletteId,
          refreshIntervalSec: normalizeDashboardRefreshInterval(draft.refreshIntervalSec),
          timeRange: normalizeDashboardTimeRange(draft.timeRange),
          widgets: draft.widgets.map(({ id, reportId, x, y, w, h: h2 }) => ({ id, reportId, x, y, w, h: h2 }))
        });
        await onRefresh();
        setEditing(false);
        setFlash(T(t, "dash.savedMessage", { name: saved.name }));
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setSaving(false);
      }
    };
    const createDashboard = async (event) => {
      if (event && event.preventDefault) event.preventDefault();
      const name = newName.trim();
      if (!name) {
        setNewError(T(t, "dash.validation.name"));
        return;
      }
      setNewError("");
      try {
        const saved = await callApi(RPC_ACTIONS.DASHBOARDS_SAVE, { name, description: "", widgets: [] });
        await onRefresh();
        setSelectedId(saved.id);
        const next = cloneDashboard(saved);
        baselineRef.current = JSON.stringify(next);
        setDraft(next);
        setEditing(true);
        setNewOpen(false);
        setNewName("");
        setFlash(T(t, "dash.createdMessage", { name: saved.name }));
      } catch (err) {
        setNewError(errorMessage(err));
      }
    };
    const removeDashboard = async () => {
      if (!current) return;
      setError("");
      try {
        await callApi(RPC_ACTIONS.DASHBOARDS_DELETE, { id: current.id });
        setConfirmDelete(false);
        setEditing(false);
        setFlash(T(t, "dash.deletedMessage"));
        await onRefresh().catch(() => {
        });
      } catch (err) {
        setConfirmDelete(false);
        setError(errorMessage(err));
      }
    };
    const refreshAll = async () => {
      if (refreshInFlightRef.current) return;
      refreshInFlightRef.current = true;
      setRefreshing(true);
      setError("");
      try {
        await onRefresh();
        setRefreshNonce((value) => value + 1);
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        refreshInFlightRef.current = false;
        setRefreshing(false);
      }
    };
    const acceptDashboardSuggestion = async (suggestion) => {
      if (suggestionBusy) return;
      setSuggestionBusy(true);
      setError("");
      setFlash("");
      try {
        const saved = await callApi(RPC_ACTIONS.DASHBOARD_SUGGESTIONS_ACCEPT, { id: suggestion.id });
        await onRefresh().catch(() => {
        });
        if (saved && saved.id) setSelectedId(saved.id);
        setFlash(T(t, "dash.suggestions.accepted", { name: saved ? saved.name : suggestion.name }));
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setSuggestionBusy(false);
      }
    };
    const dismissDashboardSuggestion = async (suggestion) => {
      if (suggestionBusy) return;
      setSuggestionBusy(true);
      setError("");
      setFlash("");
      try {
        await callApi(RPC_ACTIONS.DASHBOARD_SUGGESTIONS_DISMISS, { id: suggestion.id });
        await onRefresh().catch(() => {
        });
        setFlash(T(t, "dash.suggestions.dismissed"));
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setSuggestionBusy(false);
      }
    };
    const clearDashboardSuggestions = async () => {
      if (suggestionBusy) return;
      if (!confirmDialog(T(t, "dash.suggestions.clearConfirm", { count: dashboardSuggestions.length }))) return;
      setSuggestionBusy(true);
      setError("");
      setFlash("");
      try {
        const result = await callApi(RPC_ACTIONS.DASHBOARD_SUGGESTIONS_CLEAR, {});
        await onRefresh().catch(() => {
        });
        setFlash(T(t, "dash.suggestions.cleared", { count: result ? result.removed : dashboardSuggestions.length }));
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setSuggestionBusy(false);
      }
    };
    const openAdvisor = () => {
      setAdvisorOpen(true);
      setAdvisorReportIds([]);
      setAdvisorReportSearch("");
      setAdvisorNote("");
      setAdvisorError("");
      setFlash("");
      setError("");
    };
    const closeAdvisor = () => {
      if (advisorSending) return;
      setAdvisorOpen(false);
      setAdvisorError("");
    };
    const toggleAdvisorReport = (reportId) => {
      setAdvisorReportIds((previous) => {
        if (previous.includes(reportId)) return previous.filter((item) => item !== reportId);
        if (previous.length >= DASHBOARD_ADVISOR_MAX_REPORTS) return previous;
        return [...previous, reportId];
      });
    };
    const submitAdvisor = async (event) => {
      if (event && event.preventDefault) event.preventDefault();
      if (advisorSending) return;
      if (reports.length === 0) {
        setAdvisorError(T(t, "dash.advisor.noReports"));
        return;
      }
      setAdvisorSending(true);
      setAdvisorError("");
      try {
        const result = await sendPromptToCurrentSession(
          dashboardAdvisorPrompt(reports, advisorReportIds, advisorNote, t)
        );
        if (result.ok) {
          setAdvisorOpen(false);
          setAdvisorReportIds([]);
          setAdvisorNote("");
          setFlash(T(t, "dash.advisor.sent"));
        } else if (result.reason === "no-session") {
          const detail = typeof result.detail === "string" && result.detail !== "" ? ` ${T(t, "dash.advisor.detail", { detail: result.detail })}` : "";
          setAdvisorError(`${T(t, "dash.advisor.noSession")}${detail}`);
        } else if (result.reason === "failed") {
          setAdvisorError(T(t, "dash.advisor.failed", { message: result.message || "" }));
        } else {
          setAdvisorError(T(t, "dash.advisor.unavailable"));
        }
      } finally {
        setAdvisorSending(false);
      }
    };
    const openTemplateImport = () => {
      setTemplateOpen(true);
      setTemplateText("");
      setTemplateParsed(null);
      setTemplateMapping({});
      setTemplateName("");
      setTemplateError("");
      setFlash("");
      setError("");
      setNewOpen(false);
    };
    const closeTemplateImport = () => {
      if (templateImporting) return;
      setTemplateOpen(false);
      setTemplateParsed(null);
      setTemplateError("");
    };
    const previewTemplate = () => {
      const result = readDashboardTemplate(templateText);
      if (!result.ok) {
        setTemplateParsed(null);
        setTemplateError(templateErrorMessage(t, result.code));
        return;
      }
      setTemplateParsed(result.template);
      setTemplateName(result.template.dashboard.name || "");
      setTemplateMapping(suggestConnectionMapping(result.template.connections, connections));
      setTemplateError("");
    };
    const onTemplateTextChange = (value) => {
      setTemplateText(value);
      setTemplateParsed(null);
      setTemplateError("");
    };
    const readTemplateFile = async (event) => {
      const input = event && event.target ? event.target : null;
      const file = input && input.files ? input.files[0] : null;
      if (!file) return;
      try {
        const text = typeof file.text === "function" ? await file.text() : "";
        setTemplateText(text);
        setTemplateParsed(null);
        setTemplateError("");
      } catch (err) {
        setTemplateError(errorMessage(err));
      } finally {
        if (input) input.value = "";
      }
    };
    const updateTemplateMapping = (placeholderId, connectionId) => {
      setTemplateMapping((previous) => ({ ...previous, [placeholderId]: connectionId }));
      setTemplateError("");
    };
    const importTemplate = async (event) => {
      if (event && event.preventDefault) event.preventDefault();
      if (!templateParsed || templateImporting) return;
      if (!templateMappingReady(templateParsed, templateMapping)) {
        setTemplateError(T(t, "dash.template.unmapped"));
        return;
      }
      setTemplateImporting(true);
      setTemplateError("");
      try {
        const result = await callApi(RPC_ACTIONS.DASHBOARDS_IMPORT, {
          template: templateParsed,
          connectionMap: templateMapping,
          dashboardName: templateName.trim() || void 0
        });
        await onRefresh().catch(() => {
        });
        if (result && result.dashboard && result.dashboard.id) setSelectedId(result.dashboard.id);
        setTemplateOpen(false);
        setTemplateParsed(null);
        setTemplateText("");
        setTemplateMapping({});
        setTemplateName("");
        setFlash(T(t, "dash.template.importDone", {
          name: result && result.dashboard ? result.dashboard.name : templateParsed.dashboard.name,
          reports: result && Array.isArray(result.reports) ? result.reports.length : templateParsed.reports.length
        }));
      } catch (err) {
        setTemplateError(errorMessage(err));
      } finally {
        setTemplateImporting(false);
      }
    };
    const exportTemplate = async () => {
      if (!current || exporting) return;
      setExporting(true);
      setError("");
      setFlash("");
      try {
        const template = await callApi(RPC_ACTIONS.DASHBOARDS_EXPORT, { id: current.id });
        const name = template && template.dashboard ? template.dashboard.name : current.name;
        const filename = templateFileName(name);
        if (!downloadTextFile(filename, JSON.stringify(template, null, 2))) {
          setError(T(t, "dash.template.exportUnavailable"));
          return;
        }
        setFlash(T(t, "dash.template.exported", { name, file: filename }));
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setExporting(false);
      }
    };
    const updateDraft = (mutator) => {
      setDraft((previous) => {
        if (!previous) return previous;
        return typeof mutator === "function" ? mutator(previous) : { ...previous, ...mutator };
      });
      setError("");
    };
    const addReport = (reportId, preferred) => {
      if (!editing) return;
      const report = reportById.get(reportId);
      if (!report) return;
      const widget = newWidgetForReport(report);
      updateDraft((previous) => {
        const widgets = insertWidgetInLayout(previous.widgets, widget, preferred);
        return widgets === previous.widgets ? previous : { ...previous, widgets };
      });
    };
    const removeWidget = (id) => {
      updateDraft((previous) => ({ ...previous, widgets: previous.widgets.filter((widget) => widget.id !== id) }));
    };
    const resizeWidget = (id, w, h2) => {
      updateDraft((previous) => {
        const widget = previous.widgets.find((item) => item.id === id);
        if (!widget) return previous;
        const report = reportById.get(widget.reportId);
        const size = clampWidgetDimensions(w, h2, report ? report.chartType : "line");
        const widgets = resizeWidgetInLayout(previous.widgets, id, size.w, size.h);
        return widgets === previous.widgets ? previous : { ...previous, widgets };
      });
    };
    const swapWidgets = (sourceId, targetId) => {
      if (!sourceId || !targetId || sourceId === targetId) return;
      updateDraft((previous) => {
        const widgets = swapWidgetsInLayout(previous.widgets, sourceId, targetId);
        return widgets === previous.widgets ? previous : { ...previous, widgets };
      });
    };
    const moveWidget = (id, delta) => {
      updateDraft((previous) => {
        const widgets = moveWidgetInLayout(previous.widgets, id, delta);
        return widgets === previous.widgets ? previous : { ...previous, widgets };
      });
    };
    const moveWidgetToCell = (id, cell) => {
      if (!id || !cell) return;
      updateDraft((previous) => {
        const widgets = moveWidgetToCellInLayout(previous.widgets, id, cell);
        return widgets === previous.widgets ? previous : { ...previous, widgets };
      });
    };
    const beginDrag = (info) => {
      setDragInfo(info);
      setDropPreview(null);
      setDropTargetId(null);
      setDropActive(false);
      setError("");
    };
    const measureGrid = () => {
      const grid2 = canvasRef.current ? canvasRef.current.querySelector(".tsDashGrid") : null;
      if (!grid2) return null;
      const rect = grid2.getBoundingClientRect();
      const contentRows = renderedWidgets.reduce(
        (max, widget) => Math.max(max, (Number(widget.y) || 0) + (Number(widget.h) || 0)),
        0
      );
      return { rect, contentRows };
    };
    const computeGridCell = (clientX, clientY, measured = null) => {
      const geometry = measured || measureGrid();
      if (!geometry) return { x: 0, y: 0 };
      const { rect, contentRows } = geometry;
      const columnStep = Math.max(1, (rect.width + DASH_GAP) / 12);
      const rowStep = DASH_ROW_HEIGHT + DASH_GAP;
      const rawY = Math.max(0, Math.floor((clientY - rect.top) / rowStep));
      return {
        x: Math.max(0, Math.min(11, Math.floor((clientX - rect.left) / columnStep))),
        y: Math.min(rawY, contentRows)
      };
    };
    const pointInGrid = (clientX, clientY, measured = null) => {
      const geometry = measured || measureGrid();
      if (!geometry) return false;
      const rect = geometry.rect;
      return clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
    };
    const snapshotWidgetRects = () => {
      const canvas2 = canvasRef.current;
      if (!canvas2) return [];
      return Array.from(canvas2.querySelectorAll("[data-widget-id]")).map((item) => ({
        id: item.getAttribute("data-widget-id"),
        rect: item.getBoundingClientRect()
      }));
    };
    const widgetTargetFromRects = (rects, clientX, clientY, sourceId) => {
      for (const item of rects) {
        if (!item.id || item.id === sourceId) continue;
        const rect = item.rect;
        if (clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom) return item.id;
      }
      return null;
    };
    const computeWidgetDropTarget = (clientX, clientY, sourceId, rects = null) => {
      const snapshot = rects || snapshotWidgetRects();
      return widgetTargetFromRects(snapshot, clientX, clientY, sourceId);
    };
    const onCanvasDragOver = (event) => {
      if (!editing || !dragInfo || dragInfo.kind !== "report") return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
      if (dropTargetId !== null) setDropTargetId(null);
      if (!dropActive) setDropActive(true);
      const report = reportById.get(dragInfo.id);
      if (!report) return;
      const size = clampWidgetDimensions(void 0, void 0, report.chartType);
      const spot = findFreeSlot(renderedWidgets, size.w, size.h, computeGridCell(event.clientX, event.clientY));
      if (!spot) return;
      const nextPreview = { x: spot.x, y: spot.y, w: size.w, h: size.h };
      if (!dropPreview || dropPreview.x !== nextPreview.x || dropPreview.y !== nextPreview.y || dropPreview.w !== nextPreview.w || dropPreview.h !== nextPreview.h) {
        setDropPreview(nextPreview);
      }
    };
    const onCanvasDrop = (event) => {
      if (!editing || !dragInfo || dragInfo.kind !== "report") return;
      event.preventDefault();
      addReport(dragInfo.id, computeGridCell(event.clientX, event.clientY));
      clearDrag();
    };
    const releaseWidgetPointerCapture = (pointerId) => {
      const canvas2 = canvasRef.current;
      if (!canvas2 || typeof canvas2.hasPointerCapture !== "function" || !canvas2.hasPointerCapture(pointerId)) return;
      try {
        canvas2.releasePointerCapture(pointerId);
      } catch {
      }
    };
    const beginWidgetPointerDrag = (widgetId, event) => {
      if (!editing || pointerDragRef.current) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      if (event.target && typeof event.target.closest === "function" && event.target.closest("button, input, textarea, select, a")) return;
      pointerDragRef.current = {
        id: widgetId,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        active: false,
        rects: null,
        grid: null
      };
      const canvas2 = canvasRef.current;
      if (canvas2 && canvas2.setPointerCapture) {
        try {
          canvas2.setPointerCapture(event.pointerId);
        } catch {
        }
      }
      event.preventDefault();
    };
    const onCanvasPointerMove = (event) => {
      const pointer = pointerDragRef.current;
      if (!pointer || pointer.pointerId !== event.pointerId) return;
      if (!pointer.active) {
        if (Math.hypot(event.clientX - pointer.startX, event.clientY - pointer.startY) < 5) return;
        pointer.active = true;
        pointer.rects = snapshotWidgetRects();
        pointer.grid = measureGrid();
        setDragInfo({ kind: "widget", id: pointer.id });
        setDropPreview(null);
        setDropTargetId(null);
        setDropActive(false);
        setError("");
      }
      event.preventDefault();
      const targetId = computeWidgetDropTarget(event.clientX, event.clientY, pointer.id, pointer.rects);
      if (targetId !== dropTargetId) setDropTargetId(targetId);
      const nextPreview = !targetId && pointInGrid(event.clientX, event.clientY, pointer.grid) ? widgetPlacementForCell(renderedWidgets, pointer.id, computeGridCell(event.clientX, event.clientY, pointer.grid)) : null;
      if (!dropPreview !== !nextPreview || dropPreview && nextPreview && (dropPreview.x !== nextPreview.x || dropPreview.y !== nextPreview.y || dropPreview.w !== nextPreview.w || dropPreview.h !== nextPreview.h)) {
        setDropPreview(nextPreview);
      }
      const active = Boolean(targetId || nextPreview);
      if (active !== dropActive) setDropActive(active);
    };
    const finishWidgetPointerDrag = (event, cancelled) => {
      const pointer = pointerDragRef.current;
      if (!pointer || pointer.pointerId !== event.pointerId) return;
      pointerDragRef.current = null;
      releaseWidgetPointerCapture(event.pointerId);
      if (!pointer.active) return;
      if (event.cancelable) event.preventDefault();
      const targetId = cancelled ? null : computeWidgetDropTarget(event.clientX, event.clientY, pointer.id, pointer.rects);
      if (targetId) swapWidgets(pointer.id, targetId);
      else if (!cancelled && pointInGrid(event.clientX, event.clientY, pointer.grid)) {
        moveWidgetToCell(pointer.id, computeGridCell(event.clientX, event.clientY, pointer.grid));
      }
      clearDrag();
    };
    const onCanvasLostPointerCapture = (event) => {
      const pointer = pointerDragRef.current;
      if (!pointer || pointer.pointerId !== event.pointerId) return;
      pointerDragRef.current = null;
      if (pointer.active) clearDrag();
    };
    const newForm = newOpen ? h(
      "form",
      { className: "tsNewDashForm", onSubmit: createDashboard, noValidate: true },
      h("label", { htmlFor: "ts-new-dashboard", className: "ts-srOnly" }, T(t, "dash.newNamePlaceholder")),
      h("input", {
        id: "ts-new-dashboard",
        className: "ts-input",
        type: "text",
        value: newName,
        maxLength: 100,
        placeholder: T(t, "dash.newNamePlaceholder"),
        autoFocus: true,
        onChange: (event) => {
          setNewName(event.target.value);
          setNewError("");
        }
      }),
      h("button", { type: "submit", className: "ts-btn ts-btnPrimary" }, h(Icon, { name: "plus", size: 14 }), T(t, "dash.create")),
      h("button", { type: "button", className: "ts-btn", onClick: () => {
        setNewOpen(false);
        setNewName("");
        setNewError("");
      } }, T(t, "cancel")),
      newError ? h("div", { className: "tsNewDashError", role: "alert" }, newError) : null
    ) : null;
    const advisorReportQuery = advisorOpen ? advisorReportSearch.trim().toLowerCase() : "";
    const visibleAdvisorReports = !advisorOpen || advisorReportQuery === "" ? reports : reports.filter((report) => report.name.toLowerCase().includes(advisorReportQuery) || String(report.description || "").toLowerCase().includes(advisorReportQuery));
    const advisorReportLimitReached = advisorReportIds.length >= DASHBOARD_ADVISOR_MAX_REPORTS;
    const advisorForm = advisorOpen ? h(
      "form",
      { className: "tsAdvisorBar", onSubmit: submitAdvisor },
      h(
        "div",
        { className: "tsAdvisorHead" },
        h("strong", null, T(t, "dash.advisor.title")),
        h("span", { className: "ts-help" }, T(t, "dash.advisor.desc"))
      ),
      advisorError ? h(Banner, { variant: "error", onClose: () => setAdvisorError(""), closeLabel: T(t, "common.close") }, advisorError) : null,
      reports.length === 0 ? h("p", { className: "ts-help tsDangerText" }, T(t, "dash.advisor.noReports")) : h(
        "div",
        { className: "tsAdvisorTables" },
        h(
          "div",
          { className: "tsAdvisorTablesHead" },
          h("div", { className: "ts-label" }, T(t, "dash.advisor.reports")),
          advisorReportIds.length > 0 ? h("span", { className: "tsAdvisorTablesCount" }, T(t, "dash.advisor.reportsSelected", { count: advisorReportIds.length })) : null,
          advisorReportIds.length > 0 ? h("button", {
            type: "button",
            className: "ts-btn ts-btnSmall",
            onClick: () => setAdvisorReportIds([]),
            disabled: advisorSending
          }, T(t, "dash.advisor.reportsClear")) : null
        ),
        h("p", { className: "ts-help" }, T(t, "dash.advisor.reportsHelp", { max: DASHBOARD_ADVISOR_MAX_REPORTS })),
        reports.length > DASHBOARD_ADVISOR_MAX_REPORTS ? h("input", {
          type: "search",
          className: "ts-input tsAdvisorTablesSearch",
          value: advisorReportSearch,
          disabled: advisorSending,
          placeholder: T(t, "dash.advisor.reportsSearch"),
          "aria-label": T(t, "dash.advisor.reportsSearch"),
          onChange: (event) => setAdvisorReportSearch(event.target.value)
        }) : null,
        h(
          "div",
          {
            className: "ts-checkGrid tsAdvisorTablesGrid",
            role: "group",
            "aria-label": T(t, "dash.advisor.reports")
          },
          visibleAdvisorReports.length === 0 ? h("p", { className: "ts-help" }, T(t, "dash.advisor.reportsNoMatch")) : visibleAdvisorReports.map((report) => {
            const checked = advisorReportIds.includes(report.id);
            const disabled = advisorSending || !checked && advisorReportLimitReached;
            return h(
              "label",
              {
                key: report.id,
                className: cx("ts-checkPill", checked && "ts-checkPillOn", !checked && advisorReportLimitReached && "ts-checkPillDisabled"),
                title: report.name
              },
              h("input", { type: "checkbox", checked, disabled, onChange: () => toggleAdvisorReport(report.id) }),
              h("span", null, report.name)
            );
          })
        )
      ),
      h(
        "div",
        { className: "tsAdvisorFields" },
        h(
          Field,
          { label: T(t, "dash.advisor.note"), htmlFor: "ts-dash-advisor-note" },
          h("input", {
            id: "ts-dash-advisor-note",
            className: "ts-input",
            type: "text",
            value: advisorNote,
            maxLength: 200,
            disabled: advisorSending,
            placeholder: T(t, "dash.advisor.notePlaceholder"),
            onChange: (event) => setAdvisorNote(event.target.value)
          })
        )
      ),
      h(
        "div",
        { className: "tsAdvisorActions" },
        h(
          "button",
          { type: "button", className: "ts-btn", onClick: closeAdvisor, disabled: advisorSending },
          T(t, "cancel")
        ),
        h(
          "button",
          { type: "submit", className: "ts-btn ts-btnPrimary", disabled: advisorSending || reports.length === 0 },
          advisorSending ? h(Spinner) : h(Icon, { name: "spark", size: 14 }),
          T(t, advisorSending ? "dash.advisor.sending" : "dash.advisor.send")
        )
      )
    ) : null;
    const suggestionsSection = !editing && dashboardSuggestions.length > 0 ? h(DashboardSuggestionsSection, {
      suggestions: dashboardSuggestions,
      reportById,
      t,
      busy: suggestionBusy,
      onAccept: acceptDashboardSuggestion,
      onDismiss: dismissDashboardSuggestion,
      onClear: clearDashboardSuggestions,
      focusTick: focusDashboardSuggestionsTick
    }) : null;
    const templatePlaceholders = templateParsed ? templateParsed.connections : [];
    const templateBar = templateOpen ? h(
      "form",
      { className: "tsTemplateBar", onSubmit: importTemplate },
      h(
        "div",
        { className: "tsTemplateHead" },
        h("strong", null, T(t, "dash.template.importTitle")),
        h("span", { className: "ts-help" }, T(t, "dash.template.importDesc"))
      ),
      templateError ? h(Banner, { variant: "error", onClose: () => setTemplateError(""), closeLabel: T(t, "common.close") }, templateError) : null,
      h(
        "div",
        { className: "tsTemplateInputArea" },
        h("label", { className: "ts-label", htmlFor: "ts-template-json" }, T(t, "dash.template.pasteLabel")),
        h("textarea", {
          id: "ts-template-json",
          className: "ts-input ts-textarea tsTemplateTextarea",
          value: templateText,
          spellCheck: false,
          disabled: templateImporting,
          placeholder: T(t, "dash.template.pastePlaceholder"),
          onChange: (event) => onTemplateTextChange(event.target.value)
        })
      ),
      h(
        "div",
        { className: "tsTemplateFileRow" },
        h(
          "label",
          { className: "ts-btn", htmlFor: "ts-template-file" },
          h(Icon, { name: "upload", size: 14 }),
          T(t, "dash.template.chooseFile")
        ),
        h("input", {
          id: "ts-template-file",
          type: "file",
          accept: ".json,application/json",
          className: "ts-srOnly",
          disabled: templateImporting,
          onChange: readTemplateFile
        }),
        h("button", {
          type: "button",
          className: "ts-btn",
          disabled: templateImporting || templateText.trim() === "",
          onClick: previewTemplate
        }, h(Icon, { name: "eye", size: 14 }), T(t, "dash.template.preview"))
      ),
      templateParsed ? h(
        "div",
        { className: "tsTemplatePreview" },
        h(
          "div",
          { className: "tsTemplatePreviewHead" },
          h("strong", null, T(t, "dash.template.previewTitle")),
          h("span", { className: "tsTemplateSummary" }, T(t, "dash.template.summary", {
            reports: templateParsed.reports.length,
            widgets: templateParsed.dashboard.widgets.length,
            theme: templateThemeLabel(t, templateParsed.dashboard.theme)
          }))
        ),
        h(
          Field,
          { label: T(t, "dash.template.dashboardName"), htmlFor: "ts-template-name" },
          h("input", {
            id: "ts-template-name",
            className: "ts-input",
            type: "text",
            value: templateName,
            maxLength: 100,
            disabled: templateImporting,
            onChange: (event) => {
              setTemplateName(event.target.value);
              setTemplateError("");
            }
          })
        ),
        h("p", { className: "ts-help" }, T(t, "dash.template.timeRange", {
          range: dashboardTimeRangeLabel(t, templateParsed.dashboard.timeRange)
        })),
        h(
          "div",
          { className: "tsTemplateSection" },
          h("h4", { className: "tsTemplateSectionTitle" }, T(t, "dash.template.connectionsTitle")),
          h("p", { className: "ts-help" }, T(t, "dash.template.connectionsHelp")),
          templatePlaceholders.length === 0 ? h("p", { className: "ts-help" }, T(t, "dash.template.noConnections")) : h("div", { className: "tsTemplateConnList" }, templatePlaceholders.map((placeholder) => {
            const candidates = connections.filter((connection) => connection.kind === placeholder.kind);
            const selected = templateMapping[placeholder.id] || "";
            const meta = [placeholder.kind, placeholder.database, placeholder.superTable].filter(Boolean).join(" \xB7 ");
            return h(
              "div",
              { key: placeholder.id, className: "tsTemplateConnRow" },
              h(
                "div",
                { className: "tsTemplateConnInfo" },
                h("strong", null, placeholder.name || placeholder.id),
                h("span", { className: "tsTemplateConnMeta" }, meta)
              ),
              candidates.length === 0 ? h(
                "span",
                { className: "ts-help tsDangerText" },
                T(t, "dash.template.noConnectionKind", { kind: placeholder.kind })
              ) : h(
                "select",
                {
                  className: "ts-input ts-select tsTemplateConnSelect",
                  value: selected,
                  disabled: templateImporting,
                  "aria-label": T(t, "dash.template.selectConnectionAria", { name: placeholder.name || placeholder.id }),
                  onChange: (event) => updateTemplateMapping(placeholder.id, event.target.value)
                },
                h("option", { value: "" }, T(t, "dash.template.selectConnection")),
                candidates.map((connection) => h(
                  "option",
                  { key: connection.id, value: connection.id },
                  `${connection.name} \xB7 ${connection.database}${connection.superTable ? ` \xB7 ${connection.superTable}` : ""}`
                ))
              )
            );
          }))
        ),
        h(
          "div",
          { className: "tsTemplateSection" },
          h("h4", { className: "tsTemplateSectionTitle" }, T(t, "dash.template.reportsTitle")),
          templateParsed.reports.length === 0 ? h("p", { className: "ts-help" }, T(t, "dash.template.noReports")) : h("div", { className: "tsTemplateReportList" }, templateParsed.reports.map((report) => {
            const placeholder = templatePlaceholders.find((item) => item.id === report.connectionId);
            return h(
              "article",
              { key: report.id, className: "tsTemplateReport" },
              h(
                "div",
                { className: "tsTemplateReportHead" },
                h("strong", null, report.name || T(t, "dash.template.untitledReport")),
                h("span", { className: "tsTemplateReportMeta" }, templateChartLabel(t, report.chartType)),
                placeholder ? h("span", { className: "tsTemplateReportMeta" }, placeholder.name || placeholder.id) : null
              ),
              h("pre", { className: "tsTemplateSql" }, report.sql || "")
            );
          }))
        ),
        h("p", { className: "ts-help" }, T(t, "dash.template.readOnlyNote"))
      ) : null,
      h(
        "div",
        { className: "tsAdvisorActions" },
        h(
          "button",
          { type: "button", className: "ts-btn", onClick: closeTemplateImport, disabled: templateImporting },
          T(t, "cancel")
        ),
        h(
          "button",
          {
            type: "submit",
            className: "ts-btn ts-btnPrimary",
            disabled: templateImporting || !templateParsed || !templateMappingReady(templateParsed, templateMapping)
          },
          templateImporting ? h(Spinner) : h(Icon, { name: "check", size: 14 }),
          T(t, templateImporting ? "dash.template.importing" : "dash.template.importAction")
        )
      )
    ) : null;
    const header = h(
      "div",
      { className: "tsSectionHead" },
      h(
        "div",
        null,
        h("h2", { className: "tsSectionTitle" }, T(t, "dash.title")),
        h("p", { className: "tsSectionSub" }, T(t, "dash.subtitle"))
      ),
      !editing && !newOpen ? h(
        "div",
        { className: "tsHeadActions" },
        h("button", {
          type: "button",
          className: "ts-btn",
          onClick: openTemplateImport,
          disabled: templateImporting,
          "aria-expanded": templateOpen,
          title: T(t, "dash.template.importHint")
        }, h(Icon, { name: "upload", size: 14 }), T(t, "dash.template.import")),
        current ? h(
          "button",
          {
            type: "button",
            className: "ts-btn",
            onClick: exportTemplate,
            disabled: exporting || saving,
            title: T(t, "dash.template.exportHint")
          },
          exporting ? h(Spinner) : h(Icon, { name: "download", size: 14 }),
          T(t, exporting ? "dash.template.exporting" : "dash.template.export")
        ) : null,
        h("button", {
          type: "button",
          className: "ts-btn",
          onClick: openAdvisor,
          disabled: reports.length === 0 || advisorSending,
          title: T(t, "dash.advisor.hint"),
          "aria-expanded": advisorOpen
        }, h(Icon, { name: "spark", size: 14 }), T(t, "dash.advisor.action")),
        h("button", {
          type: "button",
          className: "ts-btn ts-btnPrimary",
          onClick: () => {
            setNewOpen(true);
            setFlash("");
            setError("");
          }
        }, h(Icon, { name: "plus", size: 14 }), T(t, "dash.new"))
      ) : null
    );
    if (dashboards.length === 0) {
      return h(
        "section",
        { className: "tsSection" },
        header,
        flash ? h(Banner, { variant: "success", onClose: () => setFlash(""), closeLabel: T(t, "common.close") }, flash) : null,
        error ? h(Banner, { variant: "error", onClose: () => setError(""), closeLabel: T(t, "common.close") }, error) : null,
        advisorForm,
        templateBar,
        newForm,
        suggestionsSection,
        newOpen ? null : h(EmptyState, {
          icon: "dashboard",
          title: T(t, "dash.emptyTitle"),
          description: T(t, "dash.emptyDesc"),
          action: h(
            "button",
            { type: "button", className: "ts-btn ts-btnPrimary", onClick: () => setNewOpen(true) },
            h(Icon, { name: "plus", size: 14 }),
            T(t, "dash.emptyCta")
          )
        })
      );
    }
    if (!current) {
      return h(
        "section",
        { className: "tsSection" },
        header,
        flash ? h(Banner, { variant: "success", onClose: () => setFlash(""), closeLabel: T(t, "common.close") }, flash) : null,
        error ? h(Banner, { variant: "error", onClose: () => setError(""), closeLabel: T(t, "common.close") }, error) : null,
        advisorForm,
        templateBar,
        newForm,
        suggestionsSection
      );
    }
    const toolbar = h(
      "div",
      { className: "tsDashToolbar" },
      h(
        "div",
        { className: "tsDashToolbarLeft" },
        h(
          "div",
          { className: "tsDashSelectWrap" },
          h("label", { className: "ts-selectLabel", htmlFor: "ts-dash-select" }, T(t, "dash.selectLabel")),
          h("select", {
            id: "ts-dash-select",
            className: "ts-input ts-select tsDashSelect",
            value: selectedId || "",
            disabled: saving,
            onChange: (event) => selectDashboard(event.target.value)
          }, dashboards.map((dashboard) => h("option", { key: dashboard.id, value: dashboard.id }, dashboard.name)))
        ),
        !editing ? h(
          "div",
          { className: "tsDashSelectWrap tsDashRangeWrap" },
          h("label", { className: "ts-selectLabel", htmlFor: "ts-dash-view-timerange" }, T(t, "dash.viewTimeRange")),
          h("select", {
            id: "ts-dash-view-timerange",
            className: "ts-input ts-select tsDashRangeSelect",
            value: activeTimeRange,
            title: T(t, "dash.timeRangeHint"),
            disabled: saving,
            onChange: (event) => setViewTimeRange(normalizeDashboardTimeRange(event.target.value))
          }, DASHBOARD_TIME_RANGE_OPTIONS.map((range) => h(
            "option",
            { key: range, value: range },
            dashboardTimeRangeLabel(t, range)
          )))
        ) : null
      ),
      h(
        "div",
        { className: "tsDashActions" },
        editing ? h(
          React.Fragment,
          null,
          h("span", { className: cx("tsDirtyBadge", !dirty && "tsDirtyBadgeClean") }, T(t, dirty ? "dash.unsaved" : "saved"))
        ) : null,
        !editing ? h(
          React.Fragment,
          null,
          currentRefreshInterval > 0 ? h(
            "span",
            {
              className: "tsDashRefreshStatus",
              title: T(t, "dash.refreshHint")
            },
            h(Icon, { name: "refresh", size: 12 }),
            T(t, "dash.refreshActive", { interval: dashboardRefreshLabel(t, currentRefreshInterval) })
          ) : null,
          h(
            "button",
            { type: "button", className: "ts-btn", onClick: () => refreshAll(), disabled: refreshing },
            refreshing ? h(Spinner) : h(Icon, { name: "refresh", size: 14 }),
            T(t, "dash.refreshData")
          ),
          h(
            "button",
            { type: "button", className: "ts-btn", onClick: startEdit },
            h(Icon, { name: "edit", size: 14 }),
            T(t, "dash.edit")
          ),
          confirmDelete ? h(
            React.Fragment,
            null,
            h("button", { type: "button", className: "ts-btn ts-btnDanger", onClick: removeDashboard }, T(t, "dash.confirmDelete")),
            h("button", { type: "button", className: "ts-btn", onClick: () => setConfirmDelete(false) }, T(t, "cancel"))
          ) : h(
            "button",
            { type: "button", className: "ts-btn ts-btnDanger", onClick: () => setConfirmDelete(true) },
            h(Icon, { name: "trash", size: 14 }),
            T(t, "dash.delete")
          )
        ) : h(
          React.Fragment,
          null,
          h("button", { type: "button", className: "ts-btn", onClick: cancelEdit, disabled: saving }, T(t, "dash.cancel")),
          h(
            "button",
            { type: "button", className: "ts-btn ts-btnPrimary", onClick: saveEdit, disabled: saving },
            saving ? h(Spinner) : h(Icon, { name: "check", size: 14 }),
            T(t, saving ? "dash.saving" : "dash.done")
          )
        )
      )
    );
    const accentRatio = activeAccentInfo.contrast === null ? "" : activeAccentInfo.contrast.toFixed(2);
    const accentFeedback = !activeAccentInfo.formatOk ? T(t, "dash.themeAccentInvalid", { color: themeAccentFallback }) : activeAccentInfo.accepted ? T(t, "dash.themeAccentOk", { ratio: accentRatio }) : T(t, "dash.themeAccentLowContrast", { ratio: accentRatio, color: themeAccentFallback });
    const editFields = editing && draft ? h(
      "div",
      { className: "tsDashMetaEditor" },
      h("input", {
        className: "ts-input",
        type: "text",
        value: draft.name,
        maxLength: 100,
        "aria-label": T(t, "dash.namePlaceholder"),
        placeholder: T(t, "dash.namePlaceholder"),
        onChange: (event) => updateDraft({ name: event.target.value })
      }),
      h("input", {
        className: "ts-input",
        type: "text",
        value: draft.description || "",
        maxLength: 500,
        "aria-label": T(t, "dash.descPlaceholder"),
        placeholder: T(t, "dash.descPlaceholder"),
        onChange: (event) => updateDraft({ description: event.target.value })
      }),
      h(
        "div",
        { className: "tsDashThemeField" },
        h("label", { htmlFor: "ts-dash-theme", className: "ts-selectLabel" }, T(t, "dash.theme")),
        h(
          "select",
          {
            id: "ts-dash-theme",
            className: "ts-input ts-select",
            value: draft.theme || "classic",
            onChange: (event) => {
              const nextTheme = event.target.value;
              if (nextTheme === "custom") {
                updateDraft({
                  theme: nextTheme,
                  themeAccent: draft.themeAccent || themeAccentFallback,
                  themePalette: DASHBOARD_PALETTE_IDS.includes(draft.themePalette) ? draft.themePalette : "balanced"
                });
              } else {
                updateDraft({ theme: nextTheme });
              }
            }
          },
          h(
            "optgroup",
            { label: T(t, "dash.themePresetGroup") },
            h("option", { key: "classic", value: "classic" }, T(t, "dash.themeClassic")),
            themePresetIds.map((id) => h("option", { key: id, value: id }, T(t, `dash.themePreset.${id}`)))
          ),
          h(
            "optgroup",
            { label: T(t, "dash.themeCockpitGroup") },
            cockpitThemeIds.map((id) => h(
              "option",
              { key: id, value: id },
              T(t, DASHBOARD_COCKPIT_LABEL_KEYS[id] || "dash.themeCockpit")
            ))
          ),
          h(
            "optgroup",
            { label: T(t, "dash.themeCustomGroup") },
            h("option", { key: "custom", value: "custom" }, T(t, "dash.themeCustom"))
          )
        )
      ),
      customTheme ? h(
        "div",
        { className: "tsDashCustomTheme" },
        h(
          "div",
          { className: "tsDashThemeField" },
          h("label", { htmlFor: "ts-dash-accent", className: "ts-selectLabel" }, T(t, "dash.themeAccent")),
          h(
            "div",
            { className: "tsDashAccentControls" },
            h("input", {
              id: "ts-dash-accent-picker",
              type: "color",
              className: "tsDashAccentPicker",
              value: activeAccentInfo.accepted ? activeAccentInfo.hex : themeAccentFallback,
              "aria-label": T(t, "dash.themeAccent"),
              onChange: (event) => updateDraft({ themeAccent: event.target.value })
            }),
            h("input", {
              id: "ts-dash-accent",
              type: "text",
              className: "ts-input tsDashAccentInput",
              value: draft.themeAccent || "",
              maxLength: 7,
              placeholder: themeAccentFallback,
              spellCheck: false,
              autoCapitalize: "off",
              autoCorrect: "off",
              "aria-label": T(t, "dash.themeAccent"),
              "aria-describedby": "ts-dash-accent-feedback",
              onChange: (event) => updateDraft({ themeAccent: event.target.value })
            }),
            h("span", {
              id: "ts-dash-accent-feedback",
              role: "status",
              "aria-live": "polite",
              className: cx("tsDashAccentHint", activeAccentInfo.accepted ? "tsDashAccentHintOk" : "tsDashAccentHintWarn")
            }, accentFeedback)
          )
        ),
        h(
          "div",
          { className: "tsDashThemeField tsDashPaletteField" },
          h("label", { htmlFor: "ts-dash-palette", className: "ts-selectLabel" }, T(t, "dash.themePalette")),
          h("select", {
            id: "ts-dash-palette",
            className: "ts-input ts-select",
            value: activePaletteId,
            onChange: (event) => updateDraft({ themePalette: event.target.value })
          }, DASHBOARD_PALETTE_IDS.map((id) => h("option", { key: id, value: id }, T(t, `dash.themePalette.${id}`)))),
          h(
            "div",
            { className: "tsDashPalettePreviewWrap" },
            h(
              "div",
              {
                className: "tsDashPalettePreview",
                role: "img",
                "aria-label": T(t, "dash.themePalettePreviewAria", {
                  colors: activePaletteColors.slice(0, 8).join(", ")
                })
              },
              activePaletteColors.slice(0, 8).map((color, index) => h("span", {
                key: index,
                className: "tsDashPaletteSwatch",
                style: { background: color },
                title: T(t, "dash.themePaletteSwatchTitle", { index: index + 1, color })
              }))
            ),
            h("span", { className: "ts-help" }, T(t, "dash.themePalettePreview")),
            h("span", { className: "ts-help" }, T(t, "dash.themePaletteExample"))
          )
        ),
        h("p", { className: "ts-help" }, T(t, "dash.themeAccentHint")),
        h("p", { className: "ts-help" }, T(t, "dash.themeCustomHelp"))
      ) : null,
      h(
        "div",
        { className: "tsDashThemeField" },
        h("label", { htmlFor: "ts-dash-timerange", className: "ts-selectLabel" }, T(t, "dash.timeRange")),
        h("select", {
          id: "ts-dash-timerange",
          className: "ts-input ts-select",
          value: normalizeDashboardTimeRange(draft.timeRange),
          "aria-describedby": "ts-dash-timerange-help",
          onChange: (event) => updateDraft({
            timeRange: normalizeDashboardTimeRange(event.target.value)
          })
        }, DASHBOARD_TIME_RANGE_OPTIONS.map((range) => h(
          "option",
          { key: range, value: range },
          dashboardTimeRangeLabel(t, range)
        )))
      ),
      h(
        "p",
        { id: "ts-dash-timerange-help", className: "ts-help tsDashRefreshHelp" },
        T(t, "dash.timeRangeHint")
      ),
      h(
        "div",
        { className: "tsDashThemeField" },
        h("label", { htmlFor: "ts-dash-refresh", className: "ts-selectLabel" }, T(t, "dash.refreshInterval")),
        h("select", {
          id: "ts-dash-refresh",
          className: "ts-input ts-select",
          value: String(normalizeDashboardRefreshInterval(draft.refreshIntervalSec)),
          "aria-describedby": "ts-dash-refresh-help",
          onChange: (event) => updateDraft({
            refreshIntervalSec: normalizeDashboardRefreshInterval(event.target.value)
          })
        }, DASHBOARD_REFRESH_INTERVAL_OPTIONS.map((seconds) => h("option", {
          key: seconds,
          value: String(seconds)
        }, seconds === 0 ? T(t, "dash.refreshOff") : dashboardRefreshLabel(t, seconds))))
      ),
      h(
        "p",
        { id: "ts-dash-refresh-help", className: "ts-help tsDashRefreshHelp" },
        T(t, "dash.refreshHint")
      )
    ) : current.description ? h("p", { className: "tsDashDescription" }, current.description) : null;
    const palette = editing ? h(
      "aside",
      { className: "tsPalette" },
      h(
        "div",
        { className: "tsPaletteHead" },
        h("h3", { className: "tsPaletteTitle" }, T(t, "dash.paletteTitle")),
        h("p", { className: "tsPaletteHelp" }, T(t, "dash.paletteHelp"))
      ),
      reports.length === 0 ? h(
        "div",
        { className: "tsPaletteEmpty" },
        h("p", null, T(t, "dash.noReportsDesc")),
        h("button", { type: "button", className: "ts-btn", onClick: () => setActiveTab("reports") }, T(t, "dash.goReports"))
      ) : [
        h("input", {
          key: "palette-search",
          type: "search",
          className: "ts-input tsPaletteSearch",
          value: paletteQuery,
          placeholder: T(t, "dash.paletteSearchPlaceholder"),
          "aria-label": T(t, "dash.paletteSearchPlaceholder"),
          onChange: (event) => setPaletteQuery(event.target.value)
        }),
        paletteReports.length === 0 ? h(
          "div",
          { key: "palette-empty", className: "tsPaletteEmpty" },
          h("p", null, T(t, "dash.paletteNoMatch")),
          h(
            "button",
            { type: "button", className: "ts-btn ts-btnSmall", onClick: () => setPaletteQuery("") },
            T(t, "reports.filter.clear")
          )
        ) : h("div", { key: "palette-list", className: "tsPaletteList" }, paletteReports.map((report) => h(
          "div",
          {
            key: report.id,
            className: "tsPaletteItem",
            draggable: true,
            title: T(t, "dash.dragHint"),
            onDragStart: (event) => {
              event.dataTransfer.effectAllowed = "copy";
              event.dataTransfer.setData("application/x-timeseries-report", report.id);
              event.dataTransfer.setData("text/plain", report.name);
              beginDrag({ kind: "report", id: report.id });
            },
            onDragEnd: clearDrag
          },
          h("span", { className: "tsPaletteGrip" }, h(GripIcon)),
          h(
            "div",
            { className: "tsPaletteText" },
            h("strong", { title: report.name }, report.name),
            h("span", { className: "tsPaletteType" }, chartTypeLabel(t, report.chartType || "line"))
          ),
          h("button", {
            type: "button",
            className: "ts-btn ts-btnSmall",
            onClick: () => addReport(report.id)
          }, h(Icon, { name: "plus", size: 12 }), T(t, "dash.addReport"))
        )))
      ]
    ) : null;
    const dropGhost = editing && dragInfo && dropPreview ? h("div", {
      className: cx("tsDropGhost", dragInfo.kind === "widget" && "tsDropGhostMove"),
      "aria-hidden": true,
      style: {
        gridColumn: `${dropPreview.x + 1} / span ${dropPreview.w}`,
        gridRow: `${dropPreview.y + 1} / span ${dropPreview.h}`
      }
    }) : null;
    const grid = h(
      "div",
      {
        className: "tsDashGrid"
      },
      renderedWidgets.length === 0 && !(editing && dragInfo && dropPreview) ? h(
        "div",
        { className: cx("tsDashEmpty", editing && dropActive && "tsDashEmptyDrop") },
        h("div", { className: "tsDashEmptyIcon" }, h(Icon, { name: "dashboard", size: 26 })),
        h("p", null, T(t, editing ? "dash.dropHintEdit" : "dash.emptyView"))
      ) : renderedWidgets.map((widget) => {
        const report = reportById.get(widget.reportId);
        return h(DashboardWidgetCard, {
          key: widget.id,
          widget,
          report,
          editing,
          t,
          canvasRef,
          refreshNonce,
          refreshIntervalMs: editing ? 0 : currentRefreshInterval * 1e3,
          timeRange: activeTimeRange,
          theme: activeTheme,
          dragging: dragInfo && dragInfo.kind === "widget" && dragInfo.id === widget.id,
          dropTarget: editing && dragInfo && dragInfo.kind === "widget" && dropTargetId === widget.id,
          onResize: resizeWidget,
          onRemove: removeWidget,
          onMove: moveWidget,
          onWidgetPointerDown: beginWidgetPointerDrag
        });
      }),
      dropGhost
    );
    const canvas = h(
      "div",
      {
        ref: canvasRef,
        className: cx("tsCanvas", cockpitTheme && "tsThemeCockpit", tintedTheme && "tsThemeCustom", editing && "tsCanvasEditing", editing && dropActive && "tsDropActive"),
        "data-cockpit-theme": cockpitTheme ? activeTheme : void 0,
        style: themeCanvasStyle,
        onDragOver: onCanvasDragOver,
        onDrop: onCanvasDrop,
        onPointerMove: onCanvasPointerMove,
        onPointerUp: (event) => finishWidgetPointerDrag(event, false),
        onPointerCancel: (event) => finishWidgetPointerDrag(event, true),
        onLostPointerCapture: onCanvasLostPointerCapture
      },
      editing ? h(
        "div",
        { className: "tsCanvasHint" },
        h(Icon, { name: "edit", size: 13 }),
        h("span", null, T(t, "dash.dragHint"))
      ) : null,
      cockpitTheme ? h(CockpitHero, {
        name: editing && draft ? draft.name : current.name,
        description: editing && draft ? draft.description : current.description,
        connections,
        t
      }) : null,
      grid
    );
    return h(
      "section",
      { className: "tsSection" },
      header,
      flash ? h(Banner, { variant: "success", onClose: () => setFlash(""), closeLabel: T(t, "common.close") }, flash) : null,
      error ? h(Banner, { variant: "error", onClose: () => setError(""), closeLabel: T(t, "common.close") }, error) : null,
      advisorForm,
      templateBar,
      newForm,
      suggestionsSection,
      toolbar,
      editFields,
      h(
        "div",
        { className: cx("tsDashLayout", editing && "tsDashLayoutEditing") },
        palette,
        h("div", { className: "tsDashMain" }, canvas)
      )
    );
  }

  // src/client/style.js
  var CSS = `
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
/* Cockpit theme: midnight aurora \u2014 overrides plugin tokens, not DSH host tokens. */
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
`;

  // src/client/page.js
  function chooseInitialTab(snapshot) {
    if (!snapshot || !Array.isArray(snapshot.connections) || snapshot.connections.length === 0) return "connections";
    if (Array.isArray(snapshot.dashboards) && snapshot.dashboards.length > 0) return "dashboards";
    if (Array.isArray(snapshot.reports) && snapshot.reports.length > 0) return "reports";
    return "connections";
  }
  function StudioPage(props) {
    const fallbackT = useCallback((key) => en[key] || key, []);
    const t = typeof props.t === "function" ? props.t : fallbackT;
    const [activeTab, setActiveTab] = useState("dashboards");
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [initialized, setInitialized] = useState(false);
    const [pageCockpit, setPageCockpit] = useState(false);
    const [focusSuggestionsTick, setFocusSuggestionsTick] = useState(0);
    const [focusDashboardSuggestionsTick, setFocusDashboardSuggestionsTick] = useState(0);
    const leaveGuardRef = useRef(null);
    const pageRef = useRef(null);
    const pendingIntentRef = useRef(null);
    const intentSeqRef = useRef(0);
    const aliveRef = useRef(true);
    const focusRefreshAtRef = useRef(0);
    const setLeaveGuard = useCallback((guard) => {
      leaveGuardRef.current = guard;
    }, []);
    const loadInitial = useCallback(async () => {
      if (pendingIntentRef.current === null) pendingIntentRef.current = takePendingStudioIntent();
      setLoading(true);
      setLoadError("");
      try {
        const snapshot = await fetchState();
        setData(snapshot);
        if (!initialized) {
          const latest = takePendingStudioIntent();
          const intent = latest || pendingIntentRef.current;
          pendingIntentRef.current = null;
          setActiveTab(intent && typeof intent.tab === "string" && intent.tab ? intent.tab : chooseInitialTab(snapshot));
          if (intent && intent.focus === REPORT_SUGGESTIONS_FOCUS) setFocusSuggestionsTick((tick) => tick + 1);
          if (intent && intent.focus === DASHBOARD_SUGGESTIONS_FOCUS) setFocusDashboardSuggestionsTick((tick) => tick + 1);
          setInitialized(true);
        }
      } catch (err) {
        setLoadError(errorMessage(err));
      } finally {
        setLoading(false);
      }
    }, [initialized]);
    useEffect(() => {
      loadInitial();
    }, []);
    useEffect(() => {
      aliveRef.current = true;
      return () => {
        aliveRef.current = false;
      };
    }, []);
    const refresh = useCallback(async () => {
      const snapshot = await fetchState();
      setData(snapshot);
      return snapshot;
    }, []);
    useEffect(() => {
      if (typeof window === "undefined" || typeof window.addEventListener !== "function") return void 0;
      const refreshOnFocus = () => {
        if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
        const now = Date.now();
        if (now - focusRefreshAtRef.current < 1e3) return;
        focusRefreshAtRef.current = now;
        refresh().catch(() => {
        });
      };
      window.addEventListener("focus", refreshOnFocus);
      if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
        document.addEventListener("visibilitychange", refreshOnFocus);
      }
      return () => {
        window.removeEventListener("focus", refreshOnFocus);
        if (typeof document !== "undefined" && typeof document.removeEventListener === "function") {
          document.removeEventListener("visibilitychange", refreshOnFocus);
        }
      };
    }, [refresh]);
    const switchTab = useCallback((next) => {
      if (next === activeTab) return true;
      const guard = leaveGuardRef.current;
      if (guard && !guard()) return false;
      setActiveTab(next);
      if (next !== "dashboards") setPageCockpit(false);
      requestFrame(() => {
        if (pageRef.current) pageRef.current.scrollTop = 0;
      });
      return true;
    }, [activeTab]);
    useEffect(() => {
      const unsubscribe = subscribeStudioIntents((intent) => {
        consumeStudioIntent(intent);
        if (!intent) return;
        if (!initialized) {
          pendingIntentRef.current = intent;
          return;
        }
        const seq = ++intentSeqRef.current;
        const targetTab = typeof intent.tab === "string" && intent.tab ? intent.tab : "reports";
        const focus = intent.focus;
        refresh().catch(() => {
        }).then(() => {
          if (!aliveRef.current || seq !== intentSeqRef.current) return;
          if (!switchTab(targetTab)) return;
          if (focus === REPORT_SUGGESTIONS_FOCUS) setFocusSuggestionsTick((tick) => tick + 1);
          else if (focus === DASHBOARD_SUGGESTIONS_FOCUS) setFocusDashboardSuggestionsTick((tick) => tick + 1);
        });
      });
      return unsubscribe;
    }, [initialized, refresh, switchTab]);
    useEffect(() => {
      if (!focusSuggestionsTick && !focusDashboardSuggestionsTick) return void 0;
      const timer = setTimeout(() => {
        setFocusSuggestionsTick(0);
        setFocusDashboardSuggestionsTick(0);
      }, 4e3);
      return () => clearTimeout(timer);
    }, [focusSuggestionsTick, focusDashboardSuggestionsTick]);
    const tabs = data ? [
      { id: "dashboards", label: T(t, "tab.dashboards"), icon: "dashboard", count: data.dashboards.length },
      { id: "reports", label: T(t, "tab.reports"), icon: "chart", count: data.reports.length },
      { id: "connections", label: T(t, "tab.connections"), icon: "database", count: data.connections.length },
      { id: "thingModels", label: T(t, "tab.thingModels"), icon: "cube", count: (data.thingSources || []).length }
    ] : [];
    const onTabKeyDown = (event) => {
      if (!data) return;
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      const order = ["dashboards", "reports", "connections", "thingModels"];
      const index = order.indexOf(activeTab);
      const next = order[(index + (event.key === "ArrowRight" ? 1 : order.length - 1)) % order.length];
      if (switchTab(next)) {
        requestFrame(() => focusElement(`ts-tab-${next}`));
      }
    };
    const brand = h(
      "div",
      { className: "tsHeaderBrand" },
      h("div", { className: "tsBrandIcon" }, h(StudioGlyph, { size: 25 })),
      h(
        "div",
        null,
        h("h1", { className: "tsPageTitle" }, T(t, "title")),
        h("p", { className: "tsPageSubtitle" }, T(t, "subtitle"))
      )
    );
    const tabBar = data ? h(
      "nav",
      { className: "tsTabs", role: "tablist", "aria-label": T(t, "title"), onKeyDown: onTabKeyDown },
      tabs.map((tab) => h(
        "button",
        {
          key: tab.id,
          id: `ts-tab-${tab.id}`,
          type: "button",
          role: "tab",
          className: cx("tsTab", activeTab === tab.id && "tsTabActive"),
          "aria-selected": activeTab === tab.id,
          "aria-controls": activeTab === tab.id ? `ts-panel-${tab.id}` : void 0,
          tabIndex: activeTab === tab.id ? 0 : -1,
          onClick: () => switchTab(tab.id)
        },
        h(Icon, { name: tab.icon, size: 15 }),
        h("span", null, tab.label),
        h("span", { className: "tsTabCount" }, tab.count)
      ))
    ) : null;
    let content;
    if (loading && !data) {
      content = h(
        "div",
        { className: "tsPageState", role: "status" },
        h(Spinner),
        h("p", null, T(t, "loading"))
      );
    } else if (!data) {
      content = h(
        "div",
        { className: "tsPageState" },
        h(Banner, { variant: "error" }, loadError || T(t, "loadFailed")),
        h(
          "button",
          { type: "button", className: "ts-btn ts-btnPrimary", onClick: loadInitial },
          h(Icon, { name: "refresh", size: 14 }),
          T(t, "retry")
        )
      );
    } else {
      const viewProps = {
        data,
        onRefresh: refresh,
        t,
        setLeaveGuard,
        setActiveTab: switchTab,
        setPageCockpit,
        focusSuggestionsTick,
        focusDashboardSuggestionsTick
      };
      content = h(
        "div",
        {
          className: "tsTabPanel",
          id: `ts-panel-${activeTab}`,
          role: "tabpanel",
          "aria-labelledby": `ts-tab-${activeTab}`
        },
        activeTab === "dashboards" ? h(DashboardsView, viewProps) : activeTab === "reports" ? h(ReportsView, viewProps) : activeTab === "thingModels" ? h(ThingModelsView, viewProps) : h(ConnectionsView, viewProps)
      );
    }
    return h(
      "div",
      {
        className: cx("tsPage", pageCockpit && "tsPageCockpit"),
        "data-cockpit-theme": pageCockpit || void 0,
        ref: pageRef
      },
      h("style", null, CSS),
      h("header", { className: "tsPageHeader" }, brand, tabBar),
      h("main", { className: "tsPageMain" }, content)
    );
  }
  function StudioIcon({ size = 20 }) {
    return h(
      "span",
      { style: { display: "inline-flex", alignItems: "center", justifyContent: "center" } },
      h(StudioGlyph, { size: size || 20 })
    );
  }

  // shared/tool-names.js
  var PROPOSE_REPORT_TOOL_NAME = "db_propose_report";
  var PROPOSE_DASHBOARD_TOOL_NAME = "db_propose_dashboard";

  // src/client/proposal-turn.js
  var PROPOSAL_AUTO_OPEN_WINDOW_MS = 2e4;
  var HANDLED_TURN_LIMIT = 200;
  var handledTurns = /* @__PURE__ */ new Map();
  function isAppendToolResult(event) {
    return Boolean(event) && event.type === "tool/result" && event.surfaceOp === "append";
  }
  function resultCallId(event) {
    const message = event && event.data && event.data.message;
    if (!message) return "";
    const source = message.source;
    if (source && source.callId !== void 0 && source.callId !== null) return String(source.callId);
    if (message.toolCallId !== void 0 && message.toolCallId !== null) return String(message.toolCallId);
    return "";
  }
  function normalizeProposalCount(value) {
    const count = value && typeof value === "object" ? value.count : 0;
    return Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
  }
  function createProposalDefinition({ kind, toolName }) {
    return {
      kind,
      match: (event) => {
        if (!event || typeof event !== "object") return null;
        if (event.type === "turn/start") return { id: String(event.data.turn), role: "start" };
        if (event.type === "tool/call") return { id: String(event.data.turn), role: "update" };
        if (isAppendToolResult(event)) return { id: String(event.data.turn), role: "update" };
        return null;
      },
      start: (_context, match) => ({
        turn: match.event.data.turn,
        calls: /* @__PURE__ */ new Map(),
        count: 0
      }),
      update: (context, match) => {
        const event = match.event;
        const state = context.state ?? { turn: event?.data?.turn ?? 0, calls: /* @__PURE__ */ new Map(), count: 0 };
        if (!event) return state;
        if (event.type === "tool/call") {
          const calls = new Map(state.calls);
          calls.set(String(event.data.callId), String(event.data.name || ""));
          return { ...state, calls };
        }
        if (!isAppendToolResult(event)) return state;
        const message = event.data.message;
        if (!message || message.isError === true || event.data.error !== void 0) return state;
        if (state.calls.get(resultCallId(event)) !== toolName) return state;
        return { ...state, count: state.count + 1 };
      },
      buildLocationData: (context, scope, previous) => {
        const state = context.state;
        if (scope !== "turn" || !state || state.count === 0) return null;
        if (previous && previous.kind === "turn" && previous.turn === state.turn && previous.key === kind && previous.value && previous.value.count === state.count) return previous;
        return {
          kind: "turn",
          turn: state.turn,
          key: kind,
          value: { count: state.count }
        };
      }
    };
  }
  function isFreshClosedProposalTurn(turn, count, now = Date.now(), windowMs = PROPOSAL_AUTO_OPEN_WINDOW_MS) {
    if (!(count > 0)) return false;
    if (!turn || turn.status !== "closed") return false;
    const endTime = turn.end && turn.end.time;
    if (!Number.isFinite(endTime)) return false;
    const age = now - endTime;
    return age >= -5e3 && age <= windowMs;
  }
  function proposalTurnKey(turn, scope = "") {
    if (!turn) return "";
    const end = turn.end;
    let base = "";
    if (end && (end.seq !== void 0 || end.time !== void 0)) {
      base = `end:${String(end.seq ?? "")}:${String(end.time ?? "")}`;
    } else {
      const start = turn.start;
      if (start && (start.seq !== void 0 || start.time !== void 0)) {
        base = `start:${String(start.seq ?? "")}:${String(start.time ?? "")}`;
      }
    }
    if (!base) return "";
    return scope ? `${scope}|${base}` : base;
  }
  function scopeHandledTurns(scope, create) {
    let set = handledTurns.get(scope);
    if (set === void 0 && create) {
      set = /* @__PURE__ */ new Set();
      handledTurns.set(scope, set);
    }
    return set;
  }
  function isProposalTurnHandled(turn, scope = "") {
    const key = proposalTurnKey(turn, scope);
    const set = scopeHandledTurns(scope, false);
    return key !== "" && set !== void 0 && set.has(key);
  }
  function markProposalTurnHandled(turn, scope = "") {
    const key = proposalTurnKey(turn, scope);
    if (!key) return false;
    const set = scopeHandledTurns(scope, true);
    if (set.has(key)) return false;
    set.add(key);
    if (set.size > HANDLED_TURN_LIMIT) {
      const oldest = set.values().next().value;
      set.delete(oldest);
    }
    return true;
  }
  function readTurnProposalData(source, turn, key) {
    if (source && typeof source.getSnapshot === "function") return source.getSnapshot();
    return turn && turn.data && typeof turn.data.get === "function" ? turn.data.get(key) : void 0;
  }
  function useTurnProposalCount(turn, key) {
    const source = turn && turn.data && typeof turn.data.source === "function" ? turn.data.source(key) : null;
    const [value, setValue] = useState(() => readTurnProposalData(source, turn, key));
    useEffect(() => {
      if (!source || typeof source.subscribe !== "function") return void 0;
      setValue(source.getSnapshot());
      return source.subscribe(() => setValue(source.getSnapshot()));
    }, [source]);
    return normalizeProposalCount(value);
  }
  function canAutoOpenProposalSection(element) {
    if (typeof document === "undefined" || typeof window === "undefined") return false;
    if (document.visibilityState === "hidden") return false;
    if (typeof document.hasFocus === "function" && !document.hasFocus()) return false;
    const active = document.activeElement;
    if (active) {
      const tag = typeof active.tagName === "string" ? active.tagName.toUpperCase() : "";
      if (active.isContentEditable || tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return false;
    }
    const viewHeight = window.innerHeight || 0;
    const viewWidth = window.innerWidth || 0;
    if (element && typeof element.getBoundingClientRect === "function" && viewHeight > 0 && viewWidth > 0) {
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return false;
      if (rect.bottom <= 0 || rect.top >= viewHeight || rect.right <= 0 || rect.left >= viewWidth) return false;
    }
    return true;
  }
  var TAIL_STYLE = {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: "8px",
    margin: "6px 0",
    padding: "8px 12px",
    border: "1px solid rgba(127, 127, 127, 0.28)",
    borderRadius: "10px",
    background: "rgba(127, 127, 127, 0.08)",
    fontSize: "13px",
    lineHeight: 1.5
  };
  var TAIL_TEXT_STYLE = { display: "flex", flexDirection: "column", gap: "2px", minWidth: 0 };
  var TAIL_TITLE_STYLE = { fontWeight: 600 };
  var TAIL_HINT_STYLE = { opacity: 0.72, fontSize: "12px" };
  var TAIL_BUTTON_STYLE = {
    flex: "none",
    padding: "3px 10px",
    border: "1px solid rgba(127, 127, 127, 0.35)",
    borderRadius: "6px",
    background: "transparent",
    color: "inherit",
    fontSize: "12px",
    lineHeight: 1.5,
    cursor: "pointer"
  };
  function createProposalTurnTail({ kind, scope, copy, openView }) {
    return function ProposalTurnTail({ turn, t }) {
      const count = useTurnProposalCount(turn, kind);
      const rootRef = useRef(null);
      const autoAttemptedRef = useRef(false);
      const turnStatus = turn && turn.status;
      const turnEndSeq = turn && turn.end ? turn.end.seq : void 0;
      const turnEndTime = turn && turn.end ? turn.end.time : void 0;
      useEffect(() => {
        if (count <= 0 || autoAttemptedRef.current) return void 0;
        if (isProposalTurnHandled(turn, scope)) {
          autoAttemptedRef.current = true;
          return void 0;
        }
        if (!isFreshClosedProposalTurn(turn, count, Date.now())) return void 0;
        let cancelled = false;
        requestFrame(() => {
          if (cancelled || autoAttemptedRef.current) return;
          autoAttemptedRef.current = true;
          if (!canAutoOpenProposalSection(rootRef.current)) return;
          if (!markProposalTurnHandled(turn, scope)) return;
          openView();
        });
        return () => {
          cancelled = true;
        };
      }, [count, turnStatus, turnEndSeq, turnEndTime]);
      if (count <= 0) return null;
      return h(
        "div",
        { className: "tsProposalTurnTail", ref: rootRef, style: TAIL_STYLE },
        h(
          "div",
          { className: "tsProposalTurnTailText", style: TAIL_TEXT_STYLE },
          h(
            "span",
            { className: "tsProposalTurnTailTitle", style: TAIL_TITLE_STYLE },
            T(t, copy.title, { count })
          ),
          h(
            "span",
            { className: "tsProposalTurnTailHint", style: TAIL_HINT_STYLE },
            T(t, copy.hint, { count })
          )
        ),
        h("button", {
          type: "button",
          className: "tsProposalTurnTailAction",
          style: TAIL_BUTTON_STYLE,
          onClick: () => {
            markProposalTurnHandled(turn, scope);
            openView();
          }
        }, T(t, copy.action))
      );
    };
  }

  // src/client/report-turn.js
  var REPORT_PROPOSAL_KIND = "db-report-proposals";
  var REPORT_PROPOSAL_DATA_KEY = REPORT_PROPOSAL_KIND;
  var reportProposalDefinition = createProposalDefinition({
    kind: REPORT_PROPOSAL_KIND,
    toolName: PROPOSE_REPORT_TOOL_NAME
  });
  var ReportTurnTail = createProposalTurnTail({
    kind: REPORT_PROPOSAL_DATA_KEY,
    scope: REPORT_PROPOSAL_KIND,
    copy: {
      title: "reports.turnTail.title",
      hint: "reports.turnTail.hint",
      action: "reports.turnTail.action"
    },
    openView: requestReportSuggestionsView
  });
  function registerReportTurnPlugin() {
    return {
      name: `${PANEL_ID}:report-turn`,
      inject: ["slots", "uiConversation"],
      apply(subCtx) {
        subCtx.uiConversation.events.register(reportProposalDefinition);
        subCtx.slots.inject("conversation.chat.turnTail", () => subCtx.slots.register({
          name: "conversation.chat.turnTail",
          id: `${PANEL_ID}:report-proposals`,
          locale: NS
        }, ReportTurnTail));
      }
    };
  }

  // src/client/dashboard-turn.js
  var DASHBOARD_PROPOSAL_KIND = "db-dashboard-proposals";
  var DASHBOARD_PROPOSAL_DATA_KEY = DASHBOARD_PROPOSAL_KIND;
  var dashboardProposalDefinition = createProposalDefinition({
    kind: DASHBOARD_PROPOSAL_KIND,
    toolName: PROPOSE_DASHBOARD_TOOL_NAME
  });
  var DashboardTurnTail = createProposalTurnTail({
    kind: DASHBOARD_PROPOSAL_DATA_KEY,
    scope: DASHBOARD_PROPOSAL_KIND,
    copy: {
      title: "dash.turnTail.title",
      hint: "dash.turnTail.hint",
      action: "dash.turnTail.action"
    },
    openView: requestDashboardSuggestionsView
  });
  function registerDashboardTurnPlugin() {
    return {
      name: `${PANEL_ID}:dashboard-turn`,
      inject: ["slots", "uiConversation"],
      apply(subCtx) {
        subCtx.uiConversation.events.register(dashboardProposalDefinition);
        subCtx.slots.inject("conversation.chat.turnTail", () => subCtx.slots.register({
          name: "conversation.chat.turnTail",
          id: `${PANEL_ID}:dashboard-proposals`,
          locale: NS
        }, DashboardTurnTail));
      }
    };
  }

  // src/client/app.js
  var plugin = {
    inject: [...CLIENT_SERVICE_NAMES],
    apply(ctx) {
      bindConnectionRpc(ctx);
      bindConversationBridge(ctx);
      const slots = readClientService(ctx, "slots");
      const locale = readClientService(ctx, "locale");
      if (slots === void 0 || locale === void 0) return;
      ctx.effect(() => registerLocale(locale, { zh, en }), "dsh-database-studio: locale dictionaries");
      injectSlot(slots, SLOT_MAIN, () => registerSlot(slots, {
        name: SLOT_MAIN,
        key: PANEL_ID,
        locale: NS
      }, StudioPage));
      if (canBindLocale(locale)) {
        const t = localeTranslator(locale);
        injectSlot(slots, SLOT_SIDEBAR_PANELLIST, () => registerSlot(slots, {
          name: SLOT_SIDEBAR_PANELLIST,
          id: PANEL_ID,
          order: 25,
          locale: NS,
          label: () => t("panel")
        }, StudioIcon));
      }
      if (typeof ctx.plugin === "function") {
        for (const turnPlugin of [registerReportTurnPlugin(), registerDashboardTurnPlugin()]) {
          try {
            ctx.plugin(turnPlugin);
          } catch {
          }
        }
      }
    }
  };

  // src/client/index.js
  defineClientModule({
    id: ENTRY_ID,
    initRuntime,
    createPlugin: () => plugin
  });
})();

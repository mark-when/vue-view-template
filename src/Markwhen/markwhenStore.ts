import { defineStore } from "pinia";
import { computed, ref } from "vue";
import {
  connectViewClient,
  equivalentPaths,
  type ColorMap,
  type DisplayScale,
  type DocumentState,
  type EventPath,
  type InteractionState,
  type ViewThemePayload,
} from "@markwhen/view-client";
import type {
  DateFormat,
  DateRangeIso,
  DateTimeGranularity,
} from "@markwhen/parser";

export const useMarkwhenStore = defineStore("markwhen", () => {
  const theme = ref<ViewThemePayload>();
  const documentState = ref<DocumentState>();
  const interaction = ref<InteractionState>({});

  const isDark = computed(() => Boolean(theme.value?.isDark));
  const colorMap = computed<ColorMap>(
    () => documentState.value?.colorMap ?? { default: {} }
  );

  const onJumpToPath = ref((path: EventPath) => {});
  const onJumpToRange = ref((range: DateRangeIso) => {});

  const client = connectViewClient(
    {
      theme(t) {
        theme.value = t;
      },
      document(doc) {
        documentState.value = doc;
      },
      interaction(next) {
        interaction.value = next;
      },
      jumpToPath: ({ path }) => {
        onJumpToPath.value?.(path);
      },
      jumpToRange: ({ dateRangeIso }) => {
        onJumpToRange.value?.(dateRangeIso);
      },
    },
    { autoApplyTheme: true }
  );

  const setHoveringPath = (path?: EventPath) => {
    client.sendEvent("setHoveringPath", path);
  };

  const setDetailEventPath = (path?: EventPath) => {
    client.sendEvent("setDetailPath", path);
  };

  const setText = (text: string, at?: { from: number; to: number }) => {
    void client.request("setText", { text, at }).catch(() => {});
  };

  const showInEditor = (path: EventPath) => {
    void client.request("showInEditor", path).catch(() => {});
  };

  const isDetailEventPath = (path: EventPath | undefined) =>
    !!path && equivalentPaths(path, interaction.value?.detailPath);

  const createEventFromRange = (
    dateRangeIso: DateRangeIso,
    granularity: DateTimeGranularity,
    immediate: boolean = true
  ) => {
    void client
      .request("newEvent", { dateRangeIso, granularity, immediate })
      .catch(() => {});
  };

  const editEventDateRange = (
    path: EventPath,
    dateRangeIso: DateRangeIso,
    scale: DisplayScale,
    preferredInterpolationFormat: DateFormat | undefined
  ) => {
    const params = {
      path,
      range: dateRangeIso,
      scale,
      preferredInterpolationFormat,
    };
    void client.request("editEventDateRange", params).catch(() => {});
  };

  const requestStateUpdate = () => {
    void client
      .request("getTheme")
      .then((t) => {
        if (t) theme.value = t as ViewThemePayload;
      })
      .catch(() => {});
    void client
      .request("getDocument")
      .then((d) => {
        if (d) documentState.value = d as DocumentState;
      })
      .catch(() => {});
    void client
      .request("getInteraction")
      .then((i) => {
        if (i) interaction.value = i as InteractionState;
      })
      .catch(() => {});
  };

  return {
    theme,
    isDark,
    colorMap,
    document: documentState,
    markwhen: documentState,
    interaction,

    onJumpToPath,
    onJumpToRange,

    requestStateUpdate,
    setHoveringPath,
    setDetailEventPath,
    isDetailEventPath,
    setText,
    showInEditor,
    createEventFromRange,
    editEventDateRange,
  };
});

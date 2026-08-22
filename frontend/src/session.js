import { CORE_IDS } from "./events.js";

function initialCoreStatuses() {
  return Object.fromEntries(
    CORE_IDS.map((core) => [core, "LISTENING"]),
  );
}

export function createSession(startedAt = null) {
  const active = startedAt !== null && startedAt !== undefined;
  return {
    status: active ? "running" : "idle",
    phase: active ? "CONNECTING" : "STANDBY",
    coreStatuses: initialCoreStatuses(),
    acts: [],
    speakingCore: null,
    pendingSpeakers: [],
    result: null,
    error: "",
    startedAt,
    elapsedMs: 0,
  };
}

export function applyStreamEvent(session, event) {
  switch (event.type) {
    case "phase":
      return {
        ...session,
        status: "running",
        phase: event.phase,
      };
    case "core_status":
      return {
        ...session,
        coreStatuses: {
          ...session.coreStatuses,
          [event.core]: event.status,
        },
      };
    case "act": {
      const hasSpeaker = session.speakingCore !== null;
      return {
        ...session,
        status: "running",
        acts: [...session.acts, event],
        // keep the core lights in the same order as the public acts
        speakingCore: hasSpeaker ? session.speakingCore : event.act.core,
        pendingSpeakers: hasSpeaker
          ? [...session.pendingSpeakers, event.act.core]
          : session.pendingSpeakers,
      };
    }
    case "result":
      return {
        ...session,
        status: "complete",
        phase: "COMPLETE",
        speakingCore: null,
        pendingSpeakers: [],
        result: event,
        error: "",
      };
    case "error":
      return {
        ...session,
        status: "error",
        phase: "FAILED",
        speakingCore: null,
        pendingSpeakers: [],
        error: event.message,
      };
    default:
      return session;
  }
}

export function advanceSpeakerPresentation(session) {
  const [nextSpeaker = null, ...remainingSpeakers] = session.pendingSpeakers;
  return {
    ...session,
    speakingCore: nextSpeaker,
    pendingSpeakers: remainingSpeakers,
  };
}

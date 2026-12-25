/** @typedef {"closed" | "open" | "minimized"} AiPanelState */
/** @typedef {"toggle" | "open" | "close" | "minimize"} AiPanelAction */

/**
 * Keeps the global assistant panel transitions predictable and testable.
 * @param {AiPanelState} state
 * @param {AiPanelAction} action
 * @returns {AiPanelState}
 */
export function reduceAiPanelState(state, action) {
  switch (action) {
    case "toggle":
      return state === "open" ? "closed" : "open";
    case "open":
      return "open";
    case "close":
      return "closed";
    case "minimize":
      return state === "open" ? "minimized" : state;
    default:
      return state;
  }
}

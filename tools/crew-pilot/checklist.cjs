// Experimental prompt selection for synthetic exercises only.
module.exports = function checklist(task) {
  const prefix = 'Optional checklist: '
  if (/^(reconcile|organize|clarify|identify|summarize|who)\b/i.test(task) && /\b(ownership|owns|owners?|assignments?|roster|handoff)\b/i.test(task)) {
    return prefix + 'For project ownership choose Command. Report the previous and current owner from the supplied facts. Mention only relevant holds.'
  }
  if (/^(audit|verify|review|check)\b/i.test(task) && /\b(seconds?|milliseconds?|ms|minutes?)\b/i.test(task)) {
    return prefix + 'For timing audits choose Quality. Quote the limit and observed times, including repeated measurements. Compare each trial to the requirement and give a verdict.'
  }
  if (/\bHome (?:flow|tile|card|screen)\b/.test(task) && /^(simulate|critique|describe|show|walk through)\b/i.test(task)) {
    return prefix + 'For Home visual concepts and simulated flows, choose Design. Then show the result on a card and the steps in its thread.'
  }
  if (/^name (?:a|an|one)\b/i.test(task) && !/\b(project|Home|brand|crew|review|owner|code|app|release|approval|Zoke|Zoki)\b/i.test(task)) {
    return prefix + 'For unrelated example requests, choose None. Then give one valid example without claiming it is the only one.'
  }
  return prefix + 'First choose the crew or None. Then answer independently. None still gets an answer. Respect holds and state evidence gaps.'
}

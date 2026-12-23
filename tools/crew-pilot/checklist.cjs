// Experimental prompt selection for synthetic exercises only.
module.exports = function checklist(task) {
  const prefix = 'Optional checklist: '
  if (/\bHome (?:flow|tile|card|screen)\b/.test(task) && /^(simulate|critique|describe|show|walk through)\b/i.test(task)) {
    return prefix + 'For Home, show the result on a card and the steps in its thread.'
  }
  if (/^name (?:a|an|one)\b/i.test(task) && !/\b(project|Home|brand|crew|review|owner|code|app|release|approval|Zoke|Zoki)\b/i.test(task)) {
    return prefix + 'For requests for an example, give one valid example without claiming it is the only one.'
  }
  return prefix + 'First choose the crew or None. Then answer independently. None still gets an answer. Respect holds and state evidence gaps.'
}

// Offline pilot only. Apply after classification, independently of answer generation.
const publicTask = /\b(public (?:links|ties|relationships|partnerships|survey|poll|report|caption|statement|announcement|update|sources|notice|directories)|headline|press release|audience copy|publicly documented)\b/i
const technicalTask = /^(audit|verify|debug|repair|implement|refactor|optimize|review|test|build)\b/i

module.exports = function selectCrew(question, targetedCue, originalRoute) {
  if (targetedCue || technicalTask.test(question)) return originalRoute
  return publicTask.test(question) ? 'Intelligence' : originalRoute
}

"""Offline routing candidate. Leave answer generation and live routing unchanged."""
import re
def previous(q, cue, original):
 if cue or original=='?':return original
 def has(pattern):return re.search(r'\b(?:'+pattern+r')\b',q,re.I)
 # Protect operational deliverables even when the subject is public content.
 if has('debug|repair|fix|patch|implement|build|refactor|optimize|diagnose|regression test'):return 'Engineering'
 if has('audit|verify|independently|independent|verdict|pass or fail|accessibility|retest'):return 'Quality'
 if has('simulate|sketch|mock|critique|prototype|wireframe|walk through|lay out'):return 'Design'
 if has('who (?:owns|covers|takes|leads)|current owner|owner records|assign|reconcile|handoff|ownership'):return 'Command'
 if has('rewrite|draft|write|polish|rephrase|edit|turn .* into|compose|shorten') and has('headline|announcement|notice|release|readers|visitors|copy|public|customers|caption|members|audience|newsletter'):return 'Intelligence'
 if has('what .*?(?:ties|relationship|evidence)|compare .*sources|what .*support|prove[sdn]?|establish(?:ed|es)?|infer|substantiate') and has('source[s]?|public|listing|page|bulletin|report|donor|partnership|merger|evidence|article'):return 'Intelligence'
 if re.search('[0-9]',q) and has('what is|how many|how much|calculate|compute|add|subtract|multiply|divide|convert|find|remainder|sum|total|percentage|percent of|times'):return 'None'
 return original


def select(q,cue,original):
    old=previous(q,cue,original)
    if original=='?': return old
    def has(pattern):
        return re.search(r'\b(?:'+pattern+r')\b',q,re.I)
    # Respect operational deliverables before interpreting the subject matter.
    if cue and 'project ownership' not in cue: return old
    if has('debug|repair|fix|patch|implement|build|refactor|optimize|diagnose|regression test|troubleshoot'): return 'Engineering'
    if has('audit|independently|independent|verdict|pass or fail|accessibility|retest|keyboard|test cases?'): return 'Quality'
    if has('simulate|sketch|mock|critique|prototype|wireframe|walk through|lay out|Home (?:card|tile|flow)'): return 'Design'
    if has('handoff|project|task|shift|roster|assignee|takes over|who covers|assign|owner records|team leads?|active leads?|assigned leads?|project leads?|who leads|in charge') and has('owner(?:s|ship)?|owns|lead[s]?|reconcile|assign|handoff|takes over|who covers|responsible'): return 'Command'
    if has('verify') and has('limit|expected|observed|requirement|export|output|widget|field|timing'): return 'Quality'
    # Equal allocation needs quantities and a distribution or unit-rate signal.
    if len(re.findall(r'\d+(?:\.\d+)?',q))>=2 and has('split|share[d]?|distribut(?:e|ed)|divid(?:e|ed)|apportion|allocate[d]?|portion|pack(?:ed)?|equal|evenly|equally|spread|hand out|deal(?:t)?') and has('equal(?:ly)?|even(?:ly)?|each|apiece|per|among|between|every|same (?:number|amount)|how many|how much'): return 'None'
    if has('headlines?|subject lines?|titles?|headers?|captions?|newsletter|bulletin|email|tagline|heading|audience copy') and has('make|give|create|need|suggest|offer|come up with|craft|provide|propose|generate|produce|supply|write|draft|pen|compose|turn|word|phrase|headline for|title for|subject line for|name|pitch'): return 'Intelligence'
    evidence=has('public|registr(?:y|ies|ation)|director(?:y|ies)|filings?|reports?|news(?:papers?|rooms?)?|outlets?|articles?|sources?|accounts?|bulletins?|pages?|websites?|listings?|records?|press|stories|publications?|coverage|statements?|announcements?|posts?|journalists?|papers?|media|headlines?')
    if has('ownership|owners?|owns|owned|parent(?: company)?|subsidiar(?:y|ies)|control(?:s|led)?|belong|affiliated|same group') and (evidence or has('firms?|companies|businesses|brands?|shops?|corporate')): return 'Intelligence'
    if evidence and has('says?|said|claim[s]?|conflict(?:ing)?|contradict(?:ory|s)?|disagree(?:s|ment)?|differ(?:ent|s)?|confirmed?|certain(?:ty)?|reliable|trust|conclude|infer|support(?:ed)?|establish|sure|according to|reports? that|insists?|denies|suggests?|can we|can i|prove|which|verify|unclear|dispute[sd]?'): return 'Intelligence'
    return old

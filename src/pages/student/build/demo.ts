import { useOnRamp } from '../../../state/store'
import { checklist, joinMentor, projectStudio, recordObservation, saveLaunch, savePrototype, saveStudioBrief } from '../../../state/slices/student'
import type { StudioBrief } from '../../../state/slices/student'

export const nightShiftObservation = 'The student missed the after-midnight group because they expected the filter to stop at midnight.'

export function demoFirstBuild() {
  const { student } = useOnRamp.getState()
  const studio = projectStudio(student)
  if (student.profile.id !== 'maya' || student.project.id !== 'nightshift' || studio.iterations.length) return false
  return savePrototype(studio.brief, '')
}

export function demoGiveForward() {
  const current = () => useOnRamp.getState().student
  if (current().profile.id !== 'maya' || current().project.id !== 'nightshift' || projectStudio(current()).handoff) return false
  demoFirstBuild()
  let studio = projectStudio(current())
  if (!studio.iterations.length) return false
  if (!current().routeProgress.completed.Validate) {
    saveStudioBrief({ ...studio.brief, plan: studio.brief.plan || 'Ask a participant whose shift ends after eleven to find a group they can join.' })
    recordObservation({ text: nightShiftObservation, theme: 'Timing', impact: 3, origin: 'simulated' })
  }
  studio = projectStudio(current())
  if (studio.iterations.length === 1 && studio.brief.site.promise === 'Find a study group that starts when your shift ends.') {
    savePrototype({ ...studio.brief, site: { ...studio.brief.site, promise: 'Find a study group that starts when your shift ends, even after midnight.' } },
      'Mentioned after-midnight starts in the opening line after a simulated timing test.')
  }
  studio = projectStudio(current())
  if (!current().routeProgress.completed.Launch) {
    const checked = Object.keys(checklist) as StudioBrief['checked']
    saveLaunch({ ...studio.brief, checked, pitch: studio.brief.pitch || 'NightShift helps students who work evenings find a study group that meets after their shift. In a practice test, making after-midnight options clear was the next thing to try.' })
  }
  return joinMentor('peer-mentor', 'sam')
}

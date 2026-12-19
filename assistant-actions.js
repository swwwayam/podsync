import {generate, validate, dayStatus, required} from './engine.js';

// Build a proposed change on a copy. The caller commits only after confirmation.
export function prepareAction(state, action) {
  const next = structuredClone(state);
  const {type, employeeId, processId, date} = action;
  const roster = next.rosters[next.month];
  const employee = next.data.employees.find(e => e.id === employeeId);
  const process = next.data.processes.find(p => p.id === processId);
  const inMonth = /^\d{4}-\d{2}-\d{2}$/.test(date || '') && date.startsWith(next.month + '-') &&
    !Number.isNaN(Date.parse(date + 'T12:00:00Z')) && new Date(date + 'T12:00:00Z').toISOString().slice(0,10) === date;
  let summary;
  if (type === 'leave' || type === 'comp_off') {
    if (!employee || !inMonth) throw Error('Choose an employee and a valid date in the selected month.');
    if (next.data.absences.some(a => a.employeeId === employeeId && a.date === date)) throw Error('An absence already exists on this date.');
    next.data.absences.push({employeeId, date, type:type === 'leave' ? 'L' : 'CO'});
    roster.allocations = roster.allocations.filter(a => !(a.employeeId === employeeId && a.date === date));
    Object.values(next.rosters).forEach(r => r.status = 'Draft');
    summary = `Assign ${type === 'leave' ? 'leave' : 'comp-off'} to ${employee.name} on ${date}. Existing work that day will be removed.`;
  } else if (type === 'assign') {
    if (!employee || !process || !inMonth) throw Error('Choose an employee, process and valid date in the selected month.');
    if (!next.data.assignments.some(a => a.employeeId === employeeId && a.processId === processId)) throw Error('This employee is not eligible for that process.');
    if (dayStatus(next.data, roster, employeeId, date) !== 'W' || !required(process,date,next.data.holidays)) throw Error('The employee or process is unavailable on this date.');
    const work = roster.allocations.filter(a => a.employeeId === employeeId && a.date === date);
    if (work.some(a => a.processId === processId) || work.length >= employee.capacity) throw Error('This allocation already exists or exceeds daily capacity.');
    roster.allocations.push({employeeId, processId, date, source:'assistant'});
    roster.status = 'Draft';
    summary = `Assign ${employee.name} to ${process.type} on ${date}.`;
  } else if (type === 'generate') {
    next.rosters[next.month] = generate(next.data, next.month);
    summary = `Regenerate ${next.month}. This replaces existing manual edits.`;
  } else if (type === 'publish') {
    if (validate(next.data, roster).issues.length) throw Error('Resolve blocking issues before publishing.');
    roster.status = 'Published';
    summary = `Publish the ${next.month} roster locally.`;
  } else if (type === 'conflicts') {
    return {summary:`Open conflicts (${validate(next.data, roster).issues.length} blocking issues).`, next:null};
  } else throw Error('No supported action was proposed.');
  const issues = validate(next.data, next.rosters[next.month]).issues.length;
  return {summary, next, issues};
}

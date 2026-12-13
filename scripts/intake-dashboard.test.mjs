import assert from 'node:assert/strict';
import test from 'node:test';
import { loadTs } from './test-ts-loader.mjs';
function elements(node) {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!node || typeof node !== 'object') return [];
  return [node, ...elements(node.props?.children)];
}
function harness(role) {
  const filters = [], added = [], inboxes = [], views = [];
  let slotsExpanded = true;
  const Notes = () => null, Leads = () => null;
  const ctx = {
    role, username: 'staff', scopedLeads: [
      { id: 'new', status: 'New', name: 'New customer' },
      { id: 'job', status: 'Job In Progress', name: 'Active job' },
      { id: 'done', status: 'Job Done', name: 'Finished job' },
      { id: 'caulk-new', status: 'New', name: 'Caulk customer', leadBrand: 'groutncaulk' },
      { id: 'caulk-done', status: 'Job Done', name: 'Caulk job', leadBrand: 'groutncaulk' },
    ], counts: {}, assignableTechnicians: [], staff: [], inspectionStaff: [], staffLocations: [],
    unreadReplyCount: 0, globalSearch: '',
    openLeadsFiltered: (statuses, brand) => filters.push([Array.from(statuses), brand]),
    startNewLead: brand => added.push(brand), openInbox: brand => inboxes.push(brand),
    setCurrentView: (view, options) => views.push([view, options?.brand]),
  };
  const { ManagerDashboard } = loadTs('components/admin/ManagerDashboard.tsx', {
    react: {
      useState: value => value === true ? [slotsExpanded, update => { slotsExpanded = update(slotsExpanded); }] : [value, () => {}],
      useRef: current => ({ current }), useMemo: fn => fn(), useCallback: fn => fn, useEffect: () => {},
    },
    '@/components/admin/AdminPageContext': { useAdminPageCtx: () => ctx },
    '@/components/admin/ManagerNotesCard': { ManagerNotesCard: Notes },
    '@/components/admin/views/LeadsView': { LeadsView: Leads },
  });
  const render = () => elements(ManagerDashboard());
  return { nodes: render(), render, filters, added, inboxes, views, Notes, Leads };
}
const sections = h => h.nodes.filter(n => n.type === 'section' && n.props['aria-label']?.startsWith('Today at a Glance'));
const cards = section => elements(section).filter(n => n.type === 'button' && /leads \(click to view\)$/.test(n.props.title || ''));
const text = node => Array.isArray(node) ? node.map(text).join('') : typeof node === 'string' ? node : node?.props ? text(node.props.children) : '';
test('Intake renders the exact Manager stage sequence, counts and click filters through Job Done', () => {
  const intake = harness('intake'), manager = harness('manager');
  assert.equal(sections(intake).length, 2);
  for (const [index, section] of sections(intake).entries()) {
    const managerCards = cards(sections(manager)[index]);
    const expected = managerCards.slice(0, managerCards.findIndex(n => n.props.title.startsWith('Job Done:')) + 1);
    assert.deepEqual(cards(section).map(n => n.props.title), expected.map(n => n.props.title));
    assert.equal(cards(section).length, 12);
    cards(section).forEach(n => n.props.onClick());
    expected.forEach(n => n.props.onClick());
  }
  assert.deepEqual(intake.filters, manager.filters);
  assert.equal(cards(sections(intake)[0])[0].props.title, 'Total Leads: 3 leads (click to view)');
  assert.equal(cards(sections(intake)[1])[0].props.title, 'Total Leads: 2 leads (click to view)');
  assert.ok(cards(sections(intake)[0]).some(n => n.props.title === 'Job In Progress: 1 leads (click to view)'));
  assert.ok(cards(sections(intake)[1]).some(n => n.props.title === 'Job In Progress: 0 leads (click to view)'));
  assert.deepEqual(intake.filters[0], [[], 'groutix']);
  assert.deepEqual(intake.filters[13], [['New', 'New Lead'], 'groutncaulk']);
});
test('dashboard keeps shared slots and opens the matching brand from every header action', () => {
  const h = harness('intake');
  const manager = harness('manager');
  assert.equal(h.nodes.filter(n => n.type === h.Notes).length, 1);
  assert.ok(elements(sections(h)[0]).some(n => n.type === h.Notes));
  assert.ok(!elements(sections(h)[1]).some(n => n.type === h.Notes));
  assert.ok(h.nodes.some(n => n.type === h.Leads));
  const titles = manager.nodes.filter(n => n.type === 'h2').map(n => text(n).trim());
  assert.deepEqual(titles, ['Today at a Glance · Groutix', 'Today at a Glance · Grout & Caulk', 'Available Slots (Working Days)']);
  for (const section of sections(manager)) {
    for (const name of ['Add Lead', 'Open Inbox', 'Open Dispatch']) {
      const action = elements(section).find(n => n.type === 'button' && text(n).trim() === name);
      assert.ok(action);
      action.props.onClick();
    }
  }
  assert.deepEqual(manager.added, ['groutix', 'groutncaulk']);
  assert.deepEqual(manager.inboxes, ['groutix', 'groutncaulk']);
  assert.deepEqual(manager.views, [['dispatch', 'groutix'], ['dispatch', 'groutncaulk']]);
});
test('the dashboard starts with Today at a Glance and can hide and reopen the shared slot details', () => {
  const manager = harness('manager');
  const firstContent = manager.nodes.slice(1).find(node => typeof node.type === 'string');
  assert.match(firstContent.props['aria-label'], /^Today at a Glance.*Groutix$/);
  const readSlots = nodes => {
    const section = nodes.find(node => node.props['aria-labelledby'] === 'available-slots-title');
    const children = elements(section);
    return {
      toggle: children.find(node => node.props['aria-controls']?.includes('available-slots-content')),
      filters: children.find(node => node.props.id === 'available-slots-filters'),
      content: children.find(node => node.props.id === 'available-slots-content'),
    };
  };
  const initial = readSlots(manager.nodes);
  assert.equal(initial.toggle.props['aria-expanded'], true);
  assert.equal(initial.content.props.hidden, false);
  initial.toggle.props.onClick();
  const collapsed = readSlots(manager.render());
  assert.equal(collapsed.toggle.props['aria-expanded'], false);
  assert.equal(collapsed.filters.props.className, 'hidden');
  assert.equal(collapsed.content.props.hidden, true);
  collapsed.toggle.props.onClick();
  const reopened = readSlots(manager.render());
  assert.equal(reopened.toggle.props['aria-expanded'], true);
  assert.equal(reopened.content.props.hidden, false);
});
test('Intake can access the requested screens and personal notes while administration stays restricted', () => {
  const { canView, canAccessApi } = loadTs('lib/roles.ts');
  for (const view of ['jobs', 'leads', 'inbox', 'dispatch', 'schedule', 'completed']) assert.equal(canView('intake', view), true);
  for (const view of ['settings', 'team', 'analytics']) assert.equal(canView('intake', view), false);
  assert.equal(canAccessApi('intake', '/api/admin/manager-notes'), true);
  assert.equal(canAccessApi('intake', '/api/admin/users'), false);
  assert.equal(canAccessApi('technician', '/api/admin/manager-notes'), false);
});

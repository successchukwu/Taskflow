import { test, expect } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import {
  createProject,
  createTask,
  dashboardStat,
  dateInput,
  expectToast,
  filterBarSearchInput,
  filterSelect,
  gotoRoute,
  headerSearchInput,
  kanbanColumn,
  KEYS,
  resetApp,
  storedProjects,
  storedSettings,
  storedTasks,
  taskCard,
  type TaskFields,
} from './helpers'

test.describe('1. Task creation', () => {
  test.beforeEach(async ({ page }) => {
    await resetApp(page)
  })

  test('creates a valid task and it appears immediately', async ({ page }) => {
    await createTask(page, { title: 'Write the QA report', description: 'Cover all 13 areas' })
    await gotoRoute(page, '#/tasks')
    await expect(taskCard(page, 'Write the QA report')).toBeVisible()
    await expect(page.getByText('Cover all 13 areas')).toBeVisible()
  })

  test('rejects an empty title', async ({ page }) => {
    await gotoRoute(page, '#/tasks')
    await page.locator('main').getByRole('button', { name: 'New task' }).first().click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Create task' }).click()
    await expect(dialog).toBeVisible()
    const validationMessage = await dialog.getByLabel('Title').evaluate(
      (el: HTMLInputElement) => el.validationMessage,
    )
    expect(validationMessage.length).toBeGreaterThan(0)
    expect(await storedTasks(page)).toHaveLength(0)
  })

  test('rejects a whitespace-only title with a visible error', async ({ page }) => {
    await gotoRoute(page, '#/tasks')
    await page.locator('main').getByRole('button', { name: 'New task' }).first().click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Title').fill('     ')
    await dialog.getByRole('button', { name: 'Create task' }).click()
    await expect(dialog.getByText('Please enter a task title.')).toBeVisible()
    expect(await storedTasks(page)).toHaveLength(0)
  })

  test('created tasks receive unique IDs', async ({ page }) => {
    await createTask(page, { title: 'First task' })
    await createTask(page, { title: 'Second task' })
    const tasks = await storedTasks(page)
    expect(tasks).toHaveLength(2)
    expect(tasks[0].id).toBeTruthy()
    expect(tasks[1].id).toBeTruthy()
    expect(tasks[0].id).not.toBe(tasks[1].id)
  })

  test('tasks persist after a refresh', async ({ page }) => {
    await createTask(page, { title: 'Survives reload', priority: 'high' })
    await page.reload()
    await gotoRoute(page, '#/tasks')
    await expect(taskCard(page, 'Survives reload')).toBeVisible()
    const tasks = await storedTasks(page)
    expect(tasks.find((task) => task.title === 'Survives reload')?.priority).toBe('high')
  })
})

test.describe('2. Task editing', () => {
  test.beforeEach(async ({ page }) => {
    await resetApp(page)
  })

  test('edits a task, preserves createdAt, bumps updatedAt, leaves others alone', async ({
    page,
  }) => {
    await createTask(page, { title: 'Original title', description: 'old description' })
    await createTask(page, { title: 'Untouched task' })
    await gotoRoute(page, '#/tasks')

    const before = await storedTasks(page)
    const original = before.find((task) => task.title === 'Original title')!
    const untouched = before.find((task) => task.title === 'Untouched task')!
    await page.waitForTimeout(30)

    await taskCard(page, 'Original title').getByLabel('Edit task').click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByRole('heading', { name: 'Edit task' })).toBeVisible()
    await dialog.getByLabel('Title').fill('Updated title')
    await dialog.getByLabel('Description').fill('new description')
    await dialog.getByLabel('Priority').selectOption('urgent')
    await dialog.getByRole('button', { name: 'Save changes' }).click()
    await expect(dialog).toBeHidden()
    await expectToast(page, 'Task updated.')

    await expect(taskCard(page, 'Updated title')).toBeVisible()
    await expect(taskCard(page, 'Original title')).toHaveCount(0)

    const after = await storedTasks(page)
    const updated = after.find((task) => task.id === original.id)!
    const untouchedAfter = after.find((task) => task.id === untouched.id)!
    expect(updated.title).toBe('Updated title')
    expect(updated.description).toBe('new description')
    expect(updated.priority).toBe('urgent')
    expect(updated.createdAt).toBe(original.createdAt)
    expect(new Date(updated.updatedAt).getTime()).toBeGreaterThan(
      new Date(original.updatedAt).getTime(),
    )
    expect(untouchedAfter).toEqual(untouched)
  })
})

test.describe('3. Task deletion', () => {
  test.beforeEach(async ({ page }) => {
    await resetApp(page)
  })

  test('shows a confirmation dialog and cancel keeps the task', async ({ page }) => {
    await createTask(page, { title: 'Keep me' })
    await gotoRoute(page, '#/tasks')
    await taskCard(page, 'Keep me').getByLabel('Delete task').click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByRole('heading', { name: 'Delete task' })).toBeVisible()
    await expect(dialog.getByText('will be permanently removed')).toBeVisible()
    await dialog.getByRole('button', { name: 'Cancel' }).click()
    await expect(dialog).toBeHidden()
    await expect(taskCard(page, 'Keep me')).toBeVisible()
    expect(await storedTasks(page)).toHaveLength(1)
  })

  test('confirming deletes the correct task and updates dashboard statistics', async ({
    page,
  }) => {
    await createTask(page, { title: 'Delete me' })
    await createTask(page, { title: 'Keep me' })

    await gotoRoute(page, '#/dashboard')
    expect(await dashboardStat(page, 'Total tasks')).toBe('2')

    await gotoRoute(page, '#/tasks')
    await taskCard(page, 'Delete me').getByLabel('Delete task').click()
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Delete', exact: true })
      .click()
    await expectToast(page, 'Task deleted.')
    await expect(taskCard(page, 'Delete me')).toHaveCount(0)
    await expect(taskCard(page, 'Keep me')).toBeVisible()

    const remaining = await storedTasks(page)
    expect(remaining).toHaveLength(1)
    expect(remaining[0].title).toBe('Keep me')

    await gotoRoute(page, '#/dashboard')
    expect(await dashboardStat(page, 'Total tasks')).toBe('1')
  })
})

test.describe('4. Task completion', () => {
  test.beforeEach(async ({ page }) => {
    await resetApp(page)
  })

  test('completes a task, records completedAt, counts it, and reopens cleanly', async ({
    page,
  }) => {
    await createTask(page, { title: 'Ship the release' })
    await gotoRoute(page, '#/tasks')

    await taskCard(page, 'Ship the release').getByRole('checkbox').check()
    await expect
      .poll(async () => (await storedTasks(page))[0]?.completedAt)
      .toBeTruthy()
    expect((await storedTasks(page))[0].status).toBe('done')

    await gotoRoute(page, '#/dashboard')
    expect(await dashboardStat(page, 'Completed')).toBe('1')
    expect(await dashboardStat(page, 'In progress')).toBe('0')

    await gotoRoute(page, '#/tasks')
    await taskCard(page, 'Ship the release').getByRole('checkbox').uncheck()
    await expect
      .poll(async () => (await storedTasks(page))[0]?.completedAt)
      .toBeNull()
    expect((await storedTasks(page))[0].status).toBe('todo')

    await gotoRoute(page, '#/dashboard')
    expect(await dashboardStat(page, 'Completed')).toBe('0')
  })
})

test.describe('5. Priorities and deadlines', () => {
  test.beforeEach(async ({ page }) => {
    await resetApp(page)
  })

  test('supports all four priorities in the form and filter', async ({ page }) => {
    await createTask(page, { title: 'Urgent thing', priority: 'urgent' })
    await createTask(page, { title: 'High thing', priority: 'high' })
    await createTask(page, { title: 'Medium thing', priority: 'medium' })
    await createTask(page, { title: 'Low thing', priority: 'low' })
    await gotoRoute(page, '#/tasks')

    for (const [value, label] of [
      ['urgent', 'Urgent'],
      ['high', 'High'],
      ['medium', 'Medium'],
      ['low', 'Low'],
    ] as const) {
      await filterSelect(page, 'Filter by priority').selectOption(value)
      await expect(taskCard(page, `${label} thing`)).toBeVisible()
      await expect(page.locator('main article')).toHaveCount(1)
    }
    await filterSelect(page, 'Filter by priority').selectOption('all')
    await expect(page.locator('main article')).toHaveCount(4)
  })

  test('handles deadlines: none, today, future, overdue, and completed-with-past-due', async ({
    page,
  }) => {
    await createTask(page, { title: 'No deadline' })
    await createTask(page, { title: 'Due today', dueDate: dateInput(0) })
    await createTask(page, { title: 'Future deadline', dueDate: dateInput(5) })
    await createTask(page, { title: 'Overdue deadline', dueDate: dateInput(-3) })
    await createTask(page, { title: 'Completed but late', dueDate: dateInput(-10) })

    await gotoRoute(page, '#/tasks')
    await taskCard(page, 'Completed but late').getByRole('checkbox').check()
    await expect
      .poll(async () => (await storedTasks(page)).find((t) => t.title === 'Completed but late')?.completedAt)
      .toBeTruthy()

    await expect(taskCard(page, 'Due today').locator('span', { hasText: 'Due today' })).toBeVisible()
    await expect(
      taskCard(page, 'Future deadline').locator('span', { hasText: 'Due in 5 days' }),
    ).toBeVisible()
    await expect(
      taskCard(page, 'Overdue deadline').locator('span', { hasText: '3 days overdue' }),
    ).toBeVisible()
    await expect(taskCard(page, 'No deadline').getByText(/overdue/)).toHaveCount(0)

    await gotoRoute(page, '#/dashboard')
    expect(await dashboardStat(page, 'Overdue')).toBe('1')
    expect(await dashboardStat(page, 'Total tasks')).toBe('5')
    expect(await dashboardStat(page, 'Completed')).toBe('1')

    await gotoRoute(page, '#/tasks')
    await filterSelect(page, 'Filter by due date').selectOption('overdue')
    await expect(page.locator('main article')).toHaveCount(1)
    await expect(taskCard(page, 'Overdue deadline')).toBeVisible()

    await filterSelect(page, 'Filter by due date').selectOption('today')
    await expect(page.locator('main article')).toHaveCount(1)
    await expect(taskCard(page, 'Due today')).toBeVisible()

    await filterSelect(page, 'Filter by due date').selectOption('none')
    await expect(page.locator('main article')).toHaveCount(1)
    await expect(taskCard(page, 'No deadline')).toBeVisible()
  })
})

test.describe('6. Search and filters', () => {
  const seed: TaskFields[] = [
    { title: 'Alpha release notes', description: 'Write about beta features', priority: 'high' },
    { title: 'Beta testing plan', description: 'Recruit ALPHA users', priority: 'low' },
    { title: 'Gamma cleanup', description: 'Delete old branches', priority: 'low' },
  ]

  test.beforeEach(async ({ page }) => {
    await resetApp(page)
    await createProject(page, { name: 'Apollo' })
    await createTask(page, { title: seed[0].title, description: seed[0].description, priority: 'high', project: 'Apollo' })
    await createTask(page, { title: seed[1].title, description: seed[1].description, priority: 'low' })
    await createTask(page, { title: seed[2].title, description: seed[2].description, priority: 'low' })
    await gotoRoute(page, '#/tasks')
  })

  test('searches by title and description, case-insensitively', async ({ page }) => {
    await filterBarSearchInput(page).fill('alpha')
    await expect(page.locator('main article')).toHaveCount(2)
    await expect(taskCard(page, 'Alpha release notes')).toBeVisible()
    await expect(taskCard(page, 'Beta testing plan')).toBeVisible()

    await filterBarSearchInput(page).fill('BETA FEATURES')
    await expect(page.locator('main article')).toHaveCount(1)
    await expect(taskCard(page, 'Alpha release notes')).toBeVisible()

    await filterBarSearchInput(page).fill('gamma')
    await expect(page.locator('main article')).toHaveCount(1)
    await expect(taskCard(page, 'Gamma cleanup')).toBeVisible()
  })

  test('header search jumps to My Tasks and filters results', async ({ page }) => {
    await gotoRoute(page, '#/dashboard')
    await headerSearchInput(page).fill('gamma')
    await expect(page.getByRole('heading', { name: 'My Tasks' })).toBeVisible()
    await expect(page.locator('main article')).toHaveCount(1)
    await expect(taskCard(page, 'Gamma cleanup')).toBeVisible()
  })

  test('filters by status, priority, project, and combines them; clearing restores all', async ({
    page,
  }) => {
    await taskCard(page, 'Gamma cleanup').getByRole('checkbox').check()
    await expect
      .poll(async () => (await storedTasks(page)).find((t) => t.title === 'Gamma cleanup')?.status)
      .toBe('done')

    await filterSelect(page, 'Filter by status').selectOption('done')
    await expect(page.locator('main article')).toHaveCount(1)

    await filterSelect(page, 'Filter by status').selectOption('todo')
    await expect(page.locator('main article')).toHaveCount(2)

    await filterSelect(page, 'Filter by status').selectOption('all')
    await filterSelect(page, 'Filter by project').selectOption({ label: 'Apollo' })
    await expect(page.locator('main article')).toHaveCount(1)
    await expect(taskCard(page, 'Alpha release notes')).toBeVisible()

    await filterSelect(page, 'Filter by priority').selectOption('low')
    await expect(page.locator('main article')).toHaveCount(0)
    await expect(page.getByText('No tasks match your filters')).toBeVisible()

    await page.getByRole('button', { name: 'Clear search & filters' }).click()
    await expect(page.locator('main article')).toHaveCount(3)
    await expect(filterSelect(page, 'Filter by project')).toHaveValue('all')
    await expect(filterSelect(page, 'Filter by priority')).toHaveValue('all')
  })
})

test.describe('7. Projects', () => {
  test.beforeEach(async ({ page }) => {
    await resetApp(page)
  })

  test('creates and edits a project', async ({ page }) => {
    await createProject(page, { name: 'Website redesign', description: 'Marketing site' })
    await expect(page.locator('main').getByText('Website redesign')).toBeVisible()

    await page
      .locator('main article, main div')
      .filter({ hasText: 'Website redesign' })
      .first()
      .getByLabel('Edit project')
      .click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Name').fill('Website relaunch')
    await dialog.getByLabel('Description').fill('New marketing site')
    await dialog.getByRole('button', { name: 'Save changes' }).click()
    await expect(dialog).toBeHidden()
    await expectToast(page, 'Project updated.')

    const projects = await storedProjects(page)
    expect(projects).toHaveLength(1)
    expect(projects[0].name).toBe('Website relaunch')
  })

  test('project details page lists tasks and calculates progress', async ({ page }) => {
    await createProject(page, { name: 'Apollo' })
    await createTask(page, { title: 'One', project: 'Apollo' })
    await createTask(page, { title: 'Two', project: 'Apollo' })
    await createTask(page, { title: 'Three', project: 'Apollo' })

    await gotoRoute(page, '#/tasks')
    await taskCard(page, 'Two').getByRole('checkbox').check()
    await expect
      .poll(async () => (await storedTasks(page)).find((t) => t.title === 'Two')?.status)
      .toBe('done')

    await gotoRoute(page, '#/projects')
    const project = (await storedProjects(page))[0]
    await gotoRoute(page, `#/project?id=${project.id}`)

    await expect(page.locator('main').getByRole('heading', { name: 'Apollo' })).toBeVisible()
    await expect(page.locator('main article')).toHaveCount(3)
    expect(await dashboardStat(page, 'Total tasks')).toBe('3')
    expect(await dashboardStat(page, 'Completed')).toBe('1')
    expect(await dashboardStat(page, 'Pending')).toBe('2')
    expect(await dashboardStat(page, 'Completion')).toBe('33%')
  })

  test('deleting a project keeps its tasks and unassigns them', async ({ page }) => {
    await createProject(page, { name: 'Doomed project' })
    await createTask(page, { title: 'Surviving task', project: 'Doomed project' })
    await gotoRoute(page, '#/projects')

    await page.getByLabel('Delete project').click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByRole('heading', { name: 'Delete project' })).toBeVisible()
    await dialog.getByRole('button', { name: 'Delete', exact: true }).click()
    await expectToast(page, /Project deleted/)

    await expect(page.getByText('No projects yet')).toBeVisible()
    expect(await storedProjects(page)).toHaveLength(0)

    const tasks = await storedTasks(page)
    expect(tasks).toHaveLength(1)
    expect(tasks[0].title).toBe('Surviving task')
    expect(tasks[0].projectId).toBeNull()
    await gotoRoute(page, '#/tasks')
    await expect(taskCard(page, 'Surviving task')).toBeVisible()
  })
})

test.describe('8. Kanban board', () => {
  test.beforeEach(async ({ page }) => {
    await resetApp(page)
  })

  test('places tasks in the correct columns with counts', async ({ page }) => {
    await createTask(page, { title: 'Todo task', status: 'todo' })
    await createTask(page, { title: 'Progress task', status: 'in-progress' })
    await createTask(page, { title: 'Done task', status: 'done' })

    await gotoRoute(page, '#/kanban')
    await expect(kanbanColumn(page, 'To Do').getByText('Todo task')).toBeVisible()
    await expect(kanbanColumn(page, 'In Progress').getByText('Progress task')).toBeVisible()
    await expect(kanbanColumn(page, 'Completed').getByText('Done task')).toBeVisible()
    await expect(kanbanColumn(page, 'To Do').locator('header span.bg-elevated')).toHaveText('1')
    await expect(kanbanColumn(page, 'In Progress').locator('header span.bg-elevated')).toHaveText('1')
    await expect(kanbanColumn(page, 'Completed').locator('header span.bg-elevated')).toHaveText('1')
  })

  test('changes status via the accessible selector and persists it', async ({ page }) => {
    await createTask(page, { title: 'Move me', status: 'todo' })
    await gotoRoute(page, '#/kanban')

    await page.getByLabel('Move "Move me" to another column').selectOption('in-progress')
    await expect(kanbanColumn(page, 'In Progress').getByText('Move me')).toBeVisible()
    await expect
      .poll(async () => (await storedTasks(page))[0]?.status)
      .toBe('in-progress')

    await page.reload()
    await expect(kanbanColumn(page, 'In Progress').getByText('Move me')).toBeVisible()

    await gotoRoute(page, '#/tasks')
    const card = taskCard(page, 'Move me')
    await expect(card.getByText('In Progress')).toBeVisible()

    await gotoRoute(page, '#/dashboard')
    expect(await dashboardStat(page, 'In progress')).toBe('1')
  })

  test('drag and drop moves a task between columns', async ({ page }) => {
    await createTask(page, { title: 'Drag me', status: 'todo' })
    await gotoRoute(page, '#/kanban')

    const source = taskCard(page, 'Drag me')
    const target = kanbanColumn(page, 'In Progress')
    await source.dragTo(target)
    await expect
      .poll(async () => (await storedTasks(page))[0]?.status)
      .toBe('in-progress')
    await expect(kanbanColumn(page, 'In Progress').getByText('Drag me')).toBeVisible()
  })

  test('board search and finished-task transitions stay consistent with My Tasks', async ({
    page,
  }) => {
    await createTask(page, { title: 'Alpha', status: 'todo' })
    await createTask(page, { title: 'Beta', status: 'todo' })
    await gotoRoute(page, '#/kanban')

    await filterBarSearchInput(page).fill('alpha')
    await expect(page.locator('section[aria-label] article')).toHaveCount(1)
    await filterBarSearchInput(page).fill('zzzz-no-match')
    await expect(page.getByText('No tasks match your filters')).toBeVisible()
    await page.getByRole('button', { name: 'Clear search & filters' }).click()
    await expect(page.locator('section[aria-label] article')).toHaveCount(2)

    await page.getByLabel('Move "Beta" to another column').selectOption('done')
    await gotoRoute(page, '#/tasks')
    await expect(taskCard(page, 'Beta').getByText('Completed')).toBeVisible()
    await expect
      .poll(async () => (await storedTasks(page)).find((t) => t.title === 'Beta')?.completedAt)
      .toBeTruthy()
  })
})

test.describe('9. Local storage', () => {
  test.beforeEach(async ({ page }) => {
    await resetApp(page)
  })

  test('saves tasks and projects, and restores them after reload', async ({ page }) => {
    await createProject(page, { name: 'Persisted project' })
    await createTask(page, { title: 'Persisted task', project: 'Persisted project' })
    await page.reload()
    const tasks = await storedTasks(page)
    const projects = await storedProjects(page)
    expect(tasks[0].title).toBe('Persisted task')
    expect(tasks[0].projectId).toBe(projects[0].id)
  })

  test('recovers from invalid JSON, backs it up, and warns', async ({ page }) => {
    await page.evaluate((key) => localStorage.setItem(key, '{not valid json'), KEYS.tasks)
    await page.reload()
    await expectToast(page, /unreadable/)
    await gotoRoute(page, '#/tasks')
    await expect(page.getByText('No tasks yet')).toBeVisible()
    const backups = await page.evaluate(() =>
      Object.keys(localStorage).filter((key) => key.includes('.corrupt.')),
    )
    expect(backups.length).toBeGreaterThan(0)
  })

  test('leaves data from a newer schema untouched and warns', async ({ page }) => {
    await page.evaluate(() => localStorage.setItem('taskflow.tasks.v2', JSON.stringify([{ id: 'x', title: 'Future' }])))
    await page.reload()
    await expectToast(page, /newer version/)
    const future = await page.evaluate(() => localStorage.getItem('taskflow.tasks.v2'))
    expect(future).toContain('Future')
  })

  test('rejects invalid imports without replacing data', async ({ page }) => {
    await createTask(page, { title: 'Precious task' })
    const invalidPath = test.info().outputPath('invalid-import.json')
    await writeFile(invalidPath, '{ this is not a valid backup')

    await gotoRoute(page, '#/settings')
    await page.locator('input[type="file"]').setInputFiles(invalidPath)
    await expectToast(page, /not valid JSON|Import failed/)
    expect(await storedTasks(page)).toHaveLength(1)

    const notABackupPath = test.info().outputPath('not-a-backup.json')
    await writeFile(notABackupPath, JSON.stringify({ hello: 'world' }))
    await page.locator('input[type="file"]').setInputFiles(notABackupPath)
    await expectToast(page, /not a TaskFlow export/)
    expect(await storedTasks(page)).toHaveLength(1)
  })

  test('exports a backup and restores it via import', async ({ page }) => {
    await createTask(page, { title: 'Backup me' })
    await gotoRoute(page, '#/settings')

    const downloadPromise = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export JSON' }).click()
    const download = await downloadPromise
    const exportPath = test.info().outputPath('backup.json')
    await download.saveAs(exportPath)
    const raw = await readFile(exportPath, 'utf8')
    expect(raw).toContain('Backup me')

    await page.getByRole('button', { name: 'Clear all data' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
    expect(await storedTasks(page)).toHaveLength(1)

    await page.getByRole('button', { name: 'Clear all data' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Delete everything' }).click()
    await expectToast(page, 'All local data cleared.')
    await expect.poll(async () => (await storedTasks(page)).length).toBe(0)

    await page.locator('input[type="file"]').setInputFiles(exportPath)
    const importDialog = page.getByRole('dialog')
    await expect(importDialog.getByRole('heading', { name: 'Replace your data?' })).toBeVisible()
    await importDialog.getByRole('button', { name: 'Import and replace' }).click()
    await expectToast(page, 'Data imported successfully.')
    await expect.poll(async () => (await storedTasks(page)).length).toBe(1)
    await expect.poll(async () => (await storedTasks(page))[0].title).toBe('Backup me')
  })
})

test.describe('10. Themes', () => {
  test.beforeEach(async ({ page }) => {
    await resetApp(page)
  })

  test('switches between light, dark, green, and pink and persists the choice', async ({
    page,
  }) => {
    const root = page.locator('html')
    const themeButton = page.locator('header button[aria-label^="Theme:"]')
    const lightBackground = await page.evaluate(
      () => getComputedStyle(document.body).backgroundColor,
    )

    for (const theme of ['dark', 'green', 'pink', 'light'] as const) {
      await themeButton.click()
      await page.getByRole('menuitemradio', { name: new RegExp(theme, 'i') }).click()
      await expect(root).toHaveClass(new RegExp(theme))
      await expect.poll(async () => (await storedSettings(page)).theme).toBe(theme)
    }

    await themeButton.click()
    await page.getByRole('menuitemradio', { name: /dark/i }).click()
    await expect(root).toHaveClass(/dark/)
    await page.reload()
    await expect(root).toHaveClass(/dark/)
    const darkBackground = await page.evaluate(
      () => getComputedStyle(document.body).backgroundColor,
    )
    expect(darkBackground).not.toBe(lightBackground)
  })

  test('keeps the theme consistent on every page', async ({ page }) => {
    await page.locator('header button[aria-label^="Theme:"]').click()
    await page.getByRole('menuitemradio', { name: /green/i }).click()
    for (const hash of ['#/tasks', '#/kanban', '#/projects', '#/settings']) {
      await gotoRoute(page, hash)
      await expect(page.locator('html')).toHaveClass(/green/)
    }
  })
})

test.describe('12. Application errors', () => {
  test('no console errors or failed requests across all pages', async ({ page }) => {
    const issues: string[] = []
    page.on('pageerror', (error) => issues.push(`pageerror: ${error.message}`))
    page.on('console', (message) => {
      if (message.type() === 'error') issues.push(`console.error: ${message.text()}`)
    })
    page.on('response', (response) => {
      if (response.status() >= 400 && !response.url().includes('favicon')) {
        issues.push(`${response.status()} ${response.url()}`)
      }
    })

    await page.goto('/')
    await page.evaluate(() => localStorage.clear())
    await page.reload()

    await createTask(page, { title: 'Console check task', dueDate: dateInput(-1) })
    await createProject(page, { name: 'Console project' })

    for (const hash of ['#/dashboard', '#/tasks', '#/kanban', '#/projects', '#/settings']) {
      await gotoRoute(page, hash)
      await expect(page.locator('main')).toBeVisible()
      await page.waitForTimeout(150)
    }

    expect(issues, issues.join('\n')).toEqual([])
  })

  test('invalid routes fall back gracefully', async ({ page }) => {
    await resetApp(page)
    await gotoRoute(page, '#/does-not-exist')
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()

    await gotoRoute(page, '#/project?id=missing-project')
    await expect(page.getByText('Project not found')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Back to projects' })).toBeVisible()
  })

  test('renders without React key warnings', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'warning' && /key/i.test(message.text())) {
        warnings.push(message.text())
      }
    })
    await resetApp(page)
    await createTask(page, { title: 'Key check', priority: 'high' })
    for (const hash of ['#/tasks', '#/kanban', '#/projects', '#/settings', '#/dashboard']) {
      await gotoRoute(page, hash)
      await page.waitForTimeout(100)
    }
    expect(warnings, warnings.join('\n')).toEqual([])
  })
})

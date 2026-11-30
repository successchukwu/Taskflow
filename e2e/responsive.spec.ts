import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { expectNoHorizontalOverflow, gotoRoute } from './helpers'

const ROUTES = ['#/dashboard', '#/tasks', '#/kanban', '#/projects', '#/project?id=p1', '#/settings']

async function seedData(page: Page): Promise<void> {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.evaluate(() => {
    const now = new Date().toISOString()
    localStorage.setItem(
      'taskflow.tasks.v1',
      JSON.stringify([
        {
          id: 't1',
          title: 'A reasonably long task title that should wrap gracefully on the smallest screens',
          description:
            'A description that is also fairly long to stress-test wrapping behaviour in narrow layouts.',
          status: 'todo',
          priority: 'urgent',
          createdAt: now,
          updatedAt: now,
          projectId: 'p1',
          dueDate: now,
          completedAt: null,
        },
        {
          id: 't2',
          title: 'Second task',
          description: '',
          status: 'in-progress',
          priority: 'low',
          createdAt: now,
          updatedAt: now,
          projectId: null,
          dueDate: null,
          completedAt: null,
        },
        {
          id: 't3',
          title: 'Third task',
          description: '',
          status: 'done',
          priority: 'medium',
          createdAt: now,
          updatedAt: now,
          projectId: null,
          dueDate: null,
          completedAt: now,
        },
      ]),
    )
    localStorage.setItem(
      'taskflow.projects.v1',
      JSON.stringify([
        {
          id: 'p1',
          name: 'An extremely long project name that should never cause horizontal scrolling anywhere',
          description: 'Description',
          color: '#6366f1',
          createdAt: now,
          updatedAt: now,
        },
      ]),
    )
  })
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
}

test('no horizontal overflow on any page', async ({ page }) => {
  await seedData(page)
  for (const hash of ROUTES) {
    await gotoRoute(page, hash)
    await page.locator('main').waitFor()
    await expectNoHorizontalOverflow(page)
  }
})

test('primary controls stay reachable and large enough to tap', async ({ page }) => {
  await seedData(page)
  const viewport = page.viewportSize()!
  const buttons = page.locator('header button')
  const count = await buttons.count()
  expect(count).toBeGreaterThan(0)

  for (let index = 0; index < count; index += 1) {
    const button = buttons.nth(index)
    if (!(await button.isVisible())) continue
    const box = await button.boundingBox()
    if (!box) continue
    expect(box.width, `button ${index} width`).toBeGreaterThanOrEqual(24)
    expect(box.height, `button ${index} height`).toBeGreaterThanOrEqual(32)
    expect(box.x).toBeGreaterThanOrEqual(-1)
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1)
  }
})

test('dialogs fit inside the viewport', async ({ page }) => {
  await seedData(page)
  await page.locator('header').getByRole('button', { name: 'New Task' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()

  const viewport = page.viewportSize()!
  const box = await dialog.boundingBox()
  expect(box).not.toBeNull()
  if (box) {
    expect(box.x).toBeGreaterThanOrEqual(-1)
    expect(box.y).toBeGreaterThanOrEqual(-1)
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1)
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 1)
  }

  const overflows = await page.evaluate(() => {
    const root = document.documentElement
    return root.scrollWidth > root.clientWidth + 1
  })
  expect(overflows).toBe(false)
})

test('navigation works at this width and closes on selection when mobile', async ({ page }) => {
  await seedData(page)
  const viewport = page.viewportSize()!
  const menuButton = page.getByRole('button', { name: 'Open navigation' })

  if (viewport.width < 768) {
    await expect(menuButton).toBeVisible()
    await menuButton.click()
    const nav = page.getByRole('navigation', { name: 'Main navigation' }).last()
    await expect(nav).toBeVisible()
    await nav.getByRole('button', { name: 'My Tasks' }).click()
    await expect(page.getByRole('heading', { name: 'My Tasks' })).toBeVisible()
    await expect(nav).toBeHidden()
  } else {
    await expect(menuButton).toBeHidden()
    const nav = page.getByRole('navigation', { name: 'Main navigation' }).first()
    await expect(nav).toBeVisible()
    await nav.getByRole('button', { name: 'Kanban Board' }).click()
    await expect(page.getByRole('heading', { name: 'Kanban Board' })).toBeVisible()
  }
})

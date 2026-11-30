import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import type { Task, Project, Settings } from '../src/types'

export const KEYS = {
  tasks: 'taskflow.tasks.v1',
  projects: 'taskflow.projects.v1',
  settings: 'taskflow.settings.v1',
}

export interface TaskFields {
  title: string
  description?: string
  status?: 'todo' | 'in-progress' | 'done'
  priority?: 'low' | 'medium' | 'high' | 'urgent'
  dueDate?: string
  project?: string
}

export interface ProjectFields {
  name: string
  description?: string
}

export async function resetApp(page: Page): Promise<void> {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
}

export async function gotoRoute(page: Page, hash: string): Promise<void> {
  await page.evaluate((target) => {
    window.location.hash = target
  }, hash)
  await page.waitForTimeout(50)
}

export function storedTasks(page: Page): Promise<Task[]> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '[]') as Task[], KEYS.tasks)
}

export function storedProjects(page: Page): Promise<Project[]> {
  return page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? '[]') as Project[],
    KEYS.projects,
  )
}

export function storedSettings(page: Page): Promise<Settings> {
  return page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? '{}') as Settings,
    KEYS.settings,
  )
}

export function taskCard(page: Page, title: string) {
  return page
    .locator('article')
    .filter({ has: page.getByRole('button', { name: title, exact: true }) })
}

export function headerNewTaskButton(page: Page) {
  return page.locator('header').getByRole('button', { name: 'New Task' })
}

export function headerSearchInput(page: Page) {
  return page.locator('header input[aria-label="Search tasks"]:visible')
}

export function filterBarSearchInput(page: Page) {
  return page.locator('main input[aria-label="Search tasks"]')
}

export function filterSelect(page: Page, ariaLabel: string) {
  return page.locator(`main select[aria-label="${ariaLabel}"]`)
}

export function kanbanColumn(page: Page, label: string) {
  return page.locator(`section[aria-label="${label} column"]`)
}

export function dateInput(offsetDays: number): string {
  const date = new Date()
  date.setDate(date.getDate() + offsetDays)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export async function openNewTaskFromHeader(page: Page): Promise<void> {
  await headerNewTaskButton(page).click()
  await expect(page.getByRole('dialog').getByLabel('Title')).toBeVisible()
}

export async function fillAndSubmitTaskDialog(page: Page, fields: TaskFields): Promise<void> {
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Title').fill(fields.title)
  if (fields.description !== undefined) {
    await dialog.getByLabel('Description').fill(fields.description)
  }
  if (fields.status !== undefined) {
    await dialog.getByLabel('Status').selectOption(fields.status)
  }
  if (fields.priority !== undefined) {
    await dialog.getByLabel('Priority').selectOption(fields.priority)
  }
  if (fields.dueDate !== undefined) {
    await dialog.getByLabel('Due date').fill(fields.dueDate)
  }
  if (fields.project !== undefined) {
    await dialog.getByLabel('Project').selectOption({ label: fields.project })
  }
  await dialog.getByRole('button', { name: /Create task|Save changes/ }).click()
  await expect(dialog).toBeHidden()
}

export async function createTask(page: Page, fields: TaskFields): Promise<void> {
  await openNewTaskFromHeader(page)
  await fillAndSubmitTaskDialog(page, fields)
  await expectToast(page, /Task created|Task updated/)
}

export async function createProject(page: Page, fields: ProjectFields): Promise<void> {
  await gotoRoute(page, '#/projects')
  await page
    .locator('main')
    .getByRole('button', { name: 'New project' })
    .first()
    .click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Name').fill(fields.name)
  if (fields.description !== undefined) {
    await dialog.getByLabel('Description').fill(fields.description)
  }
  await dialog.getByRole('button', { name: 'Create project' }).click()
  await expect(dialog).toBeHidden()
  await expectToast(page, 'Project created.')
}

export async function expectToast(page: Page, text: string | RegExp): Promise<void> {
  await expect(page.getByRole('status').filter({ hasText: text }).first()).toBeVisible()
}

export async function dashboardStat(page: Page, label: string): Promise<string> {
  return page.evaluate((target) => {
    const spans = Array.from(document.querySelectorAll('span'))
    const found = spans.find((span) => span.textContent?.trim() === target)
    const card = found?.closest('div.rounded-xl')
    const value = card?.querySelector('p')
    return value?.textContent?.trim() ?? ''
  }, label)
}

export interface PageIssues {
  errors: string[]
  failedResponses: string[]
}

export function collectPageIssues(page: Page): PageIssues {
  const errors: string[] = []
  const failedResponses: string[] = []
  page.on('pageerror', (error) => {
    errors.push(`pageerror: ${error.message}`)
  })
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console.error: ${message.text()}`)
    if (message.type() === 'warning' && /key/i.test(message.text())) {
      errors.push(`console.warn: ${message.text()}`)
    }
  })
  page.on('requestfailed', (request) => {
    failedResponses.push(
      `requestfailed: ${request.method()} ${request.url()} (${request.failure()?.errorText ?? 'unknown'})`,
    )
  })
  page.on('response', (response) => {
    if (response.status() >= 400 && !response.url().includes('favicon')) {
      failedResponses.push(`${response.status()} ${response.url()}`)
    }
  })
  return { errors, failedResponses }
}

export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => {
    const root = document.documentElement
    const offenders: string[] = []
    if (root.scrollWidth > root.clientWidth + 1) {
      const all = Array.from(document.querySelectorAll<HTMLElement>('body *'))
      for (const el of all) {
        const rect = el.getBoundingClientRect()
        if (rect.right > root.clientWidth + 1 || rect.left < -1) {
          if (rect.width > 0 && rect.height > 0) {
            offenders.push(
              `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 60)} right=${Math.round(rect.right)}`,
            )
          }
        }
        if (offenders.length >= 5) break
      }
    }
    return { scrollWidth: root.scrollWidth, clientWidth: root.clientWidth, offenders }
  })
  expect(
    overflow.scrollWidth,
    `horizontal overflow: scrollWidth=${overflow.scrollWidth} clientWidth=${overflow.clientWidth} offenders=${overflow.offenders.join(' | ')}`,
  ).toBeLessThanOrEqual(overflow.clientWidth + 1)
}

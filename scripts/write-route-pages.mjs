import { copyFile, mkdir, readdir, readFile } from 'node:fs/promises'
import {
  examPath,
  lecturePath,
  sectionPath,
  settingsPath,
  statisticsPath,
  subjectPath,
  trainingPath,
} from '#shared/routes'
import { createSubject } from '#entities/subject'

const dist = new URL('../dist/', import.meta.url)
const data = new URL('../src/entities/subject/data/', import.meta.url)
const index = new URL('index.html', dist)
const routes = new Set([settingsPath])

for (const entry of await readdir(data, { withFileTypes: true })) {
  if (!entry.isDirectory()) {
    continue
  }
  const directory = new URL(encodeURIComponent(entry.name) + '/', data)
  const config = JSON.parse(await readFile(new URL('subject.json', directory), 'utf8'))
  if (config.id !== entry.name) {
    throw new Error('Subject ID must match its folder: ' + entry.name)
  }
  const lectures = await Promise.all(
    (await readdir(directory))
      .filter((file) => file.endsWith('.json') && file !== 'subject.json')
      .map(async (file) =>
        JSON.parse(await readFile(new URL(encodeURIComponent(file), directory), 'utf8')),
      ),
  )
  const examDirectory = new URL('exams/', directory)
  const examFiles = (await readdir(directory)).includes('exams') ? await readdir(examDirectory) : []
  const examConfigs = await Promise.all(
    examFiles
      .filter((file) => file.endsWith('.json'))
      .map(async (file) =>
        JSON.parse(await readFile(new URL(encodeURIComponent(file), examDirectory), 'utf8')),
      ),
  )
  const subject = createSubject(config, lectures, examConfigs)
  routes.add(subjectPath(subject.id))
  routes.add(statisticsPath(subject.id))
  routes.add(trainingPath(subject.id))
  if (subject.exam) {
    routes.add(examPath(subject.id))
  }
  for (const lecture of subject.lectures) {
    routes.add(lecturePath(subject.id, lecture.id))
  }
  for (const group of subject.groups) {
    if (group.id) {
      routes.add(sectionPath(subject.id, group.id))
    }
  }
}

// Create shared parent directories in order to avoid concurrent mkdir races on Windows.
for (const route of routes) {
  const directory = new URL('.' + route, dist)
  await mkdir(directory, { recursive: true })
  await copyFile(index, new URL('index.html', directory))
}
await copyFile(index, new URL('404.html', dist))

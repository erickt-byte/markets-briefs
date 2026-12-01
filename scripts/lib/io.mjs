import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'
import { dirname } from 'node:path'

export function readJson(path, fallback = null) {
  if (!existsSync(path)) return fallback
  return JSON.parse(readFileSync(path, 'utf8'))
}

export function writeJson(path, data) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`)
}

export function readText(path) {
  if (!existsSync(path)) return null
  return readFileSync(path, 'utf8')
}

export function mirrorRunLog(fromPath, toPath) {
  mkdirSync(dirname(toPath), { recursive: true })
  copyFileSync(fromPath, toPath)
}

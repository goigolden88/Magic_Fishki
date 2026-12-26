// Для тестов синхронизации: подставной GitHub в памяти. В сборку не входит
import { GitHubError, blobSha, type Client, type FileToWrite } from './github'

export function fakeRepo(initial: Record<string, string> = {}) {
  let files: Record<string, string> = { ...initial }
  let head: string | null = Object.keys(initial).length > 0 ? 'commit0' : null
  let counter = 0
  let staged: { files: readonly FileToWrite[]; deletes: readonly string[] } | null = null
  const calls: string[] = []
  let raceOnce: (() => void) | null = null

  const api: Client = {
    tokenExpiry: () => null,
    info: () => Promise.resolve({ fullName: 'vasya-test/fishki-data', private: true, canWrite: true, defaultBranch: 'main' }),
    head: () => {
      calls.push('head')
      return Promise.resolve(head)
    },
    tree: async () => {
      calls.push('tree')
      const entries = []
      for (const [path, content] of Object.entries(files)) entries.push({ path, sha: await blobSha(content), type: 'blob' as const })
      return entries
    },
    blob: async (sha) => {
      calls.push('blob')
      for (const content of Object.values(files)) if ((await blobSha(content)) === sha) return content
      throw new Error(`Нет блоба ${sha}`)
    },
    createFirst: (file) => {
      calls.push('createFirst')
      files[file.path] = file.content
      counter += 1
      head = `commit${counter}`
      return Promise.resolve(head)
    },
    commit: ({ files: toWrite, deletes }) => {
      calls.push('commit')
      staged = { files: toWrite, deletes: deletes ?? [] }
      counter += 1
      return Promise.resolve(`commit${counter}`)
    },
    moveBranch: (sha) => {
      calls.push('moveBranch')
      if (raceOnce) {
        raceOnce()
        raceOnce = null
        staged = null
        return Promise.reject(new GitHubError('is at abc but expected def', { conflict: true }))
      }
      if (staged) {
        for (const file of staged.files) files[file.path] = file.content
        for (const path of staged.deletes) delete files[path]
        staged = null
      }
      head = sha
      return Promise.resolve()
    },
  }

  return {
    api,
    calls,
    files: () => files,
    // Кто-то отправил раньше нас: правит файлы и двигает голову
    raceNextPush(change: Record<string, string>) {
      raceOnce = () => {
        files = { ...files, ...change }
        head = 'other'
      }
    },
  }
}

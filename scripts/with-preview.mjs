// Start `vite preview` on :4173, run the given command, then stop the server.
import { spawn } from 'node:child_process'
import { preview } from 'vite'

const server = await preview({ preview: { port: 4173, strictPort: true } })
const [cmd, ...args] = process.argv.slice(2)
const child = spawn(cmd, args, { stdio: 'inherit' })
child.on('exit', async (code) => {
  await server.close()
  process.exit(code ?? 1)
})

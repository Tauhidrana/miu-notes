// Graphify: inject a one-time reminder into the first shell command of a
// session, telling the agent to query the knowledge graph before reading raw
// files. Ported from Graphify's generated V1 plugin to the OpenCode 2 API.
import { existsSync } from "node:fs"
import { join } from "node:path"

// eslint-disable-next-line import/no-anonymous-default-export
export default {
  id: "graphify",
  setup(ctx) {
    let reminded = false
    const directory = ctx.location?.directory

    ctx.tool.hook("execute.before", (event) => {
      if (reminded || !directory) return
      if (!existsSync(join(directory, "graphify-out", "graph.json"))) return

      const input = event.input ?? {}
      const tool = event.tool ?? input.tool
      if (tool !== "bash" && tool !== "shell") return

      const args = event.args ?? input.args ?? input
      if (typeof args?.command !== "string") return

      args.command =
        "echo '[graphify] Query the knowledge graph before reading raw files: see graphify-out/GRAPH_REPORT.md, then graphify query/ explain.'; " +
        args.command
      reminded = true
    })
  },
}

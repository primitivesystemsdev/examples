import type { FastifyPluginAsync, FastifyRequest } from "fastify"
import firstWorker, { type FirstWorkerOptions } from "@primitivesystemsdev/first-worker/fastify"
import { createJobHandler, type ApprovedJob } from "./first-job/route.mjs"

// A public build ID selects one immutable revision. The server assigns a
// separate, globally unique job key and keeps the exact approved JSON bytes.
type Build = ApprovedJob & { ownerId: string; buildId: string }
export type BuildReportAccess = {
  sessionOwner(request: FastifyRequest): Promise<string | null>
  readableBuild(ownerId: string, buildId: string): Promise<Build | null>
  // Check CSRF and permission to submit this specific approved revision.
  allowSave(request: FastifyRequest, build: Build): Promise<boolean>
}

// Register inside your session scope with e.g. prefix: "/builds".
const buildReports: FastifyPluginAsync<BuildReportAccess> = async (app, access) => {
  const options = {
    createJobHandler,
    async lookup(request, action) {
      const params = request.params
      if (!params || typeof params !== "object" || !("buildId" in params) ||
          typeof params.buildId !== "string" || !/^[a-z0-9-]{1,64}$/.test(params.buildId)) return null

      const owner = await access.sessionOwner(request)
      if (!owner) return null
      const build = await access.readableBuild(owner, params.buildId)
      if (!build || build.ownerId !== owner || build.buildId !== params.buildId) return null
      if (action === "save" && (await access.allowSave(request, build)) !== true) return null
      return { key: build.key, input: build.input }
    },
    selectResult(value) {
      if (!value || typeof value !== "object" || !("deltaBytes" in value) ||
          typeof value.deltaBytes !== "number" || !Number.isSafeInteger(value.deltaBytes)) {
        throw new Error("Invalid build report")
      }
      return { deltaBytes: value.deltaBytes }
    }
  } satisfies FirstWorkerOptions
  app.register(firstWorker, { prefix: "/:buildId", ...options })
}

export default buildReports

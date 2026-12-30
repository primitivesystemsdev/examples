import type { FirstWorkerOptions } from '@primitivesystemsdev/first-worker/fastify';
import type { FastifyRequest } from 'fastify';
import type { Permit } from 'permitio';

type Approval = {
  user: string;
  tenant: string;
  key: string;
  input: Buffer;
};

/** The app resolves the session and the approved revision on every lookup, including the last. */
export function reportAccess(
  permit: Pick<Permit, 'check'>,
  load: (request: FastifyRequest, action: 'save' | 'read') => Promise<Approval | null>,
): FirstWorkerOptions['lookup'] {
  return async (request, action) => {
    const current = await load(request, action);
    if (!current) return null;

    const { user, tenant, key, input } = current;
    const resource = { type: 'report', tenant };
    if (!(await permit.check(user, 'read', resource))) return null;
    if (action === 'save' && !(await permit.check(user, 'run', resource))) return null;
    return { key, input };
  };
}

export function selectResult(value: unknown) {
  if (!value || typeof value !== 'object' || !('count' in value) ||
      typeof value.count !== 'number' || !Number.isSafeInteger(value.count) || value.count < 0) {
    throw new Error('Invalid stock count');
  }
  return { count: value.count };
}

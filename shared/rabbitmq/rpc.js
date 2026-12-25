import crypto from 'node:crypto';

export function createRpcReplyTarget(
  serviceName,
  targetName,
  instanceId = crypto.randomUUID().replace(/-/g, '').slice(0, 12)
) {
  const safeService = String(serviceName).replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeTarget = String(targetName).replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeInstance = String(instanceId).replace(/[^a-zA-Z0-9_-]/g, '');

  return {
    instanceId: safeInstance,
    replyTo: `reply.${safeService}.${safeTarget}.${safeInstance}`,
    responseQueue: `${safeService}_${safeTarget}_reply_${safeInstance}`,
  };
}

export default { createRpcReplyTarget };

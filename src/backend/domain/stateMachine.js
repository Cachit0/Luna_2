/*Launch state machine the single source of truth for the flow.
Adding a status or changing who can do what means editing this object: no routes, no services, not a single React component change. That's the
criterion used to judge whether the abstraction is well placed. The frontend does NOT contain a copy of this table. It asks the backend
which transitions are available and renders the response.
 */

export const STATUSES = ['DRAFT', 'IN_REVIEW', 'APPROVED', 'PUBLISHED'];

//Statuses in which a launch is still editable.
export const EDITABLE_STATUSES = ['DRAFT'];

export const TRANSITIONS = {
  submit: {
    from: ['DRAFT'],
    to: 'IN_REVIEW',
    roles: ['CREATOR'],
    ownerOnly: true,
    guards: ['hasName', 'hasFutureDate', 'hasAtLeastOneAsset'],
    label: 'Submit for review',
    tone: 'primary',
  },
  approve: {
    from: ['IN_REVIEW'],
    to: 'APPROVED',
    roles: ['APPROVER'],
    label: 'Approve',
    tone: 'primary',
  },
  reject: {
    from: ['IN_REVIEW', 'APPROVED'],
    to: 'DRAFT',
    roles: ['APPROVER'],
    requiresComment: true,
    label: 'Reject',
    tone: 'danger',
  },
  publish: {
    from: ['APPROVED'],
    to: 'PUBLISHED',
    roles: ['APPROVER'],
    guards: ['dateHasArrived'],
    label: 'Publish',
    tone: 'primary',
  },
};

export const ACTIONS = Object.keys(TRANSITIONS);

/** Transitions available out of a status, regardless of the actor. */
export function transitionsFrom(status) {
  return Object.entries(TRANSITIONS).filter(([, rule]) => rule.from.includes(status));
}

//Reason an actor CANNOT execute a transition, or `null` if they can. The text is written to be shown as-is in the interface: it's product copy,not a log message.

export function blockingReason(rule, launch, actor, guards) {
  if (!rule.roles.includes(actor.role)) {
    return 'Your role does not allow this action.';
  }
  if (rule.ownerOnly && launch.owner_id !== actor.id) {
    return 'Only whoever created the launch can submit it for review.';
  }
  for (const name of rule.guards ?? []) {
    const reason = guards[name](launch, actor);
    if (reason) return reason;
  }
  return null;
}

/*Returns ALL transitions available from the current status, marking which ones are enabled and why the rest aren't. Showing a disabled action with
 its reason teaches the flow; hiding it leaves the user wondering what's missing.
 */
export function availableTransitions(launch, actor, guards) {
  return transitionsFrom(launch.status).map(([action, rule]) => {
    const reason = blockingReason(rule, launch, actor, guards);
    return {
      action,
      label: rule.label,
      tone: rule.tone,
      to_status: rule.to,
      enabled: reason === null,
      reason,
      requires_comment: Boolean(rule.requiresComment),
    };
  });
}

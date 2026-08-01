import { todayISO } from '../../shared/schemas.js';

export function createGuards(db) {
  return {
    hasName(launch) {
      return launch.name?.trim().length >= 3
        ? null
        : 'The launch needs a name of at least 3 characters.';
    },

    hasFutureDate(launch) {
      return launch.launch_date >= todayISO()
        ? null
        : 'The launch date has already passed: update it before submitting for review.';
    },

    hasAtLeastOneAsset(launch) {
      const { total } = db.prepare('SELECT COUNT(*) AS total FROM assets WHERE launch_id = ?').get(launch.id);
      return total > 0
        ? null
        : 'Add at least one asset before submitting the launch for review.';
    },

    dateHasArrived(launch) {
      return launch.launch_date <= todayISO()
        ? null
        : `Can't publish before ${launch.launch_date}.`;
    },
  };
}

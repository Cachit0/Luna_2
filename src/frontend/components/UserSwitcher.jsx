import { ROLE_LABELS } from '../../shared/schemas.js';
import { useSession } from '../api/hooks.js';
import { useSessionUser } from '../context/SessionContext.jsx';
import { Avatar } from './StatusBadge.jsx';

export function UserSwitcher() {
  const { userId, switchUser } = useSessionUser();
  const { data, isLoading } = useSession();

  if (isLoading || !data) return <div className="skeleton" style={{ width: 180, height: 30 }} />;

  const actual = data.users.find((user) => user.id === userId);

  return (
    <div className="row">
      <Avatar user={actual} size={26} />
      <div className="field">
        <label className="field__label" htmlFor="user-switcher" style={{ position: 'absolute', left: -9999 }}>
          Active user
        </label>
        <select
          id="user-switcher"
          className="select"
          value={userId}
          onChange={(event) => switchUser(event.target.value)}
          style={{ minWidth: 210 }}
        >
          {data.users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name} · {ROLE_LABELS[user.role]}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

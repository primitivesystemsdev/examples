import axios from 'axios';
import { Permit } from 'permitio';

type Role = 'analyst' | 'reader' | 'none';

/** Stand in for the PDP transport only. Permit.check still builds and sends its normal decision. */
export function localPolicy() {
  let role: Role = 'reader';
  let revoke = false;
  const transport = axios.create({
    adapter: async (config) => {
      if (config.method !== 'post' || config.url !== 'allowed' || typeof config.data !== 'string') {
        throw new Error('Unexpected PDP request');
      }
      const { user, action, resource } = JSON.parse(config.data);
      const allow =
        user.key === 'alex' &&
        resource.tenant === 'shop' &&
        resource.type === 'report' &&
        ((action === 'read' && role !== 'none') || (action === 'run' && role === 'analyst'));
      if (revoke && action === 'read') {
        role = 'none';
        revoke = false;
      }
      return { config, status: 200, statusText: 'OK', headers: {}, data: { allow } };
    },
  });

  return {
    permit: new Permit({
      token: 'offline-demo',
      pdp: 'https://pdp.invalid',
      apiUrl: 'https://api.invalid',
      pdpAxiosInstance: transport,
      axiosInstance: transport,
      log: { level: 'silent' },
    }),
    setRole(next: Role) {
      role = next;
    },
    revokeAfterNextRead() {
      revoke = true;
    },
  };
}

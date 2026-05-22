// Web mock for react-native-keychain — stores tokens in localStorage (dev only)

const PREFIX = 'keychain_';

export async function setGenericPassword(
  username: string,
  password: string,
  options?: { service?: string },
): Promise<{ service: string; storage: string }> {
  const key = options?.service ?? username;
  localStorage.setItem(PREFIX + key, password);
  return { service: key, storage: 'localStorage' };
}

export async function getGenericPassword(
  options?: { service?: string },
): Promise<{ username: string; password: string; service: string } | false> {
  const key = options?.service ?? 'default';
  const password = localStorage.getItem(PREFIX + key);
  if (!password) return false;
  return { username: key, password, service: key };
}

export async function resetGenericPassword(options?: { service?: string }): Promise<boolean> {
  const key = options?.service ?? 'default';
  localStorage.removeItem(PREFIX + key);
  return true;
}

export default { setGenericPassword, getGenericPassword, resetGenericPassword };

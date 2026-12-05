/**
 * Keycloak access tokens expose client roles under `resource_access`. The
 * portal only offers User Management when the signed-in user can manage users
 * in this realm.
 *
 * This is a UI affordance, not authorization: the Keycloak admin console still
 * enforces the role.
 */
type AccessTokenClaims = {
  resource_access?: Record<string, { roles?: string[] } | undefined>;
};

const decodePayload = (accessToken?: string): AccessTokenClaims | null => {
  const encoded = accessToken?.split(".")[1];
  if (!encoded) return null;

  try {
    const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const bytes = Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)) as AccessTokenClaims;
  } catch {
    return null;
  }
};

export const hasManageUsersPermission = (accessToken?: string): boolean => {
  const claims = decodePayload(accessToken);
  return (
    claims?.resource_access?.["realm-management"]?.roles?.includes(
      "manage-users",
    ) === true
  );
};

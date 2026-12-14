export const editorialOwner = "yarpoe-web-editorial";
export const sessionCookie = "yarpoe_editor_session";
export const sessionSeconds = 8 * 60 * 60;

export function isAdminPost(headers: Headers) {
  const origin = headers.get("origin");
  const host = headers.get("host");
  return !!host && /^(127\.0\.0\.1|localhost)(:[1-9]\d{0,4})?$/.test(host) &&
    (origin === `http://${host}` || origin === `https://${host}`) &&
    headers.get("content-type")?.split(";")[0] === "application/x-www-form-urlencoded";
}

export function isEditorialId(id: string) {
  return /^[A-Za-z0-9-]{1,128}$/.test(id);
}

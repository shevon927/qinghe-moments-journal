import { getUser, handleAuthCallback, logout, oauthLogin } from "@netlify/identity";

function clearCallback() {
  history.replaceState(history.state, "", location.pathname + location.search);
}

export async function initializeIdentity() {
  const callback = new URLSearchParams(location.hash.slice(1));
  if (callback.has("error") || callback.has("error_description")) {
    clearCallback();
    throw new Error("Google 授权未完成，请重试。");
  }

  try {
    await handleAuthCallback();
  } catch {
    clearCallback();
    throw new Error("无法完成 Google 登录，请重新登录。");
  }

  await getUser();
}

export function signInWithGoogle() {
  try {
    oauthLogin("google");
  } catch (error) {
    if (error.message !== "Redirecting to OAuth provider") throw error;
  }
}

export { logout };

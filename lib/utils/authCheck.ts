export async function checkAuthAndRefresh(response: Response): Promise<boolean> {
  // Check if response is 401 (Unauthorized)
  if (response.status === 401) {
    console.warn("Token expirado, redirigiendo al login...");

    // Clear session and redirect to login
    window.location.href = "/api/auth/signout?callbackUrl=/";
    return false;
  }

  return true;
}

export function handleApiError(error: any, context: string = "API") {
  console.error(`${context} error:`, error);

  if (error.message?.includes("401") || error.message?.includes("Unauthorized")) {
    console.warn("Token expirado detectado en error, redirigiendo al login...");
    window.location.href = "/api/auth/signout?callbackUrl=/";
    return;
  }

  throw error;
}

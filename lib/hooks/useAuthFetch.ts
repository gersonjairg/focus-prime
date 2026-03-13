import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";

export function useAuthFetch() {
  const router = useRouter();

  const authFetch = async (url: string, options?: RequestInit) => {
    try {
      const response = await fetch(url, options);

      // If unauthorized, sign out and redirect
      if (response.status === 401) {
        console.warn("Token expirado, cerrando sesión...");
        await signOut({ redirect: true, callbackUrl: "/" });
        return response;
      }

      return response;
    } catch (error) {
      console.error("Fetch error:", error);
      throw error;
    }
  };

  return authFetch;
}

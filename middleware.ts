export { auth as middleware } from "@/lib/auth";

export const config = {
  matcher: ["/api/meals/:path*", "/api/profile/:path*", "/api/checkups/:path*"],
};

import { Suspense } from "react";
import OAuthPath from "../components/OAuthPath";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-slate-500 text-sm">
          Loading OAuthPath...
        </div>
      }
    >
      <OAuthPath />
    </Suspense>
  );
}

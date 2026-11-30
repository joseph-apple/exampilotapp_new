import { createRoot } from "react-dom/client";
import { Auth0Provider } from "@auth0/auth0-react";
import App from "./App";
import "./index.css";

const domain = import.meta.env.VITE_AUTH0_DOMAIN ?? "dev-5sj5rrxvuw0exi2u.us.auth0.com";
const clientId = import.meta.env.VITE_AUTH0_CLIENT_ID ?? "n0r5RpziWdy8XJH0rNrPiq3mnH3pFM6V";

createRoot(document.getElementById("root")!).render(
  <Auth0Provider
    domain={domain}
    clientId={clientId}
    authorizationParams={{ redirect_uri: window.location.origin }}
    cacheLocation="localstorage"
    useRefreshTokens
  >
    <App />
  </Auth0Provider>,
);

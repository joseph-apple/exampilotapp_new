import { createRoot } from "react-dom/client";
import { Auth0Provider } from "@auth0/auth0-react";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <Auth0Provider
    domain="dev-5sj5rrxvuw0exi2u.us.auth0.com"
    clientId="n0r5RpziWdy8XJH0rNrPiq3mnH3pFM6V"
    authorizationParams={{ redirect_uri: window.location.origin }}
  >
    <App />
  </Auth0Provider>,
);

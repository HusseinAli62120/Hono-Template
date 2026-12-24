import { swaggerUI } from "@hono/swagger-ui";
import { Hono } from "hono";
import openApiSpec from "../../openapi.json" with { type: "json" };
import type { AppEnv } from "../types/app.ts";

const docsRoutes = new Hono<AppEnv>();

docsRoutes.get("/openapi.json", (c) => {
  return c.json(openApiSpec);
});

docsRoutes.get(
  "/",
  swaggerUI({
    url: "/docs/openapi.json",
    title: "Hono API Docs",
    manuallySwaggerUIHtml: (asset) => `
      <style>
        body {
          margin: 0;
          transition: background-color 0.2s ease;
        }
        body.dark-mode {
          background-color: #121212;
        }
        body.dark-mode .swagger-ui {
          filter: invert(88%) hue-rotate(180deg);
        }
        body.dark-mode .swagger-ui .microlight {
          filter: invert(100%) hue-rotate(180deg);
        }
        #theme-toggle {
          position: fixed;
          top: 12px;
          right: 16px;
          z-index: 9999;
          padding: 6px 12px;
          border-radius: 6px;
          border: 1px solid #444;
          background: #1e1e1e;
          color: #f5f5f5;
          cursor: pointer;
          font-family: system-ui, sans-serif;
          font-size: 13px;
        }
        body:not(.dark-mode) #theme-toggle {
          background: #ffffff;
          color: #1e1e1e;
          border-color: #ccc;
        }
      </style>
      <button id="theme-toggle" type="button">Light Mode</button>
      <div id="swagger-ui"></div>
      ${asset.css.map((url) => `<link rel="stylesheet" href="${url}" />`).join("\n")}
      ${asset.js.map((url) => `<script src="${url}" crossorigin="anonymous"></script>`).join("\n")}
      <script>
        (function () {
          const stored = localStorage.getItem("swagger-theme");
          const isDark = stored ? stored === "dark" : true;
          const btn = document.getElementById("theme-toggle");

          function applyTheme(dark) {
            document.body.classList.toggle("dark-mode", dark);
            btn.textContent = dark ? "Light Mode" : "Dark Mode";
            localStorage.setItem("swagger-theme", dark ? "dark" : "light");
          }

          applyTheme(isDark);
          btn.addEventListener("click", () => {
            applyTheme(!document.body.classList.contains("dark-mode"));
          });

          window.onload = () => {
            window.ui = SwaggerUIBundle({
              dom_id: "#swagger-ui",
              url: "/docs/openapi.json",
              docExpansion: "none",
              filter: true,
              tagsSorter: "alpha",
              operationsSorter: "alpha",
              persistAuthorization: true,
            });
          };
        })();
      </script>
    `,
  }),
);

export default docsRoutes;

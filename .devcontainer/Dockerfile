# Imagen del devcontainer: Node 22 más las librerías del sistema que necesita Chromium para Playwright.
FROM mcr.microsoft.com/devcontainers/typescript-node:22-bookworm

# Debe coincidir con el postCreateCommand y con "@playwright/test" cuando se sume al proyecto.
ARG PLAYWRIGHT_VERSION=1.66.0

RUN npx -y "playwright@${PLAYWRIGHT_VERSION}" install-deps chromium \
  && rm -rf /var/lib/apt/lists/* /root/.npm

# Los volúmenes (navegadores y sesión de gh) heredan este dueño al montarse por primera vez.
RUN mkdir -p /home/node/.cache/ms-playwright /home/node/.config/gh \
  && chown -R node:node /home/node/.cache /home/node/.config

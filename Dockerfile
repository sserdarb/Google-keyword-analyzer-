# Keyword Analyzer -- sserdarb/Google-keyword-analyzer- -- Vite React + Gemini + PDF
FROM node:22-alpine AS builder
WORKDIR /app
ARG GEMINI_API_KEY
COPY package*.json ./
RUN npm install
COPY . .
RUN printf "GEMINI_API_KEY=%s\n" "$GEMINI_API_KEY" > .env
RUN npm run build
# locales/*.json live at repo root (outside Vite public/), so they don't land
# in the build output automatically; fetch('./locales/xx.json') was falling
# through the SPA nginx fallback to index.html (JSON parse error).
RUN mkdir -p dist/locales && cp locales/*.json dist/locales/
# cdnjs updated its html2canvas/jspdf files; the repo's pinned SRI (integrity)
# hash no longer matches and the browser blocked the script (broken PDF
# export). Drop the pin.
RUN sed -i -E 's/ integrity="[^"]*" crossorigin="anonymous" referrerpolicy="no-referrer"//g' dist/index.html
# <base href> so relative fetch() calls (locales/*.json) resolve correctly
# under the shared PPG domain toolbox subpath regardless of trailing slash.
RUN sed -i 's#<head>#<head><base href="/toolbox/keyword-analyzer/">#' dist/index.html

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY spa-nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80

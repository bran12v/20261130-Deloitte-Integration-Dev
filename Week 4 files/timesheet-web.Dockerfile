# ---- Stage 1: build the Angular app with Node ----
FROM node:26.13.1-alpine3.24 AS build
WORKDIR /app
# 1. Dependencies first, exactly like the API's image.
COPY package.json package-lock.json ./
# REMEMBER: no --omit=dev here. The Angular compiler is a devDependency, and this stage needs it.
RUN npm ci
# 3. Our code, then the production build. It writes plain files to dist/timesheet-web/browser.
COPY . .
RUN npx ng build

# ---- Stage 2: serve those files with nginx ----
# 4. This nginx image runs as an ordinary user, so it listens on 8080, not 80.
FROM nginxinc/nginx-unprivileged:1.30.6-alpine3.24
# 5. Our rules for the site replace the default ones.
COPY nginx.conf /etc/nginx/conf.d/default.conf
# 6. Only the built files cross over. Node, node_modules, and the source stay behind.
COPY --from=build /app/dist/timesheet-web/browser /usr/share/nginx/html
EXPOSE 8080

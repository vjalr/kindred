# ---- Build the React front end ----
FROM node:20-alpine AS web
WORKDIR /web
COPY frontend/package.json ./
RUN yarn install --network-timeout 600000
COPY frontend/ ./
# Leave REACT_APP_BACKEND_URL empty: the app calls /api on the same site.
ENV REACT_APP_BACKEND_URL="" GENERATE_SOURCEMAP=false
RUN yarn build

# ---- Run the FastAPI backend, which also serves the front end ----
FROM python:3.11-slim
WORKDIR /app
COPY backend/requirements.txt ./backend/
RUN pip install --no-cache-dir -r backend/requirements.txt
COPY backend/ ./backend/
COPY --from=web /web/build ./frontend/build
WORKDIR /app/backend
ENV PORT=8000
EXPOSE 8000
CMD ["sh", "-c", "uvicorn server:app --host 0.0.0.0 --port ${PORT}"]

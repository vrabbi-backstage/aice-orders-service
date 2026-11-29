---
name: eks-service-node
description: Use when writing or changing code, Dockerfile or Kubernetes manifests for a ShopFlow service that runs on Amazon EKS. Covers the HTTP server, health probes, manifests, labels Backstage relies on, and deployment.
---

# EKS services (Node.js containers)

## Code
- Express app in `src/app.ts` (exported, testable), server bootstrap in `src/server.ts` listening on `PORT` (default 8080).
- Expose `GET /healthz` (liveness, no dependencies) and `GET /readyz` (readiness, checks downstream config).
- Configuration from env vars; other services via `<NAME>_API_URL` (injected in `deploy/k8s/deployment.yaml`).
- Graceful shutdown on `SIGTERM`: stop accepting, finish in-flight requests within 20s.

## Container
- Multi-stage `Dockerfile`, `node:22-alpine`, run as non-root `node` user, `npm ci --omit=dev` in the final stage.
- Image is pushed to ECR `shopflow/<service>` by CI and tagged with the git SHA.

## Kubernetes
- Manifests live in `deploy/k8s/`. Every object carries
  `backstage.io/kubernetes-id: <component-name>` - this is how Backstage (and the `get-runtime-signals` tool) finds the workload.
- Requests/limits are mandatory (start at 100m/128Mi, limit 500m/256Mi). 2 replicas minimum.
- Pods use the service account bound to an IAM role via EKS Pod Identity; never mount AWS keys.

## Ship
- CI builds, tests, pushes to ECR and runs `kubectl apply -k deploy/k8s` against the `shopflow` EKS cluster using GitHub OIDC.
- After deploy, verify rollout with `get-runtime-signals` (ready replicas, restarts).

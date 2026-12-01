# Running Agent Alchemy in Docker

The observer hooks in `claude/`, `codex/`, `gemini/` and `opencode/` still run on the host. They write to `~/.hermes/pixel-office/inbox`, which the container mounts.

    systemctl --user disable --now agent-office   # frees port 8113
    docker compose -f deploy/docker-compose.yml up -d

The container mounts this checkout read-only, so web edits show after a browser refresh and Python edits need `docker restart agent-office`.

- Add an optional AWS + Cloudflare Tunnel deployment path: a
  `compose.cloudflare.yaml` overlay that runs a pinned `cloudflared` sidecar in
  front of the existing server, a `cloudflare.env.example`, and
  `docs/AWS-CLOUDFLARE-DEPLOYMENT.md` (MSA-83, #42).

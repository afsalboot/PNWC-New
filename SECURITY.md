# Security configuration

## Required production secrets

Store `MONGO_URI`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`,
`CLOUDINARY_API_SECRET`, and `JWT_SECRET` in the deployment platform's encrypted
secret storage. `JWT_SECRET` must be a randomly generated value of at least 32
bytes. Do not place production values in any tracked file, build argument, mobile
configuration, or `NEXT_PUBLIC_` variable.

## Credential rotation required

The repository previously tracked `.local.env`. Treat every value that appeared
there as compromised even after the file is removed from the current Git tree.

1. Create a new least-privilege MongoDB application user and update production.
2. Revoke the old MongoDB user after the application is healthy.
3. Rotate the Cloudinary API key and secret and restrict the account to the PNWC
   upload requirements.
4. Generate and deploy a new JWT secret. This intentionally invalidates existing
   sessions.
5. Coordinate a Git history rewrite with repository owners, then scan all refs
   and fresh clones with a secret scanner.

Never paste secret values into issues, pull requests, build logs, or chat.

## Deployment controls

- Restrict MongoDB network access and grant only required PNWC database actions.
- Require authentication for preview and staging deployments and use separate
  non-production credentials and data.
- Enable secret masking and limited log retention in the deployment platform.
- Review Cloudinary asset access, deletion rights, transformations, and spend
  alerts.
- Run signed-out and per-role API authorization checks before each release.

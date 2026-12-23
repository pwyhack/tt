# Security Policy

## Scope

`treeof.tech` is a static site compiled from plain JSON by a local Rust CLI (`tot`). It runs no backend database, stores no user accounts, and executes no third-party scripts (enforced via `Content-Security-Policy: default-src 'self'`).

## Reporting a Vulnerability

If you find a security issue in the Rust compiler (`src/`), the static frontend (`site/`), the CI pipeline, or the deployment configuration (`wrangler.jsonc`, `site/_headers`):

- Use GitHub's **Report a vulnerability** button under the **Security** tab of `pwyhack/tt` (private security advisory), or open a minimal issue if the bug is non-sensitive.
- Please include reproduction steps and affected file paths.

For factual, dating, or citation errors in the technology graph itself, please open a normal GitHub issue or pull request.

# Project design skills

Installed locally for this repository, using the manual-copy installation documented by the upstream projects:

- Impeccable 4.10.0: `.agents/skills/impeccable/`. The current upstream bundles frontend design guidance and refinement commands in one skill; separate legacy frontend-design/audit/polish copies are unnecessary.
- Webapp-testing: `.agents/skills/webapp-testing/`. Includes its guide, examples and server helper. No browser runtime, MCP server or global integration is installed.

Repositories, exact commits and entry-point SHA-256 hashes are pinned in `.agents/skills/UPSTREAM.json`; upstream Apache licenses are included. No third-party installer hooks or live overlays were enabled, and no account credentials were supplied to these tools. The Impeccable launcher downloads a version-pinned engine verified against its bundled checksums into the ignored project cache.

The reference article is https://composio.dev/content/top-design-skills. Direct upstream sources were inspected because installation details have changed since that article. Figma translation, broad process packs, theme factories and connector integrations were not added because the current app does not need them.

For a later Codex session, reopen the project to discover its project-local skills. This session read and applied the installed files directly; it does not claim to have changed the current cloud skill catalog. Use `$impeccable polish client/index.html` or `$impeccable audit client/index.html` in a compatible client. Browser verification remains dependent on the environment and Sites preview policy.

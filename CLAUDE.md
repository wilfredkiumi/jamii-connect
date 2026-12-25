# jamii-connect

## Modern web guidance

- This project's Baseline target is Baseline Widely available.
- When the `modern-web-guidance` skill applies, keep to the project's existing components and styling approach. Do not swap out working libraries unless asked.
- Telemetry for the skill's CLI is turned off in `.mwgrc`. Keep it off.
- The skill is pinned to 1.0.5. Always run `npx -y modern-web-guidance@1.0.5`, even where a guide or the CLI's own output says `@latest` or gives no version.
- To update, review the new release first, then change the version in the skill files and here together. Do not run the skill's `update` command, which overwrites the pin.

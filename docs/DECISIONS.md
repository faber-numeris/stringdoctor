# Decisions (ADR style)

## 001 pnpm via `npx pnpm@9`
Context: pnpm was not installed globally. Decision: pin `packageManager: pnpm@9.15.9`; invoke via corepack/npx. Consequence: no global installs needed.

## 002 TypeScript 5.x, not 7
Context: typescript-eslint peers `<6.1`. Decision: pin `typescript@5`. Consequence: revisit when typescript-eslint supports newer majors.

## 003 Case detection by round-trip
Context: need "detect current format" for cycle/toggle. Decision: a format matches when re-rendering the text in it changes nothing. Consequence: one declarative table drives both rendering and detection; ambiguous inputs (`foo`) match the first format in the cycle.

## 004 Brackets are separators, dropped at the edges
Context: Spring env example `my.some-property[0]` -> `MY_SOME_PROPERTY_0`. Decision: `[` `]` split words and are not preserved as leading/trailing separators. Consequence: `a[0]` -> `a_0` in all formats.

## 005 Spring Boot env format renders like SCREAMING_SNAKE
Decision: separate id/title, identical rendering (the tokenizer already handles `.`, `-`, `[]`).

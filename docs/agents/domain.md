# Domain Docs

## Layout

Single-context repo:

- `GLOSSARY.md` at the repository root
- `docs/adr/` for architectural decision records

## Before exploring

Read the glossary and ADRs relevant to the area being explored.

If these files do not exist, proceed silently. Do not flag their
absence or suggest creating them upfront. The domain-modeling
skill creates them lazily as terms and decisions are resolved.

## Use the glossary's vocabulary

Use glossary terms in issue titles, proposals, hypotheses, and
tests. Avoid synonyms the glossary explicitly rejects.

If a concept is missing, reconsider whether it belongs to the
project vocabulary or note the gap for domain-modeling.

## Flag ADR conflicts

Surface any contradiction with an existing ADR explicitly rather
than silently overriding it. Name the ADR and explain why it may
be worth reopening.

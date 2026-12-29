# Cross-platform locator rules

Field desk flows must run on both the Flutter demo and the web demo. This
repo’s CI enforces a small allow/deny list derived from Fanny Flow Format
1.0 (`spec/SPEC.md`, `spec/inventory.md`) and from how the web runner maps
finders (`fanny-web` `FLUTTER_ONLY_FINDER_KEYS`).

## Denied locator keys

These select by Flutter **registered widget type** and are unsupported on
web. Flows must not use them anywhere in step `params`, nested finders
(`below` / `above` / `leftOf` / `rightOf`), `when.visible` /
`when.notVisible`, or `repeat.whileVisible`:

| Key | Why |
| --- | --- |
| `type` | Flutter widget type registered by the host |
| `withinType` | Search inside a registered widget type |
| `scopeType` | Bound search to a registered widget type |

## Allowed locator keys

Portable finder constraints from the format 1.0 spec:

`text`, `textRegex`, `checked`, `selected`, `label`, `identifier`, `l10n`,
`enabled`, `visible`, `ignoreCase`, `exactText`, `timeoutSeconds`, `unique`,
`index`, `below`, `above`, `leftOf`, `rightOf`

Plus keys both demo runners accept for Field desk (web maps them to host
attributes such as `data-testid` / `data-icon`):

`key`, `withinKey`, `icon`

Other step `params` (for example `flowId`, `message`, `direction`, host
`app.*` arguments) are not locator constraints and are not checked by this
lint.

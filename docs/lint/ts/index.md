[DSpace ESLint plugins](../../../lint/README.md) > TypeScript rules
_______

- [`dspace-angular-ts/alias-imports`](./rules/alias-imports.md): Unclear imports should be aliased for clarity
- [`dspace-angular-ts/change-detection-strategy-required`](./rules/change-detection-strategy-required.md): Requires the change detection strategy from being explicitly declared. Starting from Angular 22 the default value is OnPush, old components should keep using Eager to preserve their old behaviour.
- [`dspace-angular-ts/no-default-standalone-value`](./rules/no-default-standalone-value.md): Removes unnecessary explicit standalone declarations of the @Component decorators. Starting from Angular 19 this is now the default value.
- [`dspace-angular-ts/sort-standalone-imports`](./rules/sort-standalone-imports.md): Sorts the standalone `@Component` imports alphabetically
- [`dspace-angular-ts/themed-component-selectors`](./rules/themed-component-selectors.md): Themeable component selectors should follow the DSpace convention
- [`dspace-angular-ts/themed-component-usages`](./rules/themed-component-usages.md): Themeable components should be used via their `ThemedComponent` wrapper class
- [`dspace-angular-ts/themed-decorators`](./rules/themed-decorators.md): Entry components with theme support should declare the correct theme
- [`dspace-angular-ts/themed-wrapper-no-input-defaults`](./rules/themed-wrapper-no-input-defaults.md): ThemedComponent wrappers should not declare input defaults (see [DSpace Angular #2164](https://github.com/DSpace/dspace-angular/pull/2164))
- [`dspace-angular-ts/unique-decorators`](./rules/unique-decorators.md): Some decorators must be called with unique arguments (e.g. when they construct a mapping based on the argument values)

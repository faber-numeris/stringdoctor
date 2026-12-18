// Pure data model for chained command pipelines (recipes).
// Example: { id: 'team.clean', title: 'Clean', steps: [{ op: 'filter.trim' }, { op: 'sort.caseInsensitiveAsc' }] }.
export interface RecipeStep {
  readonly op: string;
  readonly args?: Readonly<Record<string, string>>;
}

export interface Recipe {
  readonly id: string;
  readonly title: string;
  readonly steps: readonly RecipeStep[];
}

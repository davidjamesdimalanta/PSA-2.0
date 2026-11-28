export function createHandoffTransform(style: CSSStyleDeclaration, computedTransform: string): {
  set(offset: number): void
  restore(): void
}

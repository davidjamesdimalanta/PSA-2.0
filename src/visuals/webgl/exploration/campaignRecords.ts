import type { Vector3 } from "./journeyPath";
/** Illustrative CAD records, separate from the immutable published document copy. */
export const project = { id: "EX-26", budget: 100000, currency: "CAD" };
export const purchaseOrders = [
  {
    id: "PO-1042",
    name: "Drilling rig",
    amount: 60000,
    anchor: [-11, 3, -6] as Vector3,
  },
  {
    id: "PO-1043",
    name: "Assay laboratory",
    amount: 20000,
    anchor: [10, 2, -7] as Vector3,
  },
  {
    id: "PO-1044",
    name: "Field logistics",
    amount: 10000,
    anchor: [4, 2, 12] as Vector3,
  },
];
export const invoices = [
  {
    id: "INV-210",
    po: "PO-1042",
    name: "Rig mobilisation",
    amount: 8000,
    anchor: [-11, 0.8, -4.5] as Vector3,
  },
  {
    id: "INV-211",
    po: "PO-1042",
    name: "Metres drilled",
    amount: 42000,
    anchor: [-11, 5.5, -7] as Vector3,
  },
  {
    id: "INV-212",
    po: "PO-1042",
    name: "Additional water cartage",
    amount: 3000,
    anchor: [-14.2, 1.7, -4.9] as Vector3,
  },
  {
    id: "INV-213",
    po: "PO-1043",
    name: "Sample preparation & assays",
    amount: 12000,
    anchor: [10, 2, -7] as Vector3,
  },
  {
    id: "INV-214",
    po: "PO-1044",
    name: "Field supplies & handling",
    amount: 5000,
    anchor: [4, 2, 12] as Vector3,
  },
];
export const recordedCosts = invoices.reduce((sum, i) => sum + i.amount, 0);
export const commitments = purchaseOrders.reduce((sum, p) => sum + p.amount, 0);
export const outstandingCommitments = commitments - recordedCosts;
export const money = (value: number) => "$" + value.toLocaleString("en-CA");
export const financialStage = (p: number) =>
  Math.max(0, Math.min(3, Math.round(p)));
export type Annotation = {
  id: string;
  anchor: Vector3;
  kind: "project" | "po" | "invoice";
  lane: number;
};
export function annotationsFor(p: number): Annotation[] {
  const stage = financialStage(p);
  if (stage === 0)
    return [{ id: project.id, anchor: [0, 0.1, 20], kind: "project", lane: 0 }];
  if (stage === 1)
    return purchaseOrders.map((r, i) => ({
      id: r.id,
      anchor: r.anchor,
      kind: "po",
      lane: i,
    }));
  const visible = stage === 2 ? invoices.slice(0, 3) : invoices;
  const cards: Annotation[] = visible.map((r, i) => ({
    id: r.id,
    anchor: r.anchor,
    kind: "invoice",
    lane: i,
  }));
  if (stage === 3)
    cards.push({
      id: project.id,
      anchor: [0, 0.1, 20],
      kind: "project",
      lane: 5,
    });
  return cards;
}

import { Buffer } from "node:buffer";
import { createExcelSchema, createWorkbook } from "typed-xlsx";

type Order = { id: string; customer: string; total: number };

export async function exportOrders(rows: Order[]) {
  const schema = createExcelSchema<Order>()
    .column("id", { header: "Order", accessor: "id" })
    .column("customer", { header: "Customer", accessor: "customer" })
    .column("total", { header: "Total", accessor: "total", format: "#,##0.00" })
    .build();

  const workbook = createWorkbook();
  workbook.sheet("Orders").table("orders", { schema, rows });
  return Buffer.from(await workbook.toUint8Array()).toString("base64");
}

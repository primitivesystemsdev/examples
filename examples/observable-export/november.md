# November sales

```js
const report = FileAttachment("data/report/receipt.json").json();
const sales = FileAttachment("data/report/sales.csv").csv({typed: true});
```

**${sales.length.toLocaleString("en-US")} rows** · **${sales.reduce((sum, row) => sum + row.total_cents, 0).toLocaleString("en-US")} cents**

Showing the first ten rows from the synthetic ${report.month} export.

```js
Inputs.table(sales.slice(0, 10))
```

<a href="data/report.zip" download>Download the full CSV and receipt</a> (${report.bytes.toLocaleString("en-US")} CSV bytes)

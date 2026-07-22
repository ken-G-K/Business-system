import { sql } from "./db";

// Always returns a quotation row with its `items` array attached, so API
// responses are the same shape whether they come from the list endpoint,
// an edit, a status change, or an approval.
export async function fetchQuotationWithItems(id) {
  const rows = await sql`
    select
      q.*,
      coalesce(
        json_agg(
          json_build_object('id', qi.id, 'productId', qi.product_id, 'qty', qi.qty, 'unitPrice', qi.unit_price)
          order by qi.id
        ) filter (where qi.id is not null),
        '[]'
      ) as items
    from quotations q
    left join quotation_items qi on qi.quotation_id = q.id
    where q.id = ${id}
    group by q.id
  `;
  return rows[0] || null;
}

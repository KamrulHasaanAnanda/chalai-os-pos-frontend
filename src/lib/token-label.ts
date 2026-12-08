/** What to call a table-less order's token: a takeaway from the till, a website pickup or a delivery. */
export const tokenKind = (type?: string | null) => (type === "parcel" ? "parcel" : type === "delivery" ? "delivery" : "pickup");

import {storageFor} from "../businessStore.mjs";
export const tableStatuses = [
  "Available",
  "Occupied",
  "Reserved",
  "Cleaning",
];

export const emptyTable = {
  name: "",
  capacity: 4,
  status: "Available",
  activeOrderId: null,
  archived: false,
};

export function getTables(shopId) {
  return JSON.parse(
    storageFor(shopId).getItem(
      `bolobill_tables_${shopId}`
    ) || "[]"
  );
}

export function saveTables(shopId, tables) {
  storageFor(shopId).setItem(
    `bolobill_tables_${shopId}`,
    JSON.stringify(tables)
  );
}

export function getAvailableTables(shopId) {
  return getTables(shopId).filter(
    (table) =>
      !table.archived &&
      table.status === "Available"
  );
}

export function getTableSummary(shopId) {
  const tables = getTables(shopId).filter(
    (table) => !table.archived
  );

  return {
    total: tables.length,

    available: tables.filter(
      (table) => table.status === "Available"
    ).length,

    occupied: tables.filter(
      (table) => table.status === "Occupied"
    ).length,

    reserved: tables.filter(
      (table) => table.status === "Reserved"
    ).length,

    cleaning: tables.filter(
      (table) => table.status === "Cleaning"
    ).length,

    totalSeats: tables.reduce(
      (sum, table) =>
        sum + Number(table.capacity || 0),
      0
    ),
  };
}

export function updateTableStatus(
  shopId,
  tableId,
  status
) {
  if (!tableStatuses.includes(status)) {
    throw new Error("Invalid table status.");
  }

  const tables = getTables(shopId);

  const table = tables.find(
    (item) =>
      item.id === tableId && !item.archived
  );

  if (!table) {
    throw new Error("Table not found.");
  }

  if (
    table.activeOrderId &&
    status !== "Occupied"
  ) {
    throw new Error(
      "Complete the active order first."
    );
  }

  const updatedTable = {
    ...table,
    status,
    updatedAt: new Date().toISOString(),
  };

  saveTables(
    shopId,
    tables.map((item) =>
      item.id === tableId
        ? updatedTable
        : item
    )
  );

  return updatedTable;
}
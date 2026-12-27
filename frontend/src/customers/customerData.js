import {storageFor} from "../businessStore.mjs";
import {accounts} from "../cloudAccounts.js";
export const emptyCustomer = {
  name: "",
  mobile: "",
  email: "",
  address: "",
  notes: "",
  creditLimit: "",
  openingBalance: "",
  archived: false,
};

// Get shop-wise customers

export function getCustomers(shopId) {
  if(accounts.has(shopId))return accounts.get(shopId).customers;
  const key = `bolobill_customers_${shopId}`;

  return JSON.parse(
    storageFor(shopId).getItem(key) || "[]"
  );
}

// Save shop-wise customers

export function saveCustomers(shopId, customers) {
  const key = `bolobill_customers_${shopId}`;

  storageFor(shopId).setItem(
    key,
    JSON.stringify(customers)
  );
}

// Find customer using mobile number

export function findCustomerByMobile(shopId, mobile) {
  return getCustomers(shopId).find(
    (customer) =>
      customer.mobile === mobile.trim() &&
      !customer.archived
  ) || null;
}

// Get customer purchase history

export function getCustomerBills(shopId, mobile) {
  const bills = accounts.get(shopId)?.bills ?? JSON.parse(
    storageFor(shopId).getItem("bolobill_bills") || "[]"
  );

  return bills.filter(
    (bill) =>
      bill.shopId === shopId &&
      bill.mobile === mobile &&
      bill.status !== "Cancelled" &&
      bill.status !== "Refunded"
  );
}

// Get customer purchase summary

export function getCustomerSummary(shopId, mobile) {
  const bills = getCustomerBills(shopId, mobile);

  const totalPurchases = bills.reduce(
    (sum, bill) => sum + Number(bill.total || 0),
    0
  );

  const sortedBills = [...bills].sort(
    (a, b) => new Date(b.date) - new Date(a.date)
  );

  return {
    totalBills: bills.length,
    totalPurchases,
    lastVisit: sortedBills[0]?.date || null,
  };
}
export function registerCustomerFromBill(shopId, bill) {
  const mobile = String(bill.mobile || "").trim();
  const name = String(bill.customer || "").trim();

  if (!/^[6-9]\d{9}$/.test(mobile)) {
    return null;
  }

  const customers = getCustomers(shopId);

  const existingCustomer = customers.find(
    (customer) => customer.mobile === mobile
  );

  if (existingCustomer) {
    return existingCustomer;
  }

  const customer = {
    ...emptyCustomer,
    id: crypto.randomUUID(),
    shopId,
    name: name || "Customer " + mobile.slice(-4),
    mobile,
    creditLimit: 0,
    openingBalance: 0,
    archived: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  saveCustomers(shopId, [...customers, customer]);

  return customer;
}
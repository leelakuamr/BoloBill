import {storageFor,transact} from "../businessStore.mjs";
import {accounts} from "../cloudAccounts.js";
import { getCustomers } from "../customers/customerData.js";

export function getKhataPayments(shopId) {
  if(accounts.has(shopId))return accounts.get(shopId).payments;
  return JSON.parse(
    storageFor(shopId).getItem(
      `bolobill_khata_payments_${shopId}`
    ) || "[]"
  );
}

export function getCreditBills(shopId) {
  const bills = accounts.get(shopId)?.bills ?? JSON.parse(
    storageFor(shopId).getItem("bolobill_bills") || "[]"
  );

  return bills.filter(
    (bill) =>
      bill.shopId === shopId &&
      bill.payment === "Credit" &&
      bill.mobile &&
      !["Cancelled", "Refunded"].includes(bill.status) &&
      bill.paymentStatus !== "Refunded"
  );
}

export function getCustomerLedger(shopId, mobile) {
  const customer = getCustomers(shopId).find(
    (item) => item.mobile === mobile
  );

  const bills = getCreditBills(shopId).filter(
    (bill) => bill.mobile === mobile
  );

  const payments = getKhataPayments(shopId).filter(
    (payment) => payment.mobile === mobile
  );

  const openingBalance =
    Number(customer?.openingBalance || 0);

  const totalCredit = bills.reduce(
    (sum, bill) => sum + Number(bill.total),
    0
  );

  const totalPaid = payments.reduce(
    (sum, payment) => sum + Number(payment.amount),
    0
  );

  const balance = Math.round(
    (openingBalance + totalCredit - totalPaid) * 100
  ) / 100;

  const transactions = [
    ...bills.map((bill) => ({
      id: bill.id,
      type: "Credit",
      amount: Number(bill.total),
      date: bill.date,
      description: "Credit Bill",
    })),

    ...payments.map((payment) => ({
      ...payment,
      type: "Payment",
      description: payment.notes || "Payment Received",
    })),
  ].sort(
    (a, b) => new Date(b.date) - new Date(a.date)
  );

  return {
    customer,
    mobile,
    openingBalance,
    totalCredit,
    totalPaid,
    balance,
    transactions,
  };
}

export function getKhataCustomers(shopId) {
  const customers = getCustomers(shopId);
  const bills = getCreditBills(shopId);
  const payments = getKhataPayments(shopId);

  const mobileNumbers = new Set([
    ...customers.map((customer) => customer.mobile),
    ...bills.map((bill) => bill.mobile),
    ...payments.map((payment) => payment.mobile),
  ]);

  return [...mobileNumbers]
    .filter(Boolean)
    .map((mobile) => {
      const ledger = getCustomerLedger(shopId, mobile);

      const bill = bills.find(
        (item) => item.mobile === mobile
      );

      return {
        ...ledger,
        name:
          ledger.customer?.name ||
          bill?.customer ||
          "Customer",
      };
    })
    .filter(
      (ledger) =>
        ledger.openingBalance !== 0 ||
        ledger.totalCredit > 0 ||
        ledger.totalPaid > 0
    )
    .sort((a, b) => b.balance - a.balance);
}

export function recordKhataPayment(
  shopId,
  mobile,
  amount,
  method,
  notes = ""
) {
  const numericAmount = Number(amount);

  if (
    !/^[6-9]\d{9}$/.test(mobile) ||
    !Number.isFinite(numericAmount) ||
    numericAmount <= 0 ||
    !["Cash", "UPI", "Card"].includes(method)
  ) {
    throw new Error("Invalid payment details.");
  }

  const paymentAmount =
    Math.round(numericAmount * 100) / 100;

  const ledger = getCustomerLedger(shopId, mobile);

  if (
    paymentAmount <= 0 ||
    paymentAmount > ledger.balance
  ) {
    throw new Error(
      "Payment cannot exceed pending balance."
    );
  }

  const payment = {
    id: crypto.randomUUID(),
    shopId,
    mobile,
    amount: paymentAmount,
    method,
    notes: notes.trim(),
    date: new Date().toISOString(),
  };

  if(accounts.has(shopId))return accounts.get(shopId).write("repay",payment);
  const payments = getKhataPayments(shopId);

  return transact(shopId,store=>{
    store.setItem("bolobill_khata_payments_"+shopId,JSON.stringify([...payments,payment]));
  }).then(()=>payment);
}
export function validateCreditLimit(
  shopId,
  mobile,
  billAmount
) {
  const ledger = getCustomerLedger(shopId, mobile);

  const creditLimit = Number(
    ledger.customer?.creditLimit || 0
  );

  const currentBalance = Math.max(0, ledger.balance);
  const amount = Number(billAmount);

  if (!Number.isFinite(amount) || amount <= 0) {
    return {
      allowed: false,
      message: "Invalid credit amount.",
    };
  }

  const newBalance =
    Math.round((currentBalance + amount) * 100) / 100;

  if (creditLimit > 0 && newBalance > creditLimit) {
    return {
      allowed: false,
      creditLimit,
      currentBalance,
      newBalance,
      availableCredit: Math.max(
        0,
        creditLimit - currentBalance
      ),
      message: "Customer credit limit exceeded.",
    };
  }

  return {
    allowed: true,
    creditLimit,
    currentBalance,
    newBalance,
    message: "Credit approved.",
  };
}
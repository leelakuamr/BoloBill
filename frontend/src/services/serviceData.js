import {storageFor} from "../businessStore.mjs";
export const emptyService = {
  name: "",
  teluguName: "",
  price: "",
  duration: "",
  description: "",
  staff: "",
  rewardEligible: false,
  archived: false,
};

export function getServices(shopId) {
  const key = `bolobill_services_${shopId}`;

  return JSON.parse(
    storageFor(shopId).getItem(key) || "[]"
  );
}

export function saveServices(shopId, services) {
  storageFor(shopId).setItem(
    `bolobill_services_${shopId}`,
    JSON.stringify(services)
  );
}